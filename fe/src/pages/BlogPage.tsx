import React, { useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import { ArrowUpRight, Clock } from 'lucide-react';
import { Section, Reveal, Skeleton, EmptyState, Pagination, Fx } from '../components/common';
import { SplitText } from '../components/motion/SplitText';
import { Parallax } from '../components/motion/Parallax';
import { useBlogs } from '../hooks/useApi';
import { resolveImage } from '../utils/image';
import { useTranslation } from 'react-i18next';
import { dateLocale } from '../utils/locale';

const PAGE_SIZE = 7;
const FALLBACK = '/images/image_1.jpg';
const fmt = (d?: string | null) => d ? new Date(d).toLocaleDateString(dateLocale(), { month: 'short', day: 'numeric', year: 'numeric' }) : '';
export const readMinutes = (text = '') => Math.max(1, Math.round(text.trim().split(/\s+/).length / 210));

const BlogPage: React.FC = () => {
  const { t } = useTranslation();
  const [page, setPage] = useState(1);
  const [cat, setCat] = useState('__all');
  const { data: posts, loading, pagination } = useBlogs({ page, limit: PAGE_SIZE });

  const cats = useMemo(() => ['__all', ...Array.from(new Set(posts.map((p) => p.category).filter(Boolean)))], [posts]);
  const shown = cat === '__all' ? posts : posts.filter((p) => p.category === cat);
  const featured = page === 1 && cat === '__all' ? shown[0] : undefined;
  const rest = featured ? shown.slice(1) : shown;

  const go = (p: number) => { setPage(p); setCat('__all'); const l = (window as any).__lenis; l ? l.scrollTo(0, { duration: 1 }) : window.scrollTo({ top: 0, behavior: 'smooth' }); };

  return (
    <div>
      <section className="vf-dark position-relative overflow-hidden" style={{ paddingTop: '10rem', paddingBottom: '3rem', background: 'var(--vf-night) var(--vf-grad-night)' }}>
        <Fx glow grain />
        <div className="container position-relative" style={{ zIndex: 2 }}>
          <span className="vf-eyebrow vf-rise">{t('blog.eyebrow')}</span>
          <SplitText as="h1" className="vf-display text-white mb-4">{t('blog.title')}</SplitText>
          <div className="vf-pills mt-4 vf-rise" style={{ '--vf-delay': '500ms' } as React.CSSProperties}>
            {cats.map((c) => <button key={c} className={`vf-pill border ${cat === c ? 'is-active' : ''}`} style={{ borderColor: 'var(--vf-border)' }} onClick={() => setCat(c)}>{c === '__all' ? t('blog.all') : c}</button>)}
          </div>
        </div>
      </section>

      <Section size="sm" className="pb-5">
        {loading ? (
          <><Skeleton h={520} className="mb-5" /><div className="vf-bgrid">{Array.from({ length: 4 }).map((_, i) => <Skeleton key={i} h={420} />)}</div></>
        ) : shown.length === 0 ? (
          <EmptyState title={t('blog.noneTitle')} text={t('blog.noneText')} />
        ) : (
          <>
            {featured && (
              <Reveal className="mb-5 pb-lg-4">
                <Link to={`/blog/${featured.id}`} className="vf-feature" data-cursor="Read">
                  <Parallax className="position-absolute top-0 start-0 w-100 h-100" amount={60}>
                    <div className="vf-cover vf-parallax-img w-100 h-100" style={{ '--vf-img': `url(${resolveImage(featured.cover, FALLBACK)})` } as React.CSSProperties} />
                  </Parallax>
                  <div className="position-absolute bottom-0 start-0 end-0 p-4 p-md-5">
                    <div className="d-flex flex-wrap align-items-center gap-3 mb-3 vf-mono">
                      <span className="badge text-bg-warning">{t('blog.featured')}</span><span>{featured.category}</span><span className="opacity-75">{fmt(featured.publishedAt || featured.createdAt)}</span>
                      <span className="opacity-75 d-inline-flex align-items-center gap-1"><Clock size={12} />{t('blog.minRead', { n: readMinutes(featured.content) })}</span>
                    </div>
                    <h2 className="vf-h1 text-white mb-3" style={{ maxWidth: 980 }}>{featured.title}</h2>
                    <p className="text-white opacity-75 mb-4 d-none d-md-block" style={{ maxWidth: 620 }}>{featured.excerpt}</p>
                    <span className="vf-link-arrow" style={{ color: 'var(--vf-lime)' }}>{t('blog.readStory')} <ArrowUpRight size={18} /></span>
                  </div>
                </Link>
              </Reveal>
            )}

            <div className="vf-bgrid">
              {rest.map((post, i) => (
                <Reveal key={post.id} delay={(i % 2) * 120}>
                  <Link to={`/blog/${post.id}`} className="vf-bcard" data-cursor="Read">
                    <div className="vf-bcard-media vf-zoom">
                      <span className="vf-bcard-num">{String((page - 1) * PAGE_SIZE + i + (featured ? 2 : 1)).padStart(2, '0')}</span>
                      <img src={resolveImage(post.cover, FALLBACK)} alt="" loading="lazy" onError={(e) => { (e.target as HTMLImageElement).src = FALLBACK; }} />
                    </div>
                    <div className="d-flex flex-wrap gap-3 mt-4 vf-mono text-secondary">
                      <span className="vf-accent">{post.category}</span><span>{fmt(post.publishedAt || post.createdAt)}</span><span>{t('blog.min', { n: readMinutes(post.content) })}</span>
                    </div>
                    <h3>{post.title}</h3>
                    <p className="text-secondary vf-clamp-2 mb-3">{post.excerpt}</p>
                    <span className="vf-link-arrow">{t('blog.readMore')} <ArrowUpRight size={16} /></span>
                  </Link>
                </Reveal>
              ))}
            </div>
            <Pagination page={page} totalPages={pagination.totalPages} onChange={go} className="mt-5 pt-4" />
          </>
        )}
      </Section>
    </div>
  );
};

export default BlogPage;
