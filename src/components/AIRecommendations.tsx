import React, { useState, useEffect } from 'react';
import { Sparkles, ArrowRight, Star } from 'lucide-react';
import { Product } from '../types.ts';
import { useCart } from '../context/CartContext.tsx';
import { safeFetchJson } from '../lib/safeFetch.ts';

interface AIRecommendationsProps {
  onSelectProduct: (product: Product) => void;
  recentViews: string[];
}

export const AIRecommendations: React.FC<AIRecommendationsProps> = ({
  onSelectProduct,
  recentViews,
}) => {
  const { cart, formatPrice, addToCart } = useCart();
  const [recommended, setRecommended] = useState<Product[]>([]);
  const [headline, setHeadline] = useState('Personalized Recommendations for You');
  const [rationale, setRationale] = useState('Curated using Google Gemini AI based on your browsing pattern');
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    let isCancelled = false;
    setLoading(true);

    safeFetchJson<{ products?: Product[]; headline?: string; aiRationale?: string }>('/api/recommendations', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        browsingHistory: recentViews.slice(0, 5),
        cartItemTitles: cart.map(c => c.product.title),
        preferredCategory: 'Electronics',
      }),
    })
      .then(data => {
        if (isCancelled) return;
        if (data) {
          if (data.products && data.products.length > 0) setRecommended(data.products);
          if (data.headline) setHeadline(data.headline);
          if (data.aiRationale) setRationale(data.aiRationale);
        }
        setLoading(false);
      })
      .catch(() => {
        if (!isCancelled) setLoading(false);
      });

    return () => {
      isCancelled = true;
    };
  }, [recentViews.length, cart.length]);

  if (loading && recommended.length === 0) return null;

  return (
    <section className="my-8 bg-gradient-to-r from-amber-50/70 via-orange-50/50 to-neutral-50 p-4 sm:p-6 rounded-2xl border border-amber-200/80 shadow-xs">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 mb-4">
        <div>
          <div className="flex items-center gap-1.5 text-amber-800 text-xs font-bold uppercase tracking-wider mb-1">
            <Sparkles className="w-4 h-4 text-amber-600" />
            <span>AI Powered Discovery • Gemini AI</span>
          </div>
          <h2 className="text-lg sm:text-xl font-black text-neutral-900 leading-tight">
            {headline}
          </h2>
          <p className="text-xs text-neutral-600 mt-0.5">{rationale}</p>
        </div>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        {recommended.slice(0, 4).map((p) => (
          <div
            key={p.id}
            onClick={() => onSelectProduct(p)}
            className="bg-white rounded-xl p-3 border border-neutral-200 hover:shadow-lg transition cursor-pointer flex flex-col justify-between group"
          >
            <div className="w-full h-36 bg-neutral-50 rounded-lg p-2 flex items-center justify-center mb-2 overflow-hidden">
              <img
                src={p.images[0] || 'https://images.unsplash.com/photo-1526170375885-4d8ecf77b99f?auto=format&fit=crop&w=400&q=80'}
                alt={p.title}
                referrerPolicy="no-referrer"
                className="max-h-full max-w-full object-contain group-hover:scale-105 transition duration-200"
              />
            </div>

            <div>
              <span className="text-[10px] text-neutral-500 uppercase font-semibold">{p.brand}</span>
              <h4 className="text-xs font-semibold text-neutral-900 line-clamp-2 mt-0.5 mb-1.5 leading-snug hover:text-amber-700">
                {p.title}
              </h4>

              <div className="flex items-center gap-1 mb-2">
                <Star className="w-3.5 h-3.5 fill-amber-400 text-amber-400" />
                <span className="text-xs font-bold text-amber-800">{p.rating}</span>
                <span className="text-[10px] text-neutral-400">({p.reviewCount})</span>
              </div>

              <div className="flex items-baseline justify-between mb-3">
                <span className="text-base font-bold text-neutral-900">{formatPrice(p.price)}</span>
                <span className="text-[10px] text-blue-600 font-bold italic">prime</span>
              </div>
            </div>

            <button
              onClick={(e) => {
                e.stopPropagation();
                addToCart(p, 1);
              }}
              className="w-full bg-amber-400 hover:bg-amber-500 text-neutral-950 font-bold py-1.5 rounded-full text-xs transition"
            >
              Add to Cart
            </button>
          </div>
        ))}
      </div>
    </section>
  );
};
