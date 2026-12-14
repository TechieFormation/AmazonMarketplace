import React, { useState, useEffect } from 'react';
import { 
  X, ShieldCheck, CreditCard, Lock, CheckCircle2, 
  MapPin, Globe2, Truck, AlertCircle 
} from 'lucide-react';
import { useCart } from '../context/CartContext.tsx';
import { useAuth } from '../context/AuthContext.tsx';
import { useNotifications } from '../context/NotificationContext.tsx';
import { ShippingAddress } from '../types.ts';
import { safeFetchJson } from '../lib/safeFetch.ts';

interface CheckoutModalProps {
  isOpen: boolean;
  onClose: () => void;
  onOrderSuccess: (orderNumber: string) => void;
}

export const CheckoutModal: React.FC<CheckoutModalProps> = ({
  isOpen,
  onClose,
  onOrderSuccess,
}) => {
  const { cart, subtotal, currency, formatPrice, clearCart } = useCart();
  const { user, token } = useAuth();
  const { addLocalAlert } = useNotifications();

  const [address, setAddress] = useState<ShippingAddress>({
    fullName: user?.displayName || 'Alex Johnson',
    street: '742 Evergreen Terrace',
    city: 'Seattle',
    state: 'WA',
    zipCode: '98101',
    country: 'United States',
    countryCode: 'US',
  });

  const [paymentMethod, setPaymentMethod] = useState<'card' | 'amazon_pay' | 'google_pay'>('card');
  const [cardNumber, setCardNumber] = useState('4532 •••• •••• 8824');
  const [cardExp, setCardExp] = useState('12/28');
  const [cardCvc, setCardCvc] = useState('382');
  const [taxDetails, setTaxDetails] = useState({
    taxRate: 0.0825,
    taxAmount: 0,
    shippingFee: 0,
    totalUSD: 0,
    finalAmount: 0,
  });
  const [loadingTax, setLoadingTax] = useState(false);
  const [processingOrder, setProcessingOrder] = useState(false);

  // Recalculate tax and shipping whenever address country or subtotal changes
  useEffect(() => {
    if (!isOpen) return;
    setLoadingTax(true);
    safeFetchJson<any>('/api/checkout/calculate-tax', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        subtotal,
        country: address.countryCode,
        currency,
      }),
    })
      .then((data) => {
        if (data) {
          setTaxDetails({
            taxRate: data.taxRate,
            taxAmount: data.taxAmount,
            shippingFee: data.shippingFee,
            totalUSD: data.totalUSD,
            finalAmount: data.finalAmount,
          });
        }
        setLoadingTax(false);
      })
      .catch(() => setLoadingTax(false));
  }, [isOpen, address.countryCode, subtotal, currency]);

  if (!isOpen) return null;

  const handleCountryChange = (countryCode: string) => {
    const names: Record<string, string> = {
      US: 'United States',
      CA: 'Canada',
      UK: 'United Kingdom',
      DE: 'Germany',
      FR: 'France',
      IN: 'India',
      JP: 'Japan',
    };
    setAddress(prev => ({
      ...prev,
      countryCode,
      country: names[countryCode] || 'United States',
    }));
  };

  const handlePlaceOrder = async (e: React.FormEvent) => {
    e.preventDefault();
    setProcessingOrder(true);

    try {
      const headers: Record<string, string> = { 'Content-Type': 'application/json' };
      if (token) headers['Authorization'] = `Bearer ${token}`;
      if (user) {
        headers['x-demo-uid'] = user.uid;
        headers['x-demo-role'] = user.role;
      }

      const orderPayload = {
        items: cart.map(i => ({ productId: i.product.id, quantity: i.quantity })),
        shippingAddress: address,
        paymentMethod: paymentMethod === 'card' ? 'Credit Card (Visa ending in 8824)' : paymentMethod.toUpperCase(),
        currency,
        userEmail: user?.email || 'shopper@amazon.market',
        userName: user?.displayName || address.fullName,
      };

      const res = await fetch('/api/orders', {
        method: 'POST',
        headers,
        body: JSON.stringify(orderPayload),
      });

      if (!res.ok) {
        throw new Error('Order creation failed');
      }

      const data = await res.json();
      const createdOrderNumber = data.order.orderNumber;

      addLocalAlert(
        `Order Confirmed: #${createdOrderNumber}`,
        `Your package is being prepared at the Regional Fulfillment Center.`,
        'order'
      );

      clearCart();
      setProcessingOrder(false);
      onClose();
      onOrderSuccess(createdOrderNumber);
    } catch (err) {
      console.error(err);
      alert('Unable to process payment. Please verify card details.');
      setProcessingOrder(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 bg-black/60 backdrop-blur-xs flex items-center justify-center p-2 sm:p-4 overflow-y-auto">
      <div className="bg-white rounded-xl max-w-2xl w-full max-h-[92vh] overflow-y-auto shadow-2xl relative">
        {/* Header */}
        <div className="p-4 bg-[#131921] text-white flex items-center justify-between sticky top-0 z-10">
          <div className="flex items-center gap-2">
            <ShieldCheck className="w-5 h-5 text-amber-400" />
            <h2 className="font-bold text-sm">Amazon Secure Checkout</h2>
          </div>
          <button
            id="close-checkout-btn"
            onClick={onClose}
            className="p-1 rounded-full hover:bg-neutral-800 text-neutral-400 hover:text-white"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <form onSubmit={handlePlaceOrder} className="p-4 sm:p-6 space-y-6">
          {/* Step 1: Shipping Address */}
          <div className="border border-neutral-200 rounded-lg p-4">
            <div className="flex items-center gap-2 mb-3 pb-2 border-b border-neutral-100 text-xs font-bold text-neutral-900">
              <MapPin className="w-4 h-4 text-amber-600" />
              <span>1. Shipping Address & Automated Tax Region</span>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-xs">
              <div>
                <label className="block text-neutral-600 mb-1">Full Name</label>
                <input
                  type="text"
                  required
                  value={address.fullName}
                  onChange={(e) => setAddress({ ...address, fullName: e.target.value })}
                  className="w-full border border-neutral-300 rounded p-2 focus:ring-1 focus:ring-amber-500"
                />
              </div>

              <div>
                <label className="block text-neutral-600 mb-1">Destination Country / Region</label>
                <select
                  value={address.countryCode}
                  onChange={(e) => handleCountryChange(e.target.value)}
                  className="w-full border border-neutral-300 rounded p-2 focus:ring-1 focus:ring-amber-500 font-medium"
                >
                  <option value="US">United States (State Sales Tax ~8.25%)</option>
                  <option value="CA">Canada (HST ~13%)</option>
                  <option value="UK">United Kingdom (VAT 20%)</option>
                  <option value="DE">Germany (VAT 19%)</option>
                  <option value="FR">France (VAT 20%)</option>
                  <option value="IN">India (GST 18%)</option>
                  <option value="JP">Japan (Consumption Tax 10%)</option>
                </select>
              </div>

              <div className="sm:col-span-2">
                <label className="block text-neutral-600 mb-1">Street Address</label>
                <input
                  type="text"
                  required
                  value={address.street}
                  onChange={(e) => setAddress({ ...address, street: e.target.value })}
                  className="w-full border border-neutral-300 rounded p-2"
                />
              </div>

              <div>
                <label className="block text-neutral-600 mb-1">City</label>
                <input
                  type="text"
                  required
                  value={address.city}
                  onChange={(e) => setAddress({ ...address, city: e.target.value })}
                  className="w-full border border-neutral-300 rounded p-2"
                />
              </div>

              <div className="grid grid-cols-2 gap-2">
                <div>
                  <label className="block text-neutral-600 mb-1">State / Province</label>
                  <input
                    type="text"
                    required
                    value={address.state}
                    onChange={(e) => setAddress({ ...address, state: e.target.value })}
                    className="w-full border border-neutral-300 rounded p-2"
                  />
                </div>
                <div>
                  <label className="block text-neutral-600 mb-1">Postal Code</label>
                  <input
                    type="text"
                    required
                    value={address.zipCode}
                    onChange={(e) => setAddress({ ...address, zipCode: e.target.value })}
                    className="w-full border border-neutral-300 rounded p-2"
                  />
                </div>
              </div>
            </div>
          </div>

          {/* Step 2: Payment Gateway Options */}
          <div className="border border-neutral-200 rounded-lg p-4">
            <div className="flex items-center gap-2 mb-3 pb-2 border-b border-neutral-100 text-xs font-bold text-neutral-900">
              <CreditCard className="w-4 h-4 text-amber-600" />
              <span>2. Secure Payment Method ({currency})</span>
            </div>

            <div className="space-y-2 mb-3">
              <label className={`flex items-center gap-2 p-2.5 rounded border text-xs cursor-pointer ${paymentMethod === 'card' ? 'border-amber-500 bg-amber-50/50' : 'border-neutral-200'}`}>
                <input
                  type="radio"
                  name="paymentMethod"
                  checked={paymentMethod === 'card'}
                  onChange={() => setPaymentMethod('card')}
                  className="accent-amber-600"
                />
                <span className="font-semibold text-neutral-900">Credit or Debit Card</span>
                <span className="text-neutral-400 text-[10px] ml-auto">Visa, MasterCard, Amex</span>
              </label>

              <label className={`flex items-center gap-2 p-2.5 rounded border text-xs cursor-pointer ${paymentMethod === 'amazon_pay' ? 'border-amber-500 bg-amber-50/50' : 'border-neutral-200'}`}>
                <input
                  type="radio"
                  name="paymentMethod"
                  checked={paymentMethod === 'amazon_pay'}
                  onChange={() => setPaymentMethod('amazon_pay')}
                  className="accent-amber-600"
                />
                <span className="font-semibold text-neutral-900">Amazon Pay Balance (Instant 1-Click)</span>
              </label>

              <label className={`flex items-center gap-2 p-2.5 rounded border text-xs cursor-pointer ${paymentMethod === 'google_pay' ? 'border-amber-500 bg-amber-50/50' : 'border-neutral-200'}`}>
                <input
                  type="radio"
                  name="paymentMethod"
                  checked={paymentMethod === 'google_pay'}
                  onChange={() => setPaymentMethod('google_pay')}
                  className="accent-amber-600"
                />
                <span className="font-semibold text-neutral-900">Google Pay / Apple Pay</span>
              </label>
            </div>

            {paymentMethod === 'card' && (
              <div className="bg-neutral-50 p-3 rounded border border-neutral-200 grid grid-cols-1 sm:grid-cols-3 gap-2 text-xs">
                <div className="sm:col-span-2">
                  <label className="block text-neutral-600 mb-1">Card Number</label>
                  <input
                    type="text"
                    value={cardNumber}
                    onChange={(e) => setCardNumber(e.target.value)}
                    className="w-full bg-white border border-neutral-300 rounded p-1.5 font-mono"
                    placeholder="4532 •••• •••• 8824"
                  />
                </div>
                <div className="grid grid-cols-2 gap-2">
                  <div>
                    <label className="block text-neutral-600 mb-1">Exp</label>
                    <input
                      type="text"
                      value={cardExp}
                      onChange={(e) => setCardExp(e.target.value)}
                      className="w-full bg-white border border-neutral-300 rounded p-1.5 font-mono"
                      placeholder="MM/YY"
                    />
                  </div>
                  <div>
                    <label className="block text-neutral-600 mb-1">CVC</label>
                    <input
                      type="text"
                      value={cardCvc}
                      onChange={(e) => setCardCvc(e.target.value)}
                      className="w-full bg-white border border-neutral-300 rounded p-1.5 font-mono"
                      placeholder="CVC"
                    />
                  </div>
                </div>
              </div>
            )}
          </div>

          {/* Step 3: Automated Tax & Order Summary */}
          <div className="bg-neutral-50 rounded-lg p-4 border border-neutral-200 text-xs">
            <div className="flex items-center justify-between pb-2 border-b border-neutral-200 font-bold text-neutral-900">
              <span>Order Summary</span>
              <span>{cart.length} item(s)</span>
            </div>

            <div className="space-y-1.5 pt-3">
              <div className="flex justify-between text-neutral-600">
                <span>Items Subtotal:</span>
                <span>{formatPrice(subtotal)}</span>
              </div>
              <div className="flex justify-between text-neutral-600">
                <span>Shipping & Handling:</span>
                <span className="text-emerald-700 font-semibold">
                  {taxDetails.shippingFee === 0 ? 'FREE Prime Delivery' : formatPrice(taxDetails.shippingFee)}
                </span>
              </div>
              <div className="flex justify-between text-neutral-600">
                <span>Estimated Tax ({(taxDetails.taxRate * 100).toFixed(1)}% {address.countryCode}):</span>
                <span>{loadingTax ? 'Calculating...' : formatPrice(taxDetails.taxAmount)}</span>
              </div>
              <div className="flex justify-between text-sm font-black text-neutral-950 pt-2 border-t border-neutral-200">
                <span>Order Total ({currency}):</span>
                <span className="text-base text-amber-900">{formatPrice(taxDetails.totalUSD)}</span>
              </div>
            </div>
          </div>

          {/* Submit */}
          <button
            id="place-order-btn"
            type="submit"
            disabled={processingOrder || cart.length === 0}
            className="w-full bg-amber-400 hover:bg-amber-500 text-neutral-950 font-black py-3 rounded-full text-sm shadow-md transition cursor-pointer flex items-center justify-center gap-2 active:scale-95 disabled:opacity-50"
          >
            {processingOrder ? (
              <span>Authorizing Payment & Syncing Inventory...</span>
            ) : (
              <>
                <Lock className="w-4 h-4" />
                <span>Place Your Order in {currency}</span>
              </>
            )}
          </button>
        </form>
      </div>
    </div>
  );
};
