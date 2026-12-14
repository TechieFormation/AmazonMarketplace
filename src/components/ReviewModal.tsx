import React, { useState } from 'react';
import { X, Star, ShieldCheck } from 'lucide-react';
import { Product } from '../types.ts';
import { useAuth } from '../context/AuthContext.tsx';
import { useNotifications } from '../context/NotificationContext.tsx';

interface ReviewModalProps {
  product: Product | null;
  onClose: () => void;
  onSuccess: () => void;
}

export const ReviewModal: React.FC<ReviewModalProps> = ({ product, onClose, onSuccess }) => {
  const { user, token } = useAuth();
  const { addLocalAlert } = useNotifications();
  const [rating, setRating] = useState<number>(5);
  const [title, setTitle] = useState('');
  const [comment, setComment] = useState('');
  const [submitting, setSubmitting] = useState(false);

  if (!product) return null;

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setSubmitting(true);
    try {
      const headers: Record<string, string> = { 'Content-Type': 'application/json' };
      if (token) headers['Authorization'] = `Bearer ${token}`;
      if (user) {
        headers['x-demo-uid'] = user.uid;
        headers['x-demo-role'] = user.role;
      }

      const res = await fetch(`/api/products/${product.id}/reviews`, {
        method: 'POST',
        headers,
        body: JSON.stringify({
          rating,
          title,
          comment,
          userName: user?.displayName || 'Verified Shopper',
        }),
      });

      if (res.ok) {
        addLocalAlert('Review Published', `Thank you for reviewing "${product.title.slice(0, 30)}..."`, 'system');
        onSuccess();
        onClose();
      }
    } catch (e) {
      console.error(e);
      alert('Failed to submit review');
    }
    setSubmitting(false);
  };

  return (
    <div className="fixed inset-0 z-50 bg-black/60 backdrop-blur-xs flex items-center justify-center p-2 sm:p-4 overflow-y-auto">
      <div className="bg-white rounded-xl max-w-lg w-full p-6 shadow-2xl relative text-xs">
        <button
          onClick={onClose}
          className="absolute top-4 right-4 p-1.5 rounded-full hover:bg-neutral-100 text-neutral-500"
        >
          <X className="w-5 h-5" />
        </button>

        <h2 className="text-base font-bold text-neutral-900 mb-1">Create Customer Review</h2>
        <div className="flex items-center gap-2 mb-4 pb-3 border-b border-neutral-100">
          <img
            src={product.images[0]}
            alt=""
            referrerPolicy="no-referrer"
            className="w-12 h-12 object-contain rounded bg-neutral-50 p-1 border border-neutral-200"
          />
          <span className="font-semibold text-neutral-800 line-clamp-1">{product.title}</span>
        </div>

        <form onSubmit={handleSubmit} className="space-y-4">
          <div>
            <label className="block font-bold text-neutral-700 mb-1.5">Overall Rating</label>
            <div className="flex items-center gap-1 text-amber-400">
              {[1, 2, 3, 4, 5].map((star) => (
                <button
                  type="button"
                  key={star}
                  onClick={() => setRating(star)}
                  className="p-1 hover:scale-110 transition"
                >
                  <Star className={`w-6 h-6 ${star <= rating ? 'fill-amber-400' : 'text-neutral-300'}`} />
                </button>
              ))}
              <span className="ml-2 font-bold text-neutral-700">{rating} out of 5 stars</span>
            </div>
          </div>

          <div>
            <label className="block font-bold text-neutral-700 mb-1">Add a headline</label>
            <input
              type="text"
              required
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              placeholder="What's most important to know?"
              className="w-full border border-neutral-300 rounded p-2 text-xs focus:ring-1 focus:ring-amber-500"
            />
          </div>

          <div>
            <label className="block font-bold text-neutral-700 mb-1">Add a written review</label>
            <textarea
              required
              rows={4}
              value={comment}
              onChange={(e) => setComment(e.target.value)}
              placeholder="What did you like or dislike? What did you use this product for?"
              className="w-full border border-neutral-300 rounded p-2 text-xs focus:ring-1 focus:ring-amber-500"
            />
          </div>

          <div className="flex items-center gap-2 text-neutral-500 text-[11px] bg-neutral-50 p-2 rounded">
            <ShieldCheck className="w-4 h-4 text-emerald-600 shrink-0" />
            <span>Reviews are automatically tagged with a Verified Purchase badge once confirmed by order history.</span>
          </div>

          <button
            type="submit"
            disabled={submitting}
            className="w-full bg-amber-400 hover:bg-amber-500 text-neutral-950 font-bold py-2.5 rounded-full text-xs transition"
          >
            {submitting ? 'Publishing Review...' : 'Submit Review'}
          </button>
        </form>
      </div>
    </div>
  );
};
