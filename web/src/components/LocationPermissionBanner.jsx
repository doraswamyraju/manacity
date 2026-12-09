import React, { useState, useEffect } from 'react';
import { MapPin, Navigation, X, CheckCircle2, AlertCircle } from 'lucide-react';

const CITY_COORDS = [
  { id: 'tirupati', name: 'Tirupati', lat: 13.6288, lng: 79.4192, radiusKm: 55 },
  { id: 'hyderabad', name: 'Hyderabad', lat: 17.385, lng: 78.4867, radiusKm: 65 },
  { id: 'vijayawada', name: 'Vijayawada', lat: 16.5062, lng: 80.648, radiusKm: 55 },
  { id: 'visakhapatnam', name: 'Visakhapatnam', lat: 17.6868, lng: 83.2185, radiusKm: 55 },
  { id: 'chennai', name: 'Chennai', lat: 13.0827, lng: 80.2707, radiusKm: 60 },
  { id: 'bangalore', name: 'Bangalore', lat: 12.9716, lng: 77.5946, radiusKm: 65 }
];

function distanceKm(lat1, lon1, lat2, lon2) {
  const R = 6371;
  const dLat = ((lat2 - lat1) * Math.PI) / 180;
  const dLon = ((lon2 - lon1) * Math.PI) / 180;
  const a =
    Math.sin(dLat / 2) * Math.sin(dLat / 2) +
    Math.cos((lat1 * Math.PI) / 180) *
      Math.cos((lat2 * Math.PI) / 180) *
      Math.sin(dLon / 2) *
      Math.sin(dLon / 2);
  return R * 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
}

export async function detectUserLocation() {
  return new Promise((resolve, reject) => {
    if (typeof navigator === 'undefined' || !navigator.geolocation) {
      reject(new Error('Geolocation is not supported by your browser.'));
      return;
    }

    navigator.geolocation.getCurrentPosition(
      async (pos) => {
        const { latitude, longitude } = pos.coords;
        let areaLabel = '';
        let detectedCityId = 'tirupati';
        let detectedCityName = 'Tirupati';

        // 1. Nearest supported city check
        let closest = null;
        for (const c of CITY_COORDS) {
          const d = distanceKm(latitude, longitude, c.lat, c.lng);
          if (!closest || d < closest.dist) {
            closest = { ...c, dist: d };
          }
        }
        if (closest && closest.dist <= closest.radiusKm) {
          detectedCityId = closest.id;
          detectedCityName = closest.name;
        }

        // 2. Best-effort reverse geocode for exact neighborhood/area label
        try {
          const resp = await fetch(
            `https://nominatim.openstreetmap.org/reverse?format=json&lat=${latitude}&lon=${longitude}&zoom=14`
          );
          if (resp.ok) {
            const data = await resp.json();
            const addr = data?.address || {};
            const suburb = addr.suburb || addr.neighbourhood || addr.road || addr.town || '';
            const city = addr.city || addr.state_district || addr.county || '';
            areaLabel = [suburb, city].filter(Boolean).join(', ');
            const cityLower = (city || '').toLowerCase();
            const matchedCity = CITY_COORDS.find((c) => cityLower.includes(c.id));
            if (matchedCity) {
              detectedCityId = matchedCity.id;
              detectedCityName = matchedCity.name;
            }
          }
        } catch {
          // Reverse geocode is optional; coordinates still succeed
        }

        const result = {
          latitude,
          longitude,
          cityId: detectedCityId,
          cityName: detectedCityName,
          areaLabel: areaLabel || detectedCityName,
          updatedAt: Date.now()
        };

        try {
          localStorage.setItem('manacity_user_location', JSON.stringify(result));
          localStorage.setItem('manacity_location_prompted', 'granted');
        } catch {}

        resolve(result);
      },
      (err) => {
        const msg =
          err.code === 1
            ? 'Location permission denied. Please enable location in browser settings to see nearby businesses.'
            : 'Unable to fetch your current location. Please try again.';
        reject(new Error(msg));
      },
      { enableHighAccuracy: false, timeout: 10000, maximumAge: 300000 }
    );
  });
}

