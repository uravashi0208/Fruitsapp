import React, { useCallback, useEffect, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import { ArrowLeft, ArrowUpRight, Clock, Link2, Check } from 'lucide-react';
import { Section, Button, Skeleton, Fx, Reveal } from '../components/common';
import { SplitText } from '../components/motion/SplitText';
import { Parallax } from '../components/motion/Parallax';
import { NewsletterSection } from '../components/sections/NewsletterSection';
import { blogsApi, ApiBlogPost } from '../api/storefront';
import { useFetch } from '../hooks/useApi';
import { resolveImage } from '../utils/image';
import { readMinutes } from './BlogPage';
import { useTranslation } from 'react-i18next';
import { dateLocale } from '../utils/locale';

const FALLBACK = '/images/image_1.jpg';
const fmt = (d: string | null) => (d ? new Date(d).toLocaleDateString(dateLocale(), { year: 'numeric', month: 'long', day: 'numeric' }) : '');

/** Thin lime bar at the very top that fills as you read. */
const useReadingProgress = () => {
  useEffect(() => {
    const bar = document.querySelector<HTMLElement>('.vf-reading-bar'); if (!bar) return;
    const update = () => {
      const h = document.documentElement.scrollHeight - window.innerHeight;
      bar.style.setProperty('--vf-read', String(h > 0 ? Math.min(1, window.scrollY / h) : 0));
    };
    update(); window.addEventListener('scroll', update, { passive: true });
    return () => window.removeEventListener('scroll', update);
  }, []);
};

const BlogDetailPage: React.FC = () => {
  const { t } = useTranslation();
  const { id } = useParams<{ id: string }>();
  const [copied, setCopied] = useState(false);
  useReadingProgress();

  const { data: post, loading, error } = useFetch<ApiBlogPost>(() => blogsApi.getOne(id!), [id]);
  const { data: more } = useFetch<ApiBlogPost[]>(async () => {
    const res = await blogsApi.list({ page: 1, limit: 4 });
    return { success: res.success, data: (res.data ?? []).filter((p: ApiBlogPost) => p.id !== id).slice(0, 3) };
  }, [id]);

  const copy = useCallback(() => { navigator.clipboard?.writeText(window.location.href); setCopied(true); setTimeout(() => setCopied(false), 1800); }, []);

  if (loading) return <div><Section><Skeleton h={560} /></Section></div>;
  if (error || !post) {
    return (
      <div><Section className="text-center vf-min-vh-60 d-flex flex-column justify-content-center align-items-center">
        <h1 className="vf-h1 mb-3">{t('blog.notFound')}</h1><p className="text-secondary">{t('blog.notFoundText')}</p>
        <Button to="/blog" pill icon={<ArrowLeft size={16} />}>{t('blog.back')}</Button>
      </Section></div>
    );
  }

  const paragraphs = (post.content || '').split('\n').map((s) => s.trim()).filter(Boolean);

  return (
    <div>
      <div className="vf-reading-bar" aria-hidden />

      {/* hero */}
      <section className="vf-dark position-relative overflow-hidden d-flex align-items-end" style={{ minHeight: '88vh', background: 'var(--vf-ink)' }}>
        <Parallax className="position-absolute top-0 start-0 w-100 h-100" amount={90}>
          <div className="vf-cover vf-hero-photo vf-parallax-img w-100 h-100" style={{ '--vf-img': `url(${resolveImage(post.cover, FALLBACK)})` } as React.CSSProperties} />
        </Parallax>
        <div className="position-absolute top-0 start-0 w-100 h-100" style={{ background: 'var(--vf-grad-scrim)' }} />
        <Fx tint grain vignette />
        <div className="container position-relative pb-5 pt-5" style={{ zIndex: 2, paddingTop: '9rem !important' }}>
          <Link to="/blog" className="vf-mono text-white text-decoration-none d-inline-flex align-items-center gap-2 mb-4 opacity-75" data-cursor="Back"><ArrowLeft size={14} /> {t('blog.journal')}</Link>
          <div className="d-flex flex-wrap gap-3 vf-mono mb-4 text-white">
            <span className="badge text-bg-warning">{post.category}</span><span>{fmt(post.publishedAt || post.createdAt)}</span>
            <span className="d-inline-flex align-items-center gap-1"><Clock size={12} />{t('blog.minRead', { n: readMinutes(post.content) })}</span><span>{t('blog.by', { author: post.author })}</span>
          </div>
          <SplitText as="h1" className="vf-h1 text-white mb-0" style={{ maxWidth: 1100 }}>{post.title}</SplitText>
        </div>
      </section>

      {/* article */}
      <Section>
        <div className="row g-5 justify-content-center">
          <div className="col-lg-8 col-xl-7">
            {post.excerpt && <Reveal><p className="vf-lead fs-3 mb-5" style={{ fontFamily: 'var(--vf-font-serif)', lineHeight: 1.35 }}>{post.excerpt}</p></Reveal>}
            <article className="vf-prose">{paragraphs.map((p, i) => <p key={i}>{p}</p>)}</article>

            <div className="d-flex flex-wrap align-items-center justify-content-between gap-3 pt-4 mt-5 border-top" style={{ borderColor: 'var(--vf-border)' }}>
              <div className="d-flex flex-wrap gap-2">{(post.tags ?? []).map((tag) => <span key={tag} className="vf-pill border" style={{ borderColor: 'var(--vf-border)' }}>#{tag}</span>)}</div>
              <Button variant="outline-primary" pill size="sm" icon={copied ? <Check size={14} /> : <Link2 size={14} />} onClick={copy}>{copied ? t('blog.copied') : t('blog.share')}</Button>
            </div>
          </div>
        </div>
      </Section>

      {/* read next */}
      {more && more.length > 0 && (
        <Section className="pt-0">
          <span className="vf-eyebrow">{t('blog.next')}</span>
          <div className="row g-4">
            {more.map((p, i) => (
              <div key={p.id} className="col-md-4">
                <Reveal delay={i * 120}>
                  <Link to={`/blog/${p.id}`} className="vf-bcard" data-cursor="Read">
                    <div className="vf-bcard-media vf-zoom"><img src={resolveImage(p.cover, FALLBACK)} alt="" loading="lazy" onError={(e) => { (e.target as HTMLImageElement).src = FALLBACK; }} /></div>
                    <div className="vf-mono vf-accent mt-3">{p.category}</div>
                    <h3 className="fs-4">{p.title}</h3>
                    <span className="vf-link-arrow">{t('blog.read')} <ArrowUpRight size={15} /></span>
                  </Link>
                </Reveal>
              </div>
            ))}
          </div>
        </Section>
      )}
      <NewsletterSection />
    </div>
  );
};

export default BlogDetailPage;
