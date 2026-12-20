import React, {useEffect, useState} from 'react';
import {AlertTriangle, CheckCircle2, Download, Printer, Share2, X, XCircle} from 'lucide-react';
import {getEffectiveLogoDataUrl, LOGO_UPDATED_EVENT, type LogoUpdatedEventDetail} from '../../lib/dynamicAppIcon';
import {triggerPdfShare} from '../../lib/pdfEngine';
import type {SchoolSettings} from '../../types/erp';

export interface ToastMessage {
  id: string;
  type: 'success' | 'error' | 'info';
  text: string;
}

export const ToastStack: React.FC<{
  toasts: ToastMessage[];
  onDismiss: (id: string) => void;
}> = ({toasts, onDismiss}) => {
  if (toasts.length === 0) return null;
  return (
    <div className="fixed top-4 right-4 z-[60] flex flex-col gap-2 max-w-sm w-full pointer-events-none no-print">
      {toasts.map((toast) => (
        <div
          key={toast.id}
          role="status"
          className={`pointer-events-auto flex items-start gap-2.5 rounded-lg border px-4 py-3 shadow-lg text-sm font-medium transition-all ${
            toast.type === 'success'
              ? 'bg-emerald-50 dark:bg-emerald-950/90 border-emerald-200 dark:border-emerald-800 text-emerald-900 dark:text-emerald-100'
              : toast.type === 'error'
                ? 'bg-red-50 dark:bg-red-950/90 border-red-200 dark:border-red-800 text-red-900 dark:text-red-100'
                : 'bg-slate-50 dark:bg-slate-900 border-slate-200 dark:border-slate-700 text-slate-900 dark:text-slate-100'
          }`}
        >
          {toast.type === 'success' ? (
            <CheckCircle2 className="w-4 h-4 text-emerald-600 dark:text-emerald-400 shrink-0 mt-0.5" />
          ) : toast.type === 'error' ? (
            <XCircle className="w-4 h-4 text-red-600 dark:text-red-400 shrink-0 mt-0.5" />
          ) : (
            <AlertTriangle className="w-4 h-4 text-amber-600 dark:text-amber-400 shrink-0 mt-0.5" />
          )}
          <span className="flex-1 leading-snug">{toast.text}</span>
          <button
            type="button"
            onClick={() => onDismiss(toast.id)}
            aria-label="Dismiss message"
            className="text-slate-400 hover:text-slate-700 dark:hover:text-slate-200 cursor-pointer"
          >
            <X className="w-4 h-4" />
          </button>
        </div>
      ))}
    </div>
  );
};

export const ConfirmModal: React.FC<{
  open: boolean;
  title: string;
  message: string;
  confirmLabel?: string;
  danger?: boolean;
  onConfirm: () => void;
  onCancel: () => void;
}> = ({open, title, message, confirmLabel = 'Confirm', danger = true, onConfirm, onCancel}) => {
  if (!open) return null;
  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/60 p-4 no-print">
      <div className="w-full max-w-md rounded-xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 p-6 shadow-xl">
        <div className="flex items-start gap-3">
          <div
            className={`p-2 rounded-lg shrink-0 ${
              danger
                ? 'bg-red-100 dark:bg-red-950 text-red-700 dark:text-red-400'
                : 'bg-amber-100 dark:bg-amber-950 text-amber-700 dark:text-amber-400'
            }`}
          >
            <AlertTriangle className="w-5 h-5" />
          </div>
          <div className="flex-1">
            <h3 className="text-base font-bold text-slate-900 dark:text-white">{title}</h3>
            <p className="mt-1.5 text-sm text-slate-600 dark:text-slate-300 leading-relaxed">{message}</p>
          </div>
        </div>
        <div className="mt-6 flex justify-end gap-3">
          <button
            type="button"
            onClick={onCancel}
            className="px-4 py-2 rounded-lg border border-slate-300 dark:border-slate-700 text-sm font-medium text-slate-700 dark:text-slate-200 hover:bg-slate-50 dark:hover:bg-slate-800 cursor-pointer"
          >
            Cancel
          </button>
          <button
            type="button"
            onClick={onConfirm}
            className={`px-4 py-2 rounded-lg text-sm font-semibold text-white cursor-pointer ${
              danger ? 'bg-red-600 hover:bg-red-700' : 'bg-amber-600 hover:bg-amber-700'
            }`}
          >
            {confirmLabel}
          </button>
        </div>
      </div>
    </div>
  );
};

