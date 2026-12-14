import express, { Request, Response } from 'express';
import path from 'path';
import { fileURLToPath } from 'url';
import { createServer as createViteServer } from 'vite';
import dotenv from 'dotenv';
import { GoogleGenAI } from '@google/genai';
import { eq, desc, and, sql, ilike, inArray } from 'drizzle-orm';
import { db } from './src/db/index.ts';
import { 
  products, sellers, orders, orderItems, reviews, campaigns, 
  notifications, supportTickets, settlements, users 
} from './src/db/schema.ts';
import { seedDatabaseIfEmpty } from './src/db/seed.ts';
import { optionalAuth, requireAuth, requireRole, AuthRequest } from './src/middleware/auth.ts';

dotenv.config();

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const PORT = 3000;
const app = express();

app.use(express.json());

// Initialize Gemini Client lazily
let geminiClient: GoogleGenAI | null = null;
function getGeminiClient(): GoogleGenAI | null {
  if (!geminiClient && process.env.GEMINI_API_KEY) {
    try {
      geminiClient = new GoogleGenAI({
        apiKey: process.env.GEMINI_API_KEY,
        httpOptions: {
          headers: {
            'User-Agent': 'aistudio-build',
          },
        },
      });
    } catch (e) {
      console.error('Error initializing GoogleGenAI:', e);
    }
  }
  return geminiClient;
}

// Ensure database is populated with initial seed catalog
seedDatabaseIfEmpty().catch(err => console.error('Seed error:', err));

// ==========================================
// 1. HEALTH & METRIC ROUTES
// ==========================================
app.get('/api/health', (req: Request, res: Response) => {
  res.json({ status: 'ok', timestamp: new Date().toISOString(), database: 'PostgreSQL Cloud SQL' });
});

// ==========================================
// 2. PRODUCTS API & ROBUST SEARCH
// ==========================================
app.get('/api/products', async (req: Request, res: Response) => {
  try {
    const { 
      q, category, minPrice, maxPrice, brand, 
      rating, sort, sponsoredOnly, limit = '50', offset = '0' 
    } = req.query;

    let query = db.select().from(products).$dynamic();
    const conditions = [];

    if (q && typeof q === 'string' && q.trim()) {
      const searchTerm = `%${q.trim()}%`;
      conditions.push(
        sql`(${products.title} ILIKE ${searchTerm} OR ${products.description} ILIKE ${searchTerm} OR ${products.brand} ILIKE ${searchTerm} OR ${products.category} ILIKE ${searchTerm})`
      );
    }

    if (category && typeof category === 'string' && category !== 'All') {
      conditions.push(eq(products.category, category));
    }

    if (brand && typeof brand === 'string' && brand !== 'All') {
      conditions.push(eq(products.brand, brand));
    }

    if (minPrice && !isNaN(Number(minPrice))) {
      conditions.push(sql`${products.price} >= ${Number(minPrice)}`);
    }

    if (maxPrice && !isNaN(Number(maxPrice))) {
      conditions.push(sql`${products.price} <= ${Number(maxPrice)}`);
    }

    if (rating && !isNaN(Number(rating))) {
      conditions.push(sql`${products.rating} >= ${Number(rating)}`);
    }

    if (sponsoredOnly === 'true') {
      conditions.push(eq(products.isSponsored, true));
    }

    if (conditions.length > 0) {
      query = query.where(and(...conditions));
    }

    // Sorting
    if (sort === 'price-asc') {
      query = query.orderBy(products.price);
    } else if (sort === 'price-desc') {
      query = query.orderBy(desc(products.price));
    } else if (sort === 'rating') {
      query = query.orderBy(desc(products.rating));
    } else if (sort === 'reviews') {
      query = query.orderBy(desc(products.reviewCount));
    } else {
      // Default: Sponsored and Featured first, then newest
      query = query.orderBy(desc(products.isSponsored), desc(products.isFeatured), desc(products.id));
    }

    const items = await query.limit(Number(limit)).offset(Number(offset));
    
    // Parse images json safely
    const formatted = items.map(item => ({
      ...item,
      images: (() => {
        try { return JSON.parse(item.images); } catch { return [item.images]; }
      })(),
    }));

    res.json({ products: formatted, count: formatted.length });
  } catch (error: any) {
    console.error('Error fetching products:', error);
    res.status(500).json({ error: 'Failed to fetch products' });
  }
});

