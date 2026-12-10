
import { useEffect, useState } from 'react';
import {
  BrowserRouter,
  Routes,
  Route,
  Navigate,
  Outlet
} from 'react-router-dom';

import { supabase } from './supabase';

import Login from './pages/Login';
import Dashboard from './pages/dashboard';
import Students from './pages/students';

// Protect pages from users who are not logged in
function ProtectedRoute({ session }) {
  if (!session) {
    return <Navigate to="/" replace />;
  }

  return <Outlet />;
}

// Login page route
function LoginRoute({ session }) {
  if (session) {
    return <Navigate to="/dashboard" replace />;
  }

  return <Login />;
}

function AppContent() {
  const [session, setSession] = useState(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    // Get existing login session
    supabase.auth.getSession().then(({ data, error }) => {
      if (error) {
        console.error('Session error:', error.message);
      }

      setSession(data?.session ?? null);
      setLoading(false);
    });

    // Listen for login and logout changes
    const {
      data: { subscription }
    } = supabase.auth.onAuthStateChange(
      (_event, session) => {
        setSession(session);
        setLoading(false);
      }
    );

    return () => {
      subscription.unsubscribe();
    };
  }, []);

  if (loading) {
    return (
      <div style={{
        minHeight: '100vh',
        display: 'grid',
        placeItems: 'center',
        background: '#f5f0e6',
        color: '#493723',
        fontSize: '18px'
      }}>
        Loading Driving School Management System...
      </div>
    );
  }

  return (
    <Routes>
      {/* Public login page */}
      <Route
        path="/"
        element={<LoginRoute session={session} />}
      />

      {/* Protected pages */}
      <Route element={<ProtectedRoute session={session} />}>
        <Route
          path="/dashboard"
          element={<Dashboard />}
        />

        <Route
          path="/students"
          element={<Students />}
        />
      </Route>

      {/* Unknown routes */}
      <Route
        path="*"
        element={<Navigate to={session ? '/dashboard' : '/'} replace />}
      />
    </Routes>
  );
}

export default function App() {
  return (
    <BrowserRouter>
      <AppContent />
    </BrowserRouter>
  );
}
