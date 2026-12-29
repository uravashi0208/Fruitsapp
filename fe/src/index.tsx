import React from 'react';
import ReactDOM from 'react-dom/client';
import 'bootstrap/dist/css/bootstrap.min.css';   // 1. Bootstrap
import './styles/theme.css';                      // 2. Palette (light/dark tokens)
import './styles/common.css';                     // 3. Shared vf- classes
import './i18n';                                  // 4. Translations (en / de / pl)
import App from './App';
import { register as registerServiceWorker } from './serviceWorkerRegistration';

ReactDOM.createRoot(document.getElementById('root') as HTMLElement).render(<App />);

registerServiceWorker();
