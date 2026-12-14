import { relations } from 'drizzle-orm';
import { boolean, doublePrecision, integer, pgTable, serial, text, timestamp } from 'drizzle-orm/pg-core';

// Users table (Firebase Auth linked by uid)
export const users = pgTable('users', {
  id: serial('id').primaryKey(),
  uid: text('uid').notNull().unique(),
  email: text('email').notNull(),
  displayName: text('display_name'),
  role: text('role').notNull().default('customer'), // 'customer' | 'seller' | 'admin'
  avatarUrl: text('avatar_url'),
  preferredLanguage: text('preferred_language').default('en'),
  preferredCurrency: text('preferred_currency').default('USD'),
  createdAt: timestamp('created_at').defaultNow(),
});

// Sellers table with custom commission rates (default 20%)
export const sellers = pgTable('sellers', {
  id: serial('id').primaryKey(),
  userId: integer('user_id').references(() => users.id).notNull(),
  storeName: text('store_name').notNull(),
  description: text('description'),
  commissionRate: doublePrecision('commission_rate').notNull().default(0.20), // 20% default
  rating: doublePrecision('rating').default(4.8),
  status: text('status').default('active'), // 'active' | 'suspended' | 'pending'
  balance: doublePrecision('balance').default(0.0),
  createdAt: timestamp('created_at').defaultNow(),
});

// Products catalog
export const products = pgTable('products', {
  id: serial('id').primaryKey(),
  sellerId: integer('seller_id').references(() => sellers.id).notNull(),
  title: text('title').notNull(),
  description: text('description').notNull(),
  price: doublePrecision('price').notNull(),
  category: text('category').notNull(),
  brand: text('brand').notNull(),
  images: text('images').notNull(), // JSON string array
  inventory: integer('inventory').notNull().default(50),
  rating: doublePrecision('rating').default(4.5),
  reviewCount: integer('review_count').default(0),
  isFeatured: boolean('is_featured').default(false),
  isSponsored: boolean('is_sponsored').default(false),
  adCampaignActive: boolean('ad_campaign_active').default(false),
  createdAt: timestamp('created_at').defaultNow(),
});

// Advertising campaigns for sellers (Amazon Sponsored Products / Featured Ads)
export const campaigns = pgTable('campaigns', {
  id: serial('id').primaryKey(),
  sellerId: integer('seller_id').references(() => sellers.id).notNull(),
  productId: integer('product_id').references(() => products.id).notNull(),
  campaignName: text('campaign_name').notNull(),
  dailyBudget: doublePrecision('daily_budget').notNull(),
  spent: doublePrecision('spent').default(0.0),
  impressions: integer('impressions').default(0),
  clicks: integer('clicks').default(0),
  sales: doublePrecision('sales').default(0.0),
  status: text('status').default('active'), // 'active' | 'paused' | 'ended'
  createdAt: timestamp('created_at').defaultNow(),
});

// Orders table
export const orders = pgTable('orders', {
  id: serial('id').primaryKey(),
  orderNumber: text('order_number').notNull().unique(),
  userId: integer('user_id').references(() => users.id).notNull(),
  totalAmount: doublePrecision('total_amount').notNull(),
  taxAmount: doublePrecision('tax_amount').notNull().default(0.0),
  currency: text('currency').notNull().default('USD'),
  paymentStatus: text('payment_status').notNull().default('paid'), // 'paid' | 'pending' | 'failed' | 'refunded'
  orderStatus: text('order_status').notNull().default('processing'), // 'placed' | 'processing' | 'shipped' | 'out_for_delivery' | 'delivered' | 'cancelled'
  trackingNumber: text('tracking_number'),
  carrier: text('carrier').default('Amazon Prime Logistics'),
  shippingAddress: text('shipping_address').notNull(), // JSON string
  createdAt: timestamp('created_at').defaultNow(),
  updatedAt: timestamp('updated_at').defaultNow(),
});

