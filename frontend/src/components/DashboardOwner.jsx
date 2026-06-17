import React, { useState, useEffect } from 'react';
import { useAuth } from '../context/AuthContext';

export default function DashboardOwner() {
  const { fetchWithAuth, updatePassword } = useAuth();
  
  // Dashboard states
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);
  const [fetchError, setFetchError] = useState(null);
  
  // Sorting states
  const [sortField, setSortField] = useState('updated_at');
  const [sortDirection, setSortDirection] = useState('desc');


  // Load dashboard data
  const loadDashboardData = async () => {
    try {
      const response = await fetchWithAuth('/api/stores/owner/dashboard');
      const json = await response.json();
      if (!response.ok) {
        throw new Error(json.message || 'Failed to fetch dashboard data');
      }
      setData(json);
    } catch (err) {
      setFetchError(err.message);
    } finally {
      setLoading(false);
    }
  };

  const getRatingDistribution = () => {
    const counts = { 5: 0, 4: 0, 3: 0, 2: 0, 1: 0 };
    if (!data || !data.ratings) return counts;
    data.ratings.forEach(r => {
      const val = Math.round(Number(r.rating));
      if (counts[val] !== undefined) {
        counts[val] += 1;
      }
    });
    return counts;
  };

  useEffect(() => {
    loadDashboardData();
  }, []);

  // Sort function
  const handleSort = (field) => {
    const isAsc = sortField === field && sortDirection === 'asc';
    setSortDirection(isAsc ? 'desc' : 'asc');
    setSortField(field);
  };

  // Process sorted data
  const getSortedRatings = () => {
    if (!data || !data.ratings) return [];
    
    return [...data.ratings].sort((a, b) => {
      let valA = a[sortField];
      let valB = b[sortField];
      
      if (sortField === 'rating') {
        valA = Number(valA);
        valB = Number(valB);
      } else if (sortField === 'updated_at') {
        valA = new Date(valA);
        valB = new Date(valB);
      } else {
        valA = String(valA || '').toLowerCase();
        valB = String(valB || '').toLowerCase();
      }

      if (valA < valB) return sortDirection === 'asc' ? -1 : 1;
      if (valA > valB) return sortDirection === 'asc' ? 1 : -1;
      return 0;
    });
  };



  // Sort direction indicators
  const renderSortIndicator = (field) => {
    if (sortField !== field) return ' ↕';
    return sortDirection === 'asc' ? ' ▲' : ' ▼';
  };

  const renderStars = (rating) => {
    const stars = [];
    const val = Math.round(rating);
    for (let i = 1; i <= 5; i++) {
      stars.push(
        <svg
          key={i}
          className={`star ${i <= val ? 'filled' : ''}`}
          viewBox="0 0 24 24"
          style={{ width: '16px', height: '16px' }}
        >
          <path d="M12 17.27L18.18 21l-1.64-7.03L22 9.24l-7.19-.61L12 2 9.19 8.63 2 9.24l5.46 4.73L5.82 21z" />
        </svg>
      );
    }
    return <div className="stars">{stars}</div>;
  };

  if (loading) {
    return (
      <div className="dashboard-container" style={{ textAlign: 'center', marginTop: '100px' }}>
        <h2>Loading dashboard data...</h2>
      </div>
    );
  }

  if (fetchError) {
    return (
      <div className="dashboard-container">
        <div className="alert alert-danger">
          <span>{fetchError}</span>
        </div>
      </div>
    );
  }

  const sortedRatings = getSortedRatings();
  const store = data.store;

  return (
    <div className="dashboard-container">
      {/* Store Header Info */}
      <div className="card" style={{ marginBottom: '30px', position: 'relative', overflow: 'hidden' }}>
        <div style={{ position: 'absolute', top: 0, right: 0, bottom: 0, width: '30%', background: 'linear-gradient(90deg, transparent, rgba(99, 102, 241, 0.05))', pointerEvents: 'none' }} />
        <h1 style={{ fontSize: '2.2rem', marginBottom: '8px' }}>{store.name}</h1>
        <p style={{ color: 'var(--text-secondary)', marginBottom: '24px', maxWidth: '600px' }}>{store.address}</p>
        
        <div style={{ display: 'flex', gap: '30px', flexWrap: 'wrap', justifyContent: 'space-between', alignItems: 'center' }}>
          <div style={{ display: 'flex', gap: '20px', flexWrap: 'wrap' }}>
            <div style={{ background: 'var(--bg-secondary)', padding: '16px 24px', borderRadius: 'var(--radius-md)', border: '1px solid var(--glass-border)', display: 'flex', alignItems: 'center', gap: '16px' }}>
              <div style={{ fontSize: '2.5rem', fontWeight: 800, color: 'var(--warning)', lineHeight: 1 }}>
                {Number(data.avgRating) > 0 ? Number(data.avgRating).toFixed(1) : 'N/A'}
              </div>
              <div>
                <div style={{ marginBottom: '4px' }}>{renderStars(data.avgRating)}</div>
                <div style={{ fontSize: '0.85rem', color: 'var(--text-secondary)' }}>Average Rating</div>
              </div>
            </div>
            
            <div style={{ background: 'var(--bg-secondary)', padding: '16px 24px', borderRadius: 'var(--radius-md)', border: '1px solid var(--glass-border)', display: 'flex', alignItems: 'center', gap: '16px' }}>
              <div style={{ fontSize: '2.5rem', fontWeight: 800, color: 'var(--accent-light)', lineHeight: 1 }}>
                {data.totalRatings}
              </div>
              <div>
                <div style={{ fontSize: '1.05rem', fontWeight: 600, color: 'var(--text-primary)' }}>Submitted Ratings</div>
                <div style={{ fontSize: '0.85rem', color: 'var(--text-secondary)' }}>Total customer reviews</div>
              </div>
            </div>
          </div>

          {/* Rating Distribution Chart */}
          <div style={{ background: 'var(--bg-secondary)', padding: '12px 20px', borderRadius: 'var(--radius-md)', border: '1px solid var(--glass-border)', display: 'flex', flexDirection: 'column', gap: '6px', minWidth: '280px', flex: '1 1 auto', maxWidth: '400px' }}>
            <span style={{ fontSize: '0.82rem', fontWeight: 700, color: 'var(--text-secondary)' }}>Rating Breakdown</span>
            {[5, 4, 3, 2, 1].map(stars => {
              const dist = getRatingDistribution();
              const count = dist[stars] || 0;
              const pct = data.totalRatings > 0 ? Math.round((count / data.totalRatings) * 100) : 0;
              return (
                <div key={stars} style={{ display: 'flex', alignItems: 'center', gap: '8px', fontSize: '0.78rem' }}>
                  <span style={{ width: '45px', fontWeight: 600, color: 'var(--text-primary)' }}>{stars} Star</span>
                  <div style={{ flex: 1, height: '6px', background: 'var(--bg-tertiary)', borderRadius: '3px', overflow: 'hidden' }}>
                    <div style={{ width: `${pct}%`, height: '100%', background: 'var(--warning)', borderRadius: '3px', transition: 'width 0.6s ease' }} />
                  </div>
                  <span style={{ width: '30px', textAlign: 'right', color: 'var(--text-secondary)' }}>{pct}%</span>
                  <span style={{ width: '25px', textAlign: 'right', color: 'var(--text-muted)' }}>({count})</span>
                </div>
              );
            })}
          </div>
        </div>
      </div>

      <div style={{ display: 'flex', flexDirection: 'column', gap: '20px' }}>
        <h2>Customer Ratings & Reviews</h2>
        {sortedRatings.length === 0 ? (
          <div className="card" style={{ textAlign: 'center', padding: '40px' }}>
            <p style={{ color: 'var(--text-secondary)' }}>No ratings have been submitted for your store yet.</p>
          </div>
        ) : (
          <div className="table-container">
            <table className="custom-table">
              <thead>
                <tr>
                  <th onClick={() => handleSort('name')}>User Name{renderSortIndicator('name')}</th>
                  <th onClick={() => handleSort('email')}>Email{renderSortIndicator('email')}</th>
                  <th>Review Comment</th>
                  <th onClick={() => handleSort('rating')}>Rating{renderSortIndicator('rating')}</th>
                  <th onClick={() => handleSort('updated_at')}>Submitted Date{renderSortIndicator('updated_at')}</th>
                </tr>
              </thead>
              <tbody>
                {sortedRatings.map((r, index) => (
                  <tr key={index}>
                    <td style={{ fontWeight: 600, color: 'var(--text-primary)' }}>{r.name}</td>
                    <td>{r.email}</td>
                    <td style={{ maxWidth: '240px', overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap', fontStyle: r.review_text ? 'italic' : 'normal', color: r.review_text ? 'var(--text-primary)' : 'var(--text-muted)' }} title={r.review_text || ''}>
                      {r.review_text ? `"${r.review_text}"` : 'No comment provided'}
                    </td>
                    <td>
                      <div style={{ display: 'flex', alignItems: 'center', gap: '6px' }}>
                        <span style={{ fontWeight: 700, color: 'var(--text-primary)' }}>{r.rating}</span>
                        {renderStars(r.rating)}
                      </div>
                    </td>
                    <td>{new Date(r.updated_at).toLocaleDateString(undefined, { year: 'numeric', month: 'short', day: 'numeric' })}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </div>
  );
}
