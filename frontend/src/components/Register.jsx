import React, { useState } from 'react';
import { useAuth } from '../context/AuthContext';

export default function Register({ onSwitchToLogin }) {
  const { register, setError } = useAuth();
  
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [address, setAddress] = useState('');
  const [password, setPassword] = useState('');
  
  const [errors, setErrors] = useState({});
  const [loading, setLoading] = useState(false);
  const [submitError, setSubmitError] = useState(null);

  // Field validation functions
  const validateField = (field, value) => {
    let err = '';
    switch (field) {
      case 'name':
        if (!value.trim()) {
          err = 'Name is required';
        } else if (value.trim().length < 20 || value.trim().length > 60) {
          err = `Name must be between 20 and 60 characters (current: ${value.trim().length}).`;
        }
        break;
      case 'email':
        const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
        if (!value.trim()) {
          err = 'Email is required';
        } else if (!emailRegex.test(value.trim())) {
          err = 'Please enter a valid email address.';
        }
        break;
      case 'address':
        if (!value.trim()) {
          err = 'Address is required';
        } else if (value.trim().length > 400) {
          err = `Address cannot exceed 400 characters (current: ${value.trim().length}).`;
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
    setErrors(prev => ({ ...prev, [field]: err }));
    return err === '';
  };

  const handleBlur = (field, value) => {
    validateField(field, value);
  };

  const handleChange = (field, value, setter) => {
    setter(value);
    // Validate on change if there's already an error displayed
    if (errors[field]) {
      validateField(field, value);
    }
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setSubmitError(null);
    setError(null);

    // Validate all fields
    const isNameValid = validateField('name', name);
    const isEmailValid = validateField('email', email);
    const isAddressValid = validateField('address', address);
    const isPasswordValid = validateField('password', password);

    if (!isNameValid || !isEmailValid || !isAddressValid || !isPasswordValid) {
      setSubmitError('Please fix the validation errors before submitting.');
      return;
    }

    setLoading(true);
    try {
      await register(name, email, password, address);
    } catch (err) {
      setSubmitError(err.message || 'Registration failed. Please try again.');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="auth-page">
      <div className="card auth-card">
        <div className="auth-header">
          <img src="/image.png" alt="TrustScore Logo" style={{ height: '70px', objectFit: 'contain', marginBottom: '16px' }} />
          <h2>Create Account</h2>
          <p>Join TrustScore to discover and rate premium stores</p>
        </div>

        {submitError && (
          <div className="alert alert-danger">
            <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5">
              <circle cx="12" cy="12" r="10"></circle>
              <line x1="12" y1="8" x2="12" y2="12"></line>
              <line x1="12" y1="16" x2="12.01" y2="16"></line>
            </svg>
            <span>{submitError}</span>
          </div>
        )}

        <form onSubmit={handleSubmit} noValidate>
          <div className="form-group">
            <label className="form-label" htmlFor="name">Full Name</label>
            <input
              id="name"
              type="text"
              className={`form-input ${errors.name ? 'error' : ''}`}
              placeholder="e.g. Professor Jonathan Archer"
              value={name}
              onChange={(e) => handleChange('name', e.target.value, setName)}
              onBlur={(e) => handleBlur('name', e.target.value)}
              required
            />
            {errors.name ? (
              <span className="error-text">{errors.name}</span>
            ) : (
              <span className="validation-hint">Must be 20 to 60 characters long.</span>
            )}
          </div>

          <div className="form-group">
            <label className="form-label" htmlFor="email">Email Address</label>
            <input
              id="email"
              type="email"
              className={`form-input ${errors.email ? 'error' : ''}`}
              placeholder="e.g. j.archer@starfleet.org"
              value={email}
              onChange={(e) => handleChange('email', e.target.value, setEmail)}
              onBlur={(e) => handleBlur('email', e.target.value)}
              required
            />
            {errors.email && <span className="error-text">{errors.email}</span>}
          </div>

          <div className="form-group">
            <label className="form-label" htmlFor="address">Address</label>
            <textarea
              id="address"
              className={`form-input ${errors.address ? 'error' : ''}`}
              placeholder="e.g. 100 Main St, San Francisco, CA"
              style={{ minHeight: '80px', resize: 'vertical' }}
              value={address}
              onChange={(e) => handleChange('address', e.target.value, setAddress)}
              onBlur={(e) => handleBlur('address', e.target.value)}
              required
            />
            {errors.address ? (
              <span className="error-text">{errors.address}</span>
            ) : (
              <span className="validation-hint">Maximum 400 characters.</span>
            )}
          </div>

          <div className="form-group">
            <label className="form-label" htmlFor="password">Password</label>
            <input
              id="password"
              type="password"
              className={`form-input ${errors.password ? 'error' : ''}`}
              placeholder="••••••••"
              value={password}
              onChange={(e) => handleChange('password', e.target.value, setPassword)}
              onBlur={(e) => handleBlur('password', e.target.value)}
              required
            />
            {errors.password ? (
              <span className="error-text">{errors.password}</span>
            ) : (
              <span className="validation-hint">
                8-16 characters, at least 1 uppercase letter and 1 special character.
              </span>
            )}
          </div>

          <button
            type="submit"
            className="btn btn-primary"
            style={{ width: '100%', marginTop: '10px' }}
            disabled={loading}
          >
            {loading ? 'Creating account...' : 'Sign Up'}
          </button>
        </form>

        <div className="auth-footer">
          <p>
            Already have an account?{' '}
            <a href="#" onClick={(e) => { e.preventDefault(); onSwitchToLogin(); }}>
              Log in here
            </a>
          </p>
        </div>
      </div>
    </div>
  );
}