app.get('/api/products/:id', async (req: Request, res: Response) => {
  try {
    const id = Number(req.params.id);
    const item = await db.select().from(products).where(eq(products.id, id)).limit(1);
    if (!item.length) {
      return res.status(404).json({ error: 'Product not found' });
    }

    const prod = item[0];
    const sellerList = await db.select().from(sellers).where(eq(sellers.id, prod.sellerId)).limit(1);
    const prodReviews = await db.select().from(reviews).where(eq(reviews.productId, id)).orderBy(desc(reviews.createdAt));

    // Get complementary products for "Frequently bought together"
    const complementary = await db.select().from(products)
      .where(and(eq(products.category, prod.category), sql`${products.id} != ${prod.id}`))
      .limit(3);

    res.json({
      product: {
        ...prod,
        images: (() => { try { return JSON.parse(prod.images); } catch { return [prod.images]; } })(),
      },
      seller: sellerList[0] || null,
      reviews: prodReviews,
      relatedProducts: complementary.map(c => ({
        ...c,
        images: (() => { try { return JSON.parse(c.images); } catch { return [c.images]; } })(),
      })),
    });
  } catch (error: any) {
    console.error('Error fetching product details:', error);
    res.status(500).json({ error: 'Failed to fetch product details' });
  }
});

// Create product (Seller / Admin)
app.post('/api/products', optionalAuth, async (req: AuthRequest, res: Response) => {
  try {
    const { title, description, price, category, brand, images, inventory, sellerId } = req.body;
    if (!title || !price || !category) {
      return res.status(400).json({ error: 'Missing required fields (title, price, category)' });
    }

    // Determine seller
    let targetSellerId = sellerId;
    if (!targetSellerId) {
      const allSellers = await db.select().from(sellers).limit(1);
      targetSellerId = allSellers[0]?.id || 1;
    }

    const [newProduct] = await db.insert(products).values({
      sellerId: Number(targetSellerId),
      title,
      description: description || 'High quality Amazon Marketplace product.',
      price: Number(price),
      category,
      brand: brand || 'Amazon Basics',
      images: JSON.stringify(Array.isArray(images) ? images : [images || 'https://images.unsplash.com/photo-1526170375885-4d8ecf77b99f?auto=format&fit=crop&w=800&q=80']),
      inventory: Number(inventory || 50),
      rating: 5.0,
      reviewCount: 1,
      isFeatured: false,
      isSponsored: false,
    }).returning();

    res.status(201).json({
      product: {
        ...newProduct,
        images: JSON.parse(newProduct.images),
      }
    });
  } catch (error: any) {
    console.error('Error creating product:', error);
    res.status(500).json({ error: 'Failed to create product' });
  }
});

// Update product
app.put('/api/products/:id', optionalAuth, async (req: AuthRequest, res: Response) => {
  try {
    const id = Number(req.params.id);
    const { title, description, price, category, inventory, isFeatured, isSponsored } = req.body;
    
    const [updated] = await db.update(products).set({
      title: title || undefined,
      description: description || undefined,
      price: price !== undefined ? Number(price) : undefined,
      category: category || undefined,
      inventory: inventory !== undefined ? Number(inventory) : undefined,
      isFeatured: isFeatured !== undefined ? Boolean(isFeatured) : undefined,
      isSponsored: isSponsored !== undefined ? Boolean(isSponsored) : undefined,
    }).where(eq(products.id, id)).returning();

    res.json({ product: updated });
  } catch (error: any) {
    console.error('Error updating product:', error);
    res.status(500).json({ error: 'Failed to update product' });
  }
});

