import React, { useState, useEffect } from 'react';
import { useAuth } from '../context/AuthContext';

export default function DashboardUser() {
  const { fetchWithAuth } = useAuth();
  
  // Stores list state
  const [stores, setStores] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  
  // Search state
  const [searchQuery, setSearchQuery] = useState('');
  
  // Rating loading states (by store id)
  const [ratingLoading, setRatingLoading] = useState({});

  // Reviews modal states
  const [activeReviewModalStore, setActiveReviewModalStore] = useState(null);
  const [activeStoreReviews, setActiveStoreReviews] = useState([]);
  const [loadingReviews, setLoadingReviews] = useState(false);

  const handleViewReviews = async (store) => {
    setActiveReviewModalStore(store);
    setLoadingReviews(true);
    try {
      const response = await fetchWithAuth(`/api/stores/${store.id}/reviews`);
      const json = await response.json();
      if (response.ok) {
        setActiveStoreReviews(json.reviews || []);
      } else {
        alert(json.message || 'Failed to fetch reviews');
      }
    } catch (err) {
      alert(err.message || 'Error occurred while loading reviews');
    } finally {
      setLoadingReviews(false);
    }
  };

  // Load registered stores
  const loadStores = async () => {
    try {
      const response = await fetchWithAuth('/api/stores');
      const json = await response.json();
      if (!response.ok) {
        throw new Error(json.message || 'Failed to fetch stores');
      }
      setStores(json);
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadStores();
  }, []);

  // Submit/Modify rating and review comment
  const handleRateStore = async (storeId, ratingValue, reviewText) => {
    setRatingLoading(prev => ({ ...prev, [storeId]: true }));
    try {
      const response = await fetchWithAuth(`/api/stores/${storeId}/rate`, {
        method: 'POST',
        body: JSON.stringify({ rating: ratingValue, review_text: reviewText }),
      });
      const data = await response.json();

      if (!response.ok) {
        throw new Error(data.message || 'Rating failed');
      }

      // Update store list item in local state
      setStores(prevStores => 
        prevStores.map(store => {
          if (store.id === storeId) {
            return {
              ...store,
              overall_rating: data.overallRating,
              rating_count: data.ratingCount,
              user_rating: data.userRating,
              user_review_text: data.userReviewText,
            };
          }
          return store;
        })
      );
    } catch (err) {
      alert(err.message || 'Failed to submit rating');
    } finally {
      setRatingLoading(prev => ({ ...prev, [storeId]: false }));
    }
  };

  // Filter stores by Name and Address
  const filteredStores = stores.filter(store => {
    const query = searchQuery.toLowerCase();
    return (
      store.name.toLowerCase().includes(query) ||
      store.address.toLowerCase().includes(query)
    );
  });

  // Render static star displays
  const renderStars = (rating) => {
    const stars = [];
    const val = Math.round(Number(rating || 0));
    for (let i = 1; i <= 5; i++) {
      stars.push(
        <svg
          key={i}
          className={`star ${i <= val ? 'filled' : ''}`}
          viewBox="0 0 24 24"
          style={{ width: '15px', height: '15px' }}
        >
          <path d="M12 17.27L18.18 21l-1.64-7.03L22 9.24l-7.19-.61L12 2 9.19 8.63 2 9.24l5.46 4.73L5.82 21z" />
        </svg>
      );
    }
    return <div className="stars">{stars}</div>;
  };

  // Interactive stars and review comment component
  const InteractiveRating = ({ storeId, currentRating, currentComment, onRate, isSubmitting }) => {
    const [selectedRating, setSelectedRating] = useState(currentRating || 0);
    const [hoverRating, setHoverRating] = useState(0);
    const [comment, setComment] = useState(currentComment || '');
    const [isEditing, setIsEditing] = useState(false);

    useEffect(() => {
      setSelectedRating(currentRating || 0);
      setComment(currentComment || '');
    }, [currentRating, currentComment]);

    const hasChanged = selectedRating !== (currentRating || 0) || comment !== (currentComment || '');

    const handleFormSubmit = (e) => {
      e.preventDefault();
      if (selectedRating === 0) return;
      onRate(storeId, selectedRating, comment);
      setIsEditing(false);
    };

    return (
      <form onSubmit={handleFormSubmit} className="interactive-rating-container" style={{ width: '100%', display: 'flex', flexDirection: 'column', gap: '8px' }}>
        <span style={{ fontSize: '0.85rem', fontWeight: 700, color: 'var(--text-primary)', alignSelf: 'flex-start' }}>
          {currentRating ? 'Your Rating & Review' : 'Rate This Store'}
        </span>
        <div 
          className="stars" 
          onMouseLeave={() => setHoverRating(0)}
          style={{ display: 'flex', gap: '6px', justifyContent: 'center' }}
        >
          {[1, 2, 3, 4, 5].map((star) => (
            <svg
              key={star}
              className={`star interactive ${star <= (hoverRating || selectedRating || 0) ? 'filled' : ''}`}
              viewBox="0 0 24 24"
              style={{ width: '22px', height: '22px', cursor: isSubmitting ? 'not-allowed' : 'pointer' }}
              onMouseEnter={() => !isSubmitting && setHoverRating(star)}
              onClick={() => {
                if (!isSubmitting) {
                  setSelectedRating(star);
                  setIsEditing(true);
                }
              }}
            >
              <path d="M12 17.27L18.18 21l-1.64-7.03L22 9.24l-7.19-.61L12 2 9.19 8.63 2 9.24l5.46 4.73L5.82 21z" />
            </svg>
          ))}
        </div>
        {(selectedRating > 0 || isEditing) && (
          <div style={{ width: '100%', display: 'flex', flexDirection: 'column', gap: '8px' }}>
            <textarea
              className="form-input"
              style={{ fontSize: '0.82rem', minHeight: '50px', padding: '6px 10px', resize: 'none' }}
              placeholder="Write an optional review comment..."
              value={comment}
              onChange={(e) => {
                setComment(e.target.value);
                setIsEditing(true);
              }}
              maxLength={500}
              disabled={isSubmitting}
            />
            {hasChanged && (
              <button 
                type="submit" 
                className="btn btn-primary btn-sm" 
                style={{ width: '100%', padding: '5px' }}
                disabled={isSubmitting}
              >
                {isSubmitting ? 'Submitting...' : currentRating ? 'Update Review' : 'Submit Review'}
              </button>
            )}
          </div>
        )}
      </form>
    );
  };

  if (loading) {
    return (
      <div className="dashboard-container" style={{ textAlign: 'center', marginTop: '100px' }}>
        <h2>Loading platform stores...</h2>
      </div>
    );
  }

  return (
    <div className="dashboard-container">
      {/* Store Listings & Search */}
      <div style={{ display: 'flex', flexDirection: 'column', gap: '24px' }}>
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: '16px' }}>
          <div>
            <h1 style={{ fontSize: '2.2rem', marginBottom: '6px' }}>Explore Registered Stores</h1>
            <p style={{ color: 'var(--text-secondary)' }}>Find, review, and rate your favorite local establishments.</p>
          </div>
          
          <div className="search-wrapper">
            <input
              type="text"
              className="search-input"
              placeholder="Search stores by Name or Address..."
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
            />
            <svg className="search-icon" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round">
              <circle cx="11" cy="11" r="8" />
              <line x1="21" y1="21" x2="16.65" y2="16.65" />
            </svg>
          </div>
        </div>

        {error && (
          <div className="alert alert-danger">
            <span>{error}</span>
          </div>
        )}

        {filteredStores.length === 0 ? (
          <div className="card" style={{ textAlign: 'center', padding: '60px' }}>
            <p style={{ color: 'var(--text-secondary)' }}>
              {searchQuery ? 'No stores matches your search query.' : 'No stores registered on the platform yet.'}
            </p>
          </div>
        ) : (
          <div className="stores-grid">
            {filteredStores.map(store => (
              <div key={store.id} className="card store-card">
                <div className="store-card-header">
                  <h3 className="store-card-title">{store.name}</h3>
                  <p className="store-card-address" title={store.address}>{store.address}</p>
                </div>

                <div className="store-rating-info">
                  <div className="rating-row">
                    <span style={{ color: 'var(--text-secondary)' }}>Overall Rating</span>
                    <div style={{ display: 'flex', alignItems: 'center', gap: '6px' }}>
                      <span className="rating-num">
                        {store.overall_rating ? Number(store.overall_rating).toFixed(1) : '0.0'}
                      </span>
                      {renderStars(store.overall_rating)}
                      <span style={{ fontSize: '0.78rem', color: 'var(--text-muted)' }}>
                        ({store.rating_count || 0})
                      </span>
                    </div>
                  </div>
                  {store.rating_count > 0 && (
                    <button 
                      className="btn btn-secondary btn-sm" 
                      style={{ marginTop: '8px', padding: '4px 10px', fontSize: '0.78rem', width: '100%' }}
                      onClick={() => handleViewReviews(store)}
                    >
                      View Customer Reviews
                    </button>
                  )}
                </div>

                {/* Rating Options */}
                <InteractiveRating
                  storeId={store.id}
                  currentRating={store.user_rating}
                  currentComment={store.user_review_text}
                  onRate={handleRateStore}
                  isSubmitting={!!ratingLoading[store.id]}
                />
              </div>
            ))}
          </div>
        )}
      </div>
      {/* Reviews Modal */}
      {activeReviewModalStore && (
        <div className="modal-overlay" onClick={() => setActiveReviewModalStore(null)}>
          <div className="modal-content" onClick={(e) => e.stopPropagation()} style={{ maxWidth: '600px' }}>
            <div className="modal-header">
              <h2>Reviews for {activeReviewModalStore.name}</h2>
              <button className="modal-close" onClick={() => setActiveReviewModalStore(null)}>×</button>
            </div>
            <div className="modal-body" style={{ maxHeight: '70vh', overflowY: 'auto' }}>
              {loadingReviews ? (
                <p style={{ textAlign: 'center', padding: '20px' }}>Loading reviews...</p>
              ) : activeStoreReviews.length === 0 ? (
                <p style={{ textAlign: 'center', padding: '20px', color: 'var(--text-secondary)' }}>
                  No reviews submitted for this store yet. Be the first to submit a rating!
                </p>
              ) : (
                <div style={{ display: 'flex', flexDirection: 'column', gap: '16px' }}>
                  {activeStoreReviews.map((rev, idx) => (
                    <div key={idx} style={{ borderBottom: '1px solid var(--bg-tertiary)', paddingBottom: '12px' }}>
                      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '6px' }}>
                        <span style={{ fontWeight: 700, color: 'var(--text-primary)', fontSize: '0.92rem' }}>{rev.name}</span>
                        <div style={{ display: 'flex', alignItems: 'center', gap: '6px' }}>
                          {renderStars(rev.rating)}
                          <span style={{ fontSize: '0.78rem', color: 'var(--text-muted)' }}>
                            {new Date(rev.updated_at).toLocaleDateString(undefined, { year: 'numeric', month: 'short', day: 'numeric' })}
                          </span>
                        </div>
                      </div>
                      <p style={{ fontSize: '0.88rem', color: 'var(--text-secondary)', fontStyle: rev.review_text ? 'italic' : 'normal', margin: 0, paddingLeft: '8px', borderLeft: '2px solid var(--accent)' }}>
                        {rev.review_text ? `"${rev.review_text}"` : 'No written review submitted.'}
                      </p>
                    </div>
                  ))}
                </div>
              )}
              <div style={{ display: 'flex', justifyContent: 'flex-end', marginTop: '20px' }}>
                <button className="btn btn-secondary" onClick={() => setActiveReviewModalStore(null)}>Close</button>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
