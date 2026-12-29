import React, { useState } from 'react';
import { MapPin, Phone, Mail, Send, CheckCircle } from 'lucide-react';
import { PageHero, Section, Button, Input, TextArea, IconBox, Reveal } from '../components/common';
import { useAppDispatch } from '../store';
import { showToast } from '../store/uiSlice';
import { contactApi } from '../api/storefront';
import { ApiError } from '../api/client';
import { useSiteSettings } from '../hooks/useSiteSettings';
import { useTranslation } from 'react-i18next';

const EMPTY = { name: '', email: '', phone: '', subject: '', message: '' };
type Form = typeof EMPTY;

const ContactPage: React.FC = () => {
  const { t } = useTranslation();
  const dispatch = useAppDispatch();
  const s = useSiteSettings();
  const [form, setForm] = useState<Form>(EMPTY);
  const [sent, setSent] = useState(false);
  const [loading, setLoading] = useState(false);

  const bind = (k: keyof Form) => ({
    value: form[k],
    onChange: (e: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement>) => setForm((p) => ({ ...p, [k]: e.target.value })),
  });

  const submit = async () => {
    if (!form.name || !form.email || !form.message) {
      dispatch(showToast({ message: t('contact.required'), type: 'error' })); return;
    }
    setLoading(true);
    try {
      await contactApi.submit({ name: form.name, email: form.email, message: form.message, phone: form.phone || undefined, subject: form.subject || undefined });
      setSent(true); setForm(EMPTY);
      dispatch(showToast({ message: t('contact.ok'), type: 'success' }));
    } catch (err) {
      dispatch(showToast({ message: err instanceof ApiError ? err.message : t('contact.fail'), type: 'error' }));
    } finally { setLoading(false); }
  };

  const info = [
    { icon: <MapPin size={18} />, title: t('contact.address'), text: s.address || '203 Organic Ave, San Francisco, CA 94102' },
    { icon: <Phone size={18} />,  title: t('contact.phone'),   text: s.phone   || '+1 235 235 598' },
    { icon: <Mail size={18} />,   title: t('contact.email'),   text: s.email   || 'hello@vegefoods.com' },
  ];

  return (
    <>
      <PageHero title={t('contact.title')} breadcrumbs={[{ label: t('contact.crumb') }]} />
      <Section className="vf-bg-soft">
        <div className="row g-5">
          <div className="col-lg-6">
            <Reveal>
              <span className="vf-eyebrow">{t('contact.eyebrow')}</span>
              <h2 className="vf-title mb-3">{t('contact.heading')}</h2>
              <p className="text-secondary mb-4">{t('contact.intro')}</p>
              <ul className="list-unstyled d-grid gap-3 mb-0">
                {info.map((i) => (
                  <li key={i.title} className="card vf-lift p-3 flex-row align-items-center gap-3">
                    <IconBox tone="brand">{i.icon}</IconBox>
                    <div><h2 className="h6 mb-0">{i.title}</h2><small className="text-secondary">{i.text}</small></div>
                  </li>
                ))}
              </ul>
            </Reveal>
          </div>

          <div className="col-lg-6">
            <Reveal delay={150}>
              <div className="card p-4 p-md-5 vf-shadow-md">
                <span className="vf-eyebrow">{t('contact.sendEyebrow')}</span>
                <h2 className="vf-title mb-4">{t('contact.sendHeading')}</h2>
                {sent ? (
                  <div className="text-center py-4">
                    <span className="vf-icon-box lg brand mb-3"><CheckCircle size={30} /></span>
                    <h2 className="h4">{t('contact.sentTitle')}</h2>
                    <p className="text-secondary mb-1">{t('contact.sentText')}</p>
                    <small className="text-secondary d-block">{t('contact.sentNote')}</small>
                    <Button variant="outline-primary" pill size="sm" className="mt-3" onClick={() => setSent(false)}>{t('contact.another')}</Button>
                  </div>
                ) : (
                  <>
                    <Input label={t('contact.name')} placeholder="John Doe" {...bind('name')} />
                    <Input label={t('contact.emailLabel')} type="email" placeholder="john@example.com" {...bind('email')} />
                    <div className="row">
                      <div className="col-md-6"><Input label={t('contact.phoneLabel')} type="tel" placeholder="+1 234 567 890" {...bind('phone')} /></div>
                      <div className="col-md-6"><Input label={t('contact.subject')} placeholder={t('contact.subjectPh')} {...bind('subject')} /></div>
                    </div>
                    <TextArea label={t('contact.message')} placeholder={t('contact.messagePh')} {...bind('message')} />
                    <Button block size="lg" loading={loading} icon={<Send size={15} />} onClick={submit}>{t('contact.send')}</Button>
                  </>
                )}
              </div>
            </Reveal>
          </div>
        </div>
      </Section>
    </>
  );
};

export default ContactPage;