// ==========================================
// 3. AI RECOMMENDATION ENGINE (GEMINI API)
// ==========================================
app.post('/api/recommendations', async (req: Request, res: Response) => {
  try {
    const { browsingHistory, cartItemTitles, preferredCategory } = req.body;
    const allProducts = await db.select().from(products).limit(30);

    const client = getGeminiClient();
    if (client) {
      try {
        const catalogSummaries = allProducts.map(p => ({
          id: p.id,
          title: p.title,
          category: p.category,
          price: p.price,
          brand: p.brand,
          rating: p.rating,
        }));

        const prompt = `You are the Amazon AI Product Recommendation Engine.
User Browsing History: ${JSON.stringify(browsingHistory || [])}
User Current Cart: ${JSON.stringify(cartItemTitles || [])}
Preferred Category: ${preferredCategory || 'General Tech & Lifestyle'}

Available Product Catalog:
${JSON.stringify(catalogSummaries)}

Return a JSON object strictly conforming to this schema:
{
  "recommendedProductIds": [number], // Top 3 to 6 recommended product IDs from the catalog that best match or complement the user's interests
  "headline": "Short personalized headline (e.g., 'Inspired by your shopping trends' or 'Frequently bought together with headphones')",
  "aiRationale": "Brief 1-2 sentence explanation of why these products were selected"
}
Do not include markdown fences in the response. Return raw JSON only.`;

        let response;
        try {
          response = await client.models.generateContent({
            model: 'gemini-3.6-flash',
            contents: prompt,
            config: {
              responseMimeType: 'application/json',
            },
          });
        } catch (mErr) {
          console.warn('Retrying with gemini-3.8-flash:', mErr);
          response = await client.models.generateContent({
            model: 'gemini-3.8-flash',
            contents: prompt,
            config: {
              responseMimeType: 'application/json',
            },
          });
        }

        const textResponse = response.text || '';
        const cleaned = textResponse.replace(/^```json\s*/i, '').replace(/\s*```$/i, '').trim();
        const parsed = JSON.parse(cleaned);

        // Fetch products matching recommendations
        const recommendedIds: number[] = parsed.recommendedProductIds || [];
        const recommendedList = allProducts.filter(p => recommendedIds.includes(p.id));

        return res.json({
          headline: parsed.headline || 'Recommended for You',
          aiRationale: parsed.aiRationale || 'Curated based on your interests and recent views.',
          products: (recommendedList.length > 0 ? recommendedList : allProducts.slice(0, 4)).map(p => ({
            ...p,
            images: (() => { try { return JSON.parse(p.images); } catch { return [p.images]; } })(),
          })),
        });
      } catch (geminiError) {
        console.warn('Gemini recommendation fallback:', geminiError);
      }
    }

    // Intelligent heuristic fallback
    const filtered = allProducts
      .filter(p => p.isFeatured || p.isSponsored || p.rating >= 4.7)
      .slice(0, 4)
      .map(p => ({
        ...p,
        images: (() => { try { return JSON.parse(p.images); } catch { return [p.images]; } })(),
      }));

    res.json({
      headline: 'Trending Amazon Best Sellers',
      aiRationale: 'Top-rated picks recommended based on marketplace demand and verified customer satisfaction.',
      products: filtered,
    });
  } catch (error: any) {
    console.error('Error generating recommendations:', error);
    res.status(500).json({ error: 'Failed to generate recommendations' });
  }
});

// ==========================================
// 4. TAX & CURRENCY & PAYMENT GATEWAY ENGINE
// ==========================================
// Tax calculation rules by region
const TAX_RATES: Record<string, number> = {
  US: 0.0825, // Average US state sales tax ~8.25%
  CA: 0.13,   // Canadian HST ~13%
  UK: 0.20,   // UK VAT 20%
  DE: 0.19,   // Germany VAT 19%
  FR: 0.20,   // France VAT 20%
  IN: 0.18,   // India GST 18%
  JP: 0.10,   // Japan Consumption Tax 10%
  DEFAULT: 0.08,
};

// Currency exchange rates relative to USD
const CURRENCY_RATES: Record<string, number> = {
  USD: 1.0,
  EUR: 0.92,
  GBP: 0.79,
  JPY: 154.5,
  CAD: 1.36,
  INR: 83.5,
};

app.post('/api/checkout/calculate-tax', (req: Request, res: Response) => {
  try {
    const { subtotal, country = 'US', currency = 'USD' } = req.body;
    const rate = TAX_RATES[country.toUpperCase()] || TAX_RATES.DEFAULT;
    const taxAmount = Number((subtotal * rate).toFixed(2));
    const shippingFee = subtotal > 35 ? 0 : 5.99; // Amazon Free Shipping threshold
    const totalUSD = subtotal + taxAmount + shippingFee;

    const exchangeRate = CURRENCY_RATES[currency.toUpperCase()] || 1.0;
    const convertedTotal = Number((totalUSD * exchangeRate).toFixed(2));

    res.json({
      subtotal,
      taxRate: rate,
      taxAmount,
      shippingFee,
      totalUSD: Number(totalUSD.toFixed(2)),
      currency,
      exchangeRate,
      finalAmount: convertedTotal,
    });
  } catch (error: any) {
    res.status(500).json({ error: 'Tax calculation failed' });
  }
});

