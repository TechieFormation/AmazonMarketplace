import React from 'react';
import { Home, Grid, ShoppingBag, ShoppingCart, UserCheck } from 'lucide-react';
import { useCart } from '../context/CartContext.tsx';

interface MobileBottomNavProps {
  currentView: 'marketplace' | 'seller' | 'admin';
  onChangeView: (view: 'marketplace' | 'seller' | 'admin') => void;
  onOpenCart: () => void;
  onOpenOrders: () => void;
}

export const MobileBottomNav: React.FC<MobileBottomNavProps> = ({
  currentView,
  onChangeView,
  onOpenCart,
  onOpenOrders,
}) => {
  const { totalItems } = useCart();

  return (
    <nav className="sm:hidden fixed bottom-0 left-0 right-0 z-40 bg-[#131921] border-t border-neutral-800 text-white flex items-center justify-around py-1.5 px-2">
      <button
        id="mobile-nav-home"
        onClick={() => onChangeView('marketplace')}
        className={`flex flex-col items-center justify-center p-1 ${currentView === 'marketplace' ? 'text-amber-400' : 'text-neutral-400'}`}
      >
        <Home className="w-5 h-5" />
        <span className="text-[10px] mt-0.5">Shop</span>
      </button>

      <button
        id="mobile-nav-orders"
        onClick={onOpenOrders}
        className="flex flex-col items-center justify-center p-1 text-neutral-400 hover:text-white"
      >
        <ShoppingBag className="w-5 h-5" />
        <span className="text-[10px] mt-0.5">Orders</span>
      </button>

      <button
        id="mobile-nav-cart"
        onClick={onOpenCart}
        className="flex flex-col items-center justify-center p-1 relative text-neutral-400 hover:text-white"
      >
        <div className="relative">
          <ShoppingCart className="w-5 h-5" />
          {totalItems > 0 && (
            <span className="absolute -top-1.5 -right-2 bg-amber-500 text-neutral-900 font-extrabold text-[9px] w-4 h-4 rounded-full flex items-center justify-center">
              {totalItems}
            </span>
          )}
        </div>
        <span className="text-[10px] mt-0.5">Cart</span>
      </button>

      <button
        id="mobile-nav-seller"
        onClick={() => onChangeView('seller')}
        className={`flex flex-col items-center justify-center p-1 ${currentView === 'seller' ? 'text-amber-400' : 'text-neutral-400'}`}
      >
        <Grid className="w-5 h-5" />
        <span className="text-[10px] mt-0.5">Seller</span>
      </button>

      <button
        id="mobile-nav-admin"
        onClick={() => onChangeView('admin')}
        className={`flex flex-col items-center justify-center p-1 ${currentView === 'admin' ? 'text-amber-400' : 'text-neutral-400'}`}
      >
        <UserCheck className="w-5 h-5" />
        <span className="text-[10px] mt-0.5">Admin</span>
      </button>
    </nav>
  );
};
