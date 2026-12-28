import React, { useState, useEffect } from 'react';
import axios from 'axios';
import { GoogleLogin } from '@react-oauth/google';
import { useNavigate } from 'react-router-dom';
import { Building2, UserCheck, ArrowLeft, Sparkles } from 'lucide-react';

function Login({ portalMode = 'customer', onAuthSuccess, onNavigateToRegister }) {
  const navigate = useNavigate();
  const isBusinessPortal = portalMode === 'business';

  // For Customer Portal: toggle between 'signin' and 'signup'
  const [customerTab, setCustomerTab] = useState('signin');
  const [name, setName] = useState('');
  const [phone, setPhone] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [errorCode, setErrorCode] = useState('');

  useEffect(() => {
    setError('');
    setErrorCode('');
    if (isBusinessPortal) {
      setCustomerTab('signin');
    }
  }, [isBusinessPortal]);

  const finishAuth = (token, user) => {
    localStorage.setItem('token', token);
    localStorage.setItem('user', JSON.stringify(user));
    axios.defaults.headers.common['Authorization'] = `Bearer ${token}`;

    if (window.location.search.includes('mobile=1')) {
      window.location.href = `/login?token=${token}&role=${encodeURIComponent(user.role)}&email=${encodeURIComponent(user.email)}`;
      return;
    }

    onAuthSuccess(user);
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');
    setErrorCode('');

    // Customer Sign Up flow (strictly CUSTOMER role)
    if (!isBusinessPortal && customerTab === 'signup') {
      if (!name.trim() || !email.trim() || !password) {
        setError('Please enter your name, email, and password.');
        return;
      }
      if (password.length < 6) {
        setError('Password must be at least 6 characters.');
        return;
      }

      setLoading(true);
      try {
        const response = await axios.post('/api/auth/register', {
          name: name.trim(),
          email: email.trim().toLowerCase(),
          phone: phone.trim() || undefined,
          password,
          role: 'CUSTOMER'
        });
        finishAuth(response.data.token, response.data.user);
      } catch (err) {
        setError(err.response?.data?.error || 'Could not create customer account.');
        setErrorCode(err.response?.data?.code || '');
      } finally {
        setLoading(false);
      }
      return;
    }

    // Sign In flow (strictly Customer OR Business based on active portal)
    if (!email.trim() || !password) {
      setError('Please fill in email and password.');
      return;
    }

    setLoading(true);
    try {
      const response = await axios.post('/api/auth/login', {
        email: email.trim().toLowerCase(),
        password,
        portal: isBusinessPortal ? 'BUSINESS' : 'CUSTOMER'
      });
      finishAuth(response.data.token, response.data.user);
    } catch (err) {
      setError(err.response?.data?.error || 'Login failed. Please check your credentials.');
      setErrorCode(err.response?.data?.code || '');
    } finally {
      setLoading(false);
    }
  };

  const handleGoogleSuccess = async (credentialResponse) => {
    setLoading(true);
    setError('');
    setErrorCode('');
    try {
      const isMobileFlow = window.location.search.includes('mobile=1');
      const payload = isMobileFlow
        ? { idToken: credentialResponse.credential }
        : isBusinessPortal
          ? { idToken: credentialResponse.credential, portal: 'BUSINESS' }
          : { idToken: credentialResponse.credential, role: 'CUSTOMER', portal: 'CUSTOMER' };

      const response = await axios.post('/api/auth/google', payload);
      finishAuth(response.data.token, response.data.user);
    } catch (err) {
      setError(err.response?.data?.error || 'Google sign-in failed. Please try again.');
      setErrorCode(err.response?.data?.code || '');
    } finally {
      setLoading(false);
    }
  };

  const handleGoogleError = () => {
    setError('Google authentication failed. Please try again.');
  };

  const inputStyle = {
    padding: '0.75rem 1rem',
    backgroundColor: 'rgba(255, 255, 255, 0.04)',
    border: '1px solid var(--border-color, rgba(255,255,255,0.14))',
    borderRadius: 'var(--radius-sm, 8px)',
    color: '#fff',
    fontSize: '0.95rem',
    outline: 'none',
    fontFamily: 'var(--font-sans)',
    width: '100%',
    boxSizing: 'border-box'
  };

  return (
    <div style={{
      minHeight: '100vh',
      width: '100%',
      display: 'flex',
      alignItems: 'center',
      justifyContent: 'center',
      backgroundColor: '#090d16',
      padding: '1.5rem'
    }}>
      <div className="glass-card" style={{ maxWidth: '440px', width: '100%', padding: '2.25rem 2rem' }}>
        <div style={{ textAlign: 'center', marginBottom: '1.5rem' }}>
          <img
            src="/logo.png"
            alt="ManaCity Logo"
            onClick={() => navigate('/')}
            style={{ width: '100%', maxWidth: '185px', marginBottom: '0.85rem', cursor: 'pointer' }}
          />
          <div style={{ display: 'flex', justifyContent: 'center', marginBottom: '0.6rem' }}>
            <span
              style={{
                display: 'inline-flex',
                alignItems: 'center',
                gap: '0.35rem',
                padding: '0.26rem 0.72rem',
                borderRadius: '999px',
                fontSize: '0.72rem',
                fontWeight: 800,
                letterSpacing: '0.04em',
                backgroundColor: isBusinessPortal ? 'rgba(16, 185, 129, 0.14)' : 'rgba(56, 189, 248, 0.14)',
                border: isBusinessPortal ? '1px solid rgba(16, 185, 129, 0.35)' : '1px solid rgba(56, 189, 248, 0.35)',
                color: isBusinessPortal ? '#34d399' : '#38bdf8'
              }}
            >
              {isBusinessPortal ? <Building2 size={13} /> : <UserCheck size={13} />}
              {isBusinessPortal ? 'BUSINESS & PARTNER LOGIN' : 'CUSTOMER LOGIN & SIGN UP'}
            </span>
          </div>
          <h2 style={{ fontSize: '1.65rem', fontWeight: 800, color: 'var(--text-primary, #fff)', margin: '0 0 0.25rem' }}>
            {isBusinessPortal
              ? 'Business Portal Sign In'
              : customerTab === 'signup'
                ? 'Create Customer Account'
                : 'Welcome Back'}
          </h2>
          <p style={{ color: 'var(--text-secondary, #94a3b8)', fontSize: '0.88rem', margin: 0 }}>
            {isBusinessPortal
              ? 'Sign in to manage your business profile, leads & bookings'
              : customerTab === 'signup'
                ? 'Discover local services, book doorstep pros & track live arrival'
                : 'Sign in as a customer to save businesses & track your bookings'}
          </p>
        </div>

        {/* Customer Sign In / Sign Up Switcher (Customer Portal ONLY) */}
        {!isBusinessPortal && (
          <div style={{
            display: 'grid',
            gridTemplateColumns: '1fr 1fr',
            gap: '0.35rem',
            padding: '0.3rem',
            borderRadius: '12px',
            backgroundColor: 'rgba(255, 255, 255, 0.04)',
            border: '1px solid rgba(255, 255, 255, 0.08)',
            marginBottom: '1.35rem'
          }}>
            <button
              type="button"
              onClick={() => { setCustomerTab('signin'); setError(''); setErrorCode(''); }}
              style={{
                padding: '0.55rem 0.75rem',
                borderRadius: '9px',
                border: 'none',
                backgroundColor: customerTab === 'signin' ? '#2563eb' : 'transparent',
                color: customerTab === 'signin' ? '#ffffff' : '#94a3b8',
                fontWeight: 800,
                fontSize: '0.84rem',
                cursor: 'pointer'
              }}
            >
              Customer Login
            </button>
            <button
              type="button"
              onClick={() => { setCustomerTab('signup'); setError(''); setErrorCode(''); }}
              style={{
                padding: '0.55rem 0.75rem',
                borderRadius: '9px',
                border: 'none',
                backgroundColor: customerTab === 'signup' ? '#2563eb' : 'transparent',
                color: customerTab === 'signup' ? '#ffffff' : '#94a3b8',
                fontWeight: 800,
                fontSize: '0.84rem',
                cursor: 'pointer'
              }}
            >
              Customer Sign Up
            </button>
          </div>
        )}

        {error && (
          <div style={{
            backgroundColor: 'rgba(239, 68, 68, 0.12)',
            border: '1px solid #ef4444',
            color: '#fca5a5',
            padding: '0.78rem 0.9rem',
            borderRadius: '10px',
            fontSize: '0.84rem',
            marginBottom: '1.25rem',
            textAlign: 'center',
            lineHeight: 1.45
          }}>
            <div>{error}</div>
            {errorCode === 'BUSINESS_ACCOUNT_USE_BUSINESS_LOGIN' && (
              <button
                type="button"
                onClick={() => navigate('/business-login')}
                style={{
                  marginTop: '0.55rem',
                  padding: '0.42rem 0.9rem',
                  borderRadius: '8px',
                  border: 'none',
                  backgroundColor: '#10b981',
                  color: '#ffffff',
                  fontWeight: 800,
                  fontSize: '0.78rem',
                  cursor: 'pointer'
                }}
              >
                Go to Business Login →
              </button>
            )}
            {errorCode === 'CUSTOMER_ACCOUNT_USE_CUSTOMER_LOGIN' && (
              <button
                type="button"
                onClick={() => navigate('/login')}
                style={{
                  marginTop: '0.55rem',
                  padding: '0.42rem 0.9rem',
                  borderRadius: '8px',
                  border: 'none',
                  backgroundColor: '#2563eb',
                  color: '#ffffff',
                  fontWeight: 800,
                  fontSize: '0.78rem',
                  cursor: 'pointer'
                }}
              >
                Go to Customer Login →
              </button>
            )}
            {errorCode === 'BUSINESS_ACCOUNT_NOT_FOUND' && (
              <button
                type="button"
                onClick={() => (onNavigateToRegister ? onNavigateToRegister() : navigate('/list-your-business'))}
                style={{
                  marginTop: '0.55rem',
                  padding: '0.42rem 0.9rem',
                  borderRadius: '8px',
                  border: 'none',
                  backgroundColor: '#2563eb',
                  color: '#ffffff',
                  fontWeight: 800,
                  fontSize: '0.78rem',
                  cursor: 'pointer'
                }}
              >
                Register New Business →
              </button>
            )}
          </div>
        )}

        {/* 1-Click Google Authentication */}
        <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', marginBottom: '1.25rem', gap: '0.45rem' }}>
          <GoogleLogin
            onSuccess={handleGoogleSuccess}
            onError={handleGoogleError}
            text={!isBusinessPortal && customerTab === 'signup' ? 'signup_with' : 'continue_with'}
            theme="filled_dark"
            shape="rectangular"
            width="340px"
          />
          <span style={{ fontSize: '0.76rem', color: '#818cf8', fontWeight: 600 }}>
            {isBusinessPortal
              ? '⚡ Existing Business / Admin Gmail Sign-In'
              : '⚡ 1-Click Customer Sign-In / Sign-Up with Google'}
          </span>
        </div>

        <div style={{ display: 'flex', alignItems: 'center', margin: '0.9rem 0 1.1rem', gap: '0.5rem' }}>
          <hr style={{ flex: 1, border: 'none', borderTop: '1px solid var(--border-color, rgba(255,255,255,0.12))', opacity: 0.4 }} />
          <span style={{ fontSize: '0.8rem', color: 'var(--text-secondary, #94a3b8)' }}>
            {!isBusinessPortal && customerTab === 'signup' ? 'or sign up with email' : 'or sign in with email'}
          </span>
          <hr style={{ flex: 1, border: 'none', borderTop: '1px solid var(--border-color, rgba(255,255,255,0.12))', opacity: 0.4 }} />
        </div>

        <form onSubmit={handleSubmit} style={{ display: 'flex', flexDirection: 'column', gap: '1rem' }}>
          {!isBusinessPortal && customerTab === 'signup' && (
            <>
              <div style={{ display: 'flex', flexDirection: 'column', gap: '0.35rem', textAlign: 'left' }}>
                <label style={{ fontSize: '0.84rem', fontWeight: 600, color: 'var(--text-primary, #e2e8f0)' }}>Full Name *</label>
                <input
                  type="text"
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  placeholder="Enter your full name"
                  required
                  style={inputStyle}
                />
              </div>

              <div style={{ display: 'flex', flexDirection: 'column', gap: '0.35rem', textAlign: 'left' }}>
                <label style={{ fontSize: '0.84rem', fontWeight: 600, color: 'var(--text-primary, #e2e8f0)' }}>10-Digit Mobile (Optional)</label>
                <input
                  type="tel"
                  value={phone}
                  onChange={(e) => setPhone(e.target.value)}
                  placeholder="9876543210"
                  style={inputStyle}
                />
              </div>
            </>
          )}

          <div style={{ display: 'flex', flexDirection: 'column', gap: '0.35rem', textAlign: 'left' }}>
            <label style={{ fontSize: '0.84rem', fontWeight: 600, color: 'var(--text-primary, #e2e8f0)' }}>Email Address *</label>
            <input
              type="email"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              placeholder={isBusinessPortal ? 'owner@business.com' : 'you@gmail.com'}
              required
              style={inputStyle}
            />
          </div>

          <div style={{ display: 'flex', flexDirection: 'column', gap: '0.35rem', textAlign: 'left' }}>
            <label style={{ fontSize: '0.84rem', fontWeight: 600, color: 'var(--text-primary, #e2e8f0)' }}>Password *</label>
            <input
              type="password"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              placeholder={!isBusinessPortal && customerTab === 'signup' ? 'At least 6 characters' : '••••••••'}
              required
              style={inputStyle}
            />
          </div>

          <button
            type="submit"
            className="btn btn-primary"
            disabled={loading}
            style={{
              width: '100%',
              marginTop: '0.35rem',
              height: '46px',
              backgroundColor: isBusinessPortal ? '#10b981' : '#2563eb',
              fontWeight: 800
            }}
          >
            {loading
              ? (!isBusinessPortal && customerTab === 'signup' ? 'Creating Account...' : 'Signing In...')
              : isBusinessPortal
                ? 'Sign In to Business Portal'
                : customerTab === 'signup'
                  ? 'Create Customer Account'
                  : 'Sign In as Customer'}
          </button>
        </form>

        {/* Bottom Portal Switcher */}
        <div style={{
          marginTop: '1.5rem',
          paddingTop: '1.25rem',
          borderTop: '1px solid rgba(255, 255, 255, 0.1)',
          display: 'flex',
          flexDirection: 'column',
          gap: '0.7rem'
        }}>
          {!isBusinessPortal ? (
            <>
              <div style={{ fontSize: '0.78rem', color: '#94a3b8', textAlign: 'center' }}>
                Own a business on ManaCity?
              </div>
              <button
                type="button"
                onClick={() => navigate('/business-login')}
                style={{
                  width: '100%',
                  padding: '0.72rem 1rem',
                  borderRadius: '10px',
                  border: '1.5px solid rgba(16, 185, 129, 0.55)',
                  backgroundColor: 'rgba(16, 185, 129, 0.12)',
                  color: '#34d399',
                  fontWeight: 800,
                  fontSize: '0.88rem',
                  cursor: 'pointer',
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                  gap: '0.45rem'
                }}
              >
                <Building2 size={16} /> Business Login →
              </button>
            </>
          ) : (
            <>
              <button
                type="button"
                onClick={() => (onNavigateToRegister ? onNavigateToRegister() : navigate('/list-your-business'))}
                style={{
                  width: '100%',
                  padding: '0.68rem 1rem',
                  borderRadius: '10px',
                  border: '1.5px solid rgba(56, 189, 248, 0.45)',
                  backgroundColor: 'rgba(56, 189, 248, 0.1)',
                  color: '#38bdf8',
                  fontWeight: 800,
                  fontSize: '0.84rem',
                  cursor: 'pointer',
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                  gap: '0.4rem'
                }}
              >
                <Sparkles size={15} /> New Business? List Your Business →
              </button>
              <button
                type="button"
                onClick={() => navigate('/login')}
                style={{
                  background: 'none',
                  border: 'none',
                  color: '#94a3b8',
                  fontSize: '0.82rem',
                  fontWeight: 700,
                  cursor: 'pointer',
                  display: 'inline-flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                  gap: '0.35rem',
                  marginTop: '0.15rem'
                }}
              >
                <ArrowLeft size={14} /> Back to Customer Login
              </button>
            </>
          )}
        </div>
      </div>
    </div>
  );
}

export default Login;
