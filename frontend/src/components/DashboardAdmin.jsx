import React, { useState, useEffect } from 'react';
import { useAuth } from '../context/AuthContext';

export default function DashboardAdmin() {
  const { fetchWithAuth } = useAuth();

  // Metrics state
  const [metrics, setMetrics] = useState({ totalUsers: 0, totalStores: 0, totalRatings: 0 });
  const [loadingMetrics, setLoadingMetrics] = useState(true);

  // Tab state: 'users' or 'stores'
  const [activeTab, setActiveTab] = useState('users');

  // Listings states
  const [usersList, setUsersList] = useState([]);
  const [storesList, setStoresList] = useState([]);
  const [loadingLists, setLoadingLists] = useState(true);
  const [listError, setListError] = useState(null);

  // Search & Filter states
  const [userSearch, setUserSearch] = useState('');
  const [userRoleFilter, setUserRoleFilter] = useState('');
  const [storeSearch, setStoreSearch] = useState('');

  // Sorting states
  const [userSortField, setUserSortField] = useState('name');
  const [userSortDir, setUserSortDir] = useState('asc');
  const [storeSortField, setStoreSortField] = useState('name');
  const [storeSortDir, setStoreSortDir] = useState('asc');

  // Modals state
  const [showAddUserModal, setShowAddUserModal] = useState(false);
  const [showAddStoreModal, setShowAddStoreModal] = useState(false);
  const [selectedUserDetail, setSelectedUserDetail] = useState(null);

  // Form states - Add User
  const [userForm, setUserForm] = useState({ name: '', email: '', password: '', address: '', role: 'normal' });
  const [userFormErrors, setUserFormErrors] = useState({});
  const [submittingUser, setSubmittingUser] = useState(false);
  const [userFormSuccess, setUserFormSuccess] = useState('');
  const [userFormError, setUserFormError] = useState('');

  // Form states - Add Store
  const [storeForm, setStoreForm] = useState({ name: '', email: '', password: '', address: '' });
  const [storeFormErrors, setStoreFormErrors] = useState({});
  const [submittingStore, setSubmittingStore] = useState(false);
  const [storeFormSuccess, setStoreFormSuccess] = useState('');
  const [storeFormError, setStoreFormError] = useState('');

  // Fetch metrics & listings
  const loadMetrics = async () => {
    try {
      const response = await fetchWithAuth('/api/stores/admin/dashboard');
      const json = await response.json();
      if (response.ok) {
        setMetrics(json);
      }
    } catch (err) {
      console.error('Error fetching metrics', err);
    } finally {
      setLoadingMetrics(false);
    }
  };

  const loadListings = async () => {
    setLoadingLists(true);
    setListError(null);
    try {
      const usersRes = await fetchWithAuth('/api/users');
      const usersJson = await usersRes.json();
      
      const storesRes = await fetchWithAuth('/api/stores');
      const storesJson = await storesRes.json();

      if (!usersRes.ok) throw new Error(usersJson.message || 'Failed to load users');
      if (!storesRes.ok) throw new Error(storesJson.message || 'Failed to load stores');

      setUsersList(usersJson);
      setStoresList(storesJson);
    } catch (err) {
      setListError(err.message);
    } finally {
      setLoadingLists(false);
    }
  };

  useEffect(() => {
    loadMetrics();
    loadListings();
  }, []);

  const getRoleDistribution = () => {
    const counts = { admin: 0, normal: 0, store_owner: 0 };
    usersList.forEach(u => {
      if (counts[u.role] !== undefined) {
        counts[u.role] += 1;
      }
    });
    return counts;
  };

  // Form Field Validation Helpers
  const validateField = (field, value, isStore = false) => {
    let err = '';
    const trimmed = String(value || '').trim();
    switch (field) {
      case 'name':
        if (!trimmed) {
          err = 'Name is required';
        } else if (trimmed.length < 20 || trimmed.length > 60) {
          err = `Name must be between 20 and 60 characters (current: ${trimmed.length}).`;
        }
        break;
      case 'email':
        const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
        if (!trimmed) {
          err = 'Email is required';
        } else if (!emailRegex.test(trimmed)) {
          err = 'Please enter a valid email address.';
        }
        break;
      case 'address':
        if (!trimmed) {
          err = 'Address is required';
        } else if (trimmed.length > 400) {
          err = `Address cannot exceed 400 characters (current: ${trimmed.length}).`;
        }
        break;
      case 'password':
        if (!value) {
          err = 'Password is required';
        } else if (value.length < 8 || value.length > 16) {
          err = `Password must be 8-16 characters (current: ${value.length}).`;
        } else {
          const hasUpper = /[A-Z]/.test(value);
          const hasSpecial = /[^A-Za-z0-9]/.test(value);
          if (!hasUpper || !hasSpecial) {
            err = 'Password must contain at least one uppercase letter and one special character.';
          }
        }
        break;
      default:
        break;
    }
    
    if (isStore) {
      setStoreFormErrors(prev => ({ ...prev, [field]: err }));
    } else {
      setUserFormErrors(prev => ({ ...prev, [field]: err }));
    }
    return err === '';
  };

  // User form change handlers
  const handleUserFormChange = (field, val) => {
    setUserForm(prev => ({ ...prev, [field]: val }));
    if (userFormErrors[field]) {
      validateField(field, val, false);
    }
  };

  // Store form change handlers
  const handleStoreFormChange = (field, val) => {
    setStoreForm(prev => ({ ...prev, [field]: val }));
    if (storeFormErrors[field]) {
      validateField(field, val, true);
    }
  };

  // Add User submit handler
  const handleAddUserSubmit = async (e) => {
    e.preventDefault();
    setUserFormError('');
    setUserFormSuccess('');

    const isNameVal = validateField('name', userForm.name, false);
    const isEmailVal = validateField('email', userForm.email, false);
    const isPassVal = validateField('password', userForm.password, false);
    const isAddrVal = validateField('address', userForm.address, false);

    if (!isNameVal || !isEmailVal || !isPassVal || !isAddrVal) {
      setUserFormError('Please resolve all validation errors.');
      return;
    }

    setSubmittingUser(true);
    try {
      const res = await fetchWithAuth('/api/users', {
        method: 'POST',
        body: JSON.stringify(userForm),
      });
      const data = await res.json();

      if (!res.ok) {
        throw new Error(data.message || 'Failed to add user');
      }

      setUserFormSuccess('User added successfully!');
      setUserForm({ name: '', email: '', password: '', address: '', role: 'normal' });
      setUserFormErrors({});
      loadMetrics();
      loadListings();
    } catch (err) {
      setUserFormError(err.message || 'Failed to add user');
    } finally {
      setSubmittingUser(false);
    }
  };

  // Add Store submit handler
  const handleAddStoreSubmit = async (e) => {
    e.preventDefault();
    setStoreFormError('');
    setStoreFormSuccess('');

    const isNameVal = validateField('name', storeForm.name, true);
    const isEmailVal = validateField('email', storeForm.email, true);
    const isPassVal = validateField('password', storeForm.password, true);
    const isAddrVal = validateField('address', storeForm.address, true);

    if (!isNameVal || !isEmailVal || !isPassVal || !isAddrVal) {
      setStoreFormError('Please resolve all validation errors.');
      return;
    }

    setSubmittingStore(true);
    try {
      const res = await fetchWithAuth('/api/stores', {
        method: 'POST',
        body: JSON.stringify(storeForm),
      });
      const data = await res.json();

      if (!res.ok) {
        throw new Error(data.message || 'Failed to add store');
      }

      setStoreFormSuccess('Store and Store Owner account created successfully!');
      setStoreForm({ name: '', email: '', password: '', address: '' });
      setStoreFormErrors({});
      loadMetrics();
      loadListings();
    } catch (err) {
      setStoreFormError(err.message || 'Failed to add store');
    } finally {
      setSubmittingStore(false);
    }
  };

  // User sorting
  const handleUserSort = (field) => {
    const isAsc = userSortField === field && userSortDir === 'asc';
    setUserSortDir(isAsc ? 'desc' : 'asc');
    setUserSortField(field);
  };

  // Store sorting
  const handleStoreSort = (field) => {
    const isAsc = storeSortField === field && storeSortDir === 'asc';
    setStoreSortDir(isAsc ? 'desc' : 'asc');
    setStoreSortField(field);
  };

  // Render sorting arrows
  const renderUserSortIndicator = (field) => {
    if (userSortField !== field) return ' ↕';
    return userSortDir === 'asc' ? ' ▲' : ' ▼';
  };
  const renderStoreSortIndicator = (field) => {
    if (storeSortField !== field) return ' ↕';
    return storeSortDir === 'asc' ? ' ▲' : ' ▼';
  };

  // Filter & Sort Users
  const getFilteredUsers = () => {
    const search = userSearch.toLowerCase();
    const filtered = usersList.filter(u => {
      const matchesSearch = 
        u.name.toLowerCase().includes(search) ||
        u.email.toLowerCase().includes(search) ||
        u.address.toLowerCase().includes(search);
      const matchesRole = userRoleFilter ? u.role === userRoleFilter : true;
      return matchesSearch && matchesRole;
    });

    return filtered.sort((a, b) => {
      let valA = a[userSortField];
      let valB = b[userSortField];

      if (userSortField === 'rating') {
        valA = Number(valA || 0);
        valB = Number(valB || 0);
      } else {
        valA = String(valA || '').toLowerCase();
        valB = String(valB || '').toLowerCase();
      }

      if (valA < valB) return userSortDir === 'asc' ? -1 : 1;
      if (valA > valB) return userSortDir === 'asc' ? 1 : -1;
      return 0;
    });
  };

  // Filter & Sort Stores
  const getFilteredStores = () => {
    const search = storeSearch.toLowerCase();
    const filtered = storesList.filter(s => 
      s.name.toLowerCase().includes(search) ||
      s.email.toLowerCase().includes(search) ||
      s.address.toLowerCase().includes(search)
    );

    return filtered.sort((a, b) => {
      let valA = a[storeSortField];
      let valB = b[storeSortField];

      if (storeSortField === 'overall_rating') {
        valA = Number(valA || 0);
        valB = Number(valB || 0);
      } else {
        valA = String(valA || '').toLowerCase();
        valB = String(valB || '').toLowerCase();
      }

      if (valA < valB) return storeSortDir === 'asc' ? -1 : 1;
      if (valA > valB) return storeSortDir === 'asc' ? 1 : -1;
      return 0;
    });
  };

  const renderStars = (rating) => {
    const stars = [];
    const val = Math.round(Number(rating || 0));
    for (let i = 1; i <= 5; i++) {
      stars.push(
        <svg
          key={i}
          className={`star ${i <= val ? 'filled' : ''}`}
          viewBox="0 0 24 24"
          style={{ width: '14px', height: '14px' }}
        >
          <path d="M12 17.27L18.18 21l-1.64-7.03L22 9.24l-7.19-.61L12 2 9.19 8.63 2 9.24l5.46 4.73L5.82 21z" />
        </svg>
      );
    }
    return <div className="stars" style={{ display: 'inline-flex', gap: '2px' }}>{stars}</div>;
  };

  return (
    <div className="dashboard-container">
      {/* Page Title */}
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '30px', flexWrap: 'wrap', gap: '16px' }}>
        <div>
          <h1 style={{ fontSize: '2.2rem', marginBottom: '6px' }}>System Administrator Dashboard</h1>
          <p style={{ color: 'var(--text-secondary)' }}>Manage stores, users, ratings, and view platform analytics.</p>
        </div>
        
        <div style={{ display: 'flex', gap: '12px' }}>
          <button className="btn btn-secondary" onClick={() => setShowAddUserModal(true)}>
            <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round" style={{ marginRight: '2px' }}>
              <path d="M16 21v-2a4 4 0 0 0-4-4H5a4 4 0 0 0-4 4v2"></path>
              <circle cx="8.5" cy="7" r="4"></circle>
              <line x1="20" y1="8" x2="20" y2="14"></line>
              <line x1="23" y1="11" x2="17" y2="11"></line>
            </svg>
            Add User
          </button>
          <button className="btn btn-primary" onClick={() => setShowAddStoreModal(true)}>
            <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round" style={{ marginRight: '2px' }}>
              <path d="M3 9l9-7 9 7v11a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2z"></path>
              <polyline points="9 22 9 12 15 12 15 22"></polyline>
            </svg>
            Add Store
          </button>
        </div>
      </div>

      {/* Metrics Cards */}
      {loadingMetrics ? (
        <div style={{ height: '100px', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
          <p>Loading platform analytics...</p>
        </div>
      ) : (
        <div className="stats-grid">
          <div className="card stat-card">
            <div className="stat-icon">👥</div>
            <div className="stat-info">
              <h3>{metrics.totalUsers}</h3>
              <p>Total Registered Users</p>
            </div>
          </div>
          <div className="card stat-card">
            <div className="stat-icon">🏪</div>
            <div className="stat-info">
              <h3>{metrics.totalStores}</h3>
              <p>Total Registered Stores</p>
            </div>
          </div>
          <div className="card stat-card">
            <div className="stat-icon">⭐</div>
            <div className="stat-info">
              <h3>{metrics.totalRatings}</h3>
              <p>Total Submitted Ratings</p>
            </div>
          </div>
          <div className="card" style={{ display: 'flex', flexDirection: 'column', gap: '8px', padding: '16px 24px', justifyContent: 'center' }}>
            <span style={{ fontSize: '0.82rem', fontWeight: 700, color: 'var(--text-secondary)' }}>User Roles Distribution</span>
            {loadingLists ? (
              <span style={{ fontSize: '0.8rem', color: 'var(--text-muted)' }}>Loading roles...</span>
            ) : (
              (() => {
                const roles = getRoleDistribution();
                const total = usersList.length || 1;
                return ['admin', 'store_owner', 'normal'].map(role => {
                  const count = roles[role] || 0;
                  const pct = Math.round((count / total) * 100);
                  const displayNames = { admin: 'System Admins', store_owner: 'Store Owners', normal: 'Normal Users' };
                  const badgeColors = { admin: 'var(--accent)', store_owner: 'var(--warning)', normal: 'var(--success)' };
                  return (
                    <div key={role} style={{ display: 'flex', alignItems: 'center', gap: '8px', fontSize: '0.78rem' }}>
                      <span style={{ width: '90px', fontWeight: 600, color: 'var(--text-primary)' }}>{displayNames[role]}</span>
                      <div style={{ flex: 1, height: '6px', background: 'var(--bg-tertiary)', borderRadius: '3px', overflow: 'hidden' }}>
                        <div style={{ width: `${pct}%`, height: '100%', background: badgeColors[role], borderRadius: '3px' }} />
                      </div>
                      <span style={{ width: '30px', textAlign: 'right', color: 'var(--text-secondary)' }}>{pct}%</span>
                      <span style={{ width: '25px', textAlign: 'right', color: 'var(--text-muted)' }}>({count})</span>
                    </div>
                  );
                });
              })()
            )}
          </div>
        </div>
      )}

      {/* Registries Tabs */}
      <div className="tabs">
        <button 
          className={`tab ${activeTab === 'users' ? 'active' : ''}`}
          onClick={() => setActiveTab('users')}
        >
          Users Registry
        </button>
        <button 
          className={`tab ${activeTab === 'stores' ? 'active' : ''}`}
          onClick={() => setActiveTab('stores')}
        >
          Stores Registry
        </button>
      </div>

      {/* Registry Lists Display */}
      {loadingLists ? (
        <div style={{ textAlign: 'center', padding: '60px' }}>
          <h2>Loading registries...</h2>
        </div>
      ) : listError ? (
        <div className="alert alert-danger">
          <span>{listError}</span>
        </div>
      ) : activeTab === 'users' ? (
        // Users Table View
        <div>
          {/* Filters Bar */}
          <div className="actions-bar">
            <div className="filters-group">
              <div className="search-wrapper">
                <input
                  type="text"
                  className="search-input"
                  placeholder="Filter users by Name, Email or Address..."
                  value={userSearch}
                  onChange={(e) => setUserSearch(e.target.value)}
                />
                <svg className="search-icon" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5">
                  <circle cx="11" cy="11" r="8" />
                  <line x1="21" y1="21" x2="16.65" y2="16.65" />
                </svg>
              </div>

              <select
                className="form-select"
                style={{ width: 'auto', padding: '10px 40px 10px 16px', minWidth: '160px' }}
                value={userRoleFilter}
                onChange={(e) => setUserRoleFilter(e.target.value)}
              >
                <option value="">All Roles</option>
                <option value="admin">Administrators</option>
                <option value="normal">Normal Users</option>
                <option value="store_owner">Store Owners</option>
              </select>
            </div>
            <div style={{ fontSize: '0.88rem', color: 'var(--text-secondary)' }}>
              Showing {getFilteredUsers().length} users
            </div>
          </div>

          {/* Users Table */}
          {getFilteredUsers().length === 0 ? (
            <div className="card" style={{ textAlign: 'center', padding: '40px' }}>
              <p style={{ color: 'var(--text-secondary)' }}>No users match the active filters.</p>
            </div>
          ) : (
            <div className="table-container">
              <table className="custom-table">
                <thead>
                  <tr>
                    <th onClick={() => handleUserSort('name')}>Name{renderUserSortIndicator('name')}</th>
                    <th onClick={() => handleUserSort('email')}>Email{renderUserSortIndicator('email')}</th>
                    <th onClick={() => handleUserSort('address')}>Address{renderUserSortIndicator('address')}</th>
                    <th onClick={() => handleUserSort('role')}>Role{renderUserSortIndicator('role')}</th>
                    <th>Actions</th>
                  </tr>
                </thead>
                <tbody>
                  {getFilteredUsers().map(userItem => (
                    <tr key={userItem.id}>
                      <td style={{ fontWeight: 600, color: 'var(--text-primary)' }}>{userItem.name}</td>
                      <td>{userItem.email}</td>
                      <td style={{ maxWidth: '240px', overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }} title={userItem.address}>
                        {userItem.address}
                      </td>
                      <td>
                        <span className={`badge ${
                          userItem.role === 'admin' ? 'badge-admin' : userItem.role === 'normal' ? 'badge-normal' : 'badge-owner'
                        }`}>
                          {userItem.role === 'store_owner' ? 'Store Owner' : userItem.role}
                        </span>
                      </td>
                      <td>
                        <button 
                          className="btn btn-secondary btn-sm"
                          onClick={() => setSelectedUserDetail(userItem)}
                        >
                          View Details
                        </button>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </div>
      ) : (
        // Stores Table View
        <div>
          {/* Filters Bar */}
          <div className="actions-bar">
            <div className="search-wrapper">
              <input
                type="text"
                className="search-input"
                placeholder="Filter stores by Name, Email or Address..."
                value={storeSearch}
                onChange={(e) => setStoreSearch(e.target.value)}
              />
              <svg className="search-icon" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5">
                <circle cx="11" cy="11" r="8" />
                <line x1="21" y1="21" x2="16.65" y2="16.65" />
              </svg>
            </div>
            <div style={{ fontSize: '0.88rem', color: 'var(--text-secondary)' }}>
              Showing {getFilteredStores().length} stores
            </div>
          </div>

          {/* Stores Table */}
          {getFilteredStores().length === 0 ? (
            <div className="card" style={{ textAlign: 'center', padding: '40px' }}>
              <p style={{ color: 'var(--text-secondary)' }}>No stores match the active filters.</p>
            </div>
          ) : (
            <div className="table-container">
              <table className="custom-table">
                <thead>
                  <tr>
                    <th onClick={() => handleStoreSort('name')}>Store Name{renderStoreSortIndicator('name')}</th>
                    <th onClick={() => handleStoreSort('email')}>Email{renderStoreSortIndicator('email')}</th>
                    <th onClick={() => handleStoreSort('address')}>Address{renderStoreSortIndicator('address')}</th>
                    <th onClick={() => handleStoreSort('overall_rating')}>Rating{renderStoreSortIndicator('overall_rating')}</th>
                  </tr>
                </thead>
                <tbody>
                  {getFilteredStores().map(store => (
                    <tr key={store.id}>
                      <td style={{ fontWeight: 600, color: 'var(--text-primary)' }}>{store.name}</td>
                      <td>{store.email}</td>
                      <td style={{ maxWidth: '300px', overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }} title={store.address}>
                        {store.address}
                      </td>
                      <td>
                        {store.overall_rating ? (
                          <div style={{ display: 'flex', alignItems: 'center', gap: '6px' }}>
                            <span style={{ fontWeight: 700, color: 'var(--text-primary)' }}>
                              {Number(store.overall_rating).toFixed(1)}
                            </span>
                            {renderStars(store.overall_rating)}
                            <span style={{ fontSize: '0.78rem', color: 'var(--text-muted)' }}>
                              ({store.rating_count || 0})
                            </span>
                          </div>
                        ) : (
                          <span style={{ color: 'var(--text-muted)' }}>Unrated</span>
                        )}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </div>
      )}

      {/* Modal: Add User */}
      {showAddUserModal && (
        <div className="modal-overlay" onClick={() => setShowAddUserModal(false)}>
          <div className="modal-content" onClick={(e) => e.stopPropagation()}>
            <div className="modal-header">
              <h2>Add New User</h2>
              <button className="modal-close" onClick={() => setShowAddUserModal(false)}>×</button>
            </div>
            <div className="modal-body">
              {userFormError && <div className="alert alert-danger"><span>{userFormError}</span></div>}
              {userFormSuccess && <div className="alert alert-success"><span>{userFormSuccess}</span></div>}

              <form onSubmit={handleAddUserSubmit} noValidate>
                <div className="form-group">
                  <label className="form-label" htmlFor="admin-add-user-name">Full Name</label>
                  <input
                    id="admin-add-user-name"
                    type="text"
                    className={`form-input ${userFormErrors.name ? 'error' : ''}`}
                    placeholder="e.g. System Administrator Account"
                    value={userForm.name}
                    onChange={(e) => handleUserFormChange('name', e.target.value)}
                    required
                  />
                  {userFormErrors.name ? (
                    <span className="error-text">{userFormErrors.name}</span>
                  ) : (
                    <span className="validation-hint">Must be 20 to 60 characters.</span>
                  )}
                </div>

                <div className="form-group">
                  <label className="form-label" htmlFor="admin-add-user-email">Email Address</label>
                  <input
                    id="admin-add-user-email"
                    type="email"
                    className={`form-input ${userFormErrors.email ? 'error' : ''}`}
                    placeholder="e.g. manager@storeratings.com"
                    value={userForm.email}
                    onChange={(e) => handleUserFormChange('email', e.target.value)}
                    required
                  />
                  {userFormErrors.email && <span className="error-text">{userFormErrors.email}</span>}
                </div>

                <div className="form-group">
                  <label className="form-label" htmlFor="admin-add-user-role">User Role</label>
                  <select
                    id="admin-add-user-role"
                    className="form-select"
                    value={userForm.role}
                    onChange={(e) => handleUserFormChange('role', e.target.value)}
                  >
                    <option value="normal">Normal User</option>
                    <option value="admin">System Administrator</option>
                  </select>
                </div>

                <div className="form-group">
                  <label className="form-label" htmlFor="admin-add-user-address">Address</label>
                  <textarea
                    id="admin-add-user-address"
                    className={`form-input ${userFormErrors.address ? 'error' : ''}`}
                    placeholder="e.g. 101 Corporate Boulevard, Suite 500, City Ville"
                    style={{ minHeight: '80px', resize: 'vertical' }}
                    value={userForm.address}
                    onChange={(e) => handleUserFormChange('address', e.target.value)}
                    required
                  />
                  {userFormErrors.address ? (
                    <span className="error-text">{userFormErrors.address}</span>
                  ) : (
                    <span className="validation-hint">Maximum 400 characters.</span>
                  )}
                </div>

                <div className="form-group">
                  <label className="form-label" htmlFor="admin-add-user-pass">Password</label>
                  <input
                    id="admin-add-user-pass"
                    type="password"
                    className={`form-input ${userFormErrors.password ? 'error' : ''}`}
                    placeholder="••••••••"
                    value={userForm.password}
                    onChange={(e) => handleUserFormChange('password', e.target.value)}
                    required
                  />
                  {userFormErrors.password ? (
                    <span className="error-text">{userFormErrors.password}</span>
                  ) : (
                    <span className="validation-hint">8-16 characters, 1 uppercase, 1 special character.</span>
                  )}
                </div>

                <button
                  type="submit"
                  className="btn btn-primary"
                  style={{ width: '100%', marginTop: '10px' }}
                  disabled={submittingUser}
                >
                  {submittingUser ? 'Adding User...' : 'Add User Account'}
                </button>
              </form>
            </div>
          </div>
        </div>
      )}

      {/* Modal: Add Store */}
      {showAddStoreModal && (
        <div className="modal-overlay" onClick={() => setShowAddStoreModal(false)}>
          <div className="modal-content" onClick={(e) => e.stopPropagation()}>
            <div className="modal-header">
              <h2>Add New Store</h2>
              <button className="modal-close" onClick={() => setShowAddStoreModal(false)}>×</button>
            </div>
            <div className="modal-body">
              {storeFormError && <div className="alert alert-danger"><span>{storeFormError}</span></div>}
              {storeFormSuccess && <div className="alert alert-success"><span>{storeFormSuccess}</span></div>}

              <form onSubmit={handleAddStoreSubmit} noValidate>
                <div className="form-group">
                  <label className="form-label" htmlFor="admin-add-store-name">Store Name</label>
                  <input
                    id="admin-add-store-name"
                    type="text"
                    className={`form-input ${storeFormErrors.name ? 'error' : ''}`}
                    placeholder="e.g. Downtown Electronic Store Outlet"
                    value={storeForm.name}
                    onChange={(e) => handleStoreFormChange('name', e.target.value)}
                    required
                  />
                  {storeFormErrors.name ? (
                    <span className="error-text">{storeFormErrors.name}</span>
                  ) : (
                    <span className="validation-hint">Must be 20 to 60 characters.</span>
                  )}
                </div>

                <div className="form-group">
                  <label className="form-label" htmlFor="admin-add-store-email">Store Email (Owner Login)</label>
                  <input
                    id="admin-add-store-email"
                    type="email"
                    className={`form-input ${storeFormErrors.email ? 'error' : ''}`}
                    placeholder="e.g. contact@downtownstore.com"
                    value={storeForm.email}
                    onChange={(e) => handleStoreFormChange('email', e.target.value)}
                    required
                  />
                  {storeFormErrors.email && <span className="error-text">{storeFormErrors.email}</span>}
                </div>

                <div className="form-group">
                  <label className="form-label" htmlFor="admin-add-store-address">Store Address</label>
                  <textarea
                    id="admin-add-store-address"
                    className={`form-input ${storeFormErrors.address ? 'error' : ''}`}
                    placeholder="e.g. 500 Market St, Downtown Plaza, Unit 4B"
                    style={{ minHeight: '80px', resize: 'vertical' }}
                    value={storeForm.address}
                    onChange={(e) => handleStoreFormChange('address', e.target.value)}
                    required
                  />
                  {storeFormErrors.address ? (
                    <span className="error-text">{storeFormErrors.address}</span>
                  ) : (
                    <span className="validation-hint">Maximum 400 characters.</span>
                  )}
                </div>

                <div className="form-group">
                  <label className="form-label" htmlFor="admin-add-store-pass">Owner Account Password</label>
                  <input
                    id="admin-add-store-pass"
                    type="password"
                    className={`form-input ${storeFormErrors.password ? 'error' : ''}`}
                    placeholder="••••••••"
                    value={storeForm.password}
                    onChange={(e) => handleStoreFormChange('password', e.target.value)}
                    required
                  />
                  {storeFormErrors.password ? (
                    <span className="error-text">{storeFormErrors.password}</span>
                  ) : (
                    <span className="validation-hint">8-16 characters, 1 uppercase, 1 special character.</span>
                  )}
                </div>

                <button
                  type="submit"
                  className="btn btn-primary"
                  style={{ width: '100%', marginTop: '10px' }}
                  disabled={submittingStore}
                >
                  {submittingStore ? 'Creating Store...' : 'Create Store & Owner'}
                </button>
              </form>
            </div>
          </div>
        </div>
      )}

      {/* Modal: View User Details */}
      {selectedUserDetail && (
        <div className="modal-overlay" onClick={() => setSelectedUserDetail(null)}>
          <div className="modal-content" onClick={(e) => e.stopPropagation()}>
            <div className="modal-header">
              <h2>User Details</h2>
              <button className="modal-close" onClick={() => setSelectedUserDetail(null)}>×</button>
            </div>
            <div className="modal-body">
              <div className="profile-detail-item">
                <div className="profile-detail-label">Name</div>
                <div className="profile-detail-value">{selectedUserDetail.name}</div>
              </div>
              <div className="profile-detail-item">
                <div className="profile-detail-label">Email Address</div>
                <div className="profile-detail-value">{selectedUserDetail.email}</div>
              </div>
              <div className="profile-detail-item">
                <div className="profile-detail-label">Role</div>
                <div className="profile-detail-value">
                  <span className={`badge ${
                    selectedUserDetail.role === 'admin' ? 'badge-admin' : selectedUserDetail.role === 'normal' ? 'badge-normal' : 'badge-owner'
                  }`}>
                    {selectedUserDetail.role === 'store_owner' ? 'Store Owner' : selectedUserDetail.role}
                  </span>
                </div>
              </div>
              <div className="profile-detail-item">
                <div className="profile-detail-label">Address</div>
                <div className="profile-detail-value" style={{ fontSize: '0.95rem' }}>{selectedUserDetail.address}</div>
              </div>
              {selectedUserDetail.role === 'store_owner' && (
                <div className="profile-detail-item">
                  <div className="profile-detail-label">Store Rating</div>
                  <div className="profile-detail-value" style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
                    {selectedUserDetail.rating ? (
                      <>
                        <span style={{ fontWeight: 700 }}>{Number(selectedUserDetail.rating).toFixed(1)}</span>
                        {renderStars(selectedUserDetail.rating)}
                      </>
                    ) : (
                      <span style={{ color: 'var(--text-secondary)' }}>No ratings submitted yet</span>
                    )}
                  </div>
                </div>
              )}
              <div style={{ display: 'flex', justifyContent: 'flex-end', marginTop: '20px' }}>
                <button className="btn btn-secondary" onClick={() => setSelectedUserDetail(null)}>Close</button>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