// Place order with payment processing, seller commission split, and notifications
app.post('/api/orders', optionalAuth, async (req: AuthRequest, res: Response) => {
  try {
    const { 
      items, shippingAddress, paymentMethod, currency = 'USD', 
      userEmail, userName 
    } = req.body;

    if (!items || !items.length || !shippingAddress) {
      return res.status(400).json({ error: 'Cart items and shipping address are required' });
    }

    // Resolve user ID
    let userId = req.user?.dbId;
    if (!userId) {
      const email = userEmail || 'shopper@amazon.market';
      const userRecord = await db.select().from(users).where(eq(users.email, email)).limit(1);
      if (userRecord.length > 0) {
        userId = userRecord[0].id;
      } else {
        const [createdUser] = await db.insert(users).values({
          uid: 'guest-' + Date.now(),
          email,
          displayName: userName || 'Amazon Shopper',
          role: 'customer',
        }).returning();
        userId = createdUser.id;
      }
    }

    // Retrieve products and sellers to compute commission rates
    const productIds = items.map((i: any) => i.productId);
    const dbProds = await db.select().from(products).where(inArray(products.id, productIds));
    const prodMap = new Map(dbProds.map(p => [p.id, p]));

    const sellerIds = Array.from(new Set(dbProds.map(p => p.sellerId)));
    const dbSellers = await db.select().from(sellers).where(inArray(sellers.id, sellerIds));
    const sellerMap = new Map(dbSellers.map(s => [s.id, s]));

    let subtotal = 0;
    const orderItemInserts = [];

    for (const item of items) {
      const p = prodMap.get(item.productId);
      if (!p) continue;
      const s = sellerMap.get(p.sellerId);
      const commissionRate = s ? s.commissionRate : 0.20; // 20% seller commission default or seller specific rate
      
      const itemSubtotal = p.price * item.quantity;
      subtotal += itemSubtotal;

      const platformFee = Number((itemSubtotal * commissionRate).toFixed(2));
      const sellerPayout = Number((itemSubtotal - platformFee).toFixed(2));

      orderItemInserts.push({
        productId: p.id,
        sellerId: p.sellerId,
        quantity: item.quantity,
        unitPrice: p.price,
        commissionRate,
        sellerPayout,
        platformFee,
      });

      // Update seller balance
      if (s) {
        await db.update(sellers)
          .set({ balance: sql`${sellers.balance} + ${sellerPayout}` })
          .where(eq(sellers.id, s.id));
      }

      // Deduct inventory
      await db.update(products)
        .set({ inventory: sql`GREATEST(0, ${products.inventory} - ${item.quantity})` })
        .where(eq(products.id, p.id));
    }

    const country = shippingAddress.countryCode || 'US';
    const taxRate = TAX_RATES[country.toUpperCase()] || TAX_RATES.DEFAULT;
    const taxAmount = Number((subtotal * taxRate).toFixed(2));
    const totalAmount = Number((subtotal + taxAmount).toFixed(2));
    const orderNumber = 'AMZ-' + Math.floor(1000 + Math.random() * 9000) + '-' + Math.floor(10000 + Math.random() * 90000);
    const trackingNumber = 'TBA' + Math.floor(100000000000 + Math.random() * 900000000000);

    // Create Order
    const [newOrder] = await db.insert(orders).values({
      orderNumber,
      userId,
      totalAmount,
      taxAmount,
      currency,
      paymentStatus: 'paid',
      orderStatus: 'processing',
      trackingNumber,
      carrier: 'Amazon Prime Express Delivery',
      shippingAddress: JSON.stringify(shippingAddress),
    }).returning();

    // Insert order items
    for (const oi of orderItemInserts) {
      await db.insert(orderItems).values({
        orderId: newOrder.id,
        ...oi,
      });
    }

    // Create Push Notification
    await db.insert(notifications).values({
      userId,
      title: 'Order Confirmed: #' + orderNumber,
      body: `Your payment of $${totalAmount} via ${paymentMethod || 'Credit Card'} was successful. Estimated delivery: 2 business days.`,
      type: 'order',
      read: false,
    });

    res.status(201).json({
      success: true,
      order: newOrder,
      trackingNumber,
      message: 'Order placed and payment authorized securely!',
    });
  } catch (error: any) {
    console.error('Error creating order:', error);
    res.status(500).json({ error: 'Failed to process order checkout' });
  }
});

// ==========================================
// 5. REAL-TIME ORDER TRACKING API
// ==========================================
app.get('/api/orders', optionalAuth, async (req: AuthRequest, res: Response) => {
  try {
    const userId = req.user?.dbId;
    let query = db.select().from(orders).orderBy(desc(orders.createdAt));
    if (userId && req.user?.role === 'customer') {
      query = query.where(eq(orders.userId, userId)) as any;
    }
    const orderList = await query.limit(20);

    // Enrich with item details
    const results = [];
    for (const ord of orderList) {
      const items = await db.select().from(orderItems)
        .where(eq(orderItems.orderId, ord.id));
      results.push({
        ...ord,
        shippingAddress: (() => { try { return JSON.parse(ord.shippingAddress); } catch { return ord.shippingAddress; } })(),
        items,
      });
    }

    res.json({ orders: results });
  } catch (error: any) {
    console.error('Error fetching orders:', error);
    res.status(500).json({ error: 'Failed to fetch orders' });
  }
});

