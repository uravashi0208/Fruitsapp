import React from 'react';
import { Link } from 'react-router-dom';
import { Twitter, Facebook, Instagram, MapPin, Phone, Mail, ArrowUpRight } from 'lucide-react';
import { IconBox, Marquee, Fx } from '../common';
import { useSiteSettings } from '../../hooks/useSiteSettings';

const MENU = [['/', 'Home'], ['/shop', 'Shop'], ['/about', 'About'], ['/blog', 'Journal'], ['/contact', 'Contact']];
const HELP = [['/shipping', 'Shipping'], ['/returns', 'Returns'], ['/terms', 'Terms'], ['/privacy', 'Privacy'], ['/faq', 'FAQs'], ['/my-orders', 'Track order']];

const Col: React.FC<{ title: string; items: string[][] }> = ({ title, items }) => (
  <div>
    <h6 className="vf-mono text-white-50 mb-3">{title}</h6>
    <ul className="list-unstyled d-grid gap-2 mb-0">
      {items.map(([to, label]) => <li key={to}><Link to={to} className="text-reset opacity-75 text-decoration-none vf-footer-link small">{label}</Link></li>)}
    </ul>
  </div>
);

/** Compact footer. The big "Vegefoods" wordmark sits BEHIND the content as a watermark. */
export const Footer: React.FC = () => {
  const s = useSiteSettings();
  const siteName = s.siteName || 'Vegefoods';
  const email = s.email || 'info@vegefoods.com';
  const socials = [[<Twitter size={15} />, s.twitterLink, 'Twitter'], [<Facebook size={15} />, s.facebookLink, 'Facebook'], [<Instagram size={15} />, s.instagramLink, 'Instagram']] as const;

  return (
    <footer className="vf-dark vf-footer position-relative overflow-hidden" style={{ background: 'var(--vf-ink)' }}>
      <Fx grain glow />
      {/* <div className="vf-footer-mark" aria-hidden="true">{siteName}</div> */}

      <Marquee items={['Farm fresh', 'Certified organic', 'Zero pesticides', 'Delivered in 24h']} className="py-2 position-relative border-bottom" />

      <div className="container position-relative vf-footer-body">
        <div className="row g-4 g-lg-5">
          <div className="col-lg-4">
            <Link to="/" className="vf-serif-brand d-inline-block mb-3">{siteName}<span style={{ color: 'var(--vf-lime)' }}>.</span></Link>
            <p className="small opacity-75 mb-3 pe-lg-4">{s.aboutUs || 'Farm-fresh produce delivered straight to your door.'}</p>
            <div className="d-flex gap-2">{socials.map(([icon, href, label]) => <IconBox key={label} size="sm" href={href || '#'} label={label} className="vf-glass">{icon}</IconBox>)}</div>
          </div>
          <div className="col-6 col-lg-2"><Col title="Menu" items={MENU} /></div>
          <div className="col-6 col-lg-2"><Col title="Help" items={HELP} /></div>
          <div className="col-lg-4">
            <h6 className="vf-mono text-white-50 mb-3">Visit & call</h6>
            <ul className="list-unstyled d-grid gap-2 mb-3 small opacity-75">
              <li className="d-flex gap-2"><MapPin size={15} className="mt-1 flex-shrink-0" style={{ color: 'var(--vf-lime)' }} />{s.address || '203 Fake St. Mountain View, San Francisco, USA'}</li>
              <li className="d-flex gap-2"><Phone size={15} className="mt-1 flex-shrink-0" style={{ color: 'var(--vf-lime)' }} /><a href={`tel:${(s.phone || '+23923929210').replace(/\s/g, '')}`} className="text-reset text-decoration-none">{s.phone || '+2 392 3929 210'}</a></li>
              <li className="d-flex gap-2"><Mail size={15} className="mt-1 flex-shrink-0" style={{ color: 'var(--vf-lime)' }} /><a href={`mailto:${email}`} className="text-reset text-decoration-none">{email}</a></li>
            </ul>
            <Link to="/shop" className="vf-link-arrow small" style={{ color: 'var(--vf-lime)' }}>Start shopping <ArrowUpRight size={14} /></Link>
          </div>
        </div>
        <div className="d-flex flex-wrap justify-content-between gap-2 vf-mono text-white-50 pt-4 mt-4 border-top" style={{ borderColor: 'var(--vf-border)' }}>
          <span>© {new Date().getFullYear()} {siteName}</span><span>Crafted with care</span>
        </div>
      </div>
    </footer>
  );
};