export const PrintPreviewModal: React.FC<{
  open: boolean;
  title: string;
  onClose: () => void;
  onDownloadPdf?: () => void | Promise<void>;
  onSharePdf?: () => void | Promise<void>;
  toolbarExtra?: React.ReactNode;
  children: React.ReactNode;
}> = ({open, title, onClose, onDownloadPdf, onSharePdf, toolbarExtra, children}) => {
  const [busyAction, setBusyAction] = useState<'pdf' | 'share' | null>(null);
  const [actionError, setActionError] = useState<string | null>(null);

  useEffect(() => {
    if (!open) {
      setActionError(null);
      setBusyAction(null);
      return;
    }
    document.body.classList.add('erp-print-preview-open');
    return () => {
      document.body.classList.remove('erp-print-preview-open');
    };
  }, [open]);

  if (!open) return null;

  const handlePrint = () => {
    setActionError(null);
    try {
      window.print();
    } catch (err) {
      console.error('Print failed:', err);
      setActionError((err as Error)?.message || 'Unable to open print dialog on this device.');
    }
  };

  const handleDownload = async () => {
    if (!onDownloadPdf || busyAction) return;
    setActionError(null);
    setBusyAction('pdf');
    try {
      await onDownloadPdf();
    } catch (err) {
      console.error('PDF download failed:', err);
      setActionError((err as Error)?.message || 'Failed to generate PDF document.');
    } finally {
      setBusyAction(null);
    }
  };

  const handleShare = async () => {
    if (busyAction) return;
    setActionError(null);
    setBusyAction('share');
    try {
      if (onSharePdf) {
        await onSharePdf();
        return;
      }
      if (onDownloadPdf) {
        await triggerPdfShare(onDownloadPdf);
      }
    } catch (err) {
      console.error('PDF share failed:', err);
      setActionError((err as Error)?.message || 'Failed to share PDF document.');
    } finally {
      setBusyAction(null);
    }
  };

  return (
    <div className="print-preview-overlay fixed inset-0 z-50 flex flex-col bg-slate-900/80 backdrop-blur-xs">
      <div className="no-print erp-chrome-bg border-b px-3 sm:px-6 pt-safe pb-2.5 sm:py-3 text-white flex flex-wrap items-center justify-between gap-2.5">
        <div className="flex items-center gap-2.5 min-w-0 flex-1 pt-2 sm:pt-0">
          <Printer className="w-5 h-5 erp-accent-fg shrink-0" />
          <h3 className="text-sm sm:text-base font-semibold truncate">{title}</h3>
        </div>
        <div className="flex flex-wrap items-center gap-2 shrink-0 pt-1 sm:pt-0">
          {toolbarExtra}
          {onDownloadPdf && (
            <button
              type="button"
              disabled={busyAction !== null}
              onClick={() => void handleDownload()}
              className="inline-flex items-center gap-1.5 rounded-lg bg-emerald-600 px-3 py-2 text-xs font-semibold text-white hover:bg-emerald-700 disabled:opacity-60 whitespace-nowrap cursor-pointer min-h-[38px]"
            >
              <Download className="w-4 h-4" />
              <span>{busyAction === 'pdf' ? 'Saving...' : 'Save PDF'}</span>
            </button>
          )}
          {(onSharePdf || onDownloadPdf) && (
            <button
              type="button"
              disabled={busyAction !== null}
              onClick={() => void handleShare()}
              className="inline-flex items-center gap-1.5 rounded-lg bg-sky-600 px-3 py-2 text-xs font-semibold text-white hover:bg-sky-700 disabled:opacity-60 whitespace-nowrap cursor-pointer min-h-[38px]"
            >
              <Share2 className="w-4 h-4" />
              <span>{busyAction === 'share' ? 'Sharing...' : 'Share'}</span>
            </button>
          )}
          <button
            type="button"
            onClick={handlePrint}
            className="inline-flex items-center gap-1.5 rounded-lg erp-accent-bg px-3 py-2 text-xs font-semibold text-white whitespace-nowrap cursor-pointer min-h-[38px]"
          >
            <Printer className="w-4 h-4" />
            <span>Print</span>
          </button>
          <button
            type="button"
            onClick={onClose}
            className="inline-flex items-center gap-1 rounded-lg bg-white/15 px-3 py-2 text-xs font-medium text-white hover:bg-white/25 cursor-pointer min-h-[38px]"
          >
            <X className="w-4 h-4" />
            <span className="hidden sm:inline">Close</span>
          </button>
        </div>
      </div>
      {actionError && (
        <div className="no-print bg-red-600 text-white px-4 py-2 text-xs font-medium flex items-center justify-between gap-3">
          <span>{actionError}</span>
          <button
            type="button"
            onClick={() => setActionError(null)}
            className="underline text-white/90 hover:text-white cursor-pointer shrink-0"
          >
            Dismiss
          </button>
        </div>
      )}
      <div className="print-preview-scroll flex-1 overflow-y-auto p-3 sm:p-8 pb-safe flex justify-center print:p-0 print:overflow-visible print:bg-white">
        <div className="print-sheet bg-white text-slate-900 shadow-2xl w-full max-w-[210mm] min-h-[297mm] p-4 sm:p-8 print:shadow-none print:max-w-none print:min-h-0 print:p-0">
          {children}
        </div>
      </div>
    </div>
  );
};