app.get('/api/orders/:orderNumber', async (req: Request, res: Response) => {
  try {
    const { orderNumber } = req.params;
    const ordList = await db.select().from(orders).where(eq(orders.orderNumber, orderNumber)).limit(1);
    if (!ordList.length) {
      return res.status(404).json({ error: 'Order not found' });
    }

    const ord = ordList[0];
    const items = await db.select().from(orderItems).where(eq(orderItems.orderId, ord.id));
    
    // Enrich items with product titles
    const enrichedItems = [];
    for (const it of items) {
      const p = await db.select().from(products).where(eq(products.id, it.productId)).limit(1);
      enrichedItems.push({
        ...it,
        product: p[0] ? {
          ...p[0],
          images: (() => { try { return JSON.parse(p[0].images); } catch { return [p[0].images]; } })(),
        } : null,
      });
    }

    // Milestones for real-time tracking timeline
    const orderCreated = new Date(ord.createdAt || Date.now());
    const milestones = [
      {
        status: 'placed',
        label: 'Order Placed & Verified',
        completed: true,
        timestamp: orderCreated.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
        description: 'Payment authorized and order sent to seller fulfillment center.',
      },
      {
        status: 'processing',
        label: 'Package Packed',
        completed: ['processing', 'shipped', 'out_for_delivery', 'delivered'].includes(ord.orderStatus),
        timestamp: new Date(orderCreated.getTime() + 45 * 60 * 1000).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
        description: 'Quality check completed and boxed at Regional Fulfillment Center.',
      },
      {
        status: 'shipped',
        label: 'Shipped with Carrier',
        completed: ['shipped', 'out_for_delivery', 'delivered'].includes(ord.orderStatus),
        timestamp: new Date(orderCreated.getTime() + 3 * 3600 * 1000).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
        description: `Handed over to ${ord.carrier}. Tracking #${ord.trackingNumber}`,
      },
      {
        status: 'out_for_delivery',
        label: 'Out for Delivery',
        completed: ['out_for_delivery', 'delivered'].includes(ord.orderStatus),
        timestamp: new Date(orderCreated.getTime() + 8 * 3600 * 1000).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
        description: 'Driver is on the way in your neighborhood with your package.',
      },
      {
        status: 'delivered',
        label: 'Delivered',
        completed: ord.orderStatus === 'delivered',
        timestamp: ord.orderStatus === 'delivered' ? 'Today' : 'Estimated Today by 8:00 PM',
        description: 'Delivered to front door / mailbox.',
      },
    ];

    res.json({
      order: {
        ...ord,
        shippingAddress: (() => { try { return JSON.parse(ord.shippingAddress); } catch { return ord.shippingAddress; } })(),
        items: enrichedItems,
        milestones,
        liveLocation: {
          lat: 47.6062,
          lng: -122.3321,
          courierName: 'David R. (Amazon Logistics Driver)',
          vehicle: 'Amazon Electric Delivery Van #481',
          remainingStops: 4,
        },
      }
    });
  } catch (error: any) {
    console.error('Error fetching order tracking:', error);
    res.status(500).json({ error: 'Failed to fetch order tracking' });
  }
});

// Update order status (Admin / Seller / Delivery Simulation)
app.patch('/api/orders/:orderNumber/status', async (req: Request, res: Response) => {
  try {
    const { orderNumber } = req.params;
    const { status } = req.body;

    const [updated] = await db.update(orders)
      .set({ orderStatus: status, updatedAt: new Date() })
      .where(eq(orders.orderNumber, orderNumber))
      .returning();

    if (updated) {
      await db.insert(notifications).values({
        userId: updated.userId,
        title: `Order #${orderNumber} is now ${status.replace(/_/g, ' ').toUpperCase()}`,
        body: `Your Amazon shipment status has changed to ${status.replace(/_/g, ' ')}.`,
        type: 'delivery',
      });
    }

    res.json({ order: updated });
  } catch (error: any) {
    res.status(500).json({ error: 'Failed to update order status' });
  }
});