// Order items with seller commission calculation
export const orderItems = pgTable('order_items', {
  id: serial('id').primaryKey(),
  orderId: integer('order_id').references(() => orders.id).notNull(),
  productId: integer('product_id').references(() => products.id).notNull(),
  sellerId: integer('seller_id').references(() => sellers.id).notNull(),
  quantity: integer('quantity').notNull(),
  unitPrice: doublePrecision('unit_price').notNull(),
  commissionRate: doublePrecision('commission_rate').notNull().default(0.20),
  sellerPayout: doublePrecision('seller_payout').notNull(),
  platformFee: doublePrecision('platform_fee').notNull(),
});

// Reviews table
export const reviews = pgTable('reviews', {
  id: serial('id').primaryKey(),
  productId: integer('product_id').references(() => products.id).notNull(),
  userId: integer('user_id').references(() => users.id).notNull(),
  userName: text('user_name').notNull(),
  rating: integer('rating').notNull(),
  title: text('title').notNull(),
  comment: text('comment').notNull(),
  verifiedPurchase: boolean('verified_purchase').default(true),
  helpfulVotes: integer('helpful_votes').default(0),
  createdAt: timestamp('created_at').defaultNow(),
});

// Customer support tickets
export const supportTickets = pgTable('support_tickets', {
  id: serial('id').primaryKey(),
  userId: integer('user_id').references(() => users.id).notNull(),
  orderNumber: text('order_number'),
  subject: text('subject').notNull(),
  category: text('category').notNull(),
  status: text('status').default('open'), // 'open' | 'in_progress' | 'resolved'
  priority: text('priority').default('medium'),
  messages: text('messages').notNull(), // JSON string
  createdAt: timestamp('created_at').defaultNow(),
});

// Push notifications
export const notifications = pgTable('notifications', {
  id: serial('id').primaryKey(),
  userId: integer('user_id').references(() => users.id).notNull(),
  title: text('title').notNull(),
  body: text('body').notNull(),
  type: text('type').notNull(), // 'order' | 'delivery' | 'campaign' | 'system' | 'settlement'
  read: boolean('read').default(false),
  createdAt: timestamp('created_at').defaultNow(),
});

// Automated Seller Transaction Settlements
export const settlements = pgTable('settlements', {
  id: serial('id').primaryKey(),
  sellerId: integer('seller_id').references(() => sellers.id).notNull(),
  amount: doublePrecision('amount').notNull(),
  commissionDeducted: doublePrecision('commission_deducted').notNull(),
  status: text('status').default('completed'), // 'pending' | 'completed' | 'processing'
  settlementDate: timestamp('settlement_date').defaultNow(),
  period: text('period').notNull(),
});

// Relations
export const usersRelations = relations(users, ({ one, many }) => ({
  sellerProfile: one(sellers, {
    fields: [users.id],
    references: [sellers.userId],
  }),
  orders: many(orders),
  reviews: many(reviews),
  tickets: many(supportTickets),
  notifications: many(notifications),
}));

export const sellersRelations = relations(sellers, ({ one, many }) => ({
  user: one(users, {
    fields: [sellers.userId],
    references: [users.id],
  }),
  products: many(products),
  campaigns: many(campaigns),
  settlements: many(settlements),
}));

export const productsRelations = relations(products, ({ one, many }) => ({
  seller: one(sellers, {
    fields: [products.sellerId],
    references: [sellers.id],
  }),
  reviews: many(reviews),
  campaigns: many(campaigns),
}));

export const ordersRelations = relations(orders, ({ one, many }) => ({
  user: one(users, {
    fields: [orders.userId],
    references: [users.id],
  }),
  items: many(orderItems),
}));

export const orderItemsRelations = relations(orderItems, ({ one }) => ({
  order: one(orders, {
    fields: [orderItems.orderId],
    references: [orders.id],
  }),
  product: one(products, {
    fields: [orderItems.productId],
    references: [products.id],
  }),
  seller: one(sellers, {
    fields: [orderItems.sellerId],
    references: [sellers.id],
  }),
}));
