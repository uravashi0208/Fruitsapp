import React, { useState } from 'react';
import { newsletterApi } from '../../api/storefront';
import { ApiError } from '../../api/client';
import { emphasis } from '../../utils/emphasis';
import { Section, Reveal, Button, Fx } from '../common';
import { useTranslation } from 'react-i18next';

interface Props { title?: string; subtitle?: string }

export const NewsletterSection: React.FC<Props> = ({ title, subtitle }) => {
  const { t } = useTranslation();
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
      else setError(err instanceof ApiError ? err.message : t('home.newsletter.error'));
    } finally { setLoading(false); }
  };

  return (
    <Section className="vf-bg-lime overflow-hidden" fx={<Fx grain />}>
      <Reveal>
        <div className="row align-items-center g-4 position-relative" style={{ zIndex: 2 }}>
          <div className="col-lg-6"><span className="vf-eyebrow">{t('home.newsletter.eyebrow')}</span><h2 className="vf-title">{title ?? emphasis(t('home.newsletter.title'))}</h2><p className="mb-0 text-secondary">{subtitle ?? t('home.newsletter.subtitle')}</p></div>
          <div className="col-lg-6">
            {done ? <p className="mb-0 fw-medium">{t('home.newsletter.thanks')}</p> : (
              <form onSubmit={submit} className="d-flex flex-column flex-sm-row gap-2 p-2 bg-white rounded-pill shadow">
                <input type="email" required className="form-control form-control-lg border-0 bg-transparent rounded-pill" placeholder={t('home.newsletter.placeholder')} value={email}
                       onChange={(e) => { setEmail(e.target.value); setError(''); }} />
                <Button type="submit" loading={loading} variant="dark" pill>{t('home.newsletter.subscribe')}</Button>
              </form>
            )}
            {error && <small className="d-block mt-2 fw-semibold" style={{ color: "#7a1f14" }}>{error}</small>}
          </div>
        </div>
      </Reveal>
    </Section>
  );
};
