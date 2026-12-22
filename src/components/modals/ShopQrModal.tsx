'use client';

import React, { useEffect, useState } from 'react';
import { createPortal } from 'react-dom';
import { Download, Loader2, Maximize2, X } from 'lucide-react';
import { formatINR } from '@/lib/utils';
import { PhotoLightboxModal } from '@/components/modals/PhotoLightboxModal';

interface ShopQrModalProps {
  open: boolean;
  qrUrl: string | null;
  shopName: string;
  amountToPay?: number;
  onClose: () => void;
}

export function ShopQrModal({
  open,
  qrUrl,
  shopName,
  amountToPay,
  onClose,
}: ShopQrModalProps) {
  const [mounted, setMounted] = useState(false);
  const [downloading, setDownloading] = useState(false);
  const [fullOpen, setFullOpen] = useState(false);
  const [resolvedSrc, setResolvedSrc] = useState<string | null>(qrUrl);

  useEffect(() => {
    setMounted(true);
  }, []);

  useEffect(() => {
    if (!qrUrl) {
      setResolvedSrc(null);
      return;
    }
    // Use offline DataURL cache automatically when offline so My QR always renders
    if (typeof window !== 'undefined' && !navigator.onLine) {
      const localQr = window.localStorage.getItem('kk_shop_qr_dataurl');
      if (localQr) {
        setResolvedSrc(localQr);
        return;
      }
    }
    setResolvedSrc(qrUrl);
  }, [qrUrl, open]);

  if (!open || !resolvedSrc || !mounted) return null;

  const handleDownload = async () => {
    const targetSrc = resolvedSrc || qrUrl;
    if (!targetSrc) return;
    setDownloading(true);
    try {
      const safeName = shopName.replace(/[^a-zA-Z0-9_-]/g, '_').slice(0, 40) || 'Shop';
      if (targetSrc.startsWith('data:')) {
        const a = document.createElement('a');
        a.href = targetSrc;
        a.download = `${safeName}_Payment_QR.png`;
        document.body.appendChild(a);
        a.click();
        a.remove();
        return;
      }
      const res = await fetch(targetSrc, { mode: 'cors' });
      if (!res.ok) throw new Error('Download failed');
      const blob = await res.blob();
      const objUrl = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = objUrl;
      a.download = `${safeName}_Payment_QR.jpg`;
      document.body.appendChild(a);
      a.click();
      a.remove();
      setTimeout(() => URL.revokeObjectURL(objUrl), 2000);
    } catch {
      setFullOpen(true);
    } finally {
      setDownloading(false);
    }
  };

  return (
    <>
      {createPortal(
        <div
          className="fixed inset-0 z-[150] flex items-center justify-center bg-slate-950/70 backdrop-blur-sm p-4 overflow-y-auto"
          role="dialog"
          aria-modal="true"
          aria-label={`${shopName} Payment QR`}
          onClick={onClose}
        >
          <div
            className="kk-animate-pop my-auto w-full max-w-sm rounded-3xl bg-white p-5 sm:p-6 shadow-2xl border border-slate-200 space-y-4 text-center"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-start justify-between gap-2 text-left">
              <div className="min-w-0">
                <p className="text-[11px] font-bold uppercase tracking-wider text-emerald-700">
                  Scan & Pay
                </p>
                <h2 className="truncate text-lg font-extrabold text-slate-900">{shopName}</h2>
              </div>
              <button
                type="button"
                onClick={onClose}
                className="inline-flex h-9 w-9 shrink-0 items-center justify-center rounded-xl text-slate-500 hover:bg-slate-100 cursor-pointer"
                aria-label="Close QR"
              >
                <X className="h-5 w-5" />
              </button>
            </div>

            {typeof amountToPay === 'number' && amountToPay > 0 && (
              <div className="rounded-xl bg-red-50 border border-red-200 px-3 py-2 text-sm font-bold text-red-700">
                Pending Amount: <span className="tabular-nums">{formatINR(amountToPay)}</span>
              </div>
            )}

            <button
              type="button"
              onClick={() => setFullOpen(true)}
              className="flex w-full items-center justify-center rounded-2xl border border-slate-200 bg-slate-50 p-3 cursor-pointer hover:border-emerald-300 transition-colors"
              title="Tap to view full screen"
            >
              <img
                src={resolvedSrc}
                alt={`${shopName} Payment QR`}
                onError={() => {
                  const localQr =
                    typeof window !== 'undefined'
                      ? window.localStorage.getItem('kk_shop_qr_dataurl')
                      : null;
                  if (localQr && localQr !== resolvedSrc) setResolvedSrc(localQr);
                }}
                className="max-h-[52dvh] w-auto max-w-full rounded-xl object-contain bg-white"
              />
            </button>

            <div className="grid grid-cols-2 gap-2.5">
              <button
                type="button"
                disabled={downloading}
                onClick={handleDownload}
                className="inline-flex min-h-[44px] items-center justify-center gap-1.5 rounded-xl bg-emerald-700 px-3 text-xs sm:text-sm font-bold text-white hover:bg-emerald-800 disabled:opacity-60 cursor-pointer"
              >
                {downloading ? (
                  <Loader2 className="h-4 w-4 animate-spin" />
                ) : (
                  <Download className="h-4 w-4" />
                )}
                Save to Gallery
              </button>
              <button
                type="button"
                onClick={() => setFullOpen(true)}
                className="inline-flex min-h-[44px] items-center justify-center gap-1.5 rounded-xl border border-slate-300 bg-white px-3 text-xs sm:text-sm font-bold text-slate-800 hover:bg-slate-50 cursor-pointer"
              >
                <Maximize2 className="h-4 w-4" />
                Open Full
              </button>
            </div>
          </div>
        </div>,
        document.body
      )}

      <PhotoLightboxModal
        src={fullOpen ? resolvedSrc : null}
        alt={`${shopName} Payment QR`}
        onClose={() => setFullOpen(false)}
      />
    </>
  );
}