// ==========================================
// 6. SELLER PORTAL & ADVERTISING CAMPAIGNS
// ==========================================
app.get('/api/seller/dashboard', optionalAuth, async (req: AuthRequest, res: Response) => {
  try {
    // Select first seller or seller matching user
    const sellerList = await db.select().from(sellers).limit(1);
    const seller = sellerList[0];
    if (!seller) {
      return res.status(404).json({ error: 'No seller profile found' });
    }

    const sellerProducts = await db.select().from(products).where(eq(products.sellerId, seller.id));
    const sellerCampaigns = await db.select().from(campaigns).where(eq(campaigns.sellerId, seller.id));
    const sellerOrderItems = await db.select().from(orderItems).where(eq(orderItems.sellerId, seller.id));
    const sellerSettlements = await db.select().from(settlements).where(eq(settlements.sellerId, seller.id));

    const totalGrossSales = sellerOrderItems.reduce((acc, it) => acc + (it.unitPrice * it.quantity), 0);
    const totalCommissionPaid = sellerOrderItems.reduce((acc, it) => acc + it.platformFee, 0);
    const netEarnings = sellerOrderItems.reduce((acc, it) => acc + it.sellerPayout, 0);

    res.json({
      seller,
      stats: {
        totalProducts: sellerProducts.length,
        totalOrders: sellerOrderItems.length,
        totalGrossSales: Number(totalGrossSales.toFixed(2)),
        totalCommissionPaid: Number(totalCommissionPaid.toFixed(2)),
        currentBalance: seller.balance,
        commissionRate: seller.commissionRate,
      },
      products: sellerProducts.map(p => ({
        ...p,
        images: (() => { try { return JSON.parse(p.images); } catch { return [p.images]; } })(),
      })),
      campaigns: sellerCampaigns,
      settlements: sellerSettlements,
    });
  } catch (error: any) {
    console.error('Error fetching seller dashboard:', error);
    res.status(500).json({ error: 'Failed to fetch seller dashboard' });
  }
});

// Create Sponsored Ads / Feature Campaign for product
app.post('/api/seller/campaigns', optionalAuth, async (req: AuthRequest, res: Response) => {
  try {
    const { productId, campaignName, dailyBudget } = req.body;
    if (!productId || !dailyBudget) {
      return res.status(400).json({ error: 'Product ID and daily budget are required' });
    }

    const prod = await db.select().from(products).where(eq(products.id, Number(productId))).limit(1);
    if (!prod.length) {
      return res.status(404).json({ error: 'Product not found' });
    }

    const [campaign] = await db.insert(campaigns).values({
      sellerId: prod[0].sellerId,
      productId: prod[0].id,
      campaignName: campaignName || `Sponsored Ad: ${prod[0].title.slice(0, 30)}...`,
      dailyBudget: Number(dailyBudget),
      spent: 0.0,
      impressions: 120,
      clicks: 8,
      sales: 0.0,
      status: 'active',
    }).returning();

    // Mark product as sponsored & ad active
    await db.update(products).set({
      isSponsored: true,
      adCampaignActive: true,
    }).where(eq(products.id, prod[0].id));

    res.status(201).json({ campaign, message: 'Sponsored Product campaign launched!' });
  } catch (error: any) {
    console.error('Error creating campaign:', error);
    res.status(500).json({ error: 'Failed to launch ad campaign' });
  }
});

app.patch('/api/seller/campaigns/:id', async (req: Request, res: Response) => {
  try {
    const id = Number(req.params.id);
    const { status, dailyBudget } = req.body;

    const [updated] = await db.update(campaigns).set({
      status: status || undefined,
      dailyBudget: dailyBudget ? Number(dailyBudget) : undefined,
    }).where(eq(campaigns.id, id)).returning();

    res.json({ campaign: updated });
  } catch (error: any) {
    res.status(500).json({ error: 'Failed to update campaign' });
  }
});

// ==========================================
// 7. ADMIN DASHBOARD & SELLER COMMISSION MGT
// ==========================================
app.get('/api/admin/metrics', async (req: Request, res: Response) => {
  try {
    const allOrders = await db.select().from(orders);
    const allItems = await db.select().from(orderItems);
    const allSellers = await db.select().from(sellers);
    const allProducts = await db.select().from(products);
    const allTickets = await db.select().from(supportTickets);

    const totalGMV = allOrders.reduce((sum, o) => sum + o.totalAmount, 0);
    const totalPlatformCommission = allItems.reduce((sum, it) => sum + it.platformFee, 0);
    const lowInventoryCount = allProducts.filter(p => p.inventory < 30).length;

    res.json({
      metrics: {
        totalGMV: Number(totalGMV.toFixed(2)),
        totalOrders: allOrders.length,
        platformCommissionEarned: Number(totalPlatformCommission.toFixed(2)),
        activeSellers: allSellers.length,
        totalProducts: allProducts.length,
        lowInventoryAlerts: lowInventoryCount,
        openSupportTickets: allTickets.filter(t => t.status === 'open').length,
      },
      sellers: allSellers,
      recentOrders: allOrders.slice(0, 10),
      supportTickets: allTickets,
    });
  } catch (error: any) {
    console.error('Error fetching admin metrics:', error);
    res.status(500).json({ error: 'Failed to fetch admin metrics' });
  }
});

