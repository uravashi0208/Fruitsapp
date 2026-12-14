import React from 'react';
import { PageHero, Section, Button, Reveal } from '../components/common';
import { NewsletterSection, TestimonialsSection, FeaturesSection } from '../components/sections';

const AboutPage: React.FC = () => (
  <>
    <PageHero title="About Us" breadcrumbs={[{ label: 'About Us' }]} />
    <Section className="vf-bg-soft">
      <div className="row align-items-center g-5">
        <div className="col-lg-5">
          <Reveal>
            <div className="vf-zoom vf-rounded-lg vf-shadow-lg ratio" style={{ '--bs-aspect-ratio': '125%' } as React.CSSProperties}>
              <img src="/images/about.jpg" alt="About Vegefoods" className="vf-img-cover" />
            </div>
          </Reveal>
        </div>
        <div className="col-lg-7">
          <Reveal delay={150}>
            <span className="vf-eyebrow">Our Story</span>
            <h2 className="vf-title mb-3">Fresh From Farm to Your Table</h2>
            <p className="text-secondary">Founded in 2018, Vegefoods started as a small farm stall with a big dream — to make fresh, organic produce accessible to everyone. We partner with over 50 certified local farms to bring you the best of every season.</p>
            <p className="text-secondary mb-4">Every item is hand-selected, cold-stored, and delivered within 24 hours of harvest. We believe healthy eating shouldn't be a luxury — it should be a joy.</p>
            <Button to="/shop" pill>Shop Now</Button>
          </Reveal>
        </div>
      </div>
    </Section>
    <FeaturesSection />
    <TestimonialsSection count={3} />
    <NewsletterSection />
  </>
);

export default AboutPage;
