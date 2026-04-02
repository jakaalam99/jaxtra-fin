import React from 'react';
import { BrowserRouter as Router, Routes, Route, Navigate } from 'react-router-dom';
import { AuthProvider, useAuth } from './contexts/AuthContext';
import ProtectedRoute from './components/ProtectedRoute';
import Layout from './components/Layout';
import AuthPage from './pages/AuthPage';
import Dashboard from './pages/Dashboard';
import Accounts from './pages/Accounts';
import History from './pages/History';
import Goals from './pages/Goals';
import Analytics from './pages/Analytics';
import Hutang from './pages/Hutang';
import Settings from './pages/Settings';
import Admin from './pages/Admin';
import FloatingIcons from './components/FloatingBackground';
import ClickSpark from './components/ClickSpark';

class ErrorBoundary extends React.Component {
  constructor(props) {
    super(props);
    this.state = { hasError: false, error: null };
  }
  static getDerivedStateFromError(error) {
    return { hasError: true, error };
  }
  componentDidCatch(error, errorInfo) {
    console.error("ErrorBoundary caught an error:", error, errorInfo);
  }
  render() {
    if (this.state.hasError) {
      return (
        <div style={{ padding: '20px', color: '#EF4444', textAlign: 'center', background: '#0F172A', height: '100vh', display: 'flex', flexDirection: 'column', justifyContent: 'center', alignItems: 'center' }}>
          <h1>Waduh! Ada yang salah.</h1>
          <pre style={{ opacity: 0.7, margin: '20px 0' }}>{this.state.error?.toString()}</pre>
          <button 
            onClick={() => window.location.reload()}
            style={{ padding: '10px 20px', background: '#1E5BFF', color: 'white', border: 'none', borderRadius: '8px', cursor: 'pointer' }}
          >
            Muat ulang halaman
          </button>
        </div>
      );
    }
    return this.props.children;
  }
}

function AppContent() {

  const { user, loading } = useAuth();

  React.useEffect(() => {
    console.log('App Main render!', { 
      loading, 
      user: user ? { id: user.id, email: user.email, hasProfile: !!user.profile } : 'null' 
    });
  }, [loading, user]);

  if (loading) {
    return (
      <div style={{ 
        height: '100vh', 
        display: 'flex', 
        alignItems: 'center', 
        justifyContent: 'center',
        background: '#0F172A', // Using primary navy literal to ensure it shows
        color: 'white',
        flexDirection: 'column',
        gap: '20px',
        fontFamily: 'sans-serif'
      }}>
        <div className="loader">Memulai Jaxtra Fin...</div>
        <p style={{ opacity: 0.5, fontSize: '0.8rem' }}>Memeriksa sesi...</p>
      </div>
    );
  }


  return (
    <ErrorBoundary>
      <ClickSpark
        sparkColor='#fff'
        sparkSize={10}
        sparkRadius={15}
        sparkCount={8}
        duration={400}
      >
        <FloatingIcons />
      <Routes>
        <Route path="/auth" element={user ? <Navigate to="/dashboard" replace /> : <AuthPage />} />
        <Route path="/login" element={user ? <Navigate to="/dashboard" replace /> : <AuthPage />} />
        <Route 
          path="/dashboard" 
          element={
            <ProtectedRoute>
              <Layout><Dashboard /></Layout>
            </ProtectedRoute>
          } 
        />
        <Route 
          path="/accounts" 
          element={
            <ProtectedRoute>
              <Layout><Accounts /></Layout>
            </ProtectedRoute>
          } 
        />
        <Route 
          path="/history" 
          element={
            <ProtectedRoute>
              <Layout><History /></Layout>
            </ProtectedRoute>
          } 
        />
        <Route 
          path="/goals" 
          element={
            <ProtectedRoute>
              <Layout><Goals /></Layout>
            </ProtectedRoute>
          } 
        />
        <Route 
          path="/analytics" 
          element={
            <ProtectedRoute>
              <Layout><Analytics /></Layout>
            </ProtectedRoute>
          } 
        />
        <Route 
          path="/loans" 
          element={
            <ProtectedRoute>
              <Layout><Hutang /></Layout>
            </ProtectedRoute>
          } 
        />
        <Route 
          path="/settings" 
          element={
            <ProtectedRoute>
              <Layout><Settings /></Layout>
            </ProtectedRoute>
          } 
        />
        <Route 
          path="/admin" 
          element={
            <ProtectedRoute>
              <Layout><Admin /></Layout>
            </ProtectedRoute>
          } 
        />
        <Route path="/" element={<Navigate to="/dashboard" replace />} />
      </Routes>
    </ClickSpark>
  </ErrorBoundary>
);

}

function App() {
  return (
    <Router>
      <AuthProvider>
        <AppContent />
      </AuthProvider>
    </Router>
  );
}

export default App;