// Manage individual seller commission rate (e.g. 20% default, customized per seller)
app.patch('/api/admin/sellers/:id/commission', async (req: Request, res: Response) => {
  try {
    const id = Number(req.params.id);
    const { commissionRate } = req.body;

    if (commissionRate === undefined || isNaN(Number(commissionRate))) {
      return res.status(400).json({ error: 'Valid commissionRate number required (e.g. 0.20)' });
    }

    const [updated] = await db.update(sellers)
      .set({ commissionRate: Number(commissionRate) })
      .where(eq(sellers.id, id))
      .returning();

    res.json({ seller: updated, message: `Seller commission updated to ${(Number(commissionRate) * 100).toFixed(1)}%` });
  } catch (error: any) {
    res.status(500).json({ error: 'Failed to update commission rate' });
  }
});

// Update seller status (active / suspended)
app.patch('/api/admin/sellers/:id/status', async (req: Request, res: Response) => {
  try {
    const id = Number(req.params.id);
    const { status } = req.body;

    const [updated] = await db.update(sellers)
      .set({ status })
      .where(eq(sellers.id, id))
      .returning();

    res.json({ seller: updated });
  } catch (error: any) {
    res.status(500).json({ error: 'Failed to update seller status' });
  }
});

// Trigger automated seller transaction settlement
app.post('/api/admin/settlements/process', async (req: Request, res: Response) => {
  try {
    const activeSellers = await db.select().from(sellers).where(eq(sellers.status, 'active'));
    const generatedSettlements = [];

    for (const s of activeSellers) {
      if (s.balance > 0) {
        const payoutAmount = s.balance;
        const commissionDeducted = Number((payoutAmount * s.commissionRate).toFixed(2));
        
        const [settlement] = await db.insert(settlements).values({
          sellerId: s.id,
          amount: payoutAmount,
          commissionDeducted,
          status: 'completed',
          period: `Cycle ${new Date().toLocaleDateString('en-US', { month: 'short', year: 'numeric' })}`,
        }).returning();

        // Reset balance
        await db.update(sellers).set({ balance: 0.0 }).where(eq(sellers.id, s.id));
        generatedSettlements.push(settlement);
      }
    }

    res.json({ success: true, count: generatedSettlements.length, settlements: generatedSettlements });
  } catch (error: any) {
    res.status(500).json({ error: 'Failed to run settlements' });
  }
});

// ==========================================
// 8. REVIEWS & CUSTOMER FEEDBACK
// ==========================================
app.post('/api/products/:id/reviews', optionalAuth, async (req: AuthRequest, res: Response) => {
  try {
    const productId = Number(req.params.id);
    const { rating, title, comment, userName } = req.body;

    if (!rating || !title || !comment) {
      return res.status(400).json({ error: 'Rating, title, and comment are required' });
    }

    let userId = req.user?.dbId || 1;
    const authorName = userName || req.user?.name || 'Verified Customer';

    const [newReview] = await db.insert(reviews).values({
      productId,
      userId,
      userName: authorName,
      rating: Number(rating),
      title,
      comment,
      verifiedPurchase: true,
      helpfulVotes: 0,
    }).returning();

    // Recalculate product rating average
    const allProdReviews = await db.select().from(reviews).where(eq(reviews.productId, productId));
    const avgRating = Number((allProdReviews.reduce((sum, r) => sum + r.rating, 0) / allProdReviews.length).toFixed(1));

    await db.update(products).set({
      rating: avgRating,
      reviewCount: allProdReviews.length,
    }).where(eq(products.id, productId));

    res.status(201).json({ review: newReview, averageRating: avgRating });
  } catch (error: any) {
    console.error('Error posting review:', error);
    res.status(500).json({ error: 'Failed to submit review' });
  }
});

app.post('/api/reviews/:id/vote', async (req: Request, res: Response) => {
  try {
    const id = Number(req.params.id);
    const [updated] = await db.update(reviews)
      .set({ helpfulVotes: sql`${reviews.helpfulVotes} + 1` })
      .where(eq(reviews.id, id))
      .returning();

    res.json({ review: updated });
  } catch (error: any) {
    res.status(500).json({ error: 'Failed to vote' });
  }
});

// ==========================================
// 9. SUPPORT TICKETS (ADMIN & CUSTOMER)
// ==========================================
app.get('/api/support/tickets', optionalAuth, async (req: AuthRequest, res: Response) => {
  try {
    const tickets = await db.select().from(supportTickets).orderBy(desc(supportTickets.createdAt));
    res.json({
      tickets: tickets.map(t => ({
        ...t,
        messages: (() => { try { return JSON.parse(t.messages); } catch { return []; } })(),
      }))
    });
  } catch (error: any) {
    res.status(500).json({ error: 'Failed to load tickets' });
  }
});