export default function LocationPermissionBanner({ onLocationDetected }) {
  const [visible, setVisible] = useState(false);
  const [detecting, setDetecting] = useState(false);
  const [status, setStatus] = useState({ type: '', text: '' });

  useEffect(() => {
    try {
      const saved = localStorage.getItem('manacity_user_location');
      const prompted = localStorage.getItem('manacity_location_prompted');
      if (saved) {
        const parsed = JSON.parse(saved);
        if (onLocationDetected) onLocationDetected(parsed);
        return;
      }
      if (prompted === 'dismissed') return;

      // Show a polite pre-permission notification banner shortly after landing
      const timer = setTimeout(() => setVisible(true), 700);
      return () => clearTimeout(timer);
    } catch {
      setVisible(true);
    }
  }, []);

  const handleAllow = async () => {
    setDetecting(true);
    setStatus({ type: '', text: '' });
    try {
      const loc = await detectUserLocation();
      setStatus({
        type: 'success',
        text: `Location detected: ${loc.areaLabel}`
      });
      if (onLocationDetected) onLocationDetected(loc);
      setTimeout(() => setVisible(false), 1800);
    } catch (err) {
      setStatus({ type: 'error', text: err.message });
    } finally {
      setDetecting(false);
    }
  };

  const handleDismiss = () => {
    try {
      localStorage.setItem('manacity_location_prompted', 'dismissed');
    } catch {}
    setVisible(false);
  };

  if (!visible) return null;

  return (
    <div
      style={{
        backgroundColor: '#eff6ff',
        borderBottom: '1px solid #bfdbfe',
        padding: '0.55rem 1.25rem',
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'center',
        gap: '0.75rem',
        flexWrap: 'wrap',
        fontSize: '0.82rem',
        color: '#1e3a8a',
        position: 'relative',
        zIndex: 95
      }}
    >
      <div style={{ display: 'flex', alignItems: 'center', gap: '0.45rem', fontWeight: 600 }}>
        {status.type === 'success' ? (
          <CheckCircle2 size={16} color="#16a34a" />
        ) : status.type === 'error' ? (
          <AlertCircle size={16} color="#dc2626" />
        ) : (
          <MapPin size={16} color="#2563eb" />
        )}
        <span style={{ color: status.type === 'error' ? '#b91c1c' : status.type === 'success' ? '#15803d' : '#1e3a8a' }}>
          {status.text || 'Allow location access to detect your area and show nearby verified businesses & doorstep services.'}
        </span>
      </div>

      {status.type !== 'success' && (
        <div style={{ display: 'flex', alignItems: 'center', gap: '0.45rem' }}>
          <button
            type="button"
            onClick={handleAllow}
            disabled={detecting}
            style={{
              backgroundColor: '#2563eb',
              color: '#ffffff',
              border: 'none',
              borderRadius: '8px',
              padding: '0.36rem 0.85rem',
              fontSize: '0.76rem',
              fontWeight: 800,
              cursor: detecting ? 'wait' : 'pointer',
              display: 'inline-flex',
              alignItems: 'center',
              gap: '0.35rem'
            }}
          >
            <Navigation size={12} />
            {detecting ? 'Detecting...' : 'Allow Location'}
          </button>

          <button
            type="button"
            onClick={handleDismiss}
            aria-label="Dismiss location notice"
            style={{
              backgroundColor: 'transparent',
              color: '#64748b',
              border: '1px solid #cbd5e1',
              borderRadius: '8px',
              padding: '0.34rem 0.65rem',
              fontSize: '0.74rem',
              fontWeight: 700,
              cursor: 'pointer'
            }}
          >
            Not Now
          </button>
        </div>
      )}

      <button
        type="button"
        onClick={handleDismiss}
        aria-label="Close"
        style={{
          position: 'absolute',
          right: '0.75rem',
          top: '50%',
          transform: 'translateY(-50%)',
          background: 'none',
          border: 'none',
          color: '#64748b',
          cursor: 'pointer',
          padding: '0.2rem'
        }}
      >
        <X size={15} />
      </button>
    </div>
  );
}
