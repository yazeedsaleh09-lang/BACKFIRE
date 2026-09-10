import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
/* الأساس أولًا حتى تتفوق أوراق الصفحات عليه لا العكس. */
import './styles.css';
import { App } from './App';
import { registerServiceWorker } from './pwa';

createRoot(document.getElementById('root')!).render(<StrictMode><App /></StrictMode>);

if ('serviceWorker' in navigator && import.meta.env.PROD) {
  window.addEventListener('load', () => void registerServiceWorker().catch(() => undefined));
}