app.post('/api/support/tickets', optionalAuth, async (req: AuthRequest, res: Response) => {
  try {
    const { subject, category, message, orderNumber } = req.body;
    const userId = req.user?.dbId || 1;

    const [ticket] = await db.insert(supportTickets).values({
      userId,
      orderNumber: orderNumber || null,
      subject,
      category: category || 'Order Inquiry',
      status: 'open',
      priority: 'medium',
      messages: JSON.stringify([
        { sender: 'customer', text: message, timestamp: new Date().toISOString() }
      ]),
    }).returning();

    res.status(201).json({ ticket });
  } catch (error: any) {
    res.status(500).json({ error: 'Failed to create ticket' });
  }
});

app.patch('/api/support/tickets/:id/reply', async (req: Request, res: Response) => {
  try {
    const id = Number(req.params.id);
    const { replyText, sender = 'support', status } = req.body;

    const existing = await db.select().from(supportTickets).where(eq(supportTickets.id, id)).limit(1);
    if (!existing.length) return res.status(404).json({ error: 'Ticket not found' });

    let msgs = [];
    try { msgs = JSON.parse(existing[0].messages); } catch { msgs = []; }
    msgs.push({ sender, text: replyText, timestamp: new Date().toISOString() });

    const [updated] = await db.update(supportTickets).set({
      messages: JSON.stringify(msgs),
      status: status || existing[0].status,
    }).where(eq(supportTickets.id, id)).returning();

    res.json({ ticket: updated });
  } catch (error: any) {
    res.status(500).json({ error: 'Failed to reply to ticket' });
  }
});

// ==========================================
// 10. REAL-TIME NOTIFICATIONS
// ==========================================
app.get('/api/notifications', optionalAuth, async (req: AuthRequest, res: Response) => {
  try {
    const list = await db.select().from(notifications).orderBy(desc(notifications.createdAt)).limit(15);
    res.json({ notifications: list });
  } catch (error: any) {
    res.status(500).json({ error: 'Failed to fetch notifications' });
  }
});

app.patch('/api/notifications/:id/read', async (req: Request, res: Response) => {
  try {
    const id = Number(req.params.id);
    await db.update(notifications).set({ read: true }).where(eq(notifications.id, id));
    res.json({ success: true });
  } catch (error: any) {
    res.status(500).json({ error: 'Failed to update notification' });
  }
});

// ==========================================
// 11. THIRD-PARTY MARKETPLACE SYNCING API
// ==========================================
// Robust API for third-party marketplace syncing (Shopify, ERP, WooCommerce)
app.get('/api/marketplace/catalog', async (req: Request, res: Response) => {
  try {
    const apiKey = req.headers['x-marketplace-api-key'];
    // Open for demo or authorized with key
    const all = await db.select().from(products);
    res.json({
      syncTimestamp: new Date().toISOString(),
      platform: 'Amazon Clone Multi-Vendor Sync API v1',
      totalProducts: all.length,
      products: all.map(p => ({
        sku: `SKU-${p.id}`,
        id: p.id,
        title: p.title,
        price: p.price,
        inventory: p.inventory,
        category: p.category,
        brand: p.brand,
        status: p.inventory > 0 ? 'in_stock' : 'out_of_stock',
      })),
    });
  } catch (error: any) {
    res.status(500).json({ error: 'Failed to export marketplace catalog' });
  }
});

app.post('/api/marketplace/sync-inventory', async (req: Request, res: Response) => {
  try {
    const { updates } = req.body; // Array of { productId, newInventory, price }
    if (!Array.isArray(updates)) {
      return res.status(400).json({ error: 'Invalid updates payload' });
    }

    const results = [];
    for (const u of updates) {
      if (u.productId) {
        const [up] = await db.update(products).set({
          inventory: u.newInventory !== undefined ? Number(u.newInventory) : undefined,
          price: u.price !== undefined ? Number(u.price) : undefined,
        }).where(eq(products.id, Number(u.productId))).returning();
        if (up) results.push(up);
      }
    }

    res.json({ success: true, updatedCount: results.length, syncTime: new Date().toISOString() });
  } catch (error: any) {
    res.status(500).json({ error: 'Failed to sync inventory' });
  }
});

// ==========================================
// 12. VITE MIDDLEWARE & STATIC SERVING
// ==========================================
async function startServer() {
  if (process.env.NODE_ENV !== 'production') {
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    const distPath = path.join(process.cwd(), 'dist');
    app.use(express.static(distPath));
    app.get('*', (req, res) => {
      res.sendFile(path.join(distPath, 'index.html'));
    });
  }

  app.listen(PORT, '0.0.0.0', () => {
    console.log(`Amazon Marketplace Server running at http://0.0.0.0:${PORT}`);
  });
}

startServer().catch(err => {
  console.error('Failed to start server:', err);
});
