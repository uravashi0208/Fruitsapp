import React, { useCallback, useEffect, useState } from 'react';
import { Send, Star, MessageSquareText } from 'lucide-react';
import { Button, Input, TextArea, Rating, Skeleton, Pagination } from '../common';
import { reviewsApi, ApiReview } from '../../api/storefront';
import { getAccessToken } from '../../api/client';
import { dateLocale } from '../../utils/locale';

const PER_PAGE = 5;

/** Star picker: a radiogroup of buttons so it works with the keyboard and screen readers. */
const StarPicker: React.FC<{ value: number; onChange: (n: number) => void }> = ({ value, onChange }) => {
  const [hover, setHover] = useState(0);
  return (
    <div role="radiogroup" aria-label="Your rating" className="d-flex gap-1" onMouseLeave={() => setHover(0)}>
      {[1, 2, 3, 4, 5].map((n) => (
        <button key={n} type="button" role="radio" aria-checked={value === n} aria-label={`${n} star${n > 1 ? 's' : ''}`}
          className="btn btn-link p-1 lh-1 border-0" onMouseEnter={() => setHover(n)} onClick={() => onChange(n)}>
          <Star size={26} className={n <= (hover || value) ? 'vf-gold' : 'text-secondary opacity-50'} fill={n <= (hover || value) ? 'currentColor' : 'none'} />
        </button>
      ))}
    </div>
  );
};

export const ReviewForm: React.FC<{ productId: string; onSubmitted: () => void }> = ({ productId, onSubmitted }) => {
  const isLoggedIn = !!getAccessToken();
  const [rating, setRating] = useState(0);
  const [comment, setComment] = useState('');
  const [guestName, setGuestName] = useState('');
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const [thanks, setThanks] = useState(false);

  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    if (!rating) return setError('Please select a star rating.');
    if (!isLoggedIn && !guestName.trim()) return setError('Please enter your name.');
    setBusy(true);
    try {
      await reviewsApi.submit(productId, { rating, comment: comment.trim(), guestName: isLoggedIn ? undefined : guestName.trim() });
      setThanks(true); setRating(0); setComment(''); setGuestName('');
      setTimeout(() => { setThanks(false); onSubmitted(); }, 1800);
    } catch (err: any) {
      setError(err?.message || 'Failed to submit review. Please try again.');
    } finally { setBusy(false); }
  };

  if (thanks) return <div className="alert alert-success mb-4" role="status">Thank you! Your review has been submitted.</div>;

  return (
    <form className="card p-4 mb-4" onSubmit={submit} noValidate>
      <h3 className="h6 d-flex align-items-center gap-2 mb-3"><Star size={16} className="vf-accent" /> Write a review</h3>
      <div className="mb-3">
        <div className="form-label small fw-medium" id="rv-rating">Your rating <span className="text-danger">*</span></div>
        <StarPicker value={rating} onChange={setRating} />
      </div>
      {!isLoggedIn && <Input id="rv-name" label="Your name *" value={guestName} onChange={(e) => setGuestName(e.target.value)} placeholder="Enter your name" autoComplete="name" />}
      <TextArea id="rv-comment" label="Your review (optional)" value={comment} onChange={(e) => setComment(e.target.value)} placeholder="Share your experience with this product…" />
      {error && <div className="text-danger small mb-3" role="alert">{error}</div>}
      <div className="d-flex align-items-center gap-3 flex-wrap">
        <Button type="submit" loading={busy} icon={<Send size={15} />}>{busy ? 'Submitting…' : 'Submit review'}</Button>
        {!isLoggedIn && <small className="text-secondary">Posting as a guest — sign in to post with your account.</small>}
      </div>
    </form>
  );
};

const ReviewItem: React.FC<{ review: ApiReview }> = ({ review }) => {
  const date = review.createdAt ? new Date(review.createdAt).toLocaleDateString(dateLocale(), { year: 'numeric', month: 'short', day: 'numeric' }) : '';
  return (
    <li className="card p-3">
      <div className="d-flex align-items-center gap-3">
        <span className="vf-icon-box sm" aria-hidden="true">{(review.userName || 'G').slice(0, 1).toUpperCase()}</span>
        <div className="flex-grow-1">
          <b>{review.userName}</b> {review.isGuest && <span className="badge text-bg-light ms-1">Guest</span>}
          <div className="small text-secondary">{date}</div>
        </div>
        <Rating value={review.rating} />
      </div>
      {review.comment && <p className="mb-0 mt-2">{review.comment}</p>}
    </li>
  );
};

export const ReviewList: React.FC<{ productId: string; refreshKey: number }> = ({ productId, refreshKey }) => {
  const [reviews, setReviews] = useState<ApiReview[]>([]);
  const [total, setTotal] = useState(0);
  const [page, setPage] = useState(1);
  const [loading, setLoading] = useState(true);

  const load = useCallback(async (p: number) => {
    setLoading(true);
    try {
      const res = await reviewsApi.list(productId, { page: p, limit: PER_PAGE });
      if (res.success) { setReviews(res.data); setTotal(res.pagination?.total ?? 0); }
    } catch { /* an empty list is a fine fallback */ } finally { setLoading(false); }
  }, [productId]);

  useEffect(() => { setPage(1); load(1); }, [load, refreshKey]);

  if (loading) return <div className="d-grid gap-3" aria-busy="true">{[1, 2, 3].map((i) => <Skeleton key={i} h={84} />)}</div>;
  if (!reviews.length) {
    return (
      <div className="text-center text-secondary py-5">
        <MessageSquareText size={36} className="opacity-50 mb-2" />
        <p className="mb-0">No reviews yet. Be the first to review this product!</p>
      </div>
    );
  }
  const pages = Math.ceil(total / PER_PAGE);
  return (
    <>
      <ul className="list-unstyled d-grid gap-3 mb-3">{reviews.map((r) => <ReviewItem key={r.id} review={r} />)}</ul>
      {pages > 1 && <Pagination page={page} totalPages={pages} onChange={(p: number) => { setPage(p); load(p); }} />}
    </>
  );
};
