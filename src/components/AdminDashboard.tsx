import React, { useState, useEffect } from 'react';
import { 
  ShieldCheck, Users, DollarSign, Package, Headphones, 
  CheckCircle2, AlertCircle, Percent, RefreshCw, Send 
} from 'lucide-react';
import { Seller, SupportTicket } from '../types.ts';
import { useCart } from '../context/CartContext.tsx';
import { useNotifications } from '../context/NotificationContext.tsx';
import { safeFetchJson } from '../lib/safeFetch.ts';

export const AdminDashboard: React.FC = () => {
  const { formatPrice } = useCart();
  const { addLocalAlert } = useNotifications();

  const [adminData, setAdminData] = useState<{
    overview: any;
    sellers: Seller[];
    supportTickets: SupportTicket[];
    lowStockProducts: any[];
  } | null>(null);

  const [activeTab, setActiveTab] = useState<'overview' | 'sellers' | 'support' | 'inventory'>('sellers');
  const [loading, setLoading] = useState(true);
  const [selectedTicket, setSelectedTicket] = useState<SupportTicket | null>(null);
  const [replyText, setReplyText] = useState('');
  const [editingRates, setEditingRates] = useState<Record<number, number>>({});
  const [savingRate, setSavingRate] = useState<number | null>(null);
  const [triggeringSettlement, setTriggeringSettlement] = useState(false);

  const fetchAdminData = () => {
    setLoading(true);
    safeFetchJson<any>('/api/admin/dashboard')
      .then(data => {
        if (data) {
          setAdminData(data);
          if (data.sellers) {
            const rates: Record<number, number> = {};
            data.sellers.forEach((s: Seller) => {
              rates[s.id] = (s.commissionRate || 0.20) * 100;
            });
            setEditingRates(rates);
          }
          if (data.supportTickets && data.supportTickets.length > 0) {
            setSelectedTicket(data.supportTickets[0]);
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
    fetchAdminData();
  }, []);

  const handleSaveCommissionRate = async (sellerId: number) => {
    const ratePercent = editingRates[sellerId];
    if (ratePercent === undefined) return;
    const rateDecimal = ratePercent / 100;

    setSavingRate(sellerId);
    try {
      const res = await fetch(`/api/admin/sellers/${sellerId}/commission`, {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ commissionRate: rateDecimal }),
      });

      if (res.ok) {
        addLocalAlert('Commission Updated', `Seller #${sellerId} commission set to ${ratePercent}%.`, 'settlement');
        fetchAdminData();
      }
    } catch (e) {
      console.error(e);
    }
    setSavingRate(null);
  };

  const handleUpdateSellerStatus = async (sellerId: number, currentStatus: string) => {
    const nextStatus = currentStatus === 'active' ? 'suspended' : 'active';
    try {
      await fetch(`/api/admin/sellers/${sellerId}/status`, {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ status: nextStatus }),
      });
      fetchAdminData();
    } catch (e) {
      console.error(e);
    }
  };

  const handleReplyTicket = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedTicket || !replyText.trim()) return;

    try {
      const res = await fetch(`/api/support/tickets/${selectedTicket.id}/reply`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ message: replyText, sender: 'support' }),
      });

      if (res.ok) {
        setReplyText('');
        addLocalAlert('Ticket Updated', `Response sent for ticket #${selectedTicket.id}`, 'system');
        fetchAdminData();
      }
    } catch (e) {
      console.error(e);
    }
  };

  const handleTriggerSettlement = async () => {
    setTriggeringSettlement(true);
    try {
      const res = await fetch('/api/admin/settlements/trigger', { method: 'POST' });
      if (res.ok) {
        addLocalAlert('Settlement Dispatched', 'Seller balances settled and automated payouts completed.', 'settlement');
        fetchAdminData();
      }
    } catch (e) {
      console.error(e);
    }
    setTriggeringSettlement(false);
  };

  if (loading) {
    return <div className="p-12 text-center text-neutral-500 text-xs">Loading Amazon Ops Admin Console...</div>;
  }

  if (!adminData) {
    return <div className="p-12 text-center text-neutral-500 text-xs">Failed to load admin data.</div>;
  }

  const { overview, sellers, supportTickets, lowStockProducts } = adminData;

  return (
    <div className="max-w-7xl mx-auto px-4 py-6">
      {/* Admin Header */}
      <div className="bg-[#131921] text-white p-5 rounded-2xl mb-6 shadow-md flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div>
          <div className="flex items-center gap-2 mb-1">
            <ShieldCheck className="w-5 h-5 text-amber-400" />
            <h1 className="text-xl font-bold">Amazon Marketplace Central Administration</h1>
            <span className="bg-amber-400/20 text-amber-300 text-[10px] font-bold px-2 py-0.5 rounded uppercase">
              Root Authority
            </span>
          </div>
          <p className="text-xs text-neutral-300">
            Platform governance, per-seller 20% commission rules, automated payout settlements, and support resolution.
          </p>
        </div>

        <button
          id="trigger-settlements-btn"
          onClick={handleTriggerSettlement}
          disabled={triggeringSettlement}
          className="bg-amber-400 hover:bg-amber-500 text-neutral-950 font-bold px-4 py-2.5 rounded-lg text-xs flex items-center gap-2 shadow-xs transition active:scale-95"
        >
          <RefreshCw className={`w-4 h-4 ${triggeringSettlement ? 'animate-spin' : ''}`} />
          <span>Execute Payout Settlements</span>
        </button>
      </div>

      {/* Tabs */}
      <div className="flex gap-2 border-b border-neutral-200 mb-6 text-xs font-bold">
        {[
          { id: 'overview', label: 'Marketplace Metrics', icon: DollarSign },
          { id: 'sellers', label: `Seller Commissions (${sellers.length})`, icon: Percent },
          { id: 'support', label: `Customer Support (${supportTickets.length})`, icon: Headphones },
          { id: 'inventory', label: `Inventory Alerts (${lowStockProducts.length})`, icon: Package },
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

      {/* TAB 1: METRICS OVERVIEW */}
      {activeTab === 'overview' && (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4 text-xs">
          <div className="bg-white p-4 rounded-xl border border-neutral-200 shadow-xs">
            <span className="text-neutral-500 uppercase font-semibold text-[10px]">Total Marketplace GMV</span>
            <div className="text-2xl font-black text-neutral-900 mt-1">{formatPrice(overview.totalGMV)}</div>
            <span className="text-neutral-500 text-[10px]">{overview.totalOrders} total completed orders</span>
          </div>

          <div className="bg-white p-4 rounded-xl border border-neutral-200 shadow-xs">
            <span className="text-neutral-500 uppercase font-semibold text-[10px]">Admin Commission Revenue</span>
            <div className="text-2xl font-black text-emerald-600 mt-1">{formatPrice(overview.platformRevenue)}</div>
            <span className="text-emerald-700 font-bold text-[10px]">Net platform commission earned</span>
          </div>

          <div className="bg-white p-4 rounded-xl border border-neutral-200 shadow-xs">
            <span className="text-neutral-500 uppercase font-semibold text-[10px]">Active Marketplace Sellers</span>
            <div className="text-2xl font-black text-neutral-900 mt-1">{overview.activeSellers}</div>
            <span className="text-neutral-500 text-[10px]">Multi-vendor partner stores</span>
          </div>

          <div className="bg-white p-4 rounded-xl border border-neutral-200 shadow-xs">
            <span className="text-neutral-500 uppercase font-semibold text-[10px]">Open Support Tickets</span>
            <div className="text-2xl font-black text-amber-600 mt-1">{overview.openTickets}</div>
            <span className="text-amber-800 text-[10px]">Awaiting admin intervention</span>
          </div>
        </div>
      )}

      {/* TAB 2: SELLER COMMISSION CONTROL (Core Requirement: Manage each seller's individual commission) */}
      {activeTab === 'sellers' && (
        <div className="bg-white rounded-xl border border-neutral-200 overflow-hidden shadow-xs text-xs">
          <div className="p-4 bg-neutral-50 border-b border-neutral-200 flex items-center justify-between">
            <div>
              <span className="font-bold text-neutral-900 text-sm">Multi-Vendor Seller Commission Management</span>
              <p className="text-neutral-500 text-[11px]">
                Default seller commission is 20%. You can calibrate individual commission rates per seller contract.
              </p>
            </div>
          </div>

          <div className="overflow-x-auto">
            <table className="w-full text-left">
              <thead className="bg-neutral-100 text-neutral-600 font-semibold border-b border-neutral-200 text-[11px]">
                <tr>
                  <th className="p-3">Seller Store</th>
                  <th className="p-3">Store Description</th>
                  <th className="p-3">Current Status</th>
                  <th className="p-3">Current Balance</th>
                  <th className="p-3">Commission Rate (%)</th>
                  <th className="p-3">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-neutral-100">
                {sellers.map((s) => (
                  <tr key={s.id} className="hover:bg-neutral-50">
                    <td className="p-3">
                      <div className="font-bold text-neutral-900">{s.storeName}</div>
                      <span className="text-neutral-400 text-[10px]">ID #{s.id} • Rating ★ {s.rating}</span>
                    </td>
                    <td className="p-3 text-neutral-600 max-w-xs truncate">{s.description}</td>
                    <td className="p-3">
                      <span className={`px-2 py-0.5 rounded text-[10px] font-bold uppercase ${s.status === 'active' ? 'bg-emerald-100 text-emerald-800' : 'bg-red-100 text-red-800'}`}>
                        {s.status}
                      </span>
                    </td>
                    <td className="p-3 font-mono font-bold text-neutral-900">{formatPrice(s.balance)}</td>
                    <td className="p-3">
                      <div className="flex items-center gap-1.5">
                        <input
                          type="number"
                          step="0.5"
                          min="0"
                          max="50"
                          value={editingRates[s.id] ?? (s.commissionRate * 100)}
                          onChange={(e) => setEditingRates({ ...editingRates, [s.id]: Number(e.target.value) })}
                          className="w-16 border border-neutral-300 rounded px-2 py-1 font-mono font-bold text-xs bg-white text-neutral-900"
                        />
                        <span className="font-bold text-neutral-600">%</span>
                        <button
                          onClick={() => handleSaveCommissionRate(s.id)}
                          disabled={savingRate === s.id}
                          className="bg-amber-400 hover:bg-amber-500 text-neutral-950 font-bold px-2 py-1 rounded text-[11px] ml-1"
                        >
                          {savingRate === s.id ? 'Saving...' : 'Apply'}
                        </button>
                      </div>
                    </td>
                    <td className="p-3">
                      <button
                        onClick={() => handleUpdateSellerStatus(s.id, s.status)}
                        className={`text-[11px] font-bold underline ${s.status === 'active' ? 'text-red-600 hover:text-red-800' : 'text-emerald-600 hover:text-emerald-800'}`}
                      >
                        {s.status === 'active' ? 'Suspend Store' : 'Reactivate Store'}
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* TAB 3: CUSTOMER SUPPORT TICKETS */}
      {activeTab === 'support' && (
        <div className="grid grid-cols-1 md:grid-cols-3 gap-6 text-xs">
          {/* Ticket List */}
          <div className="bg-white rounded-xl border border-neutral-200 overflow-hidden shadow-xs md:col-span-1">
            <div className="p-3 bg-neutral-50 border-b border-neutral-200 font-bold text-neutral-800">
              Active Customer Inquiries
            </div>
            <div className="divide-y divide-neutral-100 max-h-[500px] overflow-y-auto">
              {supportTickets.map(t => (
                <div
                  key={t.id}
                  onClick={() => setSelectedTicket(t)}
                  className={`p-3 cursor-pointer transition ${selectedTicket?.id === t.id ? 'bg-amber-50/70 border-l-4 border-amber-500' : 'hover:bg-neutral-50'}`}
                >
                  <div className="flex items-center justify-between mb-1">
                    <span className="font-bold text-neutral-900 line-clamp-1">{t.subject}</span>
                    <span className={`text-[9px] font-bold px-1.5 py-0.5 rounded uppercase ${
                      t.status === 'open' ? 'bg-amber-100 text-amber-800' : 'bg-emerald-100 text-emerald-800'
                    }`}>
                      {t.status}
                    </span>
                  </div>
                  <div className="text-[11px] text-neutral-500 line-clamp-1">
                    {t.orderNumber ? `Order #${t.orderNumber}` : t.category}
                  </div>
                </div>
              ))}
            </div>
          </div>

          {/* Ticket Conversation */}
          <div className="bg-white rounded-xl border border-neutral-200 p-4 shadow-xs md:col-span-2 flex flex-col justify-between">
            {selectedTicket ? (
              <>
                <div>
                  <div className="flex items-center justify-between pb-3 border-b border-neutral-200 mb-4">
                    <div>
                      <h3 className="font-bold text-neutral-900 text-sm">{selectedTicket.subject}</h3>
                      <span className="text-neutral-500 text-[11px]">
                        Category: {selectedTicket.category} • Priority: {selectedTicket.priority.toUpperCase()}
                      </span>
                    </div>
                    {selectedTicket.orderNumber && (
                      <span className="bg-neutral-100 font-mono px-2 py-1 rounded text-neutral-700 font-bold text-[11px]">
                        Ref: {selectedTicket.orderNumber}
                      </span>
                    )}
                  </div>

                  {/* Messages Bubble */}
                  <div className="space-y-3 max-h-[300px] overflow-y-auto pr-2 mb-4">
                    {selectedTicket.messages?.map((msg, i) => (
                      <div
                        key={i}
                        className={`p-3 rounded-xl max-w-md ${
                          msg.sender === 'support'
                            ? 'bg-amber-500 text-neutral-950 ml-auto font-medium'
                            : 'bg-neutral-100 text-neutral-800 mr-auto'
                        }`}
                      >
                        <div className="text-[10px] font-bold uppercase mb-1 opacity-75">
                          {msg.sender === 'support' ? 'Amazon Support Agent' : 'Customer'}
                        </div>
                        <p className="leading-relaxed">{msg.text}</p>
                      </div>
                    ))}
                  </div>
                </div>

                {/* Reply Form */}
                <form onSubmit={handleReplyTicket} className="pt-3 border-t border-neutral-200 flex gap-2">
                  <input
                    type="text"
                    value={replyText}
                    onChange={(e) => setReplyText(e.target.value)}
                    placeholder="Type official Amazon customer support reply..."
                    className="flex-1 border border-neutral-300 rounded-lg p-2 text-xs"
                  />
                  <button
                    type="submit"
                    className="bg-amber-400 hover:bg-amber-500 text-neutral-950 font-bold px-4 py-2 rounded-lg flex items-center gap-1"
                  >
                    <Send className="w-3.5 h-3.5" /> Send
                  </button>
                </form>
              </>
            ) : (
              <div className="text-center p-12 text-neutral-400">Select a ticket to inspect conversation.</div>
            )}
          </div>
        </div>
      )}

      {/* TAB 4: INVENTORY ALERTS */}
      {activeTab === 'inventory' && (
        <div className="bg-white rounded-xl border border-neutral-200 p-5 shadow-xs text-xs space-y-4">
          <div className="flex items-center gap-2 pb-3 border-b border-neutral-200 font-bold text-neutral-900 text-sm">
            <AlertCircle className="w-4 h-4 text-amber-600" />
            <span>Low Stock Inventory Alerts Across All Sellers</span>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
            {lowStockProducts.map((p) => (
              <div key={p.id} className="p-3 bg-red-50/50 border border-red-200 rounded-lg flex items-center justify-between">
                <div>
                  <div className="font-bold text-neutral-900 line-clamp-1">{p.title}</div>
                  <span className="text-[10px] text-neutral-500">Seller ID: #{p.sellerId} • {formatPrice(p.price)}</span>
                </div>
                <span className="bg-red-600 text-white font-bold px-2 py-0.5 rounded text-[10px]">
                  {p.inventory} left
                </span>
              </div>
            ))}
          </div>
        </div>
      )}
    </div>
  );
};
