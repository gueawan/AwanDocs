import React, { useEffect, useState } from 'react';
import { Check, Copy, Laptop, Tablet } from 'lucide-react';

export const MobileUnsupportedScreen: React.FC = () => {
  const [copied, setCopied] = useState(false);

  useEffect(() => {
    if (!copied) return;
    const timer = window.setTimeout(() => setCopied(false), 2200);
    return () => window.clearTimeout(timer);
  }, [copied]);

  const handleCopyLink = async () => {
    const url = typeof window !== 'undefined' ? window.location.href : '';
    if (!url) return;

    try {
      if (navigator.clipboard?.writeText) {
        await navigator.clipboard.writeText(url);
        setCopied(true);
        return;
      }
    } catch {
      // Fall back to temporary textarea selection when Clipboard API is restricted.
    }

    try {
      const input = document.createElement('textarea');
      input.value = url;
      input.setAttribute('readonly', 'true');
      input.style.position = 'fixed';
      input.style.opacity = '0';
      document.body.appendChild(input);
      input.select();
      document.execCommand('copy');
      document.body.removeChild(input);
      setCopied(true);
    } catch {
      // Ignore if browser blocks programmatic copy.
    }
  };

  return (
    <main
      role="main"
      data-testid="mobile-unsupported-screen"
      className="min-h-dvh w-full overflow-hidden bg-[var(--m3-surface)] text-[var(--m3-on-surface)] flex flex-col items-center justify-center px-5 py-8 select-none"
    >
      <section className="w-full max-w-[400px] rounded-3xl border border-[var(--m3-outline-variant)] bg-[var(--m3-surface-container-low)] px-6 py-8 text-center shadow-sm">
        {/* Brand Identity */}
        <div className="inline-flex items-center justify-center gap-2.5 mb-6">
          <img
            src="/logo.svg"
            alt="Logo AwanDocs"
            width={36}
            height={36}
            className="h-9 w-9 rounded-xl shrink-0"
          />
          <span className="text-base font-bold tracking-tight text-[var(--m3-on-surface)]">
            AwanDocs
          </span>
        </div>

        {/* Supported Devices Visual */}
        <div
          aria-hidden="true"
          className="mx-auto mb-6 w-fit px-5 py-4 rounded-2xl bg-[var(--m3-secondary-container)] text-[var(--m3-on-secondary-container)] flex items-end justify-center gap-4"
        >
          <Tablet className="w-8 h-8 stroke-[1.75]" />
          <Laptop className="w-11 h-11 stroke-[1.75] text-[var(--m3-primary)]" />
        </div>

        {/* Main Message */}
        <h1 className="text-xl font-bold tracking-tight text-[var(--m3-on-surface)] mb-2.5">
          Buka di Tablet atau Komputer
        </h1>
        <p className="text-[13.5px] leading-relaxed text-[var(--m3-on-surface-variant)] mb-6">
          Untuk sementara, AwanDocs dirancang khusus untuk layar Tablet dan Komputer agar pengalaman
          mengetik, penggaris A4, dan tata letak dokumen tetap presisi. Dukungan untuk HP akan hadir
          di pembaruan mendatang.
        </p>

        {/* Copy Link Action */}
        <button
          type="button"
          onClick={handleCopyLink}
          className="m3-tactile w-full h-11 px-5 rounded-full bg-[var(--m3-primary)] text-[var(--m3-on-primary)] text-sm font-semibold inline-flex items-center justify-center gap-2 cursor-pointer transition-opacity hover:opacity-95 focus:outline-none focus-visible:ring-2 focus-visible:ring-[var(--m3-primary)] focus-visible:ring-offset-2 focus-visible:ring-offset-[var(--m3-surface-container-low)]"
        >
          {copied ? (
            <>
              <Check className="w-4 h-4 shrink-0" aria-hidden="true" />
              <span>Tautan disalin!</span>
            </>
          ) : (
            <>
              <Copy className="w-4 h-4 shrink-0" aria-hidden="true" />
              <span>Salin Tautan</span>
            </>
          )}
        </button>

        <div className="sr-only" role="status" aria-live="polite">
          {copied ? 'Tautan disalin ke papan klip.' : ''}
        </div>

        {/* Requirement Hint */}
        <p className="mt-5 text-[11.5px] font-medium text-[var(--m3-on-surface-variant)]">
          Disarankan menggunakan layar minimal 768px (Tablet / Laptop)
        </p>
      </section>
    </main>
  );
};
