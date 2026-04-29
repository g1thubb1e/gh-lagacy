// src/App.tsx

import { BrowserRouter, Routes, Route } from 'react-router-dom';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { Leva } from 'leva';
import LoginPage from './pages/LoginPage';
import ProfilePage from './pages/ProfilePage';
import ExplorerPage from './pages/ExplorerPage';

const LEVA_ENABLED = import.meta.env.VITE_USE_LEVA === 'true';

const queryClient = new QueryClient();

export default function App() {
  return (
    <QueryClientProvider client={queryClient}>
      {LEVA_ENABLED && <Leva collapsed />}
      <BrowserRouter>
        <Routes>
          <Route path="/" element={<LoginPage />} />
          <Route path="/profile" element={<ProfilePage />} />
          <Route path="/explorer" element={<ExplorerPage />} />
        </Routes>
      </BrowserRouter>
    </QueryClientProvider>
  );
}
