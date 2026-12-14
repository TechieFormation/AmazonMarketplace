import React, { useState } from 'react';
import { 
  Search, ShoppingCart, MapPin, Globe, Bell, 
  ChevronDown, ShieldCheck, Store, User, LogOut, CheckCircle2, Zap
} from 'lucide-react';
import { useCart, Currency, Language } from '../context/CartContext.tsx';
import { useAuth } from '../context/AuthContext.tsx';
import { useNotifications } from '../context/NotificationContext.tsx';
import { UserRole } from '../types.ts';

interface HeaderProps {
  onSearch: (searchTerm: string, category: string) => void;
  selectedCategory: string;
  onOpenCart: () => void;
  onOpenOrders: () => void;
  onOpenApiDocs: () => void;
  currentView: 'marketplace' | 'seller' | 'admin';
  onChangeView: (view: 'marketplace' | 'seller' | 'admin') => void;
}

export const Header: React.FC<HeaderProps> = ({
  onSearch,
  selectedCategory,
  onOpenCart,
  onOpenOrders,
  onOpenApiDocs,
  currentView,
  onChangeView,
}) => {
  const { totalItems, currency, setCurrency, language, setLanguage, isOffline } = useCart();
  const { user, role, switchRole, signInWithGoogle, signOut } = useAuth();
  const { notifications, unreadCount, markAsRead } = useNotifications();

  const [searchTerm, setSearchTerm] = useState('');
  const [cat, setCat] = useState(selectedCategory || 'All');
  const [showRoleMenu, setShowRoleMenu] = useState(false);
  const [showLangMenu, setShowLangMenu] = useState(false);
  const [showNotifs, setShowNotifs] = useState(false);
  const [postalCode, setPostalCode] = useState('Seattle 98101');
  const [showLocationPrompt, setShowLocationPrompt] = useState(false);

  const categories = ['All', 'Electronics', 'Computers', 'Cameras', 'Home & Kitchen', 'Home & Office', 'Books & Readers'];

  const handleSearchSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    onSearch(searchTerm, cat);
  };

  const handleRoleSelect = (newRole: UserRole) => {
    switchRole(newRole);
    setShowRoleMenu(false);
    if (newRole === 'seller') onChangeView('seller');
    else if (newRole === 'admin') onChangeView('admin');
    else onChangeView('marketplace');
  };

  return (
    <header className="sticky top-0 z-40 bg-[#131921] text-white shadow-md select-none">
      {/* Offline Alert Banner if network goes down */}
      {isOffline && (
        <div id="offline-banner" className="bg-amber-600 text-black px-4 py-1.5 text-xs font-semibold flex items-center justify-center gap-2">
          <Zap className="w-3.5 h-3.5" />
          <span>Offline Mode: You are currently offline. Viewing cached Amazon Marketplace catalog and local cart.</span>
        </div>
      )}

      {/* Main Bar */}
      <div className="max-w-7xl mx-auto px-2 sm:px-4 py-2 flex items-center gap-2 sm:gap-4 justify-between">
        {/* Amazon Logo */}
        <div 
          id="amazon-logo-btn"
          onClick={() => onChangeView('marketplace')}
          className="flex items-center gap-1 cursor-pointer p-1.5 rounded hover:ring-1 hover:ring-white transition"
        >
          <div className="flex flex-col">
            <span className="text-xl sm:text-2xl font-black tracking-tight flex items-baseline">
              amazon<span className="text-amber-500 font-extrabold text-sm ml-0.5">.clone</span>
            </span>
            <span className="text-[9px] uppercase tracking-widest text-neutral-400 font-bold -mt-1">
              Marketplace
            </span>
          </div>
        </div>

        {/* Deliver To Pin (Desktop) */}
        <div 
          id="deliver-to-selector"
          onClick={() => setShowLocationPrompt(!showLocationPrompt)}
          className="hidden md:flex items-center gap-1 cursor-pointer p-1.5 rounded hover:ring-1 hover:ring-white transition relative"
        >
          <MapPin className="w-4 h-4 text-neutral-300 mt-1" />
          <div className="flex flex-col text-left">
            <span className="text-[11px] text-neutral-400 leading-tight">Deliver to</span>
            <span className="text-[13px] font-bold leading-tight">{postalCode}</span>
          </div>

          {showLocationPrompt && (
            <div className="absolute top-12 left-0 w-64 bg-white text-neutral-800 p-3 rounded-md shadow-xl border border-neutral-200 z-50">
              <p className="text-xs font-bold mb-2">Choose your delivery location</p>
              <input 
                type="text" 
                value={postalCode} 
                onChange={(e) => setPostalCode(e.target.value)} 
                className="w-full border border-neutral-300 rounded px-2 py-1 text-xs mb-2 text-neutral-900"
                placeholder="City or Postal Code"
              />
              <button 
                onClick={(e) => { e.stopPropagation(); setShowLocationPrompt(false); }}
                className="w-full bg-amber-400 hover:bg-amber-500 text-neutral-900 font-bold py-1 rounded text-xs"
              >
                Apply Location
              </button>
            </div>
          )}
        </div>

        {/* Search Bar */}
        <form onSubmit={handleSearchSubmit} className="flex-1 max-w-2xl flex items-center mx-1 sm:mx-2">
          <div className="relative flex w-full rounded-md shadow-sm">
            {/* Category Dropdown */}
            <select
              id="search-category-select"
              value={cat}
              onChange={(e) => {
                setCat(e.target.value);
                onSearch(searchTerm, e.target.value);
              }}
              className="hidden sm:block bg-neutral-200 hover:bg-neutral-300 text-neutral-800 text-xs px-2 py-2 rounded-l-md border-r border-neutral-300 outline-none cursor-pointer focus:ring-2 focus:ring-amber-500"
            >
              {categories.map((c) => (
                <option key={c} value={c} className="text-neutral-900">{c}</option>
              ))}
            </select>

            {/* Keyword Input */}
            <input
              id="search-input"
              type="text"
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
              placeholder="Search Amazon Marketplace..."
              className="flex-1 bg-white text-neutral-900 px-3 py-2 text-sm outline-none placeholder:text-neutral-500 sm:rounded-none rounded-l-md focus:ring-2 focus:ring-amber-500"
            />

            {/* Submit Button */}
            <button
              id="search-submit-btn"
              type="submit"
              className="bg-amber-400 hover:bg-amber-500 text-neutral-900 px-3 sm:px-4 py-2 rounded-r-md flex items-center justify-center transition cursor-pointer"
              title="Search"
            >
              <Search className="w-5 h-5 text-neutral-900" />
            </button>
          </div>
        </form>

        {/* Right Nav Icons & Selectors */}
        <div className="flex items-center gap-1 sm:gap-3">
          {/* Language & Currency Selector */}
          <div className="relative">
            <button
              id="lang-curr-btn"
              onClick={() => setShowLangMenu(!showLangMenu)}
              className="hidden lg:flex items-center gap-1 p-1.5 rounded hover:ring-1 hover:ring-white transition text-xs font-bold"
            >
              <Globe className="w-3.5 h-3.5 text-neutral-300" />
              <span>{language.toUpperCase()}</span>
              <span className="text-neutral-400">/</span>
              <span>{currency}</span>
              <ChevronDown className="w-3 h-3 text-neutral-400 ml-0.5" />
            </button>

            {showLangMenu && (
              <div className="absolute right-0 top-10 w-48 bg-white text-neutral-800 p-3 rounded-md shadow-2xl border border-neutral-200 z-50 text-xs">
                <div className="font-bold text-neutral-900 pb-1 border-b border-neutral-200 mb-2">Change Language</div>
                <div className="grid grid-cols-2 gap-1 mb-3">
                  {[
                    { code: 'en', label: 'English' },
                    { code: 'es', label: 'Español' },
                    { code: 'fr', label: 'Français' },
                    { code: 'de', label: 'Deutsch' },
                    { code: 'ja', label: '日本語' },
                    { code: 'hi', label: 'हिन्दी' },
                  ].map((l) => (
                    <button
                      key={l.code}
                      onClick={() => { setLanguage(l.code as Language); setShowLangMenu(false); }}
                      className={`text-left px-2 py-1 rounded ${language === l.code ? 'bg-amber-100 font-bold text-amber-900' : 'hover:bg-neutral-100'}`}
                    >
                      {l.label}
                    </button>
                  ))}
                </div>

                <div className="font-bold text-neutral-900 pb-1 border-b border-neutral-200 mb-2">Change Currency</div>
                <div className="grid grid-cols-3 gap-1">
                  {(['USD', 'EUR', 'GBP', 'JPY', 'CAD', 'INR'] as Currency[]).map((c) => (
                    <button
                      key={c}
                      onClick={() => { setCurrency(c); setShowLangMenu(false); }}
                      className={`text-center px-1 py-1 rounded font-mono ${currency === c ? 'bg-amber-100 font-bold text-amber-900' : 'hover:bg-neutral-100'}`}
                    >
                      {c}
                    </button>
                  ))}
                </div>
              </div>
            )}
          </div>

          {/* Account / Multi-Role Switcher */}
          <div className="relative">
            <button
              id="account-role-btn"
              onClick={() => setShowRoleMenu(!showRoleMenu)}
              className="flex items-center gap-1 p-1.5 rounded hover:ring-1 hover:ring-white transition text-left"
            >
              <div className="flex flex-col">
                <span className="text-[11px] text-neutral-300 leading-tight">
                  Hello, {user?.displayName ? user.displayName.split(' ')[0] : 'Sign in'}
                </span>
                <span className="text-[12px] font-bold leading-tight capitalize flex items-center gap-0.5">
                  {role === 'customer' ? 'Customer' : role === 'seller' ? 'Seller Hub' : 'Admin Ops'}
                  <ChevronDown className="w-3 h-3 text-neutral-400" />
                </span>
              </div>
            </button>

            {showRoleMenu && (
              <div className="absolute right-0 top-11 w-64 bg-white text-neutral-800 p-3 rounded-md shadow-2xl border border-neutral-200 z-50 text-xs">
                <div className="pb-2 border-b border-neutral-200 mb-2">
                  <span className="text-[11px] text-neutral-500 uppercase font-semibold">Active Account</span>
                  <div className="font-bold text-neutral-900 text-sm">{user?.displayName || 'Guest User'}</div>
                  <div className="text-neutral-500 text-[11px] truncate">{user?.email}</div>
                  <span className="inline-block bg-amber-100 text-amber-900 px-2 py-0.5 rounded text-[10px] font-bold mt-1 uppercase">
                    Role: {role}
                  </span>
                </div>

                <div className="font-bold text-neutral-700 mb-1.5">Switch Operational Module:</div>
                <div className="space-y-1 mb-3">
                  <button
                    id="role-customer-btn"
                    onClick={() => handleRoleSelect('customer')}
                    className={`w-full flex items-center justify-between px-2 py-1.5 rounded text-left ${role === 'customer' && currentView === 'marketplace' ? 'bg-amber-100 font-bold text-amber-900' : 'hover:bg-neutral-100'}`}
                  >
                    <span className="flex items-center gap-1.5">
                      <User className="w-3.5 h-3.5 text-neutral-600" /> Customer Shopping View
                    </span>
                    {role === 'customer' && <CheckCircle2 className="w-3.5 h-3.5 text-amber-600" />}
                  </button>

                  <button
                    id="role-seller-btn"
                    onClick={() => handleRoleSelect('seller')}
                    className={`w-full flex items-center justify-between px-2 py-1.5 rounded text-left ${currentView === 'seller' ? 'bg-amber-100 font-bold text-amber-900' : 'hover:bg-neutral-100'}`}
                  >
                    <span className="flex items-center gap-1.5">
                      <Store className="w-3.5 h-3.5 text-neutral-600" /> Seller Central (Campaigns & Balance)
                    </span>
                    {role === 'seller' && <CheckCircle2 className="w-3.5 h-3.5 text-amber-600" />}
                  </button>

                  <button
                    id="role-admin-btn"
                    onClick={() => handleRoleSelect('admin')}
                    className={`w-full flex items-center justify-between px-2 py-1.5 rounded text-left ${currentView === 'admin' ? 'bg-amber-100 font-bold text-amber-900' : 'hover:bg-neutral-100'}`}
                  >
                    <span className="flex items-center gap-1.5">
                      <ShieldCheck className="w-3.5 h-3.5 text-neutral-600" /> Admin Ops (20% Commissions & Support)
                    </span>
                    {role === 'admin' && <CheckCircle2 className="w-3.5 h-3.5 text-amber-600" />}
                  </button>
                </div>

                <div className="pt-2 border-t border-neutral-200 flex flex-col gap-1.5">
                  <button
                    id="google-signin-btn"
                    onClick={() => { signInWithGoogle(); setShowRoleMenu(false); }}
                    className="w-full bg-blue-600 hover:bg-blue-700 text-white py-1.5 rounded font-medium text-xs flex items-center justify-center gap-1.5"
                  >
                    <span>Sign in with Google</span>
                  </button>
                  <button
                    id="signout-btn"
                    onClick={() => { signOut(); setShowRoleMenu(false); }}
                    className="w-full text-neutral-600 hover:text-neutral-900 hover:bg-neutral-100 py-1 rounded text-xs flex items-center justify-center gap-1"
                  >
                    <LogOut className="w-3 h-3" /> Reset / Sign Out
                  </button>
                </div>
              </div>
            )}
          </div>

          {/* Orders & Tracking */}
          <button
            id="orders-tracking-btn"
            onClick={onOpenOrders}
            className="hidden sm:flex flex-col text-left p-1.5 rounded hover:ring-1 hover:ring-white transition"
          >
            <span className="text-[11px] text-neutral-300 leading-tight">Returns</span>
            <span className="text-[12px] font-bold leading-tight">& Orders</span>
          </button>

          {/* Notifications Bell */}
          <div className="relative">
            <button
              id="notifications-btn"
              onClick={() => setShowNotifs(!showNotifs)}
              className="relative p-1.5 rounded hover:ring-1 hover:ring-white transition"
              title="Notifications"
            >
              <Bell className="w-5 h-5 text-neutral-200" />
              {unreadCount > 0 && (
                <span className="absolute -top-0.5 -right-0.5 bg-amber-500 text-neutral-900 font-black text-[10px] w-4 h-4 rounded-full flex items-center justify-center">
                  {unreadCount}
                </span>
              )}
            </button>

            {showNotifs && (
              <div className="absolute right-0 top-11 w-80 bg-white text-neutral-800 rounded-md shadow-2xl border border-neutral-200 z-50 text-xs overflow-hidden">
                <div className="p-3 bg-neutral-100 font-bold flex items-center justify-between border-b border-neutral-200">
                  <span>Real-Time Notifications ({unreadCount} new)</span>
                  <span className="text-[11px] text-amber-700 font-normal">Push Enabled</span>
                </div>
                <div className="max-h-72 overflow-y-auto divide-y divide-neutral-100">
                  {notifications.length === 0 ? (
                    <div className="p-4 text-center text-neutral-500">No new notifications</div>
                  ) : (
                    notifications.map((n) => (
                      <div 
                        key={n.id} 
                        onClick={() => { markAsRead(n.id); if (n.type === 'delivery' || n.type === 'order') onOpenOrders(); }}
                        className={`p-3 cursor-pointer transition ${n.read ? 'bg-white opacity-70' : 'bg-amber-50/50 hover:bg-amber-50'}`}
                      >
                        <div className="font-bold text-neutral-900 mb-0.5">{n.title}</div>
                        <p className="text-[11px] text-neutral-600 line-clamp-2">{n.body}</p>
                        <span className="text-[9px] text-neutral-400 mt-1 block">
                          {new Date(n.createdAt).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
                        </span>
                      </div>
                    ))
                  )}
                </div>
              </div>
            )}
          </div>

          {/* Cart Icon & Counter */}
          <button
            id="header-cart-btn"
            onClick={onOpenCart}
            className="flex items-center gap-1.5 p-1.5 rounded hover:ring-1 hover:ring-white transition"
          >
            <div className="relative">
              <ShoppingCart className="w-6 h-6 text-white" />
              <span className="absolute -top-1.5 -right-1.5 bg-amber-500 text-neutral-900 font-black text-xs w-5 h-5 rounded-full flex items-center justify-center">
                {totalItems}
              </span>
            </div>
            <span className="hidden sm:inline font-bold text-sm text-neutral-200">Cart</span>
          </button>
        </div>
      </div>

      {/* Subheader category navigation bar */}
      <div className="bg-[#232f3e] text-neutral-200 text-xs font-medium px-2 sm:px-4 py-1.5 flex items-center gap-4 overflow-x-auto whitespace-nowrap scrollbar-none border-t border-neutral-700">
        <button 
          id="nav-all-btn"
          onClick={() => { onChangeView('marketplace'); onSearch('', 'All'); }}
          className="flex items-center gap-1 hover:text-white transition font-bold"
        >
          <span>☰ All</span>
        </button>

        {['Electronics', 'Computers', 'Cameras', 'Home & Kitchen', 'Books & Readers'].map((c) => (
          <button
            key={c}
            onClick={() => { onChangeView('marketplace'); onSearch('', c); }}
            className={`hover:text-white transition ${selectedCategory === c && currentView === 'marketplace' ? 'text-amber-400 font-bold underline' : ''}`}
          >
            {c}
          </button>
        ))}

        <button 
          id="nav-deals-btn"
          onClick={() => { onChangeView('marketplace'); onSearch('', 'All'); }}
          className="hover:text-amber-300 font-semibold"
        >
          Today's Deals
        </button>

        <button 
          id="nav-seller-portal-btn"
          onClick={() => onChangeView('seller')}
          className={`flex items-center gap-1 hover:text-white transition px-2 py-0.5 rounded ${currentView === 'seller' ? 'bg-amber-500 text-neutral-950 font-bold' : 'text-amber-400'}`}
        >
          <Store className="w-3 h-3" /> Seller Central
        </button>

        <button 
          id="nav-admin-portal-btn"
          onClick={() => onChangeView('admin')}
          className={`flex items-center gap-1 hover:text-white transition px-2 py-0.5 rounded ${currentView === 'admin' ? 'bg-amber-500 text-neutral-950 font-bold' : 'text-cyan-300'}`}
        >
          <ShieldCheck className="w-3 h-3" /> Admin Hub
        </button>

        <button 
          id="nav-api-sync-btn"
          onClick={onOpenApiDocs}
          className="hover:text-white transition text-neutral-400 flex items-center gap-1"
        >
          Marketplace API Sync
        </button>
      </div>
    </header>
  );
};
