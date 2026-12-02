import React, { useEffect } from 'react';
import { BrowserRouter, Route, Routes, useLocation } from 'react-router-dom';
import { ThemeProvider } from './context/ThemeContext';
import { AuthProvider } from './context/AuthContext';
import { HistoryProvider } from './context/HistoryContext';
import { ProtectedRoute } from './components/ProtectedRoute';
import { LandingPage } from './pages/LandingPage';
import { LoginPage } from './pages/LoginPage';
import { RegisterPage } from './pages/RegisterPage';
import { DashboardPage } from './pages/DashboardPage';
import { ProfilePage } from './pages/ProfilePage';
import { HistoryPage } from './pages/HistoryPage';
import { ThreatModelPage } from './pages/ThreatModelPage';
import { BenchmarksPage } from './pages/BenchmarksPage';
import { DemoPage } from './pages/DemoPage';
import { NotFoundPage } from './pages/NotFoundPage';

const ROUTE_META: Record<string, { title: string; description: string }> = {
  '/': {
    title: 'DataShadow — Zero-Trust Personal Data Architecture',
    description: 'Compute locally in Web Workers first. Send only anonymized bands and Laplace-noised features.',
  },
  '/login': {
    title: 'Sign In — DataShadow',
    description: 'Sign in to access the DataShadow zero-trust pre-check dashboard.',
  },
  '/register': {
    title: 'Create Account — DataShadow',
    description: 'Register for a DataShadow account.',
  },
  '/dashboard': {
    title: 'Dashboard — DataShadow Zero-Trust Pre-Check',
    description: 'Live sensitivity classification, Web Worker local scoring, differential privacy, and network verification.',
  },
  '/history': {
    title: 'Evaluation History — DataShadow',
    description: 'Minimized, PII-free local evaluation history.',
  },
  '/profile': {
    title: 'Account Profile — DataShadow',
    description: 'Manage your DataShadow session and theme preferences.',
  },
  '/threat-model': {
    title: 'Threat Model & Trust Boundaries — DataShadow',
    description: 'Adversaries, mitigations, and explicit trust boundaries of DataShadow.',
  },
  '/benchmarks': {
    title: 'Performance & Payload Benchmarks — DataShadow',
    description: 'Live local compute latency vs server round-trip and payload size reduction benchmarks.',
  },
  '/demo': {
    title: '60-Second Guided Demo — DataShadow',
    description: 'Self-contained 60-second scripted walkthrough of DataShadow zero-trust minimization.',
  },
};

const RouteMetaManager: React.FC = () => {
  const { pathname } = useLocation();
  useEffect(() => {
    const meta = ROUTE_META[pathname] ?? {
      title: '404 Not Found — DataShadow',
      description: 'Page not found.',
    };
    document.title = meta.title;
    let descEl = document.querySelector('meta[name="description"]');
    if (!descEl) {
      descEl = document.createElement('meta');
      descEl.setAttribute('name', 'description');
      document.head.appendChild(descEl);
    }
    descEl.setAttribute('content', meta.description);
  }, [pathname]);
  return null;
};

export function App() {
  return (
    <ThemeProvider>
      <AuthProvider>
        <HistoryProvider>
          <BrowserRouter>
            <RouteMetaManager />
            <Routes>
              <Route path="/" element={<LandingPage />} />
              <Route path="/login" element={<LoginPage />} />
              <Route path="/register" element={<RegisterPage />} />
              <Route path="/threat-model" element={<ThreatModelPage />} />
              <Route path="/benchmarks" element={<BenchmarksPage />} />
              <Route path="/demo" element={<DemoPage />} />
              <Route
                path="/dashboard"
                element={
                  <ProtectedRoute>
                    <DashboardPage />
                  </ProtectedRoute>
                }
              />
              <Route
                path="/profile"
                element={
                  <ProtectedRoute>
                    <ProfilePage />
                  </ProtectedRoute>
                }
              />
              <Route
                path="/history"
                element={
                  <ProtectedRoute>
                    <HistoryPage />
                  </ProtectedRoute>
                }
              />
              <Route path="*" element={<NotFoundPage />} />
            </Routes>
          </BrowserRouter>
        </HistoryProvider>
      </AuthProvider>
    </ThemeProvider>
  );
}

export default App;
