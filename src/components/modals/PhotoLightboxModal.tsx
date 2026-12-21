'use client';

import React, { useEffect, useState } from 'react';
import { createPortal } from 'react-dom';
import { X } from 'lucide-react';

interface PhotoLightboxModalProps {
  src: string | null;
  alt: string;
  onClose: () => void;
}

export function PhotoLightboxModal({ src, alt, onClose }: PhotoLightboxModalProps) {
  const [mounted, setMounted] = useState(false);

  useEffect(() => {
    setMounted(true);
  }, []);

  useEffect(() => {
    if (!src) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [src, onClose]);

  if (!src || !mounted) return null;

  return createPortal(
    <div
      className="fixed inset-0 z-[180] flex items-center justify-center bg-slate-950/92 backdrop-blur-sm p-4"
      role="dialog"
      aria-modal="true"
      aria-label={alt}
      onClick={onClose}
    >
      <button
        type="button"
        onClick={onClose}
        className="absolute right-4 top-4 inline-flex h-11 w-11 items-center justify-center rounded-full bg-white/15 text-white hover:bg-white/25 transition-colors cursor-pointer"
        aria-label="Close photo"
      >
        <X className="h-6 w-6" />
      </button>

      <div
        className="kk-animate-pop flex flex-col items-center gap-3 max-w-2xl w-full"
        onClick={(e) => e.stopPropagation()}
      >
        <img
          src={src}
          alt={alt}
          className="max-h-[82dvh] w-auto max-w-full rounded-2xl object-contain shadow-2xl border border-white/10 bg-white/5"
        />
        <p className="text-sm font-semibold text-white/90 text-center">{alt}</p>
      </div>
    </div>,
    document.body
  );
}
