import { BrowserRouter, Routes, Route } from 'react-router-dom';
import { QueryClientProvider } from '@tanstack/react-query';
import { Toaster } from 'sonner';
import { Leva } from 'leva';
import { queryClient } from './lib/queryClient';
import LoginPage from './pages/LoginPage';
import ProfilePage from './pages/ProfilePage';
import ExplorerPage from './pages/ExplorerPage';
import { AiPanelPortal } from './features/aiChat/components/AiPanelPortal';

const LEVA_ENABLED = import.meta.env.VITE_USE_LEVA === 'true';

export default function App() {
  return (
    <QueryClientProvider client={queryClient}>
      {LEVA_ENABLED && <Leva collapsed />}
      <Toaster position="top-center" richColors />
      <BrowserRouter>
        <Routes>
          <Route path="/" element={<LoginPage />} />
          <Route path="/profile" element={<ProfilePage />} />
          <Route path="/explorer" element={<ExplorerPage />} />
          <Route path="/explorer/:owner/:repo" element={<ExplorerPage />} />
        </Routes>
        {/* 어느 페이지에서든 ?ai=open 으로 AI 패널 열림 */}
        <AiPanelPortal />
      </BrowserRouter>
    </QueryClientProvider>
  );
}
