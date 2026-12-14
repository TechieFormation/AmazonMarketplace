import React, { useState, useEffect } from 'react';
import { 
  X, Star, ShieldCheck, Truck, RefreshCw, ThumbsUp, 
  Plus, Check, MessageSquarePlus, Store 
} from 'lucide-react';
import { Product, Review, Seller } from '../types.ts';
import { useCart } from '../context/CartContext.tsx';
import { safeFetchJson } from '../lib/safeFetch.ts';

interface ProductDetailModalProps {
  productId: number | null;
  onClose: () => void;
  onOpenReviewModal: (product: Product) => void;
  onSelectRelated: (product: Product) => void;
}

export const ProductDetailModal: React.FC<ProductDetailModalProps> = ({
  productId,
  onClose,
  onOpenReviewModal,
  onSelectRelated,
}) => {
  const { formatPrice, addToCart } = useCart();
  const [product, setProduct] = useState<Product | null>(null);
  const [seller, setSeller] = useState<Seller | null>(null);
  const [reviews, setReviews] = useState<Review[]>([]);
  const [related, setRelated] = useState<Product[]>([]);
  const [selectedImg, setSelectedImg] = useState<string>('');
  const [qty, setQty] = useState<number>(1);
  const [loading, setLoading] = useState<boolean>(true);
  const [added, setAdded] = useState(false);
  const [votedReviews, setVotedReviews] = useState<Record<number, boolean>>({});

  useEffect(() => {
    if (!productId) return;
    setLoading(true);
    safeFetchJson<any>(`/api/products/${productId}`)
      .then((data) => {
        if (data && data.product) {
          setProduct(data.product);
          setSeller(data.seller);
          setReviews(data.reviews || []);
          setRelated(data.relatedProducts || []);
          if (data.product.images && data.product.images.length > 0) {
            setSelectedImg(data.product.images[0]);
          }
        }
        setLoading(false);
      })
      .catch((err) => {
        console.error('Error fetching product details:', err);
        setLoading(false);
      });
  }, [productId]);

  if (!productId) return null;

  const handleVoteHelpful = async (reviewId: number) => {
    if (votedReviews[reviewId]) return;
    try {
      const res = await fetch(`/api/reviews/${reviewId}/vote`, { method: 'POST' });
      if (res.ok) {
        setVotedReviews(prev => ({ ...prev, [reviewId]: true }));
        setReviews(prev => prev.map(r => r.id === reviewId ? { ...r, helpfulVotes: r.helpfulVotes + 1 } : r));
      }
    } catch (e) {
      console.error(e);
    }
  };

  const handleAddToCart = () => {
    if (!product) return;
    addToCart(product, qty);
    setAdded(true);
    setTimeout(() => setAdded(false), 1800);
  };

  return (
    <div className="fixed inset-0 z-50 bg-black/60 backdrop-blur-xs flex items-center justify-center p-2 sm:p-4 overflow-y-auto">
      <div className="bg-white rounded-xl max-w-4xl w-full max-h-[92vh] overflow-y-auto shadow-2xl relative">
        {/* Close Button */}
        <button
          id="close-product-detail-btn"
          onClick={onClose}
          className="absolute top-3 right-3 p-2 bg-neutral-100 hover:bg-neutral-200 rounded-full transition z-10"
        >
          <X className="w-5 h-5 text-neutral-700" />
        </button>

        {loading || !product ? (
          <div className="p-12 text-center text-neutral-500 font-medium">Loading product specifications...</div>
        ) : (
          <div className="p-4 sm:p-8">
            <div className="grid grid-cols-1 md:grid-cols-2 gap-6 sm:gap-8 pb-8 border-b border-neutral-200">
              {/* Left Column: Image Gallery */}
              <div className="flex flex-col items-center">
                <div className="w-full h-72 sm:h-80 bg-neutral-50 rounded-lg p-4 flex items-center justify-center border border-neutral-200 overflow-hidden mb-4">
                  <img
                    src={selectedImg || product.images[0]}
                    alt={product.title}
                    referrerPolicy="no-referrer"
                    className="max-h-full max-w-full object-contain"
                  />
                </div>

                {/* Thumbnails */}
                {product.images.length > 1 && (
                  <div className="flex gap-2">
                    {product.images.map((img, idx) => (
                      <button
                        key={idx}
                        onClick={() => setSelectedImg(img)}
                        className={`w-14 h-14 rounded border p-1 bg-neutral-50 ${selectedImg === img ? 'border-amber-500 ring-2 ring-amber-400' : 'border-neutral-200 opacity-70 hover:opacity-100'}`}
                      >
                        <img src={img} alt="" referrerPolicy="no-referrer" className="w-full h-full object-contain" />
                      </button>
                    ))}
                  </div>
                )}
              </div>

              {/* Right Column: Title, Ratings, Price, Buy Box */}
              <div className="flex flex-col">
                <div className="text-xs font-semibold text-neutral-500 uppercase tracking-wider mb-1">
                  Brand: <span className="text-amber-700 font-bold">{product.brand}</span> • Category: {product.category}
                </div>

                <h1 className="text-lg sm:text-xl font-bold text-neutral-900 leading-snug mb-2">
                  {product.title}
                </h1>

                {/* Star rating */}
                <div className="flex items-center gap-2 mb-3 pb-3 border-b border-neutral-100">
                  <div className="flex text-amber-500">
                    {[...Array(5)].map((_, i) => (
                      <Star
                        key={i}
                        className={`w-4 h-4 ${i < Math.floor(product.rating) ? 'fill-amber-400 text-amber-400' : 'text-neutral-300'}`}
                      />
                    ))}
                  </div>
                  <span className="text-sm font-bold text-amber-800">{product.rating} out of 5</span>
                  <span className="text-xs text-neutral-500">({product.reviewCount.toLocaleString()} global ratings)</span>
                </div>

                {/* Price */}
                <div className="mb-4">
                  <div className="flex items-baseline gap-2">
                    <span className="text-2xl sm:text-3xl font-black text-neutral-950">
                      {formatPrice(product.price)}
                    </span>
                    <span className="text-sm text-neutral-500 line-through">
                      {formatPrice(product.price * 1.25)}
                    </span>
                    <span className="text-xs font-bold text-red-600 bg-red-50 px-2 py-0.5 rounded">
                      Save 20%
                    </span>
                  </div>
                  <div className="text-xs text-neutral-500 mt-0.5">All applicable taxes calculated automatically at checkout.</div>
                </div>

                {/* Description */}
                <div className="text-xs text-neutral-700 leading-relaxed mb-6 bg-neutral-50 p-3 rounded-lg border border-neutral-100">
                  <span className="font-bold block mb-1 text-neutral-900">About this item:</span>
                  <p>{product.description}</p>
                </div>

                {/* Seller & Prime Info */}
                {seller && (
                  <div className="flex items-center gap-3 p-3 bg-neutral-100/70 rounded-lg mb-6 text-xs">
                    <Store className="w-5 h-5 text-neutral-600" />
                    <div>
                      <div className="font-bold text-neutral-900">Sold by {seller.storeName}</div>
                      <div className="text-neutral-500 text-[11px]">{seller.description} • ★ {seller.rating} Positive Feedback</div>
                    </div>
                  </div>
                )}

                {/* Buy Box */}
                <div className="bg-amber-50/50 border border-amber-200 rounded-lg p-4 flex flex-col gap-3">
                  <div className="flex items-center justify-between text-xs font-semibold">
                    <span className={product.inventory > 0 ? 'text-emerald-700' : 'text-red-600'}>
                      {product.inventory > 0 ? `In Stock (${product.inventory} available)` : 'Currently Unavailable'}
                    </span>
                    <div className="flex items-center gap-1.5">
                      <label className="text-neutral-600">Qty:</label>
                      <select
                        value={qty}
                        onChange={(e) => setQty(Number(e.target.value))}
                        className="bg-white border border-neutral-300 rounded px-2 py-1 text-xs"
                      >
                        {[1, 2, 3, 4, 5].map(n => (
                          <option key={n} value={n}>{n}</option>
                        ))}
                      </select>
                    </div>
                  </div>

                  <div className="flex flex-col gap-2 pt-2">
                    <button
                      id="modal-add-to-cart-btn"
                      onClick={handleAddToCart}
                      disabled={product.inventory <= 0}
                      className={`w-full py-2.5 rounded-full font-bold text-xs flex items-center justify-center gap-2 shadow-sm transition ${
                        product.inventory <= 0
                          ? 'bg-neutral-200 text-neutral-500'
                          : added
                          ? 'bg-emerald-600 text-white'
                          : 'bg-amber-400 hover:bg-amber-500 text-neutral-950'
                      }`}
                    >
                      {added ? (
                        <>
                          <Check className="w-4 h-4" /> Added to Cart!
                        </>
                      ) : (
                        'Add to Cart'
                      )}
                    </button>
                  </div>

                  <div className="grid grid-cols-2 gap-2 text-[11px] text-neutral-600 pt-2 border-t border-amber-200/60">
                    <div className="flex items-center gap-1">
                      <Truck className="w-3.5 h-3.5 text-blue-600" />
                      <span>Amazon Prime Free Shipping</span>
                    </div>
                    <div className="flex items-center gap-1">
                      <RefreshCw className="w-3.5 h-3.5 text-emerald-600" />
                      <span>30-Day Easy Returns</span>
                    </div>
                  </div>
                </div>
              </div>
            </div>

            {/* Frequently Bought Together Bundle */}
            {related.length > 0 && (
              <div className="py-6 border-b border-neutral-200">
                <h3 className="text-sm font-bold text-neutral-900 mb-3">Frequently bought together</h3>
                <div className="flex flex-col sm:flex-row items-center gap-4 bg-neutral-50 p-4 rounded-xl border border-neutral-200">
                  <div className="flex items-center gap-2">
                    <img src={product.images[0]} alt="" referrerPolicy="no-referrer" className="w-16 h-16 object-contain bg-white p-1 rounded border border-neutral-200" />
                    <Plus className="w-4 h-4 text-neutral-400" />
                    <img src={related[0].images[0]} alt="" referrerPolicy="no-referrer" className="w-16 h-16 object-contain bg-white p-1 rounded border border-neutral-200" />
                  </div>
                  <div className="flex-1 text-xs">
                    <div className="font-semibold text-neutral-800">Total Price: {formatPrice(product.price + related[0].price)}</div>
                    <div className="text-neutral-500 text-[11px]">Bundle with {related[0].title.slice(0, 45)}...</div>
                  </div>
                  <button
                    onClick={() => {
                      addToCart(product, 1);
                      addToCart(related[0], 1);
                      setAdded(true);
                      setTimeout(() => setAdded(false), 1500);
                    }}
                    className="bg-amber-400 hover:bg-amber-500 text-neutral-900 font-bold px-4 py-2 rounded-full text-xs whitespace-nowrap"
                  >
                    Add both to Cart
                  </button>
                </div>
              </div>
            )}

            {/* Reviews Section */}
            <div className="pt-6">
              <div className="flex items-center justify-between mb-4">
                <div>
                  <h2 className="text-base font-bold text-neutral-900">Customer Reviews & Authentic Feedback</h2>
                  <p className="text-xs text-neutral-500">Real customer ratings verified by Amazon Marketplace purchase receipts</p>
                </div>
                <button
                  id="write-review-btn"
                  onClick={() => onOpenReviewModal(product)}
                  className="bg-neutral-100 hover:bg-neutral-200 text-neutral-800 font-semibold px-3 py-1.5 rounded-lg text-xs border border-neutral-300 flex items-center gap-1.5"
                >
                  <MessageSquarePlus className="w-3.5 h-3.5" /> Write a Review
                </button>
              </div>

              {reviews.length === 0 ? (
                <div className="text-center py-8 bg-neutral-50 rounded-lg text-neutral-500 text-xs">
                  No customer reviews yet. Be the first verified customer to write a review!
                </div>
              ) : (
                <div className="space-y-4">
                  {reviews.map((r) => (
                    <div key={r.id} className="p-4 bg-neutral-50 rounded-lg border border-neutral-100 text-xs">
                      <div className="flex items-center justify-between mb-1.5">
                        <div className="flex items-center gap-2">
                          <span className="font-bold text-neutral-900">{r.userName}</span>
                          {r.verifiedPurchase && (
                            <span className="text-[10px] text-amber-800 bg-amber-100 px-1.5 py-0.5 rounded font-bold">
                              Verified Purchase
                            </span>
                          )}
                        </div>
                        <div className="flex text-amber-500">
                          {[...Array(5)].map((_, i) => (
                            <Star
                              key={i}
                              className={`w-3.5 h-3.5 ${i < r.rating ? 'fill-amber-400 text-amber-400' : 'text-neutral-300'}`}
                            />
                          ))}
                        </div>
                      </div>

                      <div className="font-bold text-neutral-800 mb-1">{r.title}</div>
                      <p className="text-neutral-600 leading-relaxed mb-3">{r.comment}</p>

                      <div className="flex items-center justify-between text-[11px] text-neutral-500 pt-2 border-t border-neutral-200">
                        <span>{r.helpfulVotes} people found this helpful</span>
                        <button
                          onClick={() => handleVoteHelpful(r.id)}
                          disabled={votedReviews[r.id]}
                          className={`flex items-center gap-1 px-2.5 py-1 rounded border ${
                            votedReviews[r.id]
                              ? 'bg-emerald-50 text-emerald-700 border-emerald-300'
                              : 'bg-white hover:bg-neutral-100 text-neutral-700 border-neutral-300'
                          }`}
                        >
                          <ThumbsUp className="w-3 h-3" />
                          {votedReviews[r.id] ? 'Voted' : 'Helpful'}
                        </button>
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>
          </div>
        )}
      </div>
    </div>
  );
};
