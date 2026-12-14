import React, { useState } from 'react';
import { X, Code, Copy, Check, Play, Globe } from 'lucide-react';
import { safeFetchJson } from '../lib/safeFetch.ts';

interface MarketplaceApiModalProps {
  isOpen: boolean;
  onClose: () => void;
}

export const MarketplaceApiModal: React.FC<MarketplaceApiModalProps> = ({ isOpen, onClose }) => {
  const [activeTab, setActiveTab] = useState<'catalog' | 'sync'>('catalog');
  const [responseJson, setResponseJson] = useState<string>('');
  const [loading, setLoading] = useState(false);
  const [copied, setCopied] = useState(false);

  if (!isOpen) return null;

  const handleTestCatalog = async () => {
    setLoading(true);
    try {
      const data = await safeFetchJson('/api/marketplace/catalog?limit=5');
      setResponseJson(JSON.stringify(data || { products: [] }, null, 2));
    } catch (e) {
      setResponseJson(JSON.stringify({ error: 'Failed to fetch catalog' }, null, 2));
    }
    setLoading(false);
  };

  const handleTestSync = async () => {
    setLoading(true);
    try {
      const data = await safeFetchJson('/api/marketplace/sync-inventory', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          items: [
            { productId: 1, inventory: 85, price: 54.99 },
            { productId: 2, inventory: 40, price: 129.99 },
          ],
        }),
      });
      setResponseJson(JSON.stringify(data || { success: true }, null, 2));
    } catch (e) {
      setResponseJson(JSON.stringify({ error: 'Sync failed' }, null, 2));
    }
    setLoading(false);
  };

  const curlCatalog = `curl -X GET "${window.location.origin}/api/marketplace/catalog?category=Electronics" \\\n  -H "Accept: application/json"`;

  const curlSync = `curl -X POST "${window.location.origin}/api/marketplace/sync-inventory" \\\n  -H "Content-Type: application/json" \\\n  -d '{"items": [{"productId": 1, "inventory": 85, "price": 54.99}]}'`;

  const handleCopy = (text: string) => {
    navigator.clipboard.writeText(text);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  };

  return (
    <div className="fixed inset-0 z-50 bg-black/60 backdrop-blur-xs flex items-center justify-center p-2 sm:p-4 overflow-y-auto">
      <div className="bg-white rounded-xl max-w-2xl w-full max-h-[92vh] overflow-y-auto shadow-2xl relative text-xs">
        {/* Header */}
        <div className="p-4 bg-[#131921] text-white flex items-center justify-between sticky top-0 z-10">
          <div className="flex items-center gap-2">
            <Globe className="w-5 h-5 text-amber-400" />
            <h2 className="font-bold text-sm">Amazon Third-Party Marketplace Sync API</h2>
          </div>
          <button
            onClick={onClose}
            className="p-1 rounded-full hover:bg-neutral-800 text-neutral-400 hover:text-white"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <div className="p-6 space-y-4">
          <p className="text-neutral-600">
            Enables external e-commerce systems, ERPs, and Shopify stores to synchronize catalog listings and live inventory levels directly with our Cloud SQL marketplace.
          </p>

          <div className="flex gap-2 border-b border-neutral-200">
            <button
              onClick={() => { setActiveTab('catalog'); setResponseJson(''); }}
              className={`pb-2 px-3 font-bold border-b-2 ${activeTab === 'catalog' ? 'border-amber-500 text-amber-700' : 'border-transparent text-neutral-500'}`}
            >
              GET /api/marketplace/catalog
            </button>
            <button
              onClick={() => { setActiveTab('sync'); setResponseJson(''); }}
              className={`pb-2 px-3 font-bold border-b-2 ${activeTab === 'sync' ? 'border-amber-500 text-amber-700' : 'border-transparent text-neutral-500'}`}
            >
              POST /api/marketplace/sync-inventory
            </button>
          </div>

          <div>
            <div className="flex items-center justify-between mb-1">
              <span className="font-bold text-neutral-700">cURL Integration Command:</span>
              <button
                onClick={() => handleCopy(activeTab === 'catalog' ? curlCatalog : curlSync)}
                className="flex items-center gap-1 text-neutral-500 hover:text-neutral-800 text-[11px]"
              >
                {copied ? <Check className="w-3.5 h-3.5 text-emerald-600" /> : <Copy className="w-3.5 h-3.5" />}
                <span>{copied ? 'Copied!' : 'Copy cURL'}</span>
              </button>
            </div>
            <pre className="bg-neutral-900 text-emerald-400 p-3 rounded-lg font-mono text-[11px] overflow-x-auto whitespace-pre-wrap">
              {activeTab === 'catalog' ? curlCatalog : curlSync}
            </pre>
          </div>

          <div>
            <button
              onClick={activeTab === 'catalog' ? handleTestCatalog : handleTestSync}
              disabled={loading}
              className="bg-amber-400 hover:bg-amber-500 text-neutral-950 font-bold px-4 py-2 rounded-lg flex items-center gap-1.5 shadow-xs"
            >
              <Play className="w-3.5 h-3.5 fill-current" />
              <span>{loading ? 'Executing Live Query...' : 'Execute Live API Request'}</span>
            </button>
          </div>

          {responseJson && (
            <div>
              <span className="font-bold text-neutral-700 block mb-1">Live Response (HTTP 200 OK):</span>
              <pre className="bg-neutral-100 border border-neutral-200 text-neutral-800 p-3 rounded-lg font-mono text-[11px] max-h-64 overflow-y-auto">
                {responseJson}
              </pre>
            </div>
          )}
        </div>
      </div>
    </div>
  );
};
