import { db } from './index.ts';
import { users, sellers, products, campaigns, reviews, orders, orderItems, notifications } from './schema.ts';
import { count } from 'drizzle-orm';

export async function seedDatabaseIfEmpty() {
  try {
    const productCountResult = await db.select({ count: count() }).from(products);
    const existingCount = Number(productCountResult[0]?.count || 0);
    if (existingCount > 0) {
      console.log(`Database already contains ${existingCount} products.`);
      return;
    }

    console.log('Seeding initial Amazon Marketplace catalog, sellers, and demo users...');

    // 1. Seed demo users
    const [adminUser] = await db.insert(users).values({
      uid: 'demo-admin-uid',
      email: 'admin@amazon.market',
      displayName: 'Amazon Admin Ops',
      role: 'admin',
      avatarUrl: 'https://images.unsplash.com/photo-1534528741775-53994a69daeb?auto=format&fit=crop&w=200&q=80',
    }).returning();

    const [sellerUser1] = await db.insert(users).values({
      uid: 'demo-seller-1-uid',
      email: 'anker.store@marketplace.com',
      displayName: 'Anker Official',
      role: 'seller',
      avatarUrl: 'https://images.unsplash.com/photo-1507003211169-0a1dd7228f2d?auto=format&fit=crop&w=200&q=80',
    }).returning();

    const [sellerUser2] = await db.insert(users).values({
      uid: 'demo-seller-2-uid',
      email: 'sony.audio@marketplace.com',
      displayName: 'Sony Electronics',
      role: 'seller',
      avatarUrl: 'https://images.unsplash.com/photo-1500648767791-00dcc994a43e?auto=format&fit=crop&w=200&q=80',
    }).returning();

    const [sellerUser3] = await db.insert(users).values({
      uid: 'demo-seller-3-uid',
      email: 'kindle.press@marketplace.com',
      displayName: 'Omni Books & Media',
      role: 'seller',
      avatarUrl: 'https://images.unsplash.com/photo-1494790108377-be9c29b29330?auto=format&fit=crop&w=200&q=80',
    }).returning();

    const [customerUser] = await db.insert(users).values({
      uid: 'demo-customer-uid',
      email: 'alex.shopper@gmail.com',
      displayName: 'Alex Johnson',
      role: 'customer',
      avatarUrl: 'https://images.unsplash.com/photo-1535713875002-d1d0cf377fde?auto=format&fit=crop&w=200&q=80',
    }).returning();

    // 2. Seed Sellers
    const [seller1] = await db.insert(sellers).values({
      userId: sellerUser1.id,
      storeName: 'Anker Innovations Direct',
      description: 'Global leader in mobile charging and audio accessories.',
      commissionRate: 0.18, // 18% special agreed rate
      rating: 4.9,
      status: 'active',
      balance: 14850.50,
    }).returning();

    const [seller2] = await db.insert(sellers).values({
      userId: sellerUser2.id,
      storeName: 'Sony Audio & Visuals',
      description: 'Premium noise-canceling headphones, cameras, and audio equipment.',
      commissionRate: 0.20, // 20% default rate
      rating: 4.8,
      status: 'active',
      balance: 38400.00,
    }).returning();

    const [seller3] = await db.insert(sellers).values({
      userId: sellerUser3.id,
      storeName: 'PrimeTech & Lifestyle',
      description: 'Smart home hardware, ergonomic gadgets, and premium desk accessories.',
      commissionRate: 0.22, // 22% rate
      rating: 4.7,
      status: 'active',
      balance: 9200.75,
    }).returning();

    // 3. Seed Products
    const productCatalog = [
      {
        sellerId: seller2.id,
        title: 'Sony WH-1000XM5 Wireless Noise-Canceling Headphones',
        description: 'Industry-leading noise cancellation optimized to you; magnificent sound engineered to perfection with the integrated V1 processor. Up to 30-hour battery life with quick charging.',
        price: 398.00,
        category: 'Electronics',
        brand: 'Sony',
        images: JSON.stringify([
          'https://images.unsplash.com/photo-1505740420928-5e560c06d30e?auto=format&fit=crop&w=800&q=80',
          'https://images.unsplash.com/photo-1484704849700-f032a568e944?auto=format&fit=crop&w=800&q=80',
        ]),
        inventory: 142,
        rating: 4.8,
        reviewCount: 3820,
        isFeatured: true,
        isSponsored: true,
        adCampaignActive: true,
      },
      {
        sellerId: seller1.id,
        title: 'Anker 737 Power Bank (PowerCore 24K), 140W Portable Charger',
        description: 'Ultra-powerful two-way fast charging with 24,000mAh capacity. Smart digital display shows output and input wattage and estimated time for charging.',
        price: 149.99,
        category: 'Electronics',
        brand: 'Anker',
        images: JSON.stringify([
          'https://images.unsplash.com/photo-1609592424109-dd9892f1b177?auto=format&fit=crop&w=800&q=80',
        ]),
        inventory: 85,
        rating: 4.9,
        reviewCount: 2150,
        isFeatured: true,
        isSponsored: true,
        adCampaignActive: true,
      },
      {
        sellerId: seller3.id,
        title: 'Apple MacBook Pro 16" M3 Max (36GB RAM, 1TB SSD)',
        description: 'Supercharged by M3 Max chip with 14-core CPU and 30-core GPU. Liquid Retina XDR display with ProMotion technology up to 120Hz refresh rate.',
        price: 2499.00,
        category: 'Computers',
        brand: 'Apple',
        images: JSON.stringify([
          'https://images.unsplash.com/photo-1517336714731-489689fd1ca8?auto=format&fit=crop&w=800&q=80',
        ]),
        inventory: 24,
        rating: 4.9,
        reviewCount: 940,
        isFeatured: true,
        isSponsored: false,
        adCampaignActive: false,
      },
      {
        sellerId: seller3.id,
        title: 'Ergonomic Standing Desk with Memory Presets (55" x 28")',
        description: 'Electric dual motor height adjustable desk with solid walnut finish, cable management tray, and anti-collision sensor technology.',
        price: 459.00,
        category: 'Home & Office',
        brand: 'FlexiDesk',
        images: JSON.stringify([
          'https://images.unsplash.com/photo-1595515106969-1ce29566ff1c?auto=format&fit=crop&w=800&q=80',
        ]),
        inventory: 40,
        rating: 4.7,
        reviewCount: 812,
        isFeatured: false,
        isSponsored: false,
        adCampaignActive: false,
      },
      {
        sellerId: seller1.id,
        title: 'Anker Soundcore Space One Active Noise Cancelling Headphones',
        description: 'Adaptive active noise cancelling reduces ambient noise by up to 98%. 40mm customized dynamic drivers support LDAC for Hi-Res Wireless Audio.',
        price: 99.99,
        category: 'Electronics',
        brand: 'Anker',
        images: JSON.stringify([
          'https://images.unsplash.com/photo-1546435770-a3e426bf472b?auto=format&fit=crop&w=800&q=80',
        ]),
        inventory: 210,
        rating: 4.6,
        reviewCount: 1420,
        isFeatured: false,
        isSponsored: true,
        adCampaignActive: true,
      },
      {
        sellerId: seller3.id,
        title: 'Logitech MX Master 3S Wireless Performance Mouse',
        description: 'Quiet clicks and 8K DPI any-surface tracking. MagSpeed electromagnetic scrolling delivers 1,000 lines per second with pixel-grade precision.',
        price: 99.99,
        category: 'Computers',
        brand: 'Logitech',
        images: JSON.stringify([
          'https://images.unsplash.com/photo-1615663245857-ac93bb7c39e7?auto=format&fit=crop&w=800&q=80',
        ]),
        inventory: 90,
        rating: 4.8,
        reviewCount: 4620,
        isFeatured: true,
        isSponsored: false,
        adCampaignActive: false,
      },
      {
        sellerId: seller2.id,
        title: 'Sony Alpha 7 IV Full-frame Mirrorless Interchangeable Lens Camera',
        description: '33MP full-frame Exmor R back-illuminated CMOS sensor. 8x more powerful BIONZ XR image processing engine. 4K 60p 10-bit 4:2:2 movie recording.',
        price: 2298.00,
        category: 'Cameras',
        brand: 'Sony',
        images: JSON.stringify([
          'https://images.unsplash.com/photo-1516035069371-29a1b244cc32?auto=format&fit=crop&w=800&q=80',
        ]),
        inventory: 18,
        rating: 4.9,
        reviewCount: 680,
        isFeatured: true,
        isSponsored: false,
        adCampaignActive: false,
      },
      {
        sellerId: seller3.id,
        title: 'Mechanical Gaming Keyboard RGB Backlit with Hot-Swappable Switches',
        description: 'Compact 75% layout, gasket mounted design for cushioned keystroke feel, double-shot PBT keycaps, Bluetooth 5.1, 2.4Ghz, and USB-C connectivity.',
        price: 119.50,
        category: 'Computers',
        brand: 'Keymaster',
        images: JSON.stringify([
          'https://images.unsplash.com/photo-1587829741301-dc798b83add3?auto=format&fit=crop&w=800&q=80',
        ]),
        inventory: 65,
        rating: 4.7,
        reviewCount: 520,
        isFeatured: false,
        isSponsored: false,
        adCampaignActive: false,
      },
      {
        sellerId: seller1.id,
        title: 'Smart Coffee Maker with Precision Temperature & App Control',
        description: 'Brew barista-quality pour-over and drip coffee with custom pre-infusion, scheduling, voice control with Alexa, and keep-warm thermal carafe.',
        price: 189.00,
        category: 'Home & Kitchen',
        brand: 'AromaCraft',
        images: JSON.stringify([
          'https://images.unsplash.com/photo-1517668808822-9ebb02f2a0e6?auto=format&fit=crop&w=800&q=80',
        ]),
        inventory: 45,
        rating: 4.5,
        reviewCount: 310,
        isFeatured: false,
        isSponsored: false,
        adCampaignActive: false,
      },
      {
        sellerId: seller3.id,
        title: 'Kindle Paperwhite (16 GB) – Now with 6.8" display and adjustable warm light',
        description: 'Purpose-built for reading with a flush-front design and 300 ppi glare-free display that reads like real paper even in bright sunlight. Waterproof and 10 weeks battery.',
        price: 149.99,
        category: 'Books & Readers',
        brand: 'Amazon',
        images: JSON.stringify([
          'https://images.unsplash.com/photo-1544716278-ca5e3f4abd8c?auto=format&fit=crop&w=800&q=80',
        ]),
        inventory: 300,
        rating: 4.9,
        reviewCount: 12400,
        isFeatured: true,
        isSponsored: false,
        adCampaignActive: false,
      }
    ];

    const insertedProducts = await db.insert(products).values(productCatalog).returning();

    // 4. Seed Campaigns for sponsored products
    await db.insert(campaigns).values([
      {
        sellerId: seller2.id,
        productId: insertedProducts[0].id, // Sony XM5
        campaignName: 'Q3 Premium Audio Boost',
        dailyBudget: 50.00,
        spent: 342.10,
        impressions: 48900,
        clicks: 1420,
        sales: 5970.00,
        status: 'active',
      },
      {
        sellerId: seller1.id,
        productId: insertedProducts[1].id, // Anker 737
        campaignName: 'Back to Tech Charger Sale',
        dailyBudget: 35.00,
        spent: 198.50,
        impressions: 32000,
        clicks: 980,
        sales: 2999.80,
        status: 'active',
      },
    ]);

    // 5. Seed Customer Reviews
    await db.insert(reviews).values([
      {
        productId: insertedProducts[0].id,
        userId: customerUser.id,
        userName: 'Alex Johnson',
        rating: 5,
        title: 'The best ANC headphones on the market, bar none',
        comment: 'I travel frequently for business and these completely silence airplane engine roar. The microphone quality on conference calls is crystal clear as well. Worth every penny!',
        verifiedPurchase: true,
        helpfulVotes: 48,
      },
      {
        productId: insertedProducts[0].id,
        userId: sellerUser1.id,
        userName: 'Elena Rostova',
        rating: 4,
        title: 'Superb sound quality and comfort',
        comment: 'Lighter than XM4 and very comfortable over long sessions. Battery life lasts me almost the whole week without charging.',
        verifiedPurchase: true,
        helpfulVotes: 19,
      },
      {
        productId: insertedProducts[1].id,
        userId: customerUser.id,
        userName: 'David Miller',
        rating: 5,
        title: 'Charges my laptop and phone at lightning speed',
        comment: 'The OLED screen showing wattages in real-time is so useful. Solid build, easily outputs 100W+ continuously.',
        verifiedPurchase: true,
        helpfulVotes: 32,
      },
      {
        productId: insertedProducts[2].id,
        userId: customerUser.id,
        userName: 'Marcus Chen',
        rating: 5,
        title: 'Unbelievable processing power and screen',
        comment: 'Compiles large codebases in seconds. Silent fans, gorgeous Liquid Retina display. Battery easily lasts 14 hours of intensive work.',
        verifiedPurchase: true,
        helpfulVotes: 71,
      }
    ]);

    // 6. Seed a sample order with tracking
    const [sampleOrder] = await db.insert(orders).values({
      orderNumber: 'AMZ-8842-99124',
      userId: customerUser.id,
      totalAmount: 547.99,
      taxAmount: 43.84,
      currency: 'USD',
      paymentStatus: 'paid',
      orderStatus: 'out_for_delivery',
      trackingNumber: 'TBA309827491002',
      carrier: 'Amazon Prime Next-Day Delivery',
      shippingAddress: JSON.stringify({
        fullName: 'Alex Johnson',
        street: '742 Evergreen Terrace',
        city: 'Seattle',
        state: 'WA',
        zipCode: '98101',
        country: 'United States',
      }),
    }).returning();

    // Order items
    await db.insert(orderItems).values([
      {
        orderId: sampleOrder.id,
        productId: insertedProducts[0].id,
        sellerId: seller2.id,
        quantity: 1,
        unitPrice: 398.00,
        commissionRate: 0.20,
        sellerPayout: 318.40,
        platformFee: 79.60,
      },
      {
        orderId: sampleOrder.id,
        productId: insertedProducts[1].id,
        sellerId: seller1.id,
        quantity: 1,
        unitPrice: 149.99,
        commissionRate: 0.18,
        sellerPayout: 122.99,
        platformFee: 27.00,
      }
    ]);

    // 7. Seed push notification
    await db.insert(notifications).values([
      {
        userId: customerUser.id,
        title: 'Package Out for Delivery!',
        body: 'Your Amazon package AMZ-8842-99124 is out for delivery with courier David. Expected by 2:30 PM.',
        type: 'delivery',
        read: false,
      },
      {
        userId: customerUser.id,
        title: 'Prime Deal Alert',
        body: 'Special discounts on Sony audio accessories match your recent shopping search.',
        type: 'campaign',
        read: true,
      }
    ]);

    console.log('Amazon Marketplace catalog and demo data seeded successfully!');
  } catch (error) {
    console.error('Error seeding marketplace database:', error);
  }
}
