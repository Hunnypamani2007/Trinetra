import { useEffect } from 'react';
import { BrowserRouter, Navigate, Outlet, Route, Routes, useLocation } from 'react-router-dom';
import { ErrorBoundary } from './components/ErrorBoundary';
import { WorkspaceProvider, useWorkspace } from './context/WorkspaceContext';
import { AppShellLayout } from './layouts/AppShellLayout';
import { PublicLayout } from './layouts/PublicLayout';
import { AnalysisHistoryPage } from './pages/AnalysisHistoryPage';
import { AudioAnalysisPage } from './pages/AudioAnalysisPage';
import { LoginPage, RegisterPage, ResetPasswordPage } from './pages/AuthPages';
import { DashboardPage } from './pages/DashboardPage';
import { EmergencyResourcesPage } from './pages/EmergencyResourcesPage';
import { EvidenceVaultPage } from './pages/EvidenceVaultPage';
import { ForensicReportsPage } from './pages/ForensicReportsPage';
import { ImageAnalysisPage } from './pages/ImageAnalysisPage';
import { IncidentDocumentationPage } from './pages/IncidentDocumentationPage';
import { LandingPage } from './pages/LandingPage';
import { MediaIntelligenceOverviewPage } from './pages/MediaIntelligenceOverviewPage';
import { PersonalImageInvestigationPage } from './pages/PersonalImageInvestigationPage';
import { PrivacyCenterPage } from './pages/PrivacyCenterPage';
import { SettingsPage } from './pages/SettingsPage';
import { UserProfilePage } from './pages/UserProfilePage';
import { VideoAnalysisPage } from './pages/VideoAnalysisPage';
import { WomensSafetyOverviewPage } from './pages/WomensSafetyOverviewPage';

function PublicContainedWrapper() {
  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-10">
      <Outlet />
    </div>
  );
}

function AdaptivePublicOrWorkspaceLayout() {
  const { isStage1SessionActive } = useWorkspace();
  if (isStage1SessionActive) {
    return <AppShellLayout />;
  }
  return <PublicLayout />;
}

function PublicContainedPageLayout() {
  const { isStage1SessionActive } = useWorkspace();
  if (isStage1SessionActive) {
    return <Outlet />;
  }
  return <PublicContainedWrapper />;
}

function ScrollToHash() {
  const { pathname, hash } = useLocation();

  useEffect(() => {
    if (hash) {
      const target = document.getElementById(hash.slice(1));
      if (target) {
        target.scrollIntoView({ behavior: 'smooth' });
        return;
      }
    }
    window.scrollTo(0, 0);
  }, [pathname, hash]);

  return null;
}

const routerBasename = import.meta.env.BASE_URL.replace(/\/$/, '') || '/';

export default function App() {
  return (
    <ErrorBoundary>
      <WorkspaceProvider>
        <BrowserRouter basename={routerBasename}>
          <ScrollToHash />
          <Routes>
            {/* Public Marketing & Auth Routes */}
            <Route element={<PublicLayout />}>
              <Route path="/" element={<LandingPage />} />
              <Route path="/login" element={<LoginPage />} />
              <Route path="/register" element={<RegisterPage />} />
              <Route path="/reset-password" element={<ResetPasswordPage />} />
            </Route>

            {/* Accessible in both Public & Workspace contexts (Privacy + Emergency Helplines) */}
            <Route element={<AdaptivePublicOrWorkspaceLayout />}>
              <Route element={<PublicContainedPageLayout />}>
                <Route path="/privacy" element={<PrivacyCenterPage />} />
                <Route path="/resources" element={<EmergencyResourcesPage />} />
              </Route>
            </Route>

            {/* Workspace Routes */}
            <Route element={<AppShellLayout />}>
              <Route path="/dashboard" element={<DashboardPage />} />

              {/* Module 1: Media Authenticity Intelligence */}
              <Route path="/media-intelligence" element={<MediaIntelligenceOverviewPage />} />
              <Route path="/media-intelligence/image" element={<ImageAnalysisPage />} />
              <Route path="/media-intelligence/video" element={<VideoAnalysisPage />} />
              <Route path="/media-intelligence/audio" element={<AudioAnalysisPage />} />

              {/* Module 2: Women's Digital Safety & Privacy */}
              <Route path="/womens-safety" element={<WomensSafetyOverviewPage />} />
              <Route
                path="/womens-safety/image-investigation"
                element={<PersonalImageInvestigationPage />}
              />
              <Route path="/womens-safety/evidence-vault" element={<EvidenceVaultPage />} />
              <Route
                path="/womens-safety/incident-documentation"
                element={<IncidentDocumentationPage />}
              />

              {/* Records, Reports, Profile & Settings */}
              <Route path="/history" element={<AnalysisHistoryPage />} />
              <Route path="/reports" element={<ForensicReportsPage />} />
              <Route path="/profile" element={<UserProfilePage />} />
              <Route path="/settings" element={<SettingsPage />} />
            </Route>

            <Route path="*" element={<Navigate to="/" replace />} />
          </Routes>
        </BrowserRouter>
      </WorkspaceProvider>
    </ErrorBoundary>
  );
}
