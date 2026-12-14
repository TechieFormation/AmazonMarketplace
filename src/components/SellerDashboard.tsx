import React, { useState, useEffect } from 'react';
import { 
  Store, DollarSign, Package, TrendingUp, Megaphone, 
  Plus, Edit, CheckCircle, AlertTriangle, Play, Pause, RefreshCw 
} from 'lucide-react';
import { Product, Campaign, Seller } from '../types.ts';
import { useCart } from '../context/CartContext.tsx';
import { useNotifications } from '../context/NotificationContext.tsx';
import { safeFetchJson } from '../lib/safeFetch.ts';

export const SellerDashboard: React.FC = () => {
  const { formatPrice } = useCart();
  const { addLocalAlert } = useNotifications();

  const [sellerData, setSellerData] = useState<{
    seller: Seller;
    stats: any;
    products: Product[];
    campaigns: Campaign[];
    settlements: any[];
  } | null>(null);

  const [activeTab, setActiveTab] = useState<'overview' | 'inventory' | 'campaigns' | 'settlements'>('overview');
  const [loading, setLoading] = useState(true);

  // New product form modal state
  const [showAddProduct, setShowAddProduct] = useState(false);
  const [newProd, setNewProd] = useState({
    title: '',
    category: 'Electronics',
    brand: 'Anker Innovations',
    price: 49.99,
    inventory: 100,
    description: '',
    imageUrl: 'https://images.unsplash.com/photo-1546868871-7041f2a55e12?auto=format&fit=crop&w=800&q=80',
  });

  // New ad campaign modal state
  const [showNewCampaign, setShowNewCampaign] = useState(false);
  const [newCamp, setNewCamp] = useState({
    productId: 0,
    campaignName: '',
    dailyBudget: 25.00,
  });

  const fetchSellerData = () => {
    setLoading(true);
    safeFetchJson<any>('/api/seller/dashboard')
      .then(data => {
        if (data) {
          setSellerData(data);
          if (data.products && data.products.length > 0) {
            setNewCamp(prev => ({ ...prev, productId: data.products[0].id }));
          }
        }
        setLoading(false);
      })
      .catch(err => {
        console.error(err);
        setLoading(false);
      });
  };

  useEffect(() => {
    fetchSellerData();
  }, []);

  const handleCreateProduct = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      const res = await fetch('/api/products', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          title: newProd.title,
          category: newProd.category,
          brand: newProd.brand,
          price: Number(newProd.price),
          inventory: Number(newProd.inventory),
          description: newProd.description,
          images: [newProd.imageUrl],
          sellerId: sellerData?.seller.id,
        }),
      });

      if (res.ok) {
        addLocalAlert('Product Published', `Your product "${newProd.title}" is now live on Amazon Marketplace!`, 'system');
        setShowAddProduct(false);
        fetchSellerData();
      }
    } catch (e) {
      console.error(e);
    }
  };

  const handleCreateCampaign = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      const res = await fetch('/api/seller/campaigns', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(newCamp),
      });

      if (res.ok) {
        addLocalAlert('Campaign Launched', `Sponsored Product campaign "${newCamp.campaignName}" is now active!`, 'campaign');
        setShowNewCampaign(false);
        fetchSellerData();
      }
    } catch (e) {
      console.error(e);
    }
  };

  const handleToggleCampaign = async (campId: number, currentStatus: string) => {
    const nextStatus = currentStatus === 'active' ? 'paused' : 'active';
    try {
      await fetch(`/api/seller/campaigns/${campId}`, {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ status: nextStatus }),
      });
      fetchSellerData();
    } catch (e) {
      console.error(e);
    }
  };

  const handleUpdateStock = async (prodId: number, currentStock: number) => {
    const newStock = prompt('Enter new inventory level:', String(currentStock));
    if (newStock === null || isNaN(Number(newStock))) return;

    try {
      await fetch(`/api/products/${prodId}`, {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ inventory: Number(newStock) }),
      });
      fetchSellerData();
    } catch (e) {
      console.error(e);
    }
  };

  if (loading) {
    return <div className="p-12 text-center text-neutral-500 text-xs">Loading Seller Central Portal...</div>;
  }

  if (!sellerData) {
    return <div className="p-12 text-center text-neutral-500 text-xs">No active seller store found.</div>;
  }

  const { seller, stats, products, campaigns, settlements } = sellerData;
  const commissionPercentage = ((seller.commissionRate || 0.20) * 100).toFixed(1);

  return (
    <div className="max-w-7xl mx-auto px-4 py-6">
      {/* Seller Header */}
      <div className="bg-[#131921] text-white p-5 rounded-2xl mb-6 shadow-md flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div>
          <div className="flex items-center gap-2 mb-1">
            <Store className="w-5 h-5 text-amber-400" />
            <h1 className="text-xl font-bold">{seller.storeName}</h1>
            <span className="bg-emerald-500/20 text-emerald-300 text-[10px] font-bold px-2 py-0.5 rounded uppercase">
              {seller.status}
            </span>
          </div>
          <p className="text-xs text-neutral-300 max-w-xl">{seller.description}</p>
        </div>

        {/* Financial & Commission Tag */}
        <div className="flex items-center gap-3 bg-neutral-800/80 p-3 rounded-xl border border-neutral-700 text-xs">
          <div>
            <div className="text-neutral-400 text-[10px]">Seller Commission Rate</div>
            <div className="font-mono font-bold text-amber-400 text-sm">{commissionPercentage}%</div>
            <div className="text-[10px] text-neutral-400">Admin Managed Rate</div>
          </div>
          <div className="border-l border-neutral-700 pl-3">
            <div className="text-neutral-400 text-[10px]">Available Balance</div>
            <div className="font-mono font-bold text-emerald-400 text-sm">{formatPrice(seller.balance)}</div>
            <div className="text-[10px] text-neutral-400">Ready for Settlement</div>
          </div>
        </div>
      </div>

      {/* Tabs */}
      <div className="flex gap-2 border-b border-neutral-200 mb-6 text-xs font-bold">
        {[
          { id: 'overview', label: 'Dashboard & Metrics', icon: TrendingUp },
          { id: 'inventory', label: `Inventory Management (${products.length})`, icon: Package },
          { id: 'campaigns', label: `Amazon Sponsored Ads (${campaigns.length})`, icon: Megaphone },
          { id: 'settlements', label: 'Settlement & Payouts', icon: DollarSign },
        ].map(t => {
          const Icon = t.icon;
          return (
            <button
              key={t.id}
              onClick={() => setActiveTab(t.id as any)}
              className={`flex items-center gap-1.5 pb-3 px-3 transition border-b-2 ${
                activeTab === t.id
                  ? 'border-amber-500 text-amber-700 font-extrabold'
                  : 'border-transparent text-neutral-500 hover:text-neutral-900'
              }`}
            >
              <Icon className="w-4 h-4" />
              <span>{t.label}</span>
            </button>
          );
        })}
      </div>

      {/* TAB 1: OVERVIEW */}
      {activeTab === 'overview' && (
        <div className="space-y-6">
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4 text-xs">
            <div className="bg-white p-4 rounded-xl border border-neutral-200 shadow-xs">
              <span className="text-neutral-500 uppercase font-semibold text-[10px]">Gross Marketplace Sales</span>
              <div className="text-2xl font-black text-neutral-900 mt-1">{formatPrice(stats.totalGrossSales)}</div>
              <span className="text-emerald-600 font-bold text-[10px]">Total customer orders placed</span>
            </div>

            <div className="bg-white p-4 rounded-xl border border-neutral-200 shadow-xs">
              <span className="text-neutral-500 uppercase font-semibold text-[10px]">Platform Commission Paid</span>
              <div className="text-2xl font-black text-neutral-900 mt-1">{formatPrice(stats.totalCommissionPaid)}</div>
              <span className="text-amber-800 text-[10px]">Based on {commissionPercentage}% commission tier</span>
            </div>

            <div className="bg-white p-4 rounded-xl border border-neutral-200 shadow-xs">
              <span className="text-neutral-500 uppercase font-semibold text-[10px]">Current Seller Balance</span>
              <div className="text-2xl font-black text-emerald-600 mt-1">{formatPrice(seller.balance)}</div>
              <span className="text-neutral-500 text-[10px]">Automated bi-weekly cycle</span>
            </div>

            <div className="bg-white p-4 rounded-xl border border-neutral-200 shadow-xs">
              <span className="text-neutral-500 uppercase font-semibold text-[10px]">Catalog Inventory</span>
              <div className="text-2xl font-black text-neutral-900 mt-1">{stats.totalProducts} items</div>
              <span className="text-neutral-500 text-[10px]">Active in Amazon catalog</span>
            </div>
          </div>

          <div className="bg-amber-50/60 p-4 rounded-xl border border-amber-200 text-xs flex items-center justify-between">
            <div className="flex items-center gap-2">
              <Megaphone className="w-5 h-5 text-amber-700" />
              <div>
                <span className="font-bold text-neutral-900">Amazon Sponsored Products & Ad Campaigns</span>
                <p className="text-neutral-600 text-[11px]">Boost your product visibility with pay-per-click Amazon search placement.</p>
              </div>
            </div>
            <button
              onClick={() => { setActiveTab('campaigns'); setShowNewCampaign(true); }}
              className="bg-amber-400 hover:bg-amber-500 text-neutral-950 font-bold px-3 py-1.5 rounded-lg text-xs"
            >
              + Launch Ad Campaign
            </button>
          </div>
        </div>
      )}

      {/* TAB 2: INVENTORY MANAGEMENT */}
      {activeTab === 'inventory' && (
        <div className="bg-white rounded-xl border border-neutral-200 shadow-xs overflow-hidden text-xs">
          <div className="p-4 bg-neutral-50 border-b border-neutral-200 flex items-center justify-between">
            <span className="font-bold text-neutral-800">Your Active Product Catalog</span>
            <button
              id="add-product-modal-btn"
              onClick={() => setShowAddProduct(true)}
              className="bg-amber-400 hover:bg-amber-500 text-neutral-950 font-bold px-3 py-1.5 rounded-lg flex items-center gap-1.5 shadow-xs"
            >
              <Plus className="w-4 h-4" /> Add Product
            </button>
          </div>

          <div className="overflow-x-auto">
            <table className="w-full text-left">
              <thead className="bg-neutral-100 text-neutral-600 font-semibold border-b border-neutral-200 text-[11px]">
                <tr>
                  <th className="p-3">Product</th>
                  <th className="p-3">Category</th>
                  <th className="p-3">Price</th>
                  <th className="p-3">Inventory Level</th>
                  <th className="p-3">Rating</th>
                  <th className="p-3">Sponsored</th>
                  <th className="p-3">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-neutral-100">
                {products.map((p) => (
                  <tr key={p.id} className="hover:bg-neutral-50">
                    <td className="p-3 flex items-center gap-2.5 max-w-xs">
                      <img src={p.images[0]} alt="" referrerPolicy="no-referrer" className="w-10 h-10 object-contain bg-neutral-50 p-1 rounded border border-neutral-200 shrink-0" />
                      <div>
                        <div className="font-bold text-neutral-900 line-clamp-1">{p.title}</div>
                        <span className="text-neutral-400 text-[10px]">SKU-{p.id}</span>
                      </div>
                    </td>
                    <td className="p-3 text-neutral-600">{p.category}</td>
                    <td className="p-3 font-bold text-neutral-900">{formatPrice(p.price)}</td>
                    <td className="p-3">
                      <span className={`font-bold ${p.inventory < 20 ? 'text-red-600' : 'text-emerald-700'}`}>
                        {p.inventory} units
                      </span>
                    </td>
                    <td className="p-3 text-amber-700 font-semibold">★ {p.rating} ({p.reviewCount})</td>
                    <td className="p-3">
                      {p.isSponsored ? (
                        <span className="bg-amber-100 text-amber-900 px-2 py-0.5 rounded font-bold text-[10px]">Active</span>
                      ) : (
                        <span className="text-neutral-400 text-[10px]">None</span>
                      )}
                    </td>
                    <td className="p-3">
                      <button
                        onClick={() => handleUpdateStock(p.id, p.inventory)}
                        className="text-amber-700 hover:text-amber-900 font-bold underline text-[11px]"
                      >
                        Adjust Stock
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* TAB 3: AMAZON SPONSORED ADS & CAMPAIGNS */}
      {activeTab === 'campaigns' && (
        <div className="space-y-4">
          <div className="flex items-center justify-between">
            <div>
              <h3 className="font-bold text-neutral-900 text-sm">Amazon Sponsored Products & Featured Campaigns</h3>
              <p className="text-xs text-neutral-500">Run pay-per-click ad placements to display your items at the top of Amazon searches.</p>
            </div>
            <button
              onClick={() => setShowNewCampaign(true)}
              className="bg-amber-400 hover:bg-amber-500 text-neutral-950 font-bold px-3 py-1.5 rounded-lg text-xs flex items-center gap-1.5 shadow-xs"
            >
              <Plus className="w-4 h-4" /> Launch Campaign
            </button>
          </div>

          <div className="bg-white rounded-xl border border-neutral-200 overflow-hidden text-xs shadow-xs">
            <table className="w-full text-left">
              <thead className="bg-neutral-100 text-neutral-600 font-semibold border-b border-neutral-200 text-[11px]">
                <tr>
                  <th className="p-3">Campaign Name</th>
                  <th className="p-3">Daily Budget</th>
                  <th className="p-3">Spent</th>
                  <th className="p-3">Impressions</th>
                  <th className="p-3">Clicks (CTR)</th>
                  <th className="p-3">Ad Sales</th>
                  <th className="p-3">ACoS</th>
                  <th className="p-3">Status</th>
                  <th className="p-3">Control</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-neutral-100">
                {campaigns.length === 0 ? (
                  <tr>
                    <td colSpan={9} className="p-8 text-center text-neutral-500">
                      No ad campaigns active. Launch an ad to sponsor your product on search results!
                    </td>
                  </tr>
                ) : (
                  campaigns.map(c => {
                    const ctr = c.impressions > 0 ? ((c.clicks / c.impressions) * 100).toFixed(2) : '0.00';
                    const acos = (c.sales && c.sales > 0 && c.spent) ? ((c.spent / c.sales) * 100).toFixed(1) : '—';
                    return (
                      <tr key={c.id} className="hover:bg-neutral-50">
                        <td className="p-3 font-bold text-neutral-900">{c.campaignName}</td>
                        <td className="p-3 font-mono">{formatPrice(c.dailyBudget)}/day</td>
                        <td className="p-3 font-mono text-neutral-600">{formatPrice(c.spent || 0)}</td>
                        <td className="p-3 font-mono">{(c.impressions || 0).toLocaleString()}</td>
                        <td className="p-3 font-mono">{c.clicks || 0} ({ctr}%)</td>
                        <td className="p-3 font-mono text-emerald-700 font-bold">{formatPrice(c.sales || 0)}</td>
                        <td className="p-3 font-mono text-neutral-700">{acos}%</td>
                        <td className="p-3">
                          <span className={`px-2 py-0.5 rounded text-[10px] font-bold uppercase ${c.status === 'active' ? 'bg-emerald-100 text-emerald-800' : 'bg-neutral-200 text-neutral-700'}`}>
                            {c.status}
                          </span>
                        </td>
                        <td className="p-3">
                          <button
                            onClick={() => handleToggleCampaign(c.id, c.status)}
                            className="p-1 hover:bg-neutral-200 rounded text-neutral-700"
                            title={c.status === 'active' ? 'Pause Campaign' : 'Activate Campaign'}
                          >
                            {c.status === 'active' ? <Pause className="w-4 h-4 text-amber-700" /> : <Play className="w-4 h-4 text-emerald-600" />}
                          </button>
                        </td>
                      </tr>
                    );
                  })
                )}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* TAB 4: SETTLEMENTS & PAYOUTS */}
      {activeTab === 'settlements' && (
        <div className="bg-white rounded-xl border border-neutral-200 p-6 shadow-xs text-xs space-y-4">
          <div className="flex items-center justify-between pb-4 border-b border-neutral-200">
            <div>
              <h3 className="font-bold text-neutral-900 text-sm">Automated Transaction Settlements</h3>
              <p className="text-neutral-500 text-xs">Platform automatically reconciles sales minus {commissionPercentage}% commission and deposits payouts.</p>
            </div>
            <div className="text-right">
              <span className="text-neutral-400 text-[10px]">Unsettled Balance:</span>
              <div className="text-lg font-black text-emerald-600">{formatPrice(seller.balance)}</div>
            </div>
          </div>

          <div className="space-y-2">
            <div className="font-bold text-neutral-800">Historical Settlement Cycles</div>
            {settlements.length === 0 ? (
              <div className="p-4 bg-neutral-50 rounded text-neutral-500">
                No previous cycles completed. All current customer purchases accumulate in your live balance.
              </div>
            ) : (
              settlements.map((s) => (
                <div key={s.id} className="p-3 bg-neutral-50 rounded-lg flex items-center justify-between border border-neutral-100">
                  <div>
                    <span className="font-bold text-neutral-900">{s.period}</span>
                    <div className="text-[11px] text-neutral-500">Platform Commission Deducted: {formatPrice(s.commissionDeducted)}</div>
                  </div>
                  <div className="text-right">
                    <span className="font-bold font-mono text-neutral-900 text-sm">{formatPrice(s.amount)}</span>
                    <div className="text-emerald-700 font-bold text-[10px] uppercase">{s.status}</div>
                  </div>
                </div>
              ))
            )}
          </div>
        </div>
      )}

      {/* Modal: Add Product */}
      {showAddProduct && (
        <div className="fixed inset-0 z-50 bg-black/60 flex items-center justify-center p-3">
          <div className="bg-white rounded-xl max-w-lg w-full p-6 text-xs shadow-2xl relative">
            <h3 className="text-base font-bold text-neutral-900 mb-4">Add Product to Amazon Catalog</h3>
            <form onSubmit={handleCreateProduct} className="space-y-3">
              <div>
                <label className="block text-neutral-600 mb-1">Product Title</label>
                <input
                  type="text"
                  required
                  value={newProd.title}
                  onChange={(e) => setNewProd({ ...newProd, title: e.target.value })}
                  placeholder="e.g. Wireless Ergonomic Vertical Mouse"
                  className="w-full border border-neutral-300 rounded p-2"
                />
              </div>

              <div className="grid grid-cols-2 gap-2">
                <div>
                  <label className="block text-neutral-600 mb-1">Category</label>
                  <select
                    value={newProd.category}
                    onChange={(e) => setNewProd({ ...newProd, category: e.target.value })}
                    className="w-full border border-neutral-300 rounded p-2"
                  >
                    <option value="Electronics">Electronics</option>
                    <option value="Computers">Computers</option>
                    <option value="Cameras">Cameras</option>
                    <option value="Home & Kitchen">Home & Kitchen</option>
                    <option value="Books & Readers">Books & Readers</option>
                  </select>
                </div>
                <div>
                  <label className="block text-neutral-600 mb-1">Price (USD)</label>
                  <input
                    type="number"
                    step="0.01"
                    required
                    value={newProd.price}
                    onChange={(e) => setNewProd({ ...newProd, price: Number(e.target.value) })}
                    className="w-full border border-neutral-300 rounded p-2"
                  />
                </div>
              </div>

              <div className="grid grid-cols-2 gap-2">
                <div>
                  <label className="block text-neutral-600 mb-1">Brand</label>
                  <input
                    type="text"
                    required
                    value={newProd.brand}
                    onChange={(e) => setNewProd({ ...newProd, brand: e.target.value })}
                    className="w-full border border-neutral-300 rounded p-2"
                  />
                </div>
                <div>
                  <label className="block text-neutral-600 mb-1">Initial Inventory</label>
                  <input
                    type="number"
                    required
                    value={newProd.inventory}
                    onChange={(e) => setNewProd({ ...newProd, inventory: Number(e.target.value) })}
                    className="w-full border border-neutral-300 rounded p-2"
                  />
                </div>
              </div>

              <div>
                <label className="block text-neutral-600 mb-1">Image URL</label>
                <input
                  type="url"
                  required
                  value={newProd.imageUrl}
                  onChange={(e) => setNewProd({ ...newProd, imageUrl: e.target.value })}
                  className="w-full border border-neutral-300 rounded p-2 font-mono text-[11px]"
                />
              </div>

              <div>
                <label className="block text-neutral-600 mb-1">Product Description</label>
                <textarea
                  rows={3}
                  required
                  value={newProd.description}
                  onChange={(e) => setNewProd({ ...newProd, description: e.target.value })}
                  className="w-full border border-neutral-300 rounded p-2"
                />
              </div>

              <div className="flex gap-2 pt-2">
                <button
                  type="button"
                  onClick={() => setShowAddProduct(false)}
                  className="flex-1 bg-neutral-100 hover:bg-neutral-200 py-2 rounded-lg font-semibold"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="flex-1 bg-amber-400 hover:bg-amber-500 text-neutral-950 font-bold py-2 rounded-lg"
                >
                  List Product
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Modal: New Campaign */}
      {showNewCampaign && (
        <div className="fixed inset-0 z-50 bg-black/60 flex items-center justify-center p-3">
          <div className="bg-white rounded-xl max-w-md w-full p-6 text-xs shadow-2xl relative">
            <h3 className="text-base font-bold text-neutral-900 mb-2">Create Sponsored Product Ad</h3>
            <p className="text-neutral-500 mb-4">Promote your product to the top of customer search queries.</p>
            <form onSubmit={handleCreateCampaign} className="space-y-3">
              <div>
                <label className="block text-neutral-600 mb-1">Select Product to Sponsor</label>
                <select
                  value={newCamp.productId}
                  onChange={(e) => setNewCamp({ ...newCamp, productId: Number(e.target.value) })}
                  className="w-full border border-neutral-300 rounded p-2"
                >
                  {products.map(p => (
                    <option key={p.id} value={p.id}>{p.title}</option>
                  ))}
                </select>
              </div>

              <div>
                <label className="block text-neutral-600 mb-1">Campaign Name</label>
                <input
                  type="text"
                  required
                  value={newCamp.campaignName}
                  onChange={(e) => setNewCamp({ ...newCamp, campaignName: e.target.value })}
                  placeholder="e.g. Summer Prime Day Boost"
                  className="w-full border border-neutral-300 rounded p-2"
                />
              </div>

              <div>
                <label className="block text-neutral-600 mb-1">Daily Budget (USD)</label>
                <input
                  type="number"
                  step="5"
                  required
                  value={newCamp.dailyBudget}
                  onChange={(e) => setNewCamp({ ...newCamp, dailyBudget: Number(e.target.value) })}
                  className="w-full border border-neutral-300 rounded p-2"
                />
              </div>

              <div className="flex gap-2 pt-2">
                <button
                  type="button"
                  onClick={() => setShowNewCampaign(false)}
                  className="flex-1 bg-neutral-100 hover:bg-neutral-200 py-2 rounded-lg font-semibold"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="flex-1 bg-amber-400 hover:bg-amber-500 text-neutral-950 font-bold py-2 rounded-lg"
                >
                  Launch Ad
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
};
