import { Navigate, Route, Routes } from 'react-router-dom';
import CssBaseline from '@mui/material/CssBaseline';
import Box from '@mui/material/Box';
import { ThemeProvider } from '@mui/material/styles';
import LoginPage from './pages/LoginPage';
import DashboardLayout from './layout/DashboardLayout';
import DashboardHome from './pages/DashboardHome';
import GateInPage from './pages/GateInPage';
import ShipmentsPage from './pages/ShipmentsPage';
import InventoryPage from './pages/InventoryPage';
import SettingsPage from './pages/SettingsPage';
import OutboundDashboardPage from './pages/OutboundDashboardPage';
import OutboundCreatePage from './pages/OutboundCreatePage';
import OutboundDetailsPage from './pages/OutboundDetailsPage';
import PageTransition from './components/PageTransition';
import { AuthProvider, useAuth } from './context/AuthContext';
import { ColorModeProvider, useColorMode } from './theme/colorMode';
import { buildTheme } from './theme/buildTheme';
import type { ReactElement } from 'react';
import { useMemo } from 'react';
import { AnimatePresence } from 'framer-motion';
import { useLocation } from 'react-router-dom';

const ProtectedRoute = ({ children }: { children: ReactElement }) => {
  const { user } = useAuth();
  if (!user) {
    return <Navigate to="/login" replace />;
  }
  return children;
};

function AppShell() {
  const { mode } = useColorMode();
  const theme = useMemo(() => buildTheme(mode), [mode]);
  const location = useLocation();

  return (
    <ThemeProvider theme={theme}>
      <CssBaseline />
      <AuthProvider>
        <Box sx={{ minHeight: '100vh' }}>
          <AnimatePresence mode="wait">
            <Routes location={location} key={location.pathname}>
              <Route path="/login" element={<PageTransition><LoginPage /></PageTransition>} />
              <Route
                path="/"
                element={
                  <ProtectedRoute>
                    <DashboardLayout />
                  </ProtectedRoute>
                }
              >
                <Route index element={<PageTransition><DashboardHome /></PageTransition>} />
                <Route path="gate-in" element={<PageTransition><GateInPage /></PageTransition>} />
                <Route path="shipments" element={<PageTransition><ShipmentsPage /></PageTransition>} />
                <Route path="inventory" element={<PageTransition><InventoryPage /></PageTransition>} />
                <Route path="outbound" element={<PageTransition><OutboundDashboardPage /></PageTransition>} />
                <Route path="outbound/new" element={<PageTransition><OutboundCreatePage /></PageTransition>} />
                <Route path="outbound/:outbound_id" element={<PageTransition><OutboundDetailsPage /></PageTransition>} />
                <Route path="settings" element={<PageTransition><SettingsPage /></PageTransition>} />
              </Route>
              <Route path="*" element={<Navigate to="/" replace />} />
            </Routes>
          </AnimatePresence>
        </Box>
      </AuthProvider>
    </ThemeProvider>
  );
}

function App() {
  return (
    <ColorModeProvider>
      <AppShell />
    </ColorModeProvider>
  );
}

export default App;


