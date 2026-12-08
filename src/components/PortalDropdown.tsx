import React, { useEffect, useLayoutEffect, useRef, useState } from 'react';
import { createPortal } from 'react-dom';

export type PortalDropdownPlacement =
  | 'bottom-left'
  | 'bottom-right'
  | 'top-left'
  | 'top-right';

interface PortalDropdownProps {
  open: boolean;
  anchorEl: HTMLElement | null;
  onClose: () => void;
  widthPx: number;
  placement?: PortalDropdownPlacement;
  gapPx?: number;
  role?: string;
  ariaLabel: string;
  className?: string;
  children: React.ReactNode;
}

export const PortalDropdown: React.FC<PortalDropdownProps> = ({
  open,
  anchorEl,
  onClose,
  widthPx,
  placement = 'bottom-right',
  gapPx = 6,
  role = 'menu',
  ariaLabel,
  className = '',
  children,
}) => {
  const panelRef = useRef<HTMLDivElement | null>(null);
  const [coords, setCoords] = useState<{
    top?: number;
    bottom?: number;
    left: number;
    width: number;
    maxHeight: number;
  } | null>(null);

  useLayoutEffect(() => {
    if (!open || !anchorEl) {
      setCoords(null);
      return;
    }

    const updatePosition = () => {
      const rect = anchorEl.getBoundingClientRect();
      const SAFE_PAD = 12;
      const vw = window.innerWidth;
      const vh = window.innerHeight;
      const effectiveWidth = Math.min(widthPx, vw - SAFE_PAD * 2);

      const isRight = placement.endsWith('right');
      let left = isRight ? rect.right - effectiveWidth : rect.left;
      left = Math.max(SAFE_PAD, Math.min(left, vw - effectiveWidth - SAFE_PAD));

      const opensUp = placement.startsWith('top');
      if (opensUp) {
        const bottom = Math.max(SAFE_PAD, vh - rect.top + gapPx);
        const maxHeight = Math.max(160, rect.top - gapPx - SAFE_PAD);
        setCoords({ bottom, left, width: effectiveWidth, maxHeight });
      } else {
        const top = Math.min(rect.bottom + gapPx, Math.max(SAFE_PAD, vh - 160));
        const maxHeight = Math.max(160, vh - top - SAFE_PAD);
        setCoords({ top, left, width: effectiveWidth, maxHeight });
      }
    };

    updatePosition();
    window.addEventListener('resize', updatePosition);
    window.addEventListener('scroll', updatePosition, true);
    return () => {
      window.removeEventListener('resize', updatePosition);
      window.removeEventListener('scroll', updatePosition, true);
    };
  }, [open, anchorEl, widthPx, placement, gapPx]);

  useEffect(() => {
    if (!open) return;
    const handlePointerDown = (e: MouseEvent) => {
      const target = e.target as Node | null;
      if (!target) return;
      if (panelRef.current?.contains(target)) return;
      if (anchorEl?.contains(target)) return;
      onClose();
    };
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        e.stopPropagation();
        onClose();
      }
    };
    document.addEventListener('mousedown', handlePointerDown);
    document.addEventListener('keydown', handleKeyDown);
    return () => {
      document.removeEventListener('mousedown', handlePointerDown);
      document.removeEventListener('keydown', handleKeyDown);
    };
  }, [open, anchorEl, onClose]);

  if (!open || !coords || typeof document === 'undefined') return null;

  return createPortal(
    <div
      ref={panelRef}
      data-portal-dropdown="true"
      role={role}
      aria-label={ariaLabel}
      style={{
        position: 'fixed',
        ...(coords.top !== undefined ? { top: `${coords.top}px` } : {}),
        ...(coords.bottom !== undefined ? { bottom: `${coords.bottom}px` } : {}),
        left: `${coords.left}px`,
        width: `${coords.width}px`,
        maxHeight: `${coords.maxHeight}px`,
      }}
      className={`m3-popover-animate no-print z-50 overflow-y-auto rounded-2xl bg-[var(--m3-surface)] border border-[var(--m3-outline-variant)] shadow-xl text-[var(--m3-on-surface)] ${className}`}
    >
      {children}
    </div>,
    document.body
  );
};
