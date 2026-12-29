import React from 'react';
import { PageHero, Section, Button, Reveal } from '../components/common';
import { NewsletterSection, TestimonialsSection, FeaturesSection } from '../components/sections';
import { useTranslation } from 'react-i18next';

const AboutPage: React.FC = () => {
  const { t } = useTranslation();
  return (
  <>
    <PageHero title={t('about.title')} breadcrumbs={[{ label: t('about.title') }]} />
    <Section className="vf-bg-soft">
      <div className="row align-items-center g-5">
        <div className="col-lg-5">
          <Reveal>
            <div className="vf-zoom vf-rounded-lg vf-shadow-lg ratio" style={{ '--bs-aspect-ratio': '125%' } as React.CSSProperties}>
              <img src="/images/about.jpg" alt={t('about.imgAlt')} className="vf-img-cover" />
            </div>
          </Reveal>
        </div>
        <div className="col-lg-7">
          <Reveal delay={150}>
            <span className="vf-eyebrow">{t('about.eyebrow')}</span>
            <h2 className="vf-title mb-3">{t('about.heading')}</h2>
            <p className="text-secondary">{t('about.p1')}</p>
            <p className="text-secondary mb-4">{t('about.p2')}</p>
            <Button to="/shop" pill>{t('about.shop')}</Button>
          </Reveal>
        </div>
      </div>
    </Section>
    <FeaturesSection />
    <TestimonialsSection count={3} />
    <NewsletterSection />
  </>
  );
};

export default AboutPage;
