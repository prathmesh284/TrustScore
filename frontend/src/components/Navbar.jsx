import React, { useState } from 'react';
import { useAuth } from '../context/AuthContext';

export default function Navbar() {
  const { user, logout, updatePassword } = useAuth();
  const [showPassForm, setShowPassForm] = useState(false);
  const [newPassword, setNewPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [passError, setPassError] = useState('');
  const [passSuccess, setPassSuccess] = useState('');
  const [passLoading, setPassLoading] = useState(false);

  if (!user) return null;

  // Extract initials for the avatar
  const getInitials = (name) => {
    if (!name) return 'U';
    const parts = name.trim().split(/\s+/);
    if (parts.length >= 2) {
      return (parts[0][0] + parts[parts.length - 1][0]).toUpperCase();
    }
    return parts[0].substring(0, 2).toUpperCase();
  };

  const getRoleBadgeClass = (role) => {
    switch (role) {
      case 'admin': return 'badge-admin';
      case 'normal': return 'badge-normal';
      case 'store_owner': return 'badge-owner';
      default: return '';
    }
  };

  const getRoleDisplayName = (role) => {
    switch (role) {
      case 'admin': return 'System Administrator';
      case 'normal': return 'Normal User';
      case 'store_owner': return 'Store Owner';
      default: return role;
    }
  };

  const getAvatarClass = (role) => {
    switch (role) {
      case 'admin': return 'admin-avatar';
      case 'store_owner': return 'owner-avatar';
      default: return 'normal-avatar';
    }
  };

  const handlePasswordSubmit = async (e) => {
    e.preventDefault();
    setPassError('');
    setPassSuccess('');

    // Password validation
    if (newPassword !== confirmPassword) {
      setPassError('Passwords do not match.');
      return;
    }
    if (newPassword.length < 8 || newPassword.length > 16) {
      setPassError('Password must be between 8 and 16 characters.');
      return;
    }
    const hasUpper = /[A-Z]/.test(newPassword);
    const hasSpecial = /[^A-Za-z0-9]/.test(newPassword);
    if (!hasUpper || !hasSpecial) {
      setPassError('Must contain at least 1 uppercase letter and 1 special character.');
      return;
    }

    setPassLoading(true);
    try {
      await updatePassword(newPassword);
      setPassSuccess('Password updated successfully!');
      setNewPassword('');
      setConfirmPassword('');
      setTimeout(() => {
        setShowPassForm(false);
        setPassSuccess('');
      }, 2000);
    } catch (err) {
      setPassError(err.message || 'Failed to update password.');
    } finally {
      setPassLoading(false);
    }
  };

  return (
    <aside className="sidebar">
      {/* Brand Logo */}
      <div className="sidebar-brand" style={{ justifyContent: 'center', borderBottom: '1px solid var(--bg-tertiary)', paddingBottom: '20px' }}>
        <img 
          src="/image.png" 
          alt="TrustScore Logo" 
          style={{ 
            height: '110px', 
            width: '100%', 
            maxWidth: '220px', 
            borderRadius: 'var(--radius-md)', 
            objectFit: 'contain', 
            background: '#ffffff', 
            padding: '12px',
            border: '2px solid var(--glass-border)',
            boxShadow: '0 4px 16px rgba(0, 0, 0, 0.04)'
          }} 
        />
      </div>

      {/* User Profile Card */}
      <div className="sidebar-profile">
        <div className="avatar-container">
          <div className={`profile-avatar ${getAvatarClass(user.role)}`}>
            {getInitials(user.name)}
          </div>
        </div>
        
        <h3 className="profile-name" title={user.name}>{user.name}</h3>
        <p className="profile-email" title={user.email}>{user.email}</p>
        
        <span className={`badge ${getRoleBadgeClass(user.role)}`}>
          {getRoleDisplayName(user.role)}
        </span>

        {/* Profile Details */}
        <div className="profile-details-list">
          <div className="profile-detail-row">
            <span className="profile-detail-row-label">Address</span>
            <span className="profile-detail-row-value" style={{ fontSize: '0.82rem', maxHeight: '72px', overflowY: 'auto' }}>
              {user.address || 'Not specified'}
            </span>
          </div>

          <div className="profile-detail-row">
            <span className="profile-detail-row-label">Account Status</span>
            <span className="profile-detail-row-value" style={{ display: 'flex', alignItems: 'center', gap: '6px', fontSize: '0.8rem', color: 'var(--success)' }}>
              <span style={{ width: '8px', height: '8px', borderRadius: '50%', backgroundColor: 'var(--success)', display: 'inline-block' }}></span>
              Active
            </span>
          </div>
        </div>
      </div>

      {/* Collapsible Password Change Form */}
      <div style={{ marginBottom: '20px' }}>
        <button 
          className="btn btn-secondary btn-sm" 
          style={{ width: '100%', display: 'flex', justifyContent: 'center', alignItems: 'center', gap: '8px' }}
          onClick={() => {
            setShowPassForm(!showPassForm);
            setPassError('');
            setPassSuccess('');
          }}
        >
          <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round">
            <rect x="3" y="11" width="18" height="11" rx="2" ry="2"></rect>
            <path d="M7 11V7a5 5 0 0 1 10 0v4"></path>
          </svg>
          {showPassForm ? 'Cancel Password Change' : 'Update Password'}
        </button>

        {showPassForm && (
          <form onSubmit={handlePasswordSubmit} style={{ marginTop: '12px', padding: '12px', background: 'var(--bg-tertiary)', borderRadius: 'var(--radius-md)', border: '1px solid var(--glass-border)' }}>
            {passError && (
              <div className="alert alert-danger" style={{ padding: '6px 10px', fontSize: '0.75rem', marginBottom: '10px', gap: '6px' }}>
                <span>{passError}</span>
              </div>
            )}
            {passSuccess && (
              <div className="alert alert-success" style={{ padding: '6px 10px', fontSize: '0.75rem', marginBottom: '10px', gap: '6px' }}>
                <span>{passSuccess}</span>
              </div>
            )}

            <div className="form-group" style={{ marginBottom: '10px' }}>
              <label className="form-label" htmlFor="sidebar-new-pass" style={{ fontSize: '0.75rem', marginBottom: '4px' }}>New Password</label>
              <input
                id="sidebar-new-pass"
                type="password"
                className="form-input"
                style={{ padding: '6px 10px', fontSize: '0.8rem' }}
                placeholder="New Password"
                value={newPassword}
                onChange={(e) => setNewPassword(e.target.value)}
                required
              />
            </div>

            <div className="form-group" style={{ marginBottom: '12px' }}>
              <label className="form-label" htmlFor="sidebar-confirm-pass" style={{ fontSize: '0.75rem', marginBottom: '4px' }}>Confirm Password</label>
              <input
                id="sidebar-confirm-pass"
                type="password"
                className="form-input"
                style={{ padding: '6px 10px', fontSize: '0.8rem' }}
                placeholder="Confirm Password"
                value={confirmPassword}
                onChange={(e) => setConfirmPassword(e.target.value)}
                required
              />
            </div>

            <button
              type="submit"
              className="btn btn-primary btn-sm"
              style={{ width: '100%', padding: '6px' }}
              disabled={passLoading}
            >
              {passLoading ? 'Saving...' : 'Save Password'}
            </button>
          </form>
        )}
      </div>

      {/* Sidebar Footer and Logout */}
      <div className="sidebar-actions">
        <button className="btn btn-danger" style={{ width: '100%', justifyContent: 'center' }} onClick={logout}>
          <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round" style={{ marginRight: '6px' }}>
            <path d="M9 21H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h4"></path>
            <polyline points="16 17 21 12 16 7"></polyline>
            <line x1="21" y1="12" x2="9" y2="12"></line>
          </svg>
          Sign Out
        </button>
      </div>
    </aside>
  );
}
