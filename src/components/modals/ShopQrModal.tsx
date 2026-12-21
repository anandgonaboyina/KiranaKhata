'use client';

import React, { useState } from 'react';
import { Download, ExternalLink, Loader2, X } from 'lucide-react';
import { formatINR } from '@/lib/utils';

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
  const [downloading, setDownloading] = useState(false);

  if (!open || !qrUrl) return null;

  const handleDownload = async () => {
    setDownloading(true);
    try {
      const res = await fetch(qrUrl, { mode: 'cors' });
      if (!res.ok) throw new Error('Download failed');
      const blob = await res.blob();
      const objUrl = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = objUrl;
      const safeName = shopName.replace(/[^a-zA-Z0-9_-]/g, '_').slice(0, 40) || 'Shop';
      a.download = `${safeName}_Payment_QR.jpg`;
      document.body.appendChild(a);
      a.click();
      a.remove();
      setTimeout(() => URL.revokeObjectURL(objUrl), 2000);
    } catch {
      window.open(qrUrl, '_blank', 'noopener,noreferrer');
    } finally {
      setDownloading(false);
    }
  };

  return (
    <div
      className="fixed inset-0 z-[130] flex items-center justify-center bg-slate-950/70 backdrop-blur-sm p-4"
      role="dialog"
      aria-modal="true"
      aria-label={`${shopName} Payment QR`}
      onClick={onClose}
    >
      <div
        className="kk-animate-pop w-full max-w-sm rounded-3xl bg-white p-5 sm:p-6 shadow-2xl border border-slate-200 space-y-4 text-center"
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

        <div className="flex items-center justify-center rounded-2xl border border-slate-200 bg-slate-50 p-3">
          <img
            src={qrUrl}
            alt={`${shopName} Payment QR`}
            className="max-h-[55dvh] w-auto max-w-full rounded-xl object-contain bg-white"
          />
        </div>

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
          <a
            href={qrUrl}
            target="_blank"
            rel="noopener noreferrer"
            className="inline-flex min-h-[44px] items-center justify-center gap-1.5 rounded-xl border border-slate-300 bg-white px-3 text-xs sm:text-sm font-bold text-slate-800 hover:bg-slate-50"
          >
            <ExternalLink className="h-4 w-4" />
            Open Full
          </a>
        </div>
      </div>
    </div>
  );
}
