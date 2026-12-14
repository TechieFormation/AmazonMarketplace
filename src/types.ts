export interface Product {
  id: number;
  sellerId: number;
  title: string;
  description: string;
  price: number;
  category: string;
  brand: string;
  images: string[];
  inventory: number;
  rating: number;
  reviewCount: number;
  isFeatured: boolean;
  isSponsored: boolean;
  adCampaignActive: boolean;
  createdAt?: string;
}

export interface Review {
  id: number;
  productId: number;
  userId: number;
  userName: string;
  rating: number;
  title: string;
  comment: string;
  verifiedPurchase: boolean;
  helpfulVotes: number;
  createdAt?: string;
}

export interface CartItem {
  product: Product;
  quantity: number;
}

export interface Seller {
  id: number;
  userId: number;
  storeName: string;
  description: string;
  commissionRate: number; // e.g. 0.20 for 20%
  rating: number;
  status: string;
  balance: number;
  createdAt?: string;
}

export interface OrderItem {
  id: number;
  orderId: number;
  productId: number;
  sellerId: number;
  quantity: number;
  unitPrice: number;
  commissionRate: number;
  sellerPayout: number;
  platformFee: number;
  product?: Product;
}

export interface ShippingAddress {
  fullName: string;
  street: string;
  city: string;
  state: string;
  zipCode: string;
  country: string;
  countryCode: string;
}

export interface Order {
  id: number;
  orderNumber: string;
  userId: number;
  totalAmount: number;
  taxAmount: number;
  currency: string;
  paymentStatus: string;
  orderStatus: 'placed' | 'processing' | 'shipped' | 'out_for_delivery' | 'delivered' | 'cancelled';
  trackingNumber: string;
  carrier: string;
  shippingAddress: ShippingAddress;
  createdAt: string;
  updatedAt?: string;
  items?: OrderItem[];
  milestones?: {
    status: string;
    label: string;
    completed: boolean;
    timestamp: string;
    description: string;
  }[];
  liveLocation?: {
    lat: number;
    lng: number;
    courierName: string;
    vehicle: string;
    remainingStops: number;
  };
}

export interface Campaign {
  id: number;
  sellerId: number;
  productId: number;
  campaignName: string;
  dailyBudget: number;
  spent: number;
  impressions: number;
  clicks: number;
  sales: number;
  status: 'active' | 'paused' | 'ended';
  createdAt?: string;
}

export interface SupportTicket {
  id: number;
  userId: number;
  orderNumber?: string;
  subject: string;
  category: string;
  status: 'open' | 'in_progress' | 'resolved';
  priority: 'low' | 'medium' | 'high';
  messages: {
    sender: 'customer' | 'support';
    text: string;
    timestamp: string;
  }[];
  createdAt?: string;
}

export interface NotificationItem {
  id: number;
  userId: number;
  title: string;
  body: string;
  type: 'order' | 'delivery' | 'campaign' | 'system' | 'settlement';
  read: boolean;
  createdAt: string;
}

export type UserRole = 'customer' | 'seller' | 'admin';

export interface UserProfile {
  uid: string;
  email: string;
  displayName: string;
  role: UserRole;
  avatarUrl?: string;
}
