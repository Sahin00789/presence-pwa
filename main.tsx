import React from 'react';
import { createRoot } from 'react-dom/client';
import { BrowserRouter, Navigate, Route, Routes } from 'react-router-dom';
import { Toaster } from 'react-hot-toast';
import { QueryClientProvider } from '@tanstack/react-query';
import { App } from './app/App';
import { ErrorBoundary } from './app/ErrorBoundary';
import { queryClient } from './api/queryClient';
import { PublicInfoPage } from './workspace/shared/info/PublicInfoPage';
import { MarketingPage } from './workspace/marketing/screens/MarketingPage';
import './index.css';

if ('serviceWorker' in navigator && import.meta.env.PROD) {
  window.addEventListener('load', () => {
    navigator.serviceWorker.register('/sw.js').catch(() => {
      /* Offline support is a progressive enhancement; never block the app. */
    });
  });
}

createRoot(document.getElementById('root')!).render(
  <React.StrictMode>
    <QueryClientProvider client={queryClient}>
      <BrowserRouter>
        <Toaster
          position="top-right"
          gutter={10}
          toastOptions={{
            duration: 3600,
            style: {
              background: 'linear-gradient(180deg, rgba(24, 27, 52, 0.97), rgba(13, 16, 34, 0.97))',
              color: '#f8fafc',
              fontSize: '13px',
              fontWeight: 500,
              padding: '12px 16px',
              borderRadius: '10px',
              border: '1px solid rgba(255,255,255,0.09)',
              boxShadow: '0 24px 48px -20px rgba(13, 16, 34, 0.65), inset 0 1px 0 rgba(255,255,255,0.06)',
              backdropFilter: 'blur(12px)',
            },
            success: { iconTheme: { primary: '#6ee7b7', secondary: '#0d1022' } },
            error: { iconTheme: { primary: '#fda4af', secondary: '#0d1022' } },
            loading: { iconTheme: { primary: '#a5b4fc', secondary: '#0d1022' } },
          }}
        />
        <Routes>
          <Route path="/" element={<ErrorBoundary><MarketingPage /></ErrorBoundary>} />
          <Route path="/marketing" element={<Navigate to="/" replace />} />
          <Route path="/auth" element={<ErrorBoundary><App /></ErrorBoundary>} />
          <Route path="/about" element={<ErrorBoundary><PublicInfoPage page="about" /></ErrorBoundary>} />
          <Route path="/help" element={<ErrorBoundary><PublicInfoPage page="help" /></ErrorBoundary>} />
          <Route path="/privacy" element={<ErrorBoundary><PublicInfoPage page="privacy" /></ErrorBoundary>} />
          <Route path="/terms" element={<ErrorBoundary><PublicInfoPage page="terms" /></ErrorBoundary>} />
          <Route path="*" element={<Navigate to="/" replace />} />
        </Routes>
      </BrowserRouter>
    </QueryClientProvider>
  </React.StrictMode>,
);
