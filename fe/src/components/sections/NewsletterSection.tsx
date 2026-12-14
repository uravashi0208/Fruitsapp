import React, { useState } from 'react';
import { newsletterApi } from '../../api/storefront';
import { ApiError } from '../../api/client';
import { Section, Reveal, Button, Fx } from '../common';

interface Props { title?: string; subtitle?: string }

export const NewsletterSection: React.FC<Props> = ({
  title = 'Subscribe to our Newsletter',
  subtitle = 'Get e-mail updates about our latest shops and special offers',
}) => {
  const [email, setEmail] = useState('');
  const [done, setDone] = useState(false);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');

  const finish = () => { setDone(true); setEmail(''); setTimeout(() => setDone(false), 4000); };

  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!email.trim()) return;
    setError(''); setLoading(true);
    try {
      await newsletterApi.subscribe({ email: email.trim(), name: email.split('@')[0] });
      finish();
    } catch (err) {
      if (err instanceof ApiError && err.status === 409) finish();         // already subscribed = success
      else setError(err instanceof ApiError ? err.message : 'Something went wrong. Please try again.');
    } finally { setLoading(false); }
  };

  return (
    <Section className="vf-bg-lime overflow-hidden" fx={<Fx grain />}>
      <Reveal>
        <div className="row align-items-center g-4 position-relative" style={{ zIndex: 2 }}>
          <div className="col-lg-6"><span className="vf-eyebrow">Newsletter</span><h2 className="vf-title">Join the <em>fresh</em> list</h2><p className="mb-0 text-secondary">{subtitle}</p></div>
          <div className="col-lg-6">
            {done ? <p className="mb-0 fw-medium">🌿 Thank you! Check your inbox for a welcome email.</p> : (
              <form onSubmit={submit} className="d-flex flex-column flex-sm-row gap-2 p-2 bg-white rounded-pill shadow">
                <input type="email" required className="form-control form-control-lg border-0 bg-transparent rounded-pill" placeholder="Enter email address" value={email}
                       onChange={(e) => { setEmail(e.target.value); setError(''); }} />
                <Button type="submit" loading={loading} variant="dark" pill>Subscribe</Button>
              </form>
            )}
            {error && <small className="d-block mt-2 fw-semibold" style={{ color: "#7a1f14" }}>{error}</small>}
          </div>
        </div>
      </Reveal>
    </Section>
  );
};
