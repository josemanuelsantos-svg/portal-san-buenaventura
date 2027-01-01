import React from 'react'
import ReactDOM from 'react-dom/client'
import App from './App.jsx'
import ErrorBoundary from './components/ErrorBoundary.jsx'
import './index.css'

ReactDOM.createRoot(document.getElementById('root')).render(
  <React.StrictMode>
    <ErrorBoundary>
      <App />
    </ErrorBoundary>
  </React.StrictMode>,
)

// Registro de Service Worker PWA con actualización controlada sin recargas forzadas en mitad del trabajo
if ('serviceWorker' in navigator) {
  const notifyUpdateReady = (worker) => {
    if (!worker) return;
    window.__sbWaitingSW = worker;
    window.dispatchEvent(new CustomEvent('sb-sw-update-ready', { detail: { worker } }));
  };

  window.addEventListener('load', () => {
    navigator.serviceWorker
      .register('/sw.js')
      .then((reg) => {
        if (reg.waiting) {
          notifyUpdateReady(reg.waiting);
        }

        reg.addEventListener('updatefound', () => {
          const newWorker = reg.installing;
          if (newWorker) {
            newWorker.addEventListener('statechange', () => {
              if (newWorker.state === 'installed' && navigator.serviceWorker.controller) {
                notifyUpdateReady(newWorker);
              }
            });
          }
        });
      })
      .catch(() => {});
  });

  let refreshing = false;
  navigator.serviceWorker.addEventListener('controllerchange', () => {
    if (!refreshing && window.__sbUserApprovedSwReload) {
      refreshing = true;
      window.location.reload();
    }
  });
}


