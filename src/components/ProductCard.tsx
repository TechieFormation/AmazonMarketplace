import React from 'react';
import { Star, ShieldCheck, Check } from 'lucide-react';
import { Product } from '../types.ts';
import { useCart } from '../context/CartContext.tsx';

interface ProductCardProps {
  product: Product;
  onSelect: (product: Product) => void;
}

export const ProductCard: React.FC<ProductCardProps> = ({ product, onSelect }) => {
  const { formatPrice, addToCart } = useCart();
  const [added, setAdded] = React.useState(false);

  const handleAdd = (e: React.MouseEvent) => {
    e.stopPropagation();
    addToCart(product, 1);
    setAdded(true);
    setTimeout(() => setAdded(false), 1500);
  };

  const imageSrc = product.images && product.images.length > 0 
    ? product.images[0] 
    : 'https://images.unsplash.com/photo-1526170375885-4d8ecf77b99f?auto=format&fit=crop&w=600&q=80';

  return (
    <div
      id={`product-card-${product.id}`}
      onClick={() => onSelect(product)}
      className="bg-white border border-neutral-200 rounded-lg p-3 sm:p-4 flex flex-col justify-between hover:shadow-xl transition duration-200 cursor-pointer relative group"
    >
      {/* Badges: Sponsored / Best Seller / Featured */}
      <div className="flex items-center justify-between gap-1 mb-2 text-[10px]">
        {product.isSponsored ? (
          <span className="text-neutral-500 font-medium">Sponsored</span>
        ) : product.isFeatured ? (
          <span className="bg-amber-600 text-white font-bold px-1.5 py-0.5 rounded-sm uppercase tracking-wider text-[9px]">
            #1 Best Seller
          </span>
        ) : (
          <span className="text-neutral-400 font-mono">SKU-{product.id}</span>
        )}

        {product.inventory < 10 && product.inventory > 0 && (
          <span className="text-red-600 font-bold text-[10px]">Only {product.inventory} left!</span>
        )}
      </div>

      {/* Product Image */}
      <div className="w-full h-44 sm:h-52 bg-neutral-50 rounded flex items-center justify-center p-2 mb-3 overflow-hidden">
        <img
          src={imageSrc}
          alt={product.title}
          referrerPolicy="no-referrer"
          className="max-h-full max-w-full object-contain group-hover:scale-105 transition-transform duration-300"
          loading="lazy"
        />
      </div>

      {/* Content */}
      <div className="flex-1 flex flex-col">
        {/* Brand */}
        <span className="text-[11px] text-neutral-500 font-medium uppercase tracking-wide">
          {product.brand}
        </span>

        {/* Title */}
        <h3 className="text-sm font-medium text-neutral-900 line-clamp-2 hover:text-amber-700 transition mt-0.5 mb-1.5 leading-snug">
          {product.title}
        </h3>

        {/* Ratings & Reviews */}
        <div className="flex items-center gap-1.5 mb-2">
          <div className="flex items-center text-amber-500">
            {[...Array(5)].map((_, i) => (
              <Star
                key={i}
                className={`w-3.5 h-3.5 ${
                  i < Math.floor(product.rating)
                    ? 'fill-amber-400 text-amber-400'
                    : i < product.rating
                    ? 'fill-amber-200 text-amber-400'
                    : 'text-neutral-300'
                }`}
              />
            ))}
          </div>
          <span className="text-xs font-semibold text-amber-800">{product.rating}</span>
          <span className="text-xs text-neutral-500">({product.reviewCount.toLocaleString()})</span>
        </div>

        {/* Price */}
        <div className="flex items-baseline gap-1.5 mb-1.5">
          <span className="text-xl font-bold text-neutral-950">
            {formatPrice(product.price)}
          </span>
          <span className="text-xs text-neutral-500 line-through">
            {formatPrice(product.price * 1.25)}
          </span>
        </div>

        {/* Prime Badge & Delivery Promise */}
        <div className="flex items-center gap-1.5 text-xs text-neutral-700 mb-3">
          <span className="font-extrabold text-blue-600 tracking-tight italic">prime</span>
          <span className="text-[11px] text-neutral-600">FREE delivery <strong>Tomorrow</strong></span>
        </div>
      </div>

      {/* Add to Cart Button */}
      <button
        id={`add-to-cart-${product.id}`}
        onClick={handleAdd}
        disabled={product.inventory <= 0}
        className={`w-full py-2 px-3 rounded-full text-xs font-bold transition flex items-center justify-center gap-1.5 shadow-sm ${
          product.inventory <= 0
            ? 'bg-neutral-200 text-neutral-500 cursor-not-allowed'
            : added
            ? 'bg-emerald-600 text-white'
            : 'bg-amber-400 hover:bg-amber-500 text-neutral-900 active:scale-95'
        }`}
      >
        {added ? (
          <>
            <Check className="w-4 h-4" /> Added to Cart
          </>
        ) : product.inventory <= 0 ? (
          'Out of Stock'
        ) : (
          'Add to Cart'
        )}
      </button>
    </div>
  );
};
