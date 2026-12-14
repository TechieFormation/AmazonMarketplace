import React, { useState, useEffect, useMemo } from 'react';
import { 
  AuthProvider, useAuth 
} from './context/AuthContext.tsx';
import { 
  CartProvider, useCart 
} from './context/CartContext.tsx';
import { 
  NotificationProvider 
} from './context/NotificationContext.tsx';
import { Header } from './components/Header.tsx';
import { MobileBottomNav } from './components/MobileBottomNav.tsx';
import { ProductCard } from './components/ProductCard.tsx';
import { ProductDetailModal } from './components/ProductDetailModal.tsx';
import { CartDrawer } from './components/CartDrawer.tsx';
import { CheckoutModal } from './components/CheckoutModal.tsx';
import { OrderTrackingModal } from './components/OrderTrackingModal.tsx';
import { AIRecommendations } from './components/AIRecommendations.tsx';
import { ReviewModal } from './components/ReviewModal.tsx';
import { SellerDashboard } from './components/SellerDashboard.tsx';
import { AdminDashboard } from './components/AdminDashboard.tsx';
import { MarketplaceApiModal } from './components/MarketplaceApiModal.tsx';
import { Product } from './types.ts';
import { 
  SlidersHorizontal, Star, ShieldCheck, Zap, 
  RotateCcw, ChevronRight, Sparkles, Filter 
} from 'lucide-react';