export const SchoolLogoImg: React.FC<{
  settings: Pick<SchoolSettings, 'logoDataUrl' | 'schoolName'>;
  className?: string;
}> = ({settings, className = 'w-10 h-10'}) => {
  const [liveLogo, setLiveLogo] = useState<string>(() =>
    getEffectiveLogoDataUrl(settings.logoDataUrl),
  );

  useEffect(() => {
    setLiveLogo(getEffectiveLogoDataUrl(settings.logoDataUrl));
  }, [settings.logoDataUrl]);

  useEffect(() => {
    const handler = (ev: Event) => {
      const detail = (ev as CustomEvent<LogoUpdatedEventDetail>).detail;
      if (detail?.logoDataUrl) {
        setLiveLogo(detail.logoDataUrl);
      }
    };
    window.addEventListener(LOGO_UPDATED_EVENT, handler);
    return () => window.removeEventListener(LOGO_UPDATED_EVENT, handler);
  }, []);

  return (
    <img
      src={liveLogo || '/school-logo.png'}
      alt={settings.schoolName}
      referrerPolicy="no-referrer"
      onError={(e) => {
        const img = e.currentTarget;
        if (!img.src.endsWith('/school-logo.png')) {
          img.src = '/school-logo.png';
        }
      }}
      className={`object-contain rounded-full bg-white ${className}`}
    />
  );
};

export const StudentAvatar: React.FC<{
  photoDataUrl?: string;
  name: string;
  size?: 'sm' | 'md' | 'lg';
}> = ({photoDataUrl, name, size = 'md'}) => {
  const dims =
    size === 'sm' ? 'w-8 h-8 text-xs' : size === 'lg' ? 'w-20 h-24 text-xl' : 'w-10 h-10 text-sm';
  if (photoDataUrl && photoDataUrl.startsWith('data:image/')) {
    return (
      <img
        src={photoDataUrl}
        alt={name}
        referrerPolicy="no-referrer"
        className={`${dims} object-cover rounded-lg border border-slate-200 dark:border-slate-700 shrink-0 bg-slate-100`}
      />
    );
  }
  const initials = name
    .split(' ')
    .filter(Boolean)
    .slice(0, 2)
    .map((p) => p[0]?.toUpperCase())
    .join('');
  return (
    <div
      className={`${dims} rounded-lg bg-[#0B1F3A] text-amber-400 font-bold flex items-center justify-center shrink-0 border border-slate-200 dark:border-slate-700`}
    >
      {initials || 'ST'}
    </div>
  );
};

export class ErrorBoundary extends React.Component<
  {children: React.ReactNode},
  {hasError: boolean; message: string}
