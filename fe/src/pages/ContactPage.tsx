import React, { useState } from 'react';
import { MapPin, Phone, Mail, Send, CheckCircle } from 'lucide-react';
import { PageHero, Section, Button, Input, TextArea, IconBox, Reveal } from '../components/common';
import { useAppDispatch } from '../store';
import { showToast } from '../store/uiSlice';
import { contactApi } from '../api/storefront';
import { ApiError } from '../api/client';
import { useSiteSettings } from '../hooks/useSiteSettings';

const EMPTY = { name: '', email: '', phone: '', subject: '', message: '' };
type Form = typeof EMPTY;

const ContactPage: React.FC = () => {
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
      dispatch(showToast({ message: 'Please fill in all required fields', type: 'error' })); return;
    }
    setLoading(true);
    try {
      await contactApi.submit({ name: form.name, email: form.email, message: form.message, phone: form.phone || undefined, subject: form.subject || undefined });
      setSent(true); setForm(EMPTY);
      dispatch(showToast({ message: 'Message sent! Check your email for confirmation 🌿', type: 'success' }));
    } catch (err) {
      dispatch(showToast({ message: err instanceof ApiError ? err.message : 'Failed to send message. Please try again.', type: 'error' }));
    } finally { setLoading(false); }
  };

  const info = [
    { icon: <MapPin size={18} />, title: 'Address', text: s.address || '203 Organic Ave, San Francisco, CA 94102' },
    { icon: <Phone size={18} />,  title: 'Phone',   text: s.phone   || '+1 235 235 598' },
    { icon: <Mail size={18} />,   title: 'Email',   text: s.email   || 'hello@vegefoods.com' },
  ];

  return (
    <>
      <PageHero title="Contact Us" breadcrumbs={[{ label: 'Contact' }]} />
      <Section className="vf-bg-soft">
        <div className="row g-5">
          <div className="col-lg-6">
            <Reveal>
              <span className="vf-eyebrow">Get In Touch</span>
              <h2 className="vf-title mb-3">We're Here to Help</h2>
              <p className="text-secondary mb-4">Have a question? Reach out — our team is available 7 days a week.</p>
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
                <span className="vf-eyebrow">Send a Message</span>
                <h2 className="vf-title mb-4">Drop Us a Line</h2>
                {sent ? (
                  <div className="text-center py-4">
                    <span className="vf-icon-box lg brand mb-3"><CheckCircle size={30} /></span>
                    <h2 className="h4">Message Sent!</h2>
                    <p className="text-secondary mb-1">Thank you for reaching out. We'll reply within 24 hours.</p>
                    <small className="text-secondary d-block">A confirmation email has been sent to your inbox.</small>
                    <Button variant="outline-primary" pill size="sm" className="mt-3" onClick={() => setSent(false)}>Send another message</Button>
                  </div>
                ) : (
                  <>
                    <Input label="Full Name *" placeholder="John Doe" {...bind('name')} />
                    <Input label="Email *" type="email" placeholder="john@example.com" {...bind('email')} />
                    <div className="row">
                      <div className="col-md-6"><Input label="Phone" type="tel" placeholder="+1 234 567 890" {...bind('phone')} /></div>
                      <div className="col-md-6"><Input label="Subject" placeholder="How can we help?" {...bind('subject')} /></div>
                    </div>
                    <TextArea label="Message *" placeholder="Tell us more…" {...bind('message')} />
                    <Button block size="lg" loading={loading} icon={<Send size={15} />} onClick={submit}>Send Message</Button>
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
