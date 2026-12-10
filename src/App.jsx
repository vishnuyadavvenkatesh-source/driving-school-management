
import { useEffect, useState } from 'react';
import {
  BrowserRouter,
  Routes,
  Route,
  Navigate,
  Outlet,
} from 'react-router-dom';

import { supabase } from './supabase';

// Page imports
import Login from './pages/Login';
import Dashboard from './pages/dashboard';
import Students from './pages/students';
import Instructors from './pages/instructors';
import Vehicles from './pages/vehicles';
import Lessons from './pages/lessons';
import Payments from './pages/payments';

// Loading screen
function LoadingScreen() {
  return (
    <div className="loading-screen">
      <h2>Driving School Management</h2>
      <p>Loading your application...</p>
    </div>
  );
}

// Protect pages from unauthenticated users
function ProtectedRoute({ session }) {
  if (!session) {
    return <Navigate to="/" replace />;
  }

  return <Outlet />;
}

// Redirect logged-in users away from login
function LoginRoute({ session }) {
  if (session) {
    return <Navigate to="/dashboard" replace />;
  }

  return <Login />;
}

// Main application content
function AppContent() {
  const [session, setSession] = useState(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    let mounted = true;

    async function getSession() {
      const { data, error } = await supabase.auth.getSession();

      if (!mounted) return;

      if (error) {
        console.error('Session error:', error.message);
      }

      setSession(data?.session ?? null);
      setLoading(false);
    }

    getSession();

    const {
      data: { subscription },
    } = supabase.auth.onAuthStateChange((_event, newSession) => {
      if (mounted) {
        setSession(newSession);
        setLoading(false);
      }
    });

    return () => {
      mounted = false;
      subscription.unsubscribe();
    };
  }, []);

  if (loading) {
    return <LoadingScreen />;
  }

  return (
    <Routes>
      {/* Public route */}
      <Route
        path="/"
        element={<LoginRoute session={session} />}
      />

      {/* Protected application routes */}
      <Route element={<ProtectedRoute session={session} />}>
        <Route path="/dashboard" element={<Dashboard />} />
        <Route path="/students" element={<Students />} />
        <Route path="/instructors" element={<Instructors />} />
        <Route path="/vehicles" element={<Vehicles />} />
        <Route path="/lessons" element={<Lessons />} />
        <Route path="/payments" element={<Payments />} />
      </Route>

      {/* Unknown routes */}
      <Route
        path="*"
        element={
          <Navigate
            to={session ? '/dashboard' : '/'}
            replace
          />
        }
      />
    </Routes>
  );
}

// Root component
function App() {
  return (
    <BrowserRouter>
      <AppContent />
    </BrowserRouter>
  );
}

export default App;