function MarketplaceContent() {
  const { formatPrice } = useCart();
  const { role } = useAuth();

  const [products, setProducts] = useState<Product[]>([]);
  const [loading, setLoading] = useState(true);
  const [currentView, setCurrentView] = useState<'marketplace' | 'seller' | 'admin'>('marketplace');

  // Search & Filter states
  const [searchQuery, setSearchQuery] = useState('');
  const [selectedCategory, setSelectedCategory] = useState('All');
  const [selectedBrand, setSelectedBrand] = useState('All');
  const [minRating, setMinRating] = useState<number>(0);
  const [primeOnly, setPrimeOnly] = useState(false);
  const [sortBy, setSortBy] = useState<'featured' | 'price_asc' | 'price_desc' | 'rating'>('featured');
  const [showMobileFilters, setShowMobileFilters] = useState(false);

  // Modals
  const [selectedProduct, setSelectedProduct] = useState<Product | null>(null);
  const [reviewProduct, setReviewProduct] = useState<Product | null>(null);
  const [isCartOpen, setIsCartOpen] = useState(false);
  const [isCheckoutOpen, setIsCheckoutOpen] = useState(false);
  const [isOrdersOpen, setIsOrdersOpen] = useState(false);
  const [trackingOrderNumber, setTrackingOrderNumber] = useState<string | null>(null);
  const [isApiDocsOpen, setIsApiDocsOpen] = useState(false);

  // AI discovery state
  const [recentViews, setRecentViews] = useState<string[]>([]);

  // Fetch catalog
  const fetchProducts = () => {
    setLoading(true);
    let url = '/api/products?';
    if (selectedCategory && selectedCategory !== 'All') {
      url += `category=${encodeURIComponent(selectedCategory)}&`;
    }
    if (searchQuery) {
      url += `q=${encodeURIComponent(searchQuery)}&`;
    }

    fetch(url)
      .then((res) => res.json())
      .then((data) => {
        setProducts(data.products || []);
        setLoading(false);
      })
      .catch((err) => {
        console.error('Catalog load error:', err);
        setLoading(false);
      });
  };

  useEffect(() => {
    fetchProducts();
  }, [selectedCategory, searchQuery]);

  // Derived filter lists
  const availableBrands = useMemo(() => {
    const brands = new Set<string>();
    products.forEach((p) => {
      if (p.brand) brands.add(p.brand);
    });
    return Array.from(brands);
  }, [products]);

  // Filter and sort products
  const filteredProducts = useMemo(() => {
    let list = [...products];

    if (selectedBrand !== 'All') {
      list = list.filter((p) => p.brand === selectedBrand);
    }
    if (minRating > 0) {
      list = list.filter((p) => p.rating >= minRating);
    }
    if (primeOnly) {
      list = list.filter((p) => p.price >= 35);
    }

    switch (sortBy) {
      case 'price_asc':
        list.sort((a, b) => a.price - b.price);
        break;
      case 'price_desc':
        list.sort((a, b) => b.price - a.price);
        break;
      case 'rating':
        list.sort((a, b) => b.rating - a.rating);
        break;
      case 'featured':
      default:
        list.sort((a, b) => (b.isFeatured ? 1 : 0) - (a.isFeatured ? 1 : 0));
        break;
    }

    return list;
  }, [products, selectedBrand, minRating, primeOnly, sortBy]);

  const handleProductSelect = (prod: Product) => {
    setSelectedProduct(prod);
    setRecentViews((prev) => [prod.title, ...prev.filter((t) => t !== prod.title)].slice(0, 8));
  };

  const resetFilters = () => {
    setSelectedCategory('All');
    setSelectedBrand('All');
    setMinRating(0);
    setPrimeOnly(false);
    setSearchQuery('');
  };

  return (
    <div className="min-h-screen bg-[#eaeded] text-neutral-900 flex flex-col font-sans">
      {/* Header */}
      <Header
        onSearch={(query, cat) => {
          setSearchQuery(query);
          setSelectedCategory(cat);
          setCurrentView('marketplace');
        }}
        selectedCategory={selectedCategory}
        onOpenCart={() => setIsCartOpen(true)}
        onOpenOrders={() => { setIsOrdersOpen(true); }}
        onOpenApiDocs={() => setIsApiDocsOpen(true)}
        currentView={currentView}
        onChangeView={(view) => setCurrentView(view)}
      />

      {/* Main Content Routing */}
      <main className="flex-1 pb-16 sm:pb-8">
        {currentView === 'seller' ? (
          <SellerDashboard />
        ) : currentView === 'admin' ? (
          <AdminDashboard />
        ) : (
          <div className="max-w-7xl mx-auto px-2 sm:px-4 py-4">
            {/* Promotional Prime Day Hero Banner */}
            {!searchQuery && selectedCategory === 'All' && (
              <div className="relative rounded-2xl overflow-hidden mb-6 bg-gradient-to-r from-[#232f3e] via-[#131921] to-[#37475a] text-white p-6 sm:p-10 shadow-md">
                <div className="max-w-xl relative z-10">
                  <div className="inline-flex items-center gap-1.5 bg-amber-500 text-neutral-950 px-2.5 py-0.5 rounded-full text-xs font-black uppercase tracking-wider mb-3">
                    <Zap className="w-3.5 h-3.5 fill-current" />
                    <span>Prime Exclusive Deals</span>
                  </div>
                  <h1 className="text-2xl sm:text-4xl font-black leading-tight tracking-tight mb-2">
                    Amazon Marketplace Global Showcase
                  </h1>
                  <p className="text-xs sm:text-sm text-neutral-300 leading-relaxed mb-4">
                    Explore verified multi-vendor seller offerings with automated global taxes, real-time courier tracking, and Gemini AI personalization.
                  </p>
                  <div className="flex items-center gap-3">
                    <button
                      onClick={() => { setSelectedCategory('Electronics'); }}
                      className="bg-amber-400 hover:bg-amber-500 text-neutral-950 font-black px-5 py-2.5 rounded-full text-xs transition shadow-sm"
                    >
                      Shop Top Electronics
                    </button>
                    <button
                      onClick={() => setIsApiDocsOpen(true)}
                      className="bg-white/10 hover:bg-white/20 text-white font-bold px-4 py-2.5 rounded-full text-xs border border-white/20 transition"
                    >
                      Marketplace Sync API
                    </button>
                  </div>
                </div>
              </div>
            )}

            {/* AI Recommendations Bar */}
            <AIRecommendations
              onSelectProduct={handleProductSelect}
              recentViews={recentViews}
            />

            {/* Catalog & Filter Grid */}
            <div className="flex flex-col md:flex-row gap-6 items-start">
              {/* Desktop Filter Sidebar */}
              <aside className="hidden md:block w-60 bg-white p-4 rounded-xl border border-neutral-200 shadow-xs text-xs shrink-0">
                <div className="flex items-center justify-between pb-3 border-b border-neutral-200 mb-4">
                  <span className="font-bold text-neutral-900 text-sm flex items-center gap-1.5">
                    <Filter className="w-4 h-4 text-amber-600" /> Filters
                  </span>
                  {(selectedCategory !== 'All' || selectedBrand !== 'All' || minRating > 0 || primeOnly) && (
                    <button
                      onClick={resetFilters}
                      className="text-amber-700 hover:underline text-[11px] font-semibold"
                    >
                      Clear All
                    </button>
                  )}
                </div>

                {/* Categories */}
                <div className="mb-4">
                  <span className="font-bold text-neutral-800 block mb-2">Department</span>
                  <div className="space-y-1">
                    {['All', 'Electronics', 'Computers', 'Cameras', 'Home & Kitchen', 'Books & Readers'].map((c) => (
                      <button
                        key={c}
                        onClick={() => setSelectedCategory(c)}
                        className={`w-full text-left px-2 py-1 rounded transition ${
                          selectedCategory === c ? 'bg-amber-100 text-amber-900 font-bold' : 'text-neutral-600 hover:bg-neutral-100'
                        }`}
                      >
                        {c}
                      </button>
                    ))}
                  </div>
                </div>

                {/* Customer Reviews */}
                <div className="mb-4 pt-3 border-t border-neutral-100">
                  <span className="font-bold text-neutral-800 block mb-2">Customer Reviews</span>
                  <div className="space-y-1.5">
                    {[4, 3, 2].map((stars) => (
                      <button
                        key={stars}
                        onClick={() => setMinRating(minRating === stars ? 0 : stars)}
                        className={`w-full flex items-center gap-1.5 px-2 py-1 rounded ${
                          minRating === stars ? 'bg-amber-100 font-bold' : 'hover:bg-neutral-50'
                        }`}
                      >
                        <div className="flex text-amber-400">
                          {[...Array(5)].map((_, i) => (
                            <Star
                              key={i}
                              className={`w-3.5 h-3.5 ${i < stars ? 'fill-amber-400 text-amber-400' : 'text-neutral-300'}`}
                            />
                          ))}
                        </div>
                        <span className="text-neutral-700 text-[11px]">& Up</span>
                      </button>
                    ))}
                  </div>
                </div>

                {/* Prime Eligibility */}
                <div className="mb-4 pt-3 border-t border-neutral-100">
                  <label className="flex items-center gap-2 cursor-pointer">
                    <input
                      type="checkbox"
                      checked={primeOnly}
                      onChange={(e) => setPrimeOnly(e.target.checked)}
                      className="accent-amber-500 rounded"
                    />
                    <span className="font-extrabold text-blue-600 italic">prime</span>
                    <span className="text-neutral-600 text-[11px]">Free Shipping</span>
                  </label>
                </div>

                {/* Brand Filter */}
                {availableBrands.length > 0 && (
                  <div className="pt-3 border-t border-neutral-100">
                    <span className="font-bold text-neutral-800 block mb-2">Brand</span>
                    <div className="space-y-1 max-h-40 overflow-y-auto">
                      <button
                        onClick={() => setSelectedBrand('All')}
                        className={`w-full text-left px-2 py-1 rounded ${selectedBrand === 'All' ? 'bg-amber-100 font-bold text-amber-900' : 'hover:bg-neutral-50 text-neutral-600'}`}
                      >
                        All Brands
                      </button>
                      {availableBrands.map((b) => (
                        <button
                          key={b}
                          onClick={() => setSelectedBrand(b)}
                          className={`w-full text-left px-2 py-1 rounded ${selectedBrand === b ? 'bg-amber-100 font-bold text-amber-900' : 'hover:bg-neutral-50 text-neutral-600'}`}
                        >
                          {b}
                        </button>
                      ))}
                    </div>
                  </div>
                )}
              </aside>

              {/* Main Product Catalog Section */}
              <div className="flex-1 w-full">
                {/* Controls Bar: Results Count & Sort Dropdown */}
                <div className="bg-white p-3 rounded-xl border border-neutral-200 mb-4 flex flex-wrap items-center justify-between gap-3 text-xs shadow-xs">
                  <div className="flex items-center gap-2">
                    <span className="text-neutral-500">
                      Showing <strong className="text-neutral-900">{filteredProducts.length}</strong> results for{' '}
                      <span className="text-amber-800 font-bold">"{selectedCategory}"</span>
                    </span>

                    {/* Mobile filter toggle */}
                    <button
                      onClick={() => setShowMobileFilters(!showMobileFilters)}
                      className="md:hidden flex items-center gap-1 bg-neutral-100 px-2.5 py-1 rounded font-bold border border-neutral-300"
                    >
                      <Filter className="w-3.5 h-3.5" /> Filters
                    </button>
                  </div>

                  <div className="flex items-center gap-2">
                    <label className="text-neutral-500">Sort by:</label>
                    <select
                      value={sortBy}
                      onChange={(e) => setSortBy(e.target.value as any)}
                      className="bg-neutral-50 border border-neutral-300 rounded px-2.5 py-1 text-xs font-semibold focus:ring-1 focus:ring-amber-500"
                    >
                      <option value="featured">Featured Deals</option>
                      <option value="price_asc">Price: Low to High</option>
                      <option value="price_desc">Price: High to Low</option>
                      <option value="rating">Avg. Customer Review</option>
                    </select>
                  </div>
                </div>

                {/* Mobile Filter Drawer */}
                {showMobileFilters && (
                  <div className="md:hidden bg-white p-4 rounded-xl border border-neutral-200 mb-4 text-xs space-y-3">
                    <div className="flex items-center justify-between font-bold">
                      <span>Quick Filters</span>
                      <button onClick={resetFilters} className="text-amber-700">Reset</button>
                    </div>
                    <div className="flex flex-wrap gap-2">
                      {['All', 'Electronics', 'Computers', 'Cameras', 'Home & Kitchen'].map(c => (
                        <button
                          key={c}
                          onClick={() => { setSelectedCategory(c); setShowMobileFilters(false); }}
                          className={`px-3 py-1 rounded-full border ${selectedCategory === c ? 'bg-amber-400 font-bold' : 'bg-neutral-100'}`}
                        >
                          {c}
                        </button>
                      ))}
                    </div>
                  </div>
                )}

                {/* Products Grid */}
                {loading ? (
                  <div className="p-16 text-center text-neutral-500 text-xs">
                    Searching Amazon Marketplace database...
                  </div>
                ) : filteredProducts.length === 0 ? (
                  <div className="bg-white rounded-xl p-12 text-center border border-neutral-200">
                    <h3 className="text-sm font-bold text-neutral-800 mb-1">No matching products found</h3>
                    <p className="text-xs text-neutral-500 mb-4">Try checking your spelling or adjusting active filters.</p>
                    <button
                      onClick={resetFilters}
                      className="bg-amber-400 hover:bg-amber-500 text-neutral-950 font-bold px-4 py-2 rounded-full text-xs"
                    >
                      Reset All Filters
                    </button>
                  </div>
                ) : (
                  <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
                    {filteredProducts.map((p) => (
                      <ProductCard
                        key={p.id}
                        product={p}
                        onSelect={handleProductSelect}
                      />
                    ))}
                  </div>
                )}
              </div>
            </div>
          </div>
        )}
      </main>

      {/* Footer */}
      <footer className="bg-[#131921] text-neutral-400 text-xs border-t border-neutral-800 mt-auto">
        <div className="bg-[#232f3e] text-center py-3 text-neutral-300 hover:bg-[#37475a] cursor-pointer transition"
          onClick={() => window.scrollTo({ top: 0, behavior: 'smooth' })}
        >
          Back to top
        </div>

        <div className="max-w-7xl mx-auto px-4 py-8 grid grid-cols-2 md:grid-cols-4 gap-6 text-[11px]">
          <div>
            <h4 className="font-bold text-white mb-2">Get to Know Us</h4>
            <ul className="space-y-1.5">
              <li><a href="#" className="hover:underline">Careers</a></li>
              <li><a href="#" className="hover:underline">Amazon Newsletter</a></li>
              <li><a href="#" className="hover:underline">About Amazon</a></li>
              <li><a href="#" className="hover:underline">Accessibility</a></li>
            </ul>
          </div>

          <div>
            <h4 className="font-bold text-white mb-2">Make Money with Us</h4>
            <ul className="space-y-1.5">
              <li>
                <button onClick={() => setCurrentView('seller')} className="hover:underline text-amber-400 font-bold">
                  Sell products on Amazon
                </button>
              </li>
              <li><a href="#" className="hover:underline">Sell on Amazon Business</a></li>
              <li><a href="#" className="hover:underline">Become an Affiliate</a></li>
              <li><a href="#" className="hover:underline">Advertise Your Products</a></li>
            </ul>
          </div>

          <div>
            <h4 className="font-bold text-white mb-2">Amazon Payment Products</h4>
            <ul className="space-y-1.5">
              <li><a href="#" className="hover:underline">Amazon Business Card</a></li>
              <li><a href="#" className="hover:underline">Shop with Points</a></li>
              <li><a href="#" className="hover:underline">Reload Your Balance</a></li>
              <li><a href="#" className="hover:underline">Amazon Currency Converter</a></li>
            </ul>
          </div>

          <div>
            <h4 className="font-bold text-white mb-2">Let Us Help You</h4>
            <ul className="space-y-1.5">
              <li>
                <button onClick={() => setIsOrdersOpen(true)} className="hover:underline text-amber-400 font-bold">
                  Track Packages & Orders
                </button>
              </li>
              <li><a href="#" className="hover:underline">Shipping Rates & Policies</a></li>
              <li><a href="#" className="hover:underline">Returns & Replacements</a></li>
              <li>
                <button onClick={() => setIsApiDocsOpen(true)} className="hover:underline text-neutral-300">
                  Marketplace Sync API Docs
                </button>
              </li>
            </ul>
          </div>
        </div>

        <div className="border-t border-neutral-800 py-4 text-center text-[11px] text-neutral-500">
          © 2026 Amazon Clone Marketplace • Full-Stack Cloud SQL, Drizzle ORM, Firebase Auth & Gemini AI
        </div>
      </footer>

      {/* Mobile Bottom Bar */}
      <MobileBottomNav
        currentView={currentView}
        onChangeView={setCurrentView}
        onOpenCart={() => setIsCartOpen(true)}
        onOpenOrders={() => setIsOrdersOpen(true)}
      />

      {/* Modals & Slide-overs */}
      {selectedProduct && (
        <ProductDetailModal
          productId={selectedProduct.id}
          onClose={() => setSelectedProduct(null)}
          onOpenReviewModal={(prod) => {
            setReviewProduct(prod);
          }}
          onSelectRelated={(prod) => {
            setSelectedProduct(prod);
            setRecentViews((prev) => [prod.title, ...prev.filter((t) => t !== prod.title)].slice(0, 8));
          }}
        />
      )}

      {reviewProduct && (
        <ReviewModal
          product={reviewProduct}
          onClose={() => setReviewProduct(null)}
          onSuccess={() => {
            fetchProducts();
          }}
        />
      )}

      <CartDrawer
        isOpen={isCartOpen}
        onClose={() => setIsCartOpen(false)}
        onProceedToCheckout={() => setIsCheckoutOpen(true)}
      />

      <CheckoutModal
        isOpen={isCheckoutOpen}
        onClose={() => setIsCheckoutOpen(false)}
        onOrderSuccess={(orderNum) => {
          setTrackingOrderNumber(orderNum);
          setIsOrdersOpen(true);
        }}
      />

      {isOrdersOpen && (
        <OrderTrackingModal
          orderNumber={trackingOrderNumber}
          onClose={() => setIsOrdersOpen(false)}
          onSelectOrder={(num) => setTrackingOrderNumber(num)}
        />
      )}

      <MarketplaceApiModal
        isOpen={isApiDocsOpen}
        onClose={() => setIsApiDocsOpen(false)}
      />
    </div>
  );
}

export default function App() {
  return (
    <AuthProvider>
      <CartProvider>
        <NotificationProvider>
          <MarketplaceContent />
        </NotificationProvider>
      </CartProvider>
    </AuthProvider>
  );
}
