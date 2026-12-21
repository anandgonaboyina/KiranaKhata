'use client';

import React, { useRef, useState } from 'react';
import { Camera, Loader2, QrCode, Store, Trash2, User } from 'lucide-react';
import { compressImageFile } from '@/lib/image-client';
import { PhotoLightboxModal } from '@/components/modals/PhotoLightboxModal';

interface PhotoUploaderProps {
  currentUrl: string | null | undefined;
  alt: string;
  endpoint: string;
  kind: 'customer' | 'shop' | 'qr';
  isOnline: boolean;
  onUpdated: (newUrl: string | null) => void;
  onOfflineBlocked: () => void;
  onError?: (msg: string) => void;
}

export function PhotoUploader({
  currentUrl,
  alt,
  endpoint,
  kind,
  isOnline,
  onUpdated,
  onOfflineBlocked,
  onError,
}: PhotoUploaderProps) {
  const inputRef = useRef<HTMLInputElement | null>(null);
  const [busy, setBusy] = useState(false);
  const [lightboxOpen, setLightboxOpen] = useState(false);

  const handleFileChange = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file) return;

    if (!isOnline || (typeof navigator !== 'undefined' && !navigator.onLine)) {
      onOfflineBlocked();
      return;
    }

    setBusy(true);
    try {
      const compressed = await compressImageFile(file);
      const fd = new FormData();
      fd.append('file', compressed);

      const res = await fetch(endpoint, { method: 'POST', body: fd });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) {
        onError?.(data?.error || 'Could not upload photo.');
        return;
      }
      onUpdated(data.qrCodeUrl || data.photoUrl || null);
    } catch (err) {
      onError?.(err instanceof Error ? err.message : 'Upload failed.');
    } finally {
      setBusy(false);
    }
  };

  const handleDelete = async () => {
    if (!currentUrl) return;
    if (!isOnline || (typeof navigator !== 'undefined' && !navigator.onLine)) {
      onOfflineBlocked();
      return;
    }
    setBusy(true);
    try {
      const res = await fetch(endpoint, { method: 'DELETE' });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) {
        onError?.(data?.error || 'Could not remove photo.');
        return;
      }
      onUpdated(null);
    } catch {
      onError?.('Network error while removing photo.');
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="flex items-center gap-3">
      <button
        type="button"
        onClick={() => {
          if (currentUrl) setLightboxOpen(true);
          else inputRef.current?.click();
        }}
        className="relative flex h-16 w-16 sm:h-[72px] sm:w-[72px] shrink-0 items-center justify-center overflow-hidden rounded-2xl border-2 border-emerald-100 bg-emerald-50 text-emerald-700 shadow-sm hover:border-emerald-400 transition-colors cursor-pointer"
        title={currentUrl ? 'Tap to view full photo' : 'Tap to add photo'}
      >
        {currentUrl ? (
          <img src={currentUrl} alt={alt} className="h-full w-full object-cover" />
        ) : kind === 'qr' ? (
          <QrCode className="h-7 w-7" />
        ) : kind === 'shop' ? (
          <Store className="h-7 w-7" />
        ) : (
          <User className="h-7 w-7" />
        )}
        {busy && (
          <div className="absolute inset-0 flex items-center justify-center bg-slate-950/50 text-white">
            <Loader2 className="h-5 w-5 animate-spin" />
          </div>
        )}
      </button>

      <div className="flex flex-col gap-1.5">
        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            disabled={busy}
            onClick={() => inputRef.current?.click()}
            className="inline-flex min-h-[36px] items-center gap-1.5 rounded-xl border border-slate-300 bg-white px-3 text-xs font-bold text-slate-800 hover:bg-slate-50 disabled:opacity-50 cursor-pointer"
          >
            <Camera className="h-3.5 w-3.5 text-emerald-700" />
            <span>
              {kind === 'qr'
                ? currentUrl
                  ? 'Change QR'
                  : 'Upload QR'
                : currentUrl
                  ? 'Change Photo'
                  : 'Add Photo'}
            </span>
          </button>

          {currentUrl && (
            <button
              type="button"
              disabled={busy}
              onClick={handleDelete}
              className="inline-flex min-h-[36px] items-center gap-1 rounded-xl border border-red-200 bg-red-50 px-2.5 text-xs font-bold text-red-700 hover:bg-red-100 disabled:opacity-50 cursor-pointer"
              title="Remove photo"
            >
              <Trash2 className="h-3.5 w-3.5" />
            </button>
          )}
        </div>
        <p className="text-[11px] text-slate-500">
          {currentUrl ? 'Tap photo to view full size' : 'Optional · saves to cloud & works offline'}
        </p>
      </div>

      <input
        ref={inputRef}
        type="file"
        accept="image/*"
        onChange={handleFileChange}
        className="hidden"
      />

      <PhotoLightboxModal
        src={lightboxOpen ? currentUrl || null : null}
        alt={alt}
        onClose={() => setLightboxOpen(false)}
      />
    </div>
  );
}
