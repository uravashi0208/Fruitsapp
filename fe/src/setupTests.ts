import '@testing-library/jest-dom';

// jsdom lacks these browser APIs that the UI (motion / reveal hooks) relies on.
class IO { observe() {} unobserve() {} disconnect() {} takeRecords() { return []; } }
(window as any).IntersectionObserver = (window as any).IntersectionObserver || IO;
(window as any).ResizeObserver = (window as any).ResizeObserver || IO;
window.matchMedia = window.matchMedia || ((q: string) => ({
  matches: false, media: q, onchange: null,
  addListener() {}, removeListener() {}, addEventListener() {}, removeEventListener() {}, dispatchEvent: () => false,
})) as any;
window.scrollTo = (() => {}) as any;
import './i18n';
