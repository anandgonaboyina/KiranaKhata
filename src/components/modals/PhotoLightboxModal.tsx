'use client';

import React, { useEffect } from 'react';
import { X } from 'lucide-react';

interface PhotoLightboxModalProps {
  src: string | null;
  alt: string;
  onClose: () => void;
}

export function PhotoLightboxModal({ src, alt, onClose }: PhotoLightboxModalProps) {
  useEffect(() => {
    if (!src) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [src, onClose]);

  if (!src) return null;

  return (
    <div
      className="fixed inset-0 z-[140] flex items-center justify-center bg-slate-950/92 backdrop-blur-sm p-4"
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
          className="max-h-[80dvh] w-auto max-w-full rounded-2xl object-contain shadow-2xl border border-white/10"
        />
        <p className="text-sm font-semibold text-white/90 text-center">{alt}</p>
      </div>
    </div>
  );
}
