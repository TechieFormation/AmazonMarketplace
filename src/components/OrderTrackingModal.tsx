import React, { useState, useEffect } from 'react';
import { 
  X, CheckCircle2, Circle, Truck, Package, Clock, 
  MapPin, ShieldAlert, ArrowRight, RefreshCw 
} from 'lucide-react';
import { Order } from '../types.ts';
import { useCart } from '../context/CartContext.tsx';
import { useNotifications } from '../context/NotificationContext.tsx';
import { safeFetchJson } from '../lib/safeFetch.ts';

interface OrderTrackingModalProps {
  orderNumber: string | null;
  onClose: () => void;
  onSelectOrder: (orderNum: string) => void;
}

export const OrderTrackingModal: React.FC<OrderTrackingModalProps> = ({
  orderNumber,
  onClose,
  onSelectOrder,
}) => {
  const { formatPrice } = useCart();
  const { addLocalAlert } = useNotifications();
  const [orderDetails, setOrderDetails] = useState<Order | null>(null);
  const [allOrders, setAllOrders] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [updatingStatus, setUpdatingStatus] = useState(false);

  const fetchOrder = (num: string) => {
    setLoading(true);
    safeFetchJson<any>(`/api/orders/${num}`)
      .then((data) => {
        if (data && data.order) setOrderDetails(data.order);
        setLoading(false);
      })
      .catch(() => setLoading(false));
  };

  const fetchAllOrders = () => {
    safeFetchJson<any>('/api/orders')
      .then(data => {
        if (data && data.orders) setAllOrders(data.orders);
      })
      .catch(console.error);
  };

  useEffect(() => {
    fetchAllOrders();
    if (orderNumber) {
      fetchOrder(orderNumber);
    } else {
      setLoading(false);
    }
  }, [orderNumber]);

  const handleSimulateNextStep = async () => {
    if (!orderDetails) return;
    const flow: Order['orderStatus'][] = ['placed', 'processing', 'shipped', 'out_for_delivery', 'delivered'];
    const currentIdx = flow.indexOf(orderDetails.orderStatus);
    if (currentIdx >= flow.length - 1) return;

    const nextStatus = flow[currentIdx + 1];
    setUpdatingStatus(true);

    try {
      const res = await fetch(`/api/orders/${orderDetails.orderNumber}/status`, {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ status: nextStatus }),
      });

      if (res.ok) {
        addLocalAlert(
          `Delivery Update: ${nextStatus.toUpperCase().replace(/_/g, ' ')}`,
          `Order #${orderDetails.orderNumber} is now ${nextStatus.replace(/_/g, ' ')}.`,
          'delivery'
        );
        fetchOrder(orderDetails.orderNumber);
        fetchAllOrders();
      }
    } catch (e) {
      console.error(e);
    }
    setUpdatingStatus(false);
  };

  return (
    <div className="fixed inset-0 z-50 bg-black/60 backdrop-blur-xs flex items-center justify-center p-2 sm:p-4 overflow-y-auto">
      <div className="bg-white rounded-xl max-w-3xl w-full max-h-[92vh] overflow-y-auto shadow-2xl relative">
        {/* Header */}
        <div className="p-4 bg-[#131921] text-white flex items-center justify-between sticky top-0 z-10">
          <div className="flex items-center gap-2">
            <Truck className="w-5 h-5 text-amber-400" />
            <h2 className="font-bold text-sm">Real-Time Order Tracking & Shipment</h2>
          </div>
          <button
            id="close-tracking-btn"
            onClick={onClose}
            className="p-1 rounded-full hover:bg-neutral-800 text-neutral-400 hover:text-white"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <div className="p-4 sm:p-6 space-y-6">
          {/* Order Selector Tab if multiple orders exist */}
          {allOrders.length > 0 && (
            <div className="bg-neutral-50 p-3 rounded-lg border border-neutral-200 text-xs">
              <span className="font-bold text-neutral-700 block mb-2">Select Order to Track:</span>
              <div className="flex gap-2 overflow-x-auto pb-1 scrollbar-none">
                {allOrders.map((o) => (
                  <button
                    key={o.id}
                    onClick={() => { onSelectOrder(o.orderNumber); fetchOrder(o.orderNumber); }}
                    className={`px-3 py-1.5 rounded-md border text-left whitespace-nowrap transition ${
                      orderDetails?.orderNumber === o.orderNumber
                        ? 'bg-amber-400 text-neutral-950 font-bold border-amber-500 shadow-xs'
                        : 'bg-white hover:bg-neutral-100 text-neutral-700 border-neutral-200'
                    }`}
                  >
                    <div className="font-mono text-[11px]">#{o.orderNumber}</div>
                    <div className="text-[10px] capitalize opacity-80">{o.orderStatus.replace(/_/g, ' ')} • {formatPrice(o.totalAmount)}</div>
                  </button>
                ))}
              </div>
            </div>
          )}

          {loading ? (
            <div className="p-12 text-center text-neutral-500 text-xs">Locating satellite tracking data...</div>
          ) : !orderDetails ? (
            <div className="p-12 text-center text-neutral-500 text-xs">
              No active shipment selected. Please select an order above or place an order from your cart.
            </div>
          ) : (
            <>
              {/* Shipment Overview Box */}
              <div className="bg-amber-50/70 border border-amber-200 rounded-xl p-4 sm:p-5">
                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pb-3 border-b border-amber-200">
                  <div>
                    <span className="text-[11px] text-neutral-500 uppercase font-semibold">Package Status</span>
                    <h3 className="text-lg font-black text-neutral-900 capitalize flex items-center gap-2">
                      {orderDetails.orderStatus.replace(/_/g, ' ')}
                      <span className="inline-block w-2.5 h-2.5 rounded-full bg-emerald-500 animate-pulse" />
                    </h3>
                  </div>

                  <div className="text-left sm:text-right text-xs">
                    <span className="text-neutral-500">Tracking Number:</span>
                    <div className="font-mono font-bold text-neutral-900">{orderDetails.trackingNumber}</div>
                    <div className="text-[11px] text-neutral-600">{orderDetails.carrier}</div>
                  </div>
                </div>

                {/* Progress Bar Timeline */}
                <div className="pt-6 pb-2">
                  <div className="space-y-6">
                    {orderDetails.milestones?.map((m, idx) => (
                      <div key={idx} className="flex gap-4 items-start relative">
                        {/* Vertical line connecting milestones */}
                        {idx !== (orderDetails.milestones?.length || 0) - 1 && (
                          <div
                            className={`absolute left-3.5 top-7 bottom-0 w-0.5 -mb-6 ${
                              m.completed ? 'bg-emerald-500' : 'bg-neutral-300'
                            }`}
                          />
                        )}

                        <div className="z-10 bg-white p-0.5 rounded-full shrink-0">
                          {m.completed ? (
                            <CheckCircle2 className="w-6 h-6 text-emerald-600 fill-emerald-100" />
                          ) : (
                            <Circle className="w-6 h-6 text-neutral-300" />
                          )}
                        </div>

                        <div className="flex-1 text-xs">
                          <div className="flex items-baseline justify-between">
                            <h4 className={`font-bold ${m.completed ? 'text-neutral-900' : 'text-neutral-400'}`}>
                              {m.label}
                            </h4>
                            <span className="text-[11px] text-neutral-500 font-mono">{m.timestamp}</span>
                          </div>
                          <p className={`text-[11px] mt-0.5 ${m.completed ? 'text-neutral-600' : 'text-neutral-400'}`}>
                            {m.description}
                          </p>
                        </div>
                      </div>
                    ))}
                  </div>
                </div>

                {/* Real-time simulation trigger */}
                {orderDetails.orderStatus !== 'delivered' && (
                  <div className="mt-6 pt-4 border-t border-amber-200 flex items-center justify-between">
                    <div className="text-[11px] text-neutral-600">
                      Simulate courier milestone progression to test live push notifications:
                    </div>
                    <button
                      id="simulate-next-milestone-btn"
                      onClick={handleSimulateNextStep}
                      disabled={updatingStatus}
                      className="bg-amber-400 hover:bg-amber-500 text-neutral-950 font-bold px-3 py-1.5 rounded-md text-xs flex items-center gap-1 shadow-xs transition active:scale-95"
                    >
                      <RefreshCw className={`w-3.5 h-3.5 ${updatingStatus ? 'animate-spin' : ''}`} />
                      <span>Advance Milestone</span>
                    </button>
                  </div>
                )}
              </div>

              {/* Driver & Delivery Coordinates */}
              {orderDetails.liveLocation && orderDetails.orderStatus === 'out_for_delivery' && (
                <div className="bg-neutral-900 text-white p-4 rounded-xl text-xs space-y-2">
                  <div className="flex items-center justify-between">
                    <div className="flex items-center gap-2">
                      <Truck className="w-4 h-4 text-amber-400" />
                      <span className="font-bold">{orderDetails.liveLocation.courierName}</span>
                    </div>
                    <span className="text-amber-400 font-mono font-bold">
                      {orderDetails.liveLocation.remainingStops} stops away
                    </span>
                  </div>
                  <p className="text-neutral-400 text-[11px]">
                    Vehicle: {orderDetails.liveLocation.vehicle} • Live GPS updates streaming
                  </p>
                </div>
              )}

              {/* Items in Package */}
              <div className="border border-neutral-200 rounded-lg p-4 text-xs">
                <h4 className="font-bold text-neutral-900 mb-3">Items in this Package</h4>
                <div className="space-y-3">
                  {orderDetails.items?.map((it) => (
                    <div key={it.id} className="flex items-center justify-between">
                      <div className="flex items-center gap-3">
                        <img
                          src={it.product?.images?.[0] || 'https://images.unsplash.com/photo-1526170375885-4d8ecf77b99f?auto=format&fit=crop&w=200&q=80'}
                          alt=""
                          referrerPolicy="no-referrer"
                          className="w-12 h-12 object-contain bg-neutral-50 p-1 rounded border border-neutral-200"
                        />
                        <div>
                          <p className="font-semibold text-neutral-800 line-clamp-1">{it.product?.title || `Product #${it.productId}`}</p>
                          <span className="text-neutral-500 text-[11px]">Qty: {it.quantity}</span>
                        </div>
                      </div>
                      <div className="font-bold text-neutral-900">
                        {formatPrice(it.unitPrice * it.quantity)}
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            </>
          )}
        </div>
      </div>
    </div>
  );
};