> {
  constructor(props: {children: React.ReactNode}) {
    super(props);
    this.state = {hasError: false, message: ''};
  }

  static getDerivedStateFromError(error: Error) {
    return {hasError: true, message: error.message || 'An unexpected error occurred.'};
  }

  render() {
    if (this.state.hasError) {
      let friendly = this.state.message;
      if (friendly.startsWith('{') && friendly.includes('"operationType"')) {
        try {
          const parsed = JSON.parse(friendly) as {error?: string; path?: string};
          friendly = parsed.error || friendly;
        } catch {
          // keep
        }
      }
      return (
        <div className="min-h-screen flex items-center justify-center bg-slate-50 dark:bg-slate-950 p-6">
          <div className="max-w-md w-full rounded-2xl bg-white dark:bg-slate-900 border border-red-200 dark:border-red-900 p-6 shadow-xl text-center space-y-4">
            <div className="w-12 h-12 rounded-full bg-red-100 dark:bg-red-950 text-red-600 mx-auto flex items-center justify-center">
              <AlertTriangle className="w-6 h-6" />
            </div>
            <h2 className="text-lg font-bold text-slate-900 dark:text-white">
              Something went wrong
            </h2>
            <p className="text-xs text-slate-600 dark:text-slate-300 leading-relaxed">
              Your Cloud Firestore school data is completely safe. {friendly}
            </p>
            <button
              type="button"
              onClick={() => window.location.reload()}
              className="w-full rounded-lg bg-[#0B1F3A] px-4 py-2.5 text-sm font-semibold text-white hover:bg-[#13315C] cursor-pointer"
            >
              Reload School ERP
            </button>
          </div>
        </div>
      );
    }
    return this.props.children;
  }
}

export function readFileAsDataUrl(file: File, maxChars = 260000): Promise<string> {
  return new Promise((resolve, reject) => {
    if (!file.type.startsWith('image/')) {
      reject(new Error('Please select a valid image file (PNG, JPG, WebP, or SVG).'));
      return;
    }
    const reader = new FileReader();
    reader.onload = () => {
      const rawUrl = String(reader.result || '');
      if (!rawUrl.startsWith('data:image/')) {
        reject(new Error('Could not read the selected image file.'));
        return;
      }
      // Small already-compatible PNG/JPEG can be returned directly
      if (
        rawUrl.length <= 140000 &&
        (rawUrl.startsWith('data:image/png;') || rawUrl.startsWith('data:image/jpeg;'))
      ) {
        resolve(rawUrl);
        return;
      }

      const img = new Image();
      img.onload = () => {
        const canvas = document.createElement('canvas');
        const ctx = canvas.getContext('2d');
        if (!ctx) {
          if (rawUrl.length <= maxChars) resolve(rawUrl);
          else reject(new Error('Browser could not compress this image.'));
          return;
        }

        const natW = img.naturalWidth || img.width || 512;
        const natH = img.naturalHeight || img.height || 512;
        const isTransparentPreferred = file.type === 'image/png' || file.type === 'image/svg+xml' || file.type === 'image/webp';

        const drawScaled = (maxDim: number, fillWhite: boolean) => {
          const scale = Math.min(1, maxDim / Math.max(natW, natH));
          const w = Math.max(1, Math.round(natW * scale));
          const h = Math.max(1, Math.round(natH * scale));
          canvas.width = w;
          canvas.height = h;
          if (fillWhite) {
            ctx.fillStyle = '#FFFFFF';
            ctx.fillRect(0, 0, w, h);
          } else {
            ctx.clearRect(0, 0, w, h);
          }
          ctx.imageSmoothingEnabled = true;
          ctx.imageSmoothingQuality = 'high';
          ctx.drawImage(img, 0, 0, w, h);
        };

        // 1. Try crisp PNG first (keeps transparent backgrounds for logos)
        if (isTransparentPreferred) {
          for (const dim of [512, 384, 288, 224]) {
            drawScaled(dim, false);
            const pngUrl = canvas.toDataURL('image/png');
            if (pngUrl.length <= maxChars) {
              resolve(pngUrl);
              return;
            }
          }
        }

        // 2. Fallback to JPEG with white background stepping down dimensions & quality
        for (const dim of [512, 420, 320, 256]) {
          drawScaled(dim, true);
          for (const quality of [0.85, 0.72, 0.6, 0.48]) {
            const jpgUrl = canvas.toDataURL('image/jpeg', quality);
            if (jpgUrl.length <= maxChars) {
              resolve(jpgUrl);
              return;
            }
          }
        }

        if (rawUrl.length <= 320000) {
          resolve(rawUrl);
        } else {
          reject(new Error('Image is still too large after compression. Please pick a smaller image.'));
        }
      };
      img.onerror = () => {
        if (rawUrl.length <= maxChars) {
          resolve(rawUrl);
        } else {
          reject(new Error('Could not process this image format. Please upload a PNG or JPG image.'));
        }
      };
      img.src = rawUrl;
    };
    reader.onerror = () => reject(new Error('Failed to read image file'));
    reader.readAsDataURL(file);
  });
}
