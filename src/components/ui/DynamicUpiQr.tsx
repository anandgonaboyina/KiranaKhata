'use client';

import React, { useEffect, useState } from 'react';
import QRCode from 'qrcode';
import { Download, Loader2 } from 'lucide-react';
import { buildUpiLink, formatINR } from '@/lib/utils';

interface DynamicUpiQrProps {
  upiId: string;
  upiName: string;
  amount: number;
  shopPhone?: string | null;
  label?: string;
  compact?: boolean;
}

export function DynamicUpiQr({
  upiId,
  upiName,
  amount,
  shopPhone,
  label,
  compact = false,
}: DynamicUpiQrProps) {
  const [dataUrl, setDataUrl] = useState<string>('');
  const [error, setError] = useState(false);

  const upiLink = buildUpiLink({ upiId, upiName, amount, shopPhone });

  useEffect(() => {
    let active = true;
    setError(false);
    QRCode.toDataURL(upiLink, {
      width: compact ? 220 : 280,
      margin: 2,
      color: { dark: '#0f172a', light: '#ffffff' },
    })
      .then((url) => {
        if (active) setDataUrl(url);
      })
      .catch(() => {
        if (active) setError(true);
      });
    return () => {
      active = false;
    };
  }, [upiLink, compact]);

  const handleDownload = () => {
    if (!dataUrl) return;
    const link = document.createElement('a');
    link.href = dataUrl;
    link.download = `KiranaKhata_UPI_${amount}.png`;
    document.body.appendChild(link);
    link.click();
    link.remove();
  };

  if (error || !upiId.trim()) return null;

  return (
    <div className="flex flex-col items-center gap-2.5 rounded-2xl border border-slate-200 bg-white p-4 text-center shadow-sm">
      <div
        className={
          compact
            ? 'flex h-40 w-40 items-center justify-center rounded-xl border border-slate-100 bg-white p-1'
            : 'flex h-52 w-52 items-center justify-center rounded-2xl border border-slate-100 bg-white p-2'
        }
      >
        {dataUrl ? (
          <img
            src={dataUrl}
            alt={`UPI QR for ${formatINR(amount)}`}
            className="h-full w-full object-contain rounded-lg"
          />
        ) : (
          <Loader2 className="h-6 w-6 animate-spin text-emerald-700" />
        )}
      </div>

      <div className="space-y-0.5">
        <p className="text-xs font-extrabold text-slate-900">
          {label || `Scan & Pay ${formatINR(amount)}`}
        </p>
        <p className="text-[11px] font-medium text-slate-500 break-all">{upiId}</p>
      </div>

      {dataUrl && (
        <button
          type="button"
          onClick={handleDownload}
          className="inline-flex min-h-[38px] items-center gap-1.5 rounded-xl border border-slate-300 bg-slate-50 px-3.5 text-xs font-bold text-slate-800 hover:bg-slate-100 transition-colors cursor-pointer"
        >
          <Download className="h-3.5 w-3.5" />
          Download QR
        </button>
      )}
    </div>
  );
}
