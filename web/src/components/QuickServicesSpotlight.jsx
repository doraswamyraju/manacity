import React, { useState, useEffect, useRef, useCallback } from 'react';
import { Zap, Clock, Check, ArrowRight, ChevronLeft, ChevronRight } from 'lucide-react';

const GLIDE_MS = 580;
const DWELL_MS = 2000;

export default function QuickServicesSpotlight({
  services = [],
  selectedCity = 'tirupati',
  selectedCategory = 'All',
  onSelectService,
  onBookInstant
}) {
  const count = services.length;
  const viewportRef = useRef(null);
  const touchStartRef = useRef({ x: 0, y: 0, active: false });
  const resetTimerRef = useRef(null);

  const [viewportWidth, setViewportWidth] = useState(() =>
    typeof window !== 'undefined' ? Math.min(window.innerWidth - 32, 1240) : 1100
  );
  const [trackIndex, setTrackIndex] = useState(() => count);
  const [enableTransition, setEnableTransition] = useState(true);
  const [isPaused, setIsPaused] = useState(false);

  // Keep trackIndex valid if services array length changes (e.g. after API loads)
  useEffect(() => {
    if (count > 0) {
      setEnableTransition(false);
      setTrackIndex(count);
      const raf = requestAnimationFrame(() => {
        requestAnimationFrame(() => setEnableTransition(true));
      });
      return () => cancelAnimationFrame(raf);
    }
  }, [count]);

  // Measure live viewport width for pixel-accurate centering on Desktop & Mobile
  useEffect(() => {
    const el = viewportRef.current;
    if (!el) return;

    const updateWidth = () => {
      if (el.clientWidth > 0) {
        setViewportWidth(el.clientWidth);
      }
    };
    updateWidth();

    if (typeof ResizeObserver !== 'undefined') {
      const ro = new ResizeObserver(updateWidth);
      ro.observe(el);
      return () => ro.disconnect();
    }
    window.addEventListener('resize', updateWidth);
    return () => window.removeEventListener('resize', updateWidth);
  }, []);

  const isMobile = viewportWidth <= 640;
  const cardWidth = isMobile
    ? Math.min(232, Math.max(196, Math.round(viewportWidth * 0.62)))
    : 224;
  const cardHeight = isMobile ? 174 : 182;
  const cardGap = isMobile ? 16 : 22;
  const stepSize = cardWidth + cardGap;

  // Normalize infinite loop seamlessly back to the middle copy after glide finishes
  const snapBackIfNeeded = useCallback(
    (idx) => {
      if (count === 0) return;
      if (idx >= count * 2 || idx < count) {
        const normalized = count + (((idx % count) + count) % count);
        setEnableTransition(false);
        setTrackIndex(normalized);
        requestAnimationFrame(() => {
          requestAnimationFrame(() => setEnableTransition(true));
        });
      }
    },
    [count]
  );

  const stepBy = useCallback(
    (delta) => {
      if (count <= 1) return;
      setEnableTransition(true);
      setTrackIndex((prev) => {
        const next = prev + delta;
        if (resetTimerRef.current) clearTimeout(resetTimerRef.current);
        resetTimerRef.current = setTimeout(() => {
          snapBackIfNeeded(next);
        }, GLIDE_MS + 40);
        return next;
      });
    },
    [count, snapBackIfNeeded]
  );

  // Auto-advance: glide (580ms) -> hold highlighted middle item for 2000ms -> next item
  useEffect(() => {
    if (count <= 1 || isPaused) return;
    const timer = setTimeout(() => {
      if (typeof document !== 'undefined' && document.hidden) return;
      stepBy(1);
    }, GLIDE_MS + DWELL_MS);

    return () => clearTimeout(timer);
  }, [trackIndex, count, isPaused, stepBy]);

  useEffect(() => {
    return () => {
      if (resetTimerRef.current) clearTimeout(resetTimerRef.current);
    };
  }, []);

  if (count === 0) return null;

  const tripleList = [...services, ...services, ...services];
  const activeModIndex = ((trackIndex % count) + count) % count;
  const activeService = services[activeModIndex];
  const cityLabel = selectedCity.charAt(0).toUpperCase() + selectedCity.slice(1);

  // Exact horizontal offset so card `trackIndex` sits dead-center in `viewportWidth`
  const translateX = viewportWidth / 2 - cardWidth / 2 - trackIndex * stepSize;

  // Touch swipe handlers for Mobile
  const handleTouchStart = (e) => {
    const t = e.touches?.[0];
    if (!t) return;
    touchStartRef.current = { x: t.clientX, y: t.clientY, active: true };
    setIsPaused(true);
  };

  const handleTouchEnd = (e) => {
    const start = touchStartRef.current;
    const t = e.changedTouches?.[0];
    touchStartRef.current.active = false;
    setIsPaused(false);

    if (!start.active || !t) return;
    const dx = t.clientX - start.x;
    const dy = t.clientY - start.y;

    // Only treat as horizontal carousel swipe if clearly horizontal (> 35px)
    if (Math.abs(dx) > 35 && Math.abs(dx) > Math.abs(dy)) {
      if (dx < 0) {
        stepBy(1);
      } else {
        stepBy(-1);
      }
    }
  };

  return (
    <div style={{ maxWidth: '1280px', margin: '0 auto 1.55rem', padding: isMobile ? '0 0.75rem' : '0 1.25rem', position: 'relative', zIndex: 1 }}>
      <style>{`
        @keyframes quickSpotlightNameIn {
          0% { opacity: 0; transform: translateY(10px) scale(0.97); }
          100% { opacity: 1; transform: translateY(0) scale(1); }
        }
        @keyframes quickDwellProgress {
          0% { transform: scaleX(0); }
          100% { transform: scaleX(1); }
        }
        @keyframes quickPulseDot {
          0%, 100% { opacity: 1; transform: scale(1); }
          50% { opacity: 0.45; transform: scale(1.35); }
        }
        .mc-qs-name-anim {
          animation: quickSpotlightNameIn 0.42s cubic-bezier(0.22, 1, 0.36, 1) forwards;
        }
        .mc-qs-progress-bar {
          transform-origin: left center;
          animation: quickDwellProgress ${DWELL_MS}ms linear ${GLIDE_MS}ms forwards;
        }
        .mc-qs-paused .mc-qs-progress-bar {
          animation-play-state: paused;
        }
        .mc-qs-arrow:hover {
          background-color: rgba(251, 191, 36, 0.95) !important;
          color: #0f172a !important;
          border-color: #fbbf24 !important;
        }
      `}</style>

      <div
        className={isPaused ? 'mc-qs-paused' : ''}
        onMouseEnter={() => setIsPaused(true)}
        onMouseLeave={() => setIsPaused(false)}
        style={{
          position: 'relative',
          borderRadius: isMobile ? '22px' : '26px',
          background: 'linear-gradient(135deg, #0b1120 0%, #172554 52%, #1d4ed8 100%)',
          padding: isMobile ? '1.25rem 0 1.35rem' : '1.5rem 0 1.65rem',
          boxShadow: '0 24px 50px -16px rgba(15, 23, 42, 0.45)',
          border: '1px solid rgba(147, 197, 253, 0.24)',
          overflow: 'hidden'
        }}
      >
        {/* Ambient Spotlight Glows */}
        <div
          style={{
            position: 'absolute',
            top: '-90px',
            left: '-60px',
            width: '280px',
            height: '280px',
            borderRadius: '50%',
            background: 'radial-gradient(circle, rgba(251, 191, 36, 0.22) 0%, transparent 70%)',
            pointerEvents: 'none'
          }}
        />
        <div
          style={{
            position: 'absolute',
            bottom: '-100px',
            right: '-40px',
            width: '320px',
            height: '320px',
            borderRadius: '50%',
            background: 'radial-gradient(circle, rgba(56, 189, 248, 0.26) 0%, transparent 70%)',
            pointerEvents: 'none'
          }}
        />

        {/* Header Row with Dynamic Highlighted Active Service Name */}
        <div
          style={{
            padding: isMobile ? '0 1rem 0.65rem' : '0 1.75rem 0.85rem',
            display: 'flex',
            flexDirection: isMobile ? 'column' : 'row',
            alignItems: isMobile ? 'center' : 'center',
            justifyContent: 'space-between',
            textAlign: isMobile ? 'center' : 'left',
            gap: '0.85rem',
            position: 'relative',
            zIndex: 2
          }}
        >
          <div style={{ minWidth: 0, flex: 1 }}>
            <div
              style={{
                display: 'inline-flex',
                alignItems: 'center',
                gap: '0.45rem',
                backgroundColor: 'rgba(251, 191, 36, 0.16)',
                border: '1px solid rgba(251, 191, 36, 0.42)',
                color: '#fde68a',
                padding: '0.24rem 0.72rem',
                borderRadius: '999px',
                fontSize: '0.68rem',
                fontWeight: 800,
                letterSpacing: '0.06em',
                textTransform: 'uppercase',
                marginBottom: '0.45rem'
              }}
            >
              <span
                style={{
                  width: '7px',
                  height: '7px',
                  borderRadius: '50%',
                  backgroundColor: '#34d399',
                  display: 'inline-block',
                  animation: 'quickPulseDot 1.8s ease-in-out infinite'
                }}
              />
              <Zap size={12} color="#fbbf24" fill="#fbbf24" />
              INSTANT DOORSTEP QUICK SERVICES
            </div>

            {isMobile ? (
              /* Mobile 2-Line Centered Spotlight Headline */
              <div>
                <div
                  style={{
                    fontSize: '0.84rem',
                    fontWeight: 700,
                    color: '#cbd5e1',
                    letterSpacing: '0.01em'
                  }}
                >
                  Quick Services in {cityLabel} at Your Doorstep
                </div>
                <div
                  key={activeService.slug}
                  className="mc-qs-name-anim"
                  style={{
                    marginTop: '0.32rem',
                    minHeight: '2rem',
                    display: 'inline-flex',
                    alignItems: 'center',
                    justifyContent: 'center',
                    gap: '0.4rem',
                    backgroundColor: 'rgba(251, 191, 36, 0.18)',
                    border: '1px solid rgba(251, 191, 36, 0.55)',
                    color: '#fbbf24',
                    padding: '0.22rem 0.85rem',
                    borderRadius: '12px',
                    fontSize: '1.12rem',
                    fontWeight: 900,
                    boxShadow: '0 6px 18px rgba(251, 191, 36, 0.22)'
                  }}
                >
                  <Zap size={15} fill="#fbbf24" color="#fbbf24" />
                  {activeService.shortName}
                </div>
                <p
                  key={`${activeService.slug}-sub`}
                  className="mc-qs-name-anim"
                  style={{
                    margin: '0.32rem 0 0',
                    fontSize: '0.78rem',
                    color: '#93c5fd',
                    fontWeight: 600
                  }}
                >
                  {activeService.subtitle} • {activeService.badge || 'Verified Pros'}
                </p>
              </div>
            ) : (
              /* Desktop Inline Highlighted Service Headline */
              <div>
                <h2
                  style={{
                    margin: 0,
                    fontSize: 'clamp(1.25rem, 2.2vw, 1.65rem)',
                    fontWeight: 900,
                    color: '#ffffff',
                    letterSpacing: '-0.02em',
                    lineHeight: 1.35,
                    display: 'flex',
                    flexWrap: 'wrap',
                    alignItems: 'center',
                    gap: '0.45rem'
                  }}
                >
                  <span>Quick Services in {cityLabel}:</span>
                  <span
                    key={activeService.slug}
                    className="mc-qs-name-anim"
                    style={{
                      display: 'inline-flex',
                      alignItems: 'center',
                      gap: '0.35rem',
                      backgroundColor: 'rgba(251, 191, 36, 0.2)',
                      border: '1px solid rgba(251, 191, 36, 0.65)',
                      color: '#fbbf24',
                      padding: '0.08rem 0.72rem',
                      borderRadius: '12px',
                      boxShadow: '0 6px 20px rgba(251, 191, 36, 0.25)'
                    }}
                  >
                    <Zap size={16} fill="#fbbf24" color="#fbbf24" />
                    {activeService.shortName}
                  </span>
                  <span style={{ color: '#e2e8f0', fontWeight: 700, fontSize: '0.92em' }}>
                    at Your Doorstep
                  </span>
                </h2>
                <p
                  key={`${activeService.slug}-sub`}
                  className="mc-qs-name-anim"
                  style={{
                    margin: '0.3rem 0 0',
                    fontSize: '0.84rem',
                    color: '#cbd5e1',
                    fontWeight: 500
                  }}
                >
                  <strong style={{ color: '#93c5fd' }}>{activeService.badge || 'Instant Service'}:</strong>{' '}
                  {activeService.subtitle} — verified local professionals in {cityLabel}.
                </p>
              </div>
            )}
          </div>

          {/* Right Controls: Prev/Next Arrows + Book Instant CTA */}
          <div style={{ display: 'flex', alignItems: 'center', gap: '0.55rem', flexShrink: 0, flexWrap: 'wrap', justifyContent: 'center' }}>
            {!isMobile && (
              <div style={{ display: 'flex', alignItems: 'center', gap: '0.35rem', marginRight: '0.2rem' }}>
                <button
                  type="button"
                  aria-label="Previous Quick Service"
                  className="mc-qs-arrow"
                  onClick={() => stepBy(-1)}
                  style={{
                    width: '36px',
                    height: '36px',
                    borderRadius: '50%',
                    backgroundColor: 'rgba(255, 255, 255, 0.1)',
                    border: '1px solid rgba(255, 255, 255, 0.2)',
                    color: '#ffffff',
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'center',
                    cursor: 'pointer',
                    transition: 'all 0.2s ease'
                  }}
                >
                  <ChevronLeft size={18} />
                </button>
                <button
                  type="button"
                  aria-label="Next Quick Service"
                  className="mc-qs-arrow"
                  onClick={() => stepBy(1)}
                  style={{
                    width: '36px',
                    height: '36px',
                    borderRadius: '50%',
                    backgroundColor: 'rgba(255, 255, 255, 0.1)',
                    border: '1px solid rgba(255, 255, 255, 0.2)',
                    color: '#ffffff',
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'center',
                    cursor: 'pointer',
                    transition: 'all 0.2s ease'
                  }}
                >
                  <ChevronRight size={18} />
                </button>
              </div>
            )}

            {!isMobile && (
              <span
                style={{
                  display: 'inline-flex',
                  alignItems: 'center',
                  gap: '0.35rem',
                  backgroundColor: 'rgba(255, 255, 255, 0.08)',
                  border: '1px solid rgba(255, 255, 255, 0.14)',
                  color: '#e2e8f0',
                  padding: '0.42rem 0.75rem',
                  borderRadius: '10px',
                  fontSize: '0.74rem',
                  fontWeight: 700
                }}
              >
                <Clock size={13} color="#34d399" /> Fast Arrival
              </span>
            )}

            <button
              type="button"
              onClick={() => onBookInstant && onBookInstant(activeService)}
              style={{
                backgroundColor: '#fbbf24',
                color: '#0f172a',
                border: 'none',
                borderRadius: '11px',
                padding: isMobile ? '0.5rem 1.05rem' : '0.58rem 1.15rem',
                fontSize: isMobile ? '0.78rem' : '0.82rem',
                fontWeight: 900,
                cursor: 'pointer',
                display: 'inline-flex',
                alignItems: 'center',
                gap: '0.4rem',
                boxShadow: '0 8px 20px rgba(251, 191, 36, 0.35)'
              }}
            >
              <Zap size={14} fill="#0f172a" /> Book {activeService.shortName}
            </button>
          </div>
        </div>

        {/* Center-Focused Infinite Step Carousel Viewport */}
        <div
          ref={viewportRef}
          onTouchStart={handleTouchStart}
          onTouchEnd={handleTouchEnd}
          style={{
            position: 'relative',
            width: '100%',
            overflow: 'hidden',
            padding: isMobile ? '18px 0 22px' : '24px 0 26px',
            zIndex: 2,
            touchAction: 'pan-y',
            WebkitMaskImage:
              'linear-gradient(to right, transparent 0%, #000 5%, #000 95%, transparent 100%)',
            maskImage:
              'linear-gradient(to right, transparent 0%, #000 5%, #000 95%, transparent 100%)'
          }}
        >
          <div
            style={{
              display: 'flex',
              alignItems: 'center',
              gap: `${cardGap}px`,
              width: 'max-content',
              transform: `translate3d(${translateX}px, 0, 0)`,
              transition: enableTransition
                ? `transform ${GLIDE_MS}ms cubic-bezier(0.22, 1, 0.36, 1)`
                : 'none',
              willChange: 'transform'
            }}
          >
            {tripleList.map((svc, idx) => {
              const dist = Math.abs(idx - trackIndex);
              const isCenter = dist === 0;
              const isSelected =
                selectedCategory !== 'All' &&
                (selectedCategory.toLowerCase() === svc.filterValue.toLowerCase() ||
                  selectedCategory.toLowerCase() === svc.name.toLowerCase());

              const scaleValue = isCenter
                ? isMobile
                  ? 1.09
                  : 1.13
                : dist === 1
                ? 0.94
                : 0.87;
              const opacityValue = isCenter ? 1 : dist === 1 ? 0.82 : 0.58;

              return (
                <a
                  key={`${svc.slug}-${idx}`}
                  href={`/${selectedCity}/quick/${svc.slug}`}
                  onClick={(e) => {
                    e.preventDefault();
                    if (onSelectService) onSelectService(svc);
                  }}
                  style={{
                    position: 'relative',
                    width: `${cardWidth}px`,
                    height: `${cardHeight}px`,
                    flexShrink: 0,
                    borderRadius: '18px',
                    overflow: 'hidden',
                    border:
                      isCenter || isSelected
                        ? '2px solid #fbbf24'
                        : '1px solid rgba(255, 255, 255, 0.16)',
                    backgroundColor: '#0f172a',
                    textDecoration: 'none',
                    color: '#ffffff',
                    display: 'flex',
                    flexDirection: 'column',
                    justifyContent: 'space-between',
                    transform: `scale(${scaleValue})`,
                    opacity: opacityValue,
                    zIndex: isCenter ? 5 : dist === 1 ? 3 : 1,
                    boxShadow: isCenter
                      ? '0 22px 42px -10px rgba(0, 0, 0, 0.65), 0 0 26px rgba(251, 191, 36, 0.3)'
                      : '0 10px 24px -10px rgba(0, 0, 0, 0.45)',
                    transition: enableTransition
                      ? `transform ${GLIDE_MS}ms cubic-bezier(0.22, 1, 0.36, 1), opacity ${GLIDE_MS}ms ease, box-shadow ${GLIDE_MS}ms ease, border-color 0.3s ease`
                      : 'none',
                    cursor: 'pointer'
                  }}
                >
                  {/* Full-bleed background photo */}
                  <img
                    src={svc.image}
                    alt={svc.name}
                    loading="eager"
                    style={{
                      position: 'absolute',
                      inset: 0,
                      width: '100%',
                      height: '100%',
                      objectFit: 'cover',
                      transform: isCenter ? 'scale(1.06)' : 'scale(1)',
                      transition: `transform ${GLIDE_MS + 150}ms cubic-bezier(0.22, 1, 0.36, 1)`
                    }}
                    onError={(e) => {
                      e.currentTarget.style.display = 'none';
                    }}
                  />

                  {/* Cinematic Dark Gradient Overlay */}
                  <div
                    style={{
                      position: 'absolute',
                      inset: 0,
                      background: isCenter
                        ? 'linear-gradient(180deg, rgba(15, 23, 42, 0.15) 0%, rgba(15, 23, 42, 0.48) 48%, rgba(15, 23, 42, 0.94) 100%)'
                        : 'linear-gradient(180deg, rgba(15, 23, 42, 0.35) 0%, rgba(15, 23, 42, 0.65) 55%, rgba(15, 23, 42, 0.96) 100%)'
                    }}
                  />

                  {/* Top Row: Floating Badge + Bolt/Active Icon */}
                  <div
                    style={{
                      position: 'relative',
                      zIndex: 2,
                      padding: '0.68rem 0.72rem 0',
                      display: 'flex',
                      alignItems: 'center',
                      justifyContent: 'space-between',
                      gap: '0.4rem'
                    }}
                  >
                    <span
                      style={{
                        backgroundColor: isCenter ? '#fbbf24' : 'rgba(15, 23, 42, 0.72)',
                        backdropFilter: 'blur(8px)',
                        border: isCenter ? '1px solid #fbbf24' : `1px solid ${svc.accent || '#38bdf8'}88`,
                        color: isCenter ? '#0f172a' : '#ffffff',
                        fontSize: '0.66rem',
                        fontWeight: 900,
                        padding: '0.2rem 0.56rem',
                        borderRadius: '999px',
                        letterSpacing: '0.02em',
                        transition: 'all 0.3s ease'
                      }}
                    >
                      {svc.badge || 'Instant Service'}
                    </span>

                    <span
                      style={{
                        width: '26px',
                        height: '26px',
                        borderRadius: '50%',
                        backgroundColor: isCenter || isSelected ? '#fbbf24' : 'rgba(255, 255, 255, 0.18)',
                        backdropFilter: 'blur(6px)',
                        display: 'flex',
                        alignItems: 'center',
                        justifyContent: 'center',
                        color: isCenter || isSelected ? '#0f172a' : '#fbbf24',
                        border: '1px solid rgba(255, 255, 255, 0.25)'
                      }}
                    >
                      {isSelected ? <Check size={13} strokeWidth={3} /> : <Zap size={13} fill="currentColor" />}
                    </span>
                  </div>

                  {/* Bottom Row: Service Name, Subtitle & Highlighted CTA */}
                  <div
                    style={{
                      position: 'relative',
                      zIndex: 2,
                      padding: '0 0.78rem 0.8rem'
                    }}
                  >
                    <div
                      style={{
                        fontSize: isCenter ? '1.02rem' : '0.92rem',
                        fontWeight: 900,
                        color: isCenter ? '#fef3c7' : '#ffffff',
                        lineHeight: 1.2,
                        textShadow: '0 2px 6px rgba(0, 0, 0, 0.75)',
                        whiteSpace: 'nowrap',
                        overflow: 'hidden',
                        textOverflow: 'ellipsis',
                        transition: 'font-size 0.3s ease, color 0.3s ease'
                      }}
                    >
                      {svc.shortName}
                    </div>
                    <div
                      style={{
                        fontSize: '0.71rem',
                        color: '#cbd5e1',
                        fontWeight: 600,
                        marginTop: '0.18rem',
                        whiteSpace: 'nowrap',
                        overflow: 'hidden',
                        textOverflow: 'ellipsis'
                      }}
                    >
                      {svc.subtitle}
                    </div>

                    <div style={{ marginTop: '0.52rem', display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
                      <span
                        style={{
                          display: 'inline-flex',
                          alignItems: 'center',
                          gap: '0.28rem',
                          backgroundColor: isCenter ? '#fbbf24' : 'rgba(255, 255, 255, 0.16)',
                          backdropFilter: 'blur(6px)',
                          border: isCenter ? '1px solid #fbbf24' : '1px solid rgba(255, 255, 255, 0.24)',
                          color: isCenter ? '#0f172a' : '#ffffff',
                          fontSize: '0.7rem',
                          fontWeight: 900,
                          padding: '0.24rem 0.65rem',
                          borderRadius: '8px',
                          transition: 'all 0.3s ease'
                        }}
                      >
                        View Pros <ArrowRight size={11} />
                      </span>
                      <span style={{ fontSize: '0.67rem', fontWeight: 700, color: isCenter ? '#fde68a' : '#93c5fd' }}>
                        Verified
                      </span>
                    </div>
                  </div>

                  {/* Subtle 2-Second Spotlight Progress Bar along Bottom Edge of Center Card */}
                  {isCenter && (
                    <div
                      style={{
                        position: 'absolute',
                        bottom: 0,
                        left: 0,
                        right: 0,
                        height: '3px',
                        backgroundColor: 'rgba(255, 255, 255, 0.15)',
                        zIndex: 4
                      }}
                    >
                      <div
                        key={`prog-${trackIndex}`}
                        className="mc-qs-progress-bar"
                        style={{
                          width: '100%',
                          height: '100%',
                          backgroundColor: '#fbbf24'
                        }}
                      />
                    </div>
                  )}
                </a>
              );
            })}
          </div>
        </div>

        {/* Subtle Dot Indicator & Mobile Swipe Hint */}
        <div
          style={{
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            gap: '0.35rem',
            padding: '0 1rem',
            position: 'relative',
            zIndex: 2
          }}
        >
          {services.map((svc, idx) => {
            const isActiveDot = idx === activeModIndex;
            return (
              <button
                key={svc.slug}
                type="button"
                aria-label={`Highlight ${svc.shortName}`}
                onClick={() => {
                  setEnableTransition(true);
                  setTrackIndex(count + idx);
                }}
                style={{
                  width: isActiveDot ? '22px' : '6px',
                  height: '6px',
                  borderRadius: '999px',
                  border: 'none',
                  padding: 0,
                  cursor: 'pointer',
                  backgroundColor: isActiveDot ? '#fbbf24' : 'rgba(255, 255, 255, 0.28)',
                  transition: 'all 0.3s ease'
                }}
              />
            );
          })}
        </div>
      </div>
    </div>
  );
}
