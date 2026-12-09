import React, { useCallback, useEffect, useRef, useState } from 'react';

interface SplashScreenProps {
  onComplete: () => void;
}

const DISPLAY_DURATION_MS = 1280;
const FADE_OUT_MS = 280;

export const SplashScreen: React.FC<SplashScreenProps> = ({ onComplete }) => {
  const [fading, setFading] = useState(false);
  const doneRef = useRef(false);

  const triggerExit = useCallback(() => {
    if (doneRef.current) return;
    doneRef.current = true;
    setFading(true);
    window.setTimeout(() => {
      onComplete();
    }, FADE_OUT_MS);
  }, [onComplete]);

  useEffect(() => {
    const timer = window.setTimeout(triggerExit, DISPLAY_DURATION_MS);
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape' || e.key === 'Enter' || e.key === ' ') {
        triggerExit();
      }
    };
    window.addEventListener('keydown', onKey);
    return () => {
      window.clearTimeout(timer);
      window.removeEventListener('keydown', onKey);
    };
  }, [triggerExit]);

  return (
    <div
      role="presentation"
      onClick={triggerExit}
      className={`no-print fixed inset-0 z-[95] flex flex-col items-center justify-center select-none cursor-pointer transition-opacity duration-300 ease-out ${
        fading ? 'opacity-0 pointer-events-none' : 'opacity-100'
      }`}
      style={{
        backgroundColor: 'var(--m3-surface)',
        backgroundImage:
          'radial-gradient(circle at 50% 42%, color-mix(in srgb, var(--m3-primary) 9%, transparent) 0%, transparent 62%)',
      }}
    >
      {/* Architectural Drafting Paper Micro Dot-Grid Layer (fades cleanly at edges via radial mask) */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-0 awan-splash-dot-grid"
      />

      {/* Minimal Center Brand Mark: Logo + Name + Thin Loading Indicator */}
      <div className="relative z-10 flex flex-col items-center gap-4 awan-splash-enter">
        <div
          className="h-16 w-16 rounded-2xl border border-[var(--m3-outline-variant)] bg-[var(--m3-surface-container-low)] shadow-sm flex items-center justify-center p-2.5"
        >
          <img
            src="/logo.svg"
            alt="AwanDocs"
            width={44}
            height={44}
            className="h-11 w-11 rounded-xl"
            draggable={false}
          />
        </div>

        <h1 className="text-2xl font-bold tracking-tight text-[var(--m3-on-surface)] font-sans">
          AwanDocs
        </h1>

        {/* Thin subtle loading bar */}
        <div
          aria-hidden="true"
          className="h-[2px] w-28 rounded-full bg-[var(--m3-outline-variant)]/55 overflow-hidden"
        >
          <div className="h-full rounded-full bg-[var(--m3-primary)] awan-splash-bar" />
        </div>
      </div>
    </div>
  );
};
