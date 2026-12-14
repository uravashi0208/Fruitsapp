import React from 'react';
import {
  HeroSlider, IntroStatement, CategoriesSection, FeaturedProducts,
  DealOfTheDay, ProcessSection, TestimonialsSection, NewsletterSection,
} from '../components/sections';
import { useSliders } from '../hooks/useApi';

const HomePage: React.FC = () => {
  const { data: sliders, loading } = useSliders();
  return (
    <div>
      <HeroSlider slides={sliders ?? []} loading={loading} />
      <IntroStatement />
      <CategoriesSection />
      <FeaturedProducts count={7} />
      <DealOfTheDay />
      <ProcessSection />
      <TestimonialsSection count={3} />
      <NewsletterSection />
    </div>
  );
};

export default HomePage;
