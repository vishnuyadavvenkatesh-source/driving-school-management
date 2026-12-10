
import { useEffect, useState } from 'react';

import {
  BrowserRouter,
  Routes,
  Route,
  Navigate,
  Outlet
} from 'react-router-dom';

import { supabase } from './supabase';

// Page imports
import Login from './pages/Login';
import Dashboard from './pages/dashboard';
import Students from './pages/students';
import Instructors from './pages/instructors';
import Vehicles from './pages/vehicles';

// Protect pages from users who are not logged in
function ProtectedRoute({ session }) {
  if (!session) {
    return <Navigate to="/" replace />;
  }

  return <Outlet />;
}

// Redirect logged-in users away from login page
function LoginRoute({ session }) {
  if (session) {
    return <Navigate to="/dashboard" replace />;
  }

  return <Login />;
}

// Loading screen
function LoadingScreen() {
  return (
    <div
      style={{
        minHeight: '100vh',
        display: 'grid',
        placeItems: 'center',
        background: '#f5f0e6',
        color: '#493723',
        fontSize: '18px',
        fontFamily: 'Arial, sans-serif'
      }}
    >
      Loading Driving School Management System...
    </div>
  );
}

// Main application routes and authentication
function AppContent() {
  const [session, setSession] = useState(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    let mounted = true;

    // Get existing Supabase session
    async function getSession() {
      try {
        const { data, error } = await supabase.auth.getSession();

        if (error) {
          console.error('Session error:', error.message);
        }

        if (mounted) {
          setSession(data?.session ?? null);
        }
      } catch (error) {
        console.error('Authentication error:', error);
      } finally {
        if (mounted) {
          setLoading(false);
        }
      }
    }

    getSession();

    // Listen for login and logout changes
    const {
      data: { subscription }
    } = supabase.auth.onAuthStateChange(
      (_event, newSession) => {
        setSession(newSession);
        setLoading(false);
      }
    );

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

      {/* Public login page */}
      <Route
        path="/"
        element={<LoginRoute session={session} />}
      />

      {/* Protected application pages */}
      <Route element={<ProtectedRoute session={session} />}>

        <Route
          path="/dashboard"
          element={<Dashboard />}
        />

        <Route
          path="/students"
          element={<Students />}
        />

        <Route
          path="/instructors"
          element={<Instructors />}
        />

        <Route
          path="/vehicles"
          element={<Vehicles />}
        />

      </Route>

      {/* Handle unknown URLs */}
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

// Root application component
export default function App() {
  return (
    <BrowserRouter>
      <AppContent />
    </BrowserRouter>
  );
}
