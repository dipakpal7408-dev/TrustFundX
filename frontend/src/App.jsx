import { HashRouter, Navigate, Route, Routes } from 'react-router-dom';
import { Footer } from './components/Footer';
import { Navbar } from './components/Navbar';
import { ToastContainer } from './components/ToastContainer';
import { DemoControlsPill, WalletBanner } from './components/WalletBanner';
import { WarningBanner } from './components/WarningBanner';
import { CampaignProvider } from './context/CampaignContext';
import { ThemeProvider } from './context/ThemeContext';
import { WalletProvider } from './context/WalletContext';
import { AboutPage } from './pages/AboutPage';
import { CampaignDetailsPage } from './pages/CampaignDetailsPage';
import { CreateCampaignPage } from './pages/CreateCampaignPage';
import { DashboardPage } from './pages/DashboardPage';
import { ExplorePage } from './pages/ExplorePage';
import { HomePage } from './pages/HomePage';
import { MilestonesPage } from './pages/MilestonesPage';
import { ProfilePage } from './pages/ProfilePage';
import { ThemeSettingsPage } from './pages/ThemeSettingsPage';

function AppLayout() {
  return (
    <div className="app-shell">
      <WarningBanner />
      <Navbar />
      <main className="main-content">
        <div className="container">
          <WalletBanner />
        </div>
        <Routes>
          <Route path="/" element={<HomePage />} />
          <Route path="/dashboard" element={<DashboardPage />} />
          <Route path="/explore" element={<ExplorePage />} />
          <Route path="/create" element={<CreateCampaignPage />} />
          <Route path="/campaign/:id" element={<CampaignDetailsPage />} />
          <Route path="/milestones" element={<MilestonesPage />} />
          <Route path="/profile" element={<ProfilePage />} />
          <Route path="/themes" element={<ThemeSettingsPage />} />
          <Route path="/about" element={<AboutPage />} />
          <Route path="*" element={<Navigate to="/" replace />} />
        </Routes>
      </main>
      <Footer />
      <DemoControlsPill />
      <ToastContainer />
    </div>
  );
}

export default function App() {
  return (
    <ThemeProvider>
      <WalletProvider>
        <CampaignProvider>
          <HashRouter>
            <AppLayout />
          </HashRouter>
        </CampaignProvider>
      </WalletProvider>
    </ThemeProvider>
  );
}
