import React, { useState } from 'react';
import { AuthProvider, useAuth } from './context/AuthContext';
import Navbar from './components/Navbar';
import Login from './components/Login';
import Register from './components/Register';
import DashboardAdmin from './components/DashboardAdmin';
import DashboardUser from './components/DashboardUser';
import DashboardOwner from './components/DashboardOwner';

function AppContent() {
  const { user, loading } = useAuth();
  const [authView, setAuthView] = useState('login'); // 'login' or 'register'

  if (loading) {
    return (
      <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center', height: '100vh', gap: '16px' }}>
        <svg width="48" height="48" viewBox="0 0 50 50" style={{ animation: 'spin 1s linear infinite' }}>
          <circle cx="25" cy="25" r="20" fill="none" stroke="var(--accent)" strokeWidth="5" strokeLinecap="round" strokeDasharray="31.4 31.4" />
        </svg>
        <h2 style={{ fontSize: '1.25rem', fontWeight: 600 }}>Loading Session...</h2>
        <style>{`
          @keyframes spin {
            to { transform: rotate(360deg); }
          }
        `}</style>
      </div>
    );
  }

  // Unauthenticated routing
  if (!user) {
    return authView === 'login' ? (
      <Login onSwitchToRegister={() => setAuthView('register')} />
    ) : (
      <Register onSwitchToLogin={() => setAuthView('login')} />
    );
  }

  // Authenticated routing based on role
  const renderDashboard = () => {
    switch (user.role) {
      case 'admin':
        return <DashboardAdmin />;
      case 'normal':
        return <DashboardUser />;
      case 'store_owner':
        return <DashboardOwner />;
      default:
        return (
          <div className="dashboard-container" style={{ textAlign: 'center', marginTop: '100px' }}>
            <h2>Unknown user role: {user.role}</h2>
          </div>
        );
    }
  };

  return (
    <div className="app-layout">
      <Navbar />
      <main className="main-content">
        {renderDashboard()}
      </main>
    </div>
  );
}

export default function App() {
  return (
    <AuthProvider>
      <AppContent />
    </AuthProvider>
  );
}
