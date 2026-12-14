import React from 'react';
import { X, Trash2, ShoppingBag, ShieldCheck, CheckCircle, ArrowRight } from 'lucide-react';
import { useCart } from '../context/CartContext.tsx';

interface CartDrawerProps {
  isOpen: boolean;
  onClose: () => void;
  onProceedToCheckout: () => void;
}

export const CartDrawer: React.FC<CartDrawerProps> = ({
  isOpen,
  onClose,
  onProceedToCheckout,
}) => {
  const { cart, removeFromCart, updateQuantity, subtotal, totalItems, formatPrice } = useCart();

  if (!isOpen) return null;

  const freeShippingThreshold = 35;
  const qualifiesForFreeShipping = subtotal >= freeShippingThreshold;
  const remainingForFreeShipping = Math.max(0, freeShippingThreshold - subtotal);
  const progressPercent = Math.min(100, (subtotal / freeShippingThreshold) * 100);

  return (
    <div className="fixed inset-0 z-50 bg-black/60 backdrop-blur-xs flex justify-end">
      <div className="bg-white w-full max-w-md h-full flex flex-col shadow-2xl animate-in slide-in-from-right duration-300">
        {/* Header */}
        <div className="p-4 bg-neutral-900 text-white flex items-center justify-between">
          <div className="flex items-center gap-2">
            <ShoppingBag className="w-5 h-5 text-amber-400" />
            <h2 className="font-bold text-sm">Shopping Cart ({totalItems} items)</h2>
          </div>
          <button
            id="close-cart-btn"
            onClick={onClose}
            className="p-1 rounded-full hover:bg-neutral-800 text-neutral-400 hover:text-white"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Free Shipping Progress */}
        <div className="p-3 bg-amber-50 border-b border-amber-200 text-xs">
          {qualifiesForFreeShipping ? (
            <div className="flex items-center gap-1.5 text-emerald-800 font-bold">
              <CheckCircle className="w-4 h-4 text-emerald-600 shrink-0" />
              <span>Your order qualifies for <strong>FREE Prime Delivery!</strong></span>
            </div>
          ) : (
            <div>
              <p className="text-neutral-700">
                Add <strong className="text-amber-900">{formatPrice(remainingForFreeShipping)}</strong> of eligible items to qualify for <strong>FREE Delivery</strong>.
              </p>
              <div className="w-full bg-neutral-200 h-2 rounded-full mt-2 overflow-hidden">
                <div 
                  className="bg-amber-500 h-full rounded-full transition-all duration-300"
                  style={{ width: `${progressPercent}%` }}
                />
              </div>
            </div>
          )}
        </div>

        {/* Item List */}
        <div className="flex-1 overflow-y-auto p-4 divide-y divide-neutral-100">
          {cart.length === 0 ? (
            <div className="h-64 flex flex-col items-center justify-center text-center text-neutral-500">
              <ShoppingBag className="w-12 h-12 text-neutral-300 mb-2" />
              <p className="font-semibold text-sm">Your Amazon Cart is empty</p>
              <p className="text-xs text-neutral-400 mt-1">Explore our catalog and find great deals today.</p>
            </div>
          ) : (
            cart.map(({ product, quantity }) => (
              <div key={product.id} className="py-4 flex gap-3 text-xs">
                <img
                  src={product.images[0] || 'https://images.unsplash.com/photo-1526170375885-4d8ecf77b99f?auto=format&fit=crop&w=200&q=80'}
                  alt={product.title}
                  referrerPolicy="no-referrer"
                  className="w-16 h-16 object-contain bg-neutral-50 p-1 rounded border border-neutral-200 shrink-0"
                />
                <div className="flex-1 flex flex-col justify-between">
                  <div>
                    <h4 className="font-semibold text-neutral-900 line-clamp-2 leading-tight">
                      {product.title}
                    </h4>
                    <span className="text-[11px] text-emerald-700 font-medium">In Stock</span>
                    <div className="text-xs font-bold text-neutral-900 mt-1">
                      {formatPrice(product.price * quantity)}
                    </div>
                  </div>

                  <div className="flex items-center justify-between mt-2 pt-1 border-t border-neutral-50">
                    {/* Quantity Selector */}
                    <div className="flex items-center border border-neutral-300 rounded bg-neutral-50">
                      <button
                        onClick={() => updateQuantity(product.id, quantity - 1)}
                        className="px-2 py-0.5 hover:bg-neutral-200 font-bold"
                      >
                        -
                      </button>
                      <span className="px-2 py-0.5 font-bold">{quantity}</span>
                      <button
                        onClick={() => updateQuantity(product.id, quantity + 1)}
                        className="px-2 py-0.5 hover:bg-neutral-200 font-bold"
                      >
                        +
                      </button>
                    </div>

                    <button
                      onClick={() => removeFromCart(product.id)}
                      className="text-red-600 hover:text-red-800 flex items-center gap-0.5 text-[11px]"
                    >
                      <Trash2 className="w-3.5 h-3.5" /> Delete
                    </button>
                  </div>
                </div>
              </div>
            ))
          )}
        </div>

        {/* Footer Checkout */}
        {cart.length > 0 && (
          <div className="p-4 bg-neutral-50 border-t border-neutral-200 space-y-3">
            <div className="flex items-baseline justify-between text-sm">
              <span className="text-neutral-600">Subtotal ({totalItems} items):</span>
              <span className="text-xl font-black text-neutral-950">{formatPrice(subtotal)}</span>
            </div>

            <button
              id="proceed-to-checkout-btn"
              onClick={() => {
                onClose();
                onProceedToCheckout();
              }}
              className="w-full bg-amber-400 hover:bg-amber-500 text-neutral-950 font-bold py-3 px-4 rounded-full text-xs shadow-md transition flex items-center justify-center gap-2 cursor-pointer active:scale-95"
            >
              <span>Proceed to Checkout</span>
              <ArrowRight className="w-4 h-4" />
            </button>

            <div className="flex items-center justify-center gap-1.5 text-[11px] text-neutral-500">
              <ShieldCheck className="w-3.5 h-3.5 text-emerald-600" />
              <span>Secure 256-Bit SSL Encrypted Checkout</span>
            </div>
          </div>
        )}
      </div>
    </div>
  );
};
