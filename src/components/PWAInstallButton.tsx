import { useState } from 'react';
import { createPortal } from 'react-dom';
import {
  Check,
  Copy,
  Download,
  PlusSquare,
  Share,
  Smartphone,
  X,
} from 'lucide-react';
import { usePWAInstall } from '../hooks/usePWAInstall';
import { APPLE_ICON_URL } from '../data/brandAssets';

export function PWAInstallButton() {
  const { isInstallable, isInstalled, isIOS, install } = usePWAInstall();
  const [showGuide, setShowGuide] = useState(false);
  const [copied, setCopied] = useState(false);

  // Suppress button when already launched from home screen as standalone app
  if (isInstalled) {
    return null;
  }

  const handleClick = async () => {
    if (isInstallable) {
      await install();
      return;
    }
    setShowGuide(true);
  };

  const handleCopyUrl = async () => {
    const shareUrl = new URL('./', window.location.href).href;
    try {
      await navigator.clipboard.writeText(shareUrl);
      setCopied(true);
      setTimeout(() => setCopied(false), 2500);
    } catch {
      const input = document.createElement('input');
      input.value = shareUrl;
      document.body.appendChild(input);
      input.select();
      document.execCommand('copy');
      document.body.removeChild(input);
      setCopied(true);
      setTimeout(() => setCopied(false), 2500);
    }
  };

  return (
    <>
      <button
        type="button"
        onClick={handleClick}
        title="Tüm özellikleri çevrimdışı kullanmak için telefona uygulama olarak kur"
        aria-label="Telefona uygulama olarak kur"
        className="inline-flex items-center gap-1.5 px-2.5 sm:px-3 py-2 text-xs font-medium text-orange-300 bg-zinc-900 hover:bg-zinc-800 border border-orange-500/40 rounded-md whitespace-nowrap shrink-0 transition-colors focus-visible:outline-2 focus-visible:outline-orange-500 cursor-pointer"
      >
        {isInstallable ? (
          <Download className="w-3.5 h-3.5 text-orange-400" aria-hidden="true" />
        ) : (
          <Smartphone className="w-3.5 h-3.5 text-orange-400" aria-hidden="true" />
        )}
        <span className="hidden sm:inline">Telefona Kur</span>
      </button>

      {showGuide &&
        createPortal(
          <div
            className="fixed inset-0 z-50 flex items-end sm:items-center justify-center p-0 sm:p-4"
            role="dialog"
            aria-modal="true"
            aria-label="iPhone ve telefona kurulum rehberi"
          >
            <div
              className="fixed inset-0 bg-slate-950/75 backdrop-blur-[2px]"
              onClick={() => setShowGuide(false)}
              aria-hidden="true"
            />
            <div className="relative z-10 w-full sm:max-w-md max-h-[90dvh] overflow-y-auto bg-white dark:bg-slate-900 text-slate-900 dark:text-slate-100 rounded-t-2xl sm:rounded-xl border border-slate-200 dark:border-slate-700 shadow-2xl p-5 pb-[max(1.25rem,env(safe-area-inset-bottom))]">
            <div className="flex items-start justify-between gap-3 pb-3 border-b border-slate-200 dark:border-slate-800">
              <div className="flex items-center gap-2.5">
                <img
                  src={APPLE_ICON_URL}
                  alt="KombiKlavuz"
                  className="w-10 h-10 rounded-xl border border-zinc-800 bg-black shrink-0"
                />
                <div>
                  <h2 className="font-display text-base font-bold leading-tight">
                    KombiKlavuz’u Telefona Kur
                  </h2>
                  <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
                    {isIOS
                      ? 'iPhone 15 Pro — Tüm özellikler çevrimdışı çalışır'
                      : 'Ana ekrana ekleyerek uygulama gibi kullanın'}
                  </p>
                </div>
              </div>
              <button
                type="button"
                onClick={() => setShowGuide(false)}
                aria-label="Kapat"
                className="p-1.5 rounded-md text-slate-500 hover:bg-slate-100 dark:hover:bg-slate-800 cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="mt-4 space-y-3 text-sm leading-relaxed">
              <div className="rounded-lg bg-orange-50 dark:bg-orange-950/30 border border-orange-200 dark:border-orange-900/60 p-3 text-xs text-orange-950 dark:text-orange-200">
                <strong>İpucu:</strong> Tüm özellikleri (müşteri kaydı, fotoğraf, PDF rapor, garanti hesabı, NTC/anakart ölçümleri ve notlar) eksiksiz kullanmak için bu sayfayı <strong>Safari</strong> ile açıp ana ekrana ekleyin. <strong>HTML İndir</strong> dosyası da tam sürümdür; GitHub Pages’e <code>index.html</code> olarak yükleyip oradan ana ekrana ekleyebilirsiniz.
              </div>

              <ol className="space-y-2.5 text-xs sm:text-sm text-slate-700 dark:text-slate-300">
                <li className="flex items-start gap-2.5">
                  <span className="w-5 h-5 rounded-full bg-orange-600 text-white text-xs font-bold flex items-center justify-center shrink-0 mt-0.5">
                    1
                  </span>
                  <span>
                    Bu uygulamayı iPhone’da <strong>Safari</strong> ile açın (WhatsApp içi tarayıcıdan değil).
                  </span>
                </li>
                <li className="flex items-start gap-2.5">
                  <span className="w-5 h-5 rounded-full bg-orange-600 text-white text-xs font-bold flex items-center justify-center shrink-0 mt-0.5">
                    2
                  </span>
                  <span className="flex flex-wrap items-center gap-1">
                    Alt çubuktaki
                    <strong className="inline-flex items-center gap-1 px-1.5 py-0.5 rounded bg-slate-100 dark:bg-slate-800 text-slate-900 dark:text-white text-xs">
                      <Share className="w-3 h-3" aria-hidden="true" />
                      Paylaş
                    </strong>
                    simgesine dokunun.
                  </span>
                </li>
                <li className="flex items-start gap-2.5">
                  <span className="w-5 h-5 rounded-full bg-orange-600 text-white text-xs font-bold flex items-center justify-center shrink-0 mt-0.5">
                    3
                  </span>
                  <span className="flex flex-wrap items-center gap-1">
                    Listede aşağı kaydırıp
                    <strong className="inline-flex items-center gap-1 px-1.5 py-0.5 rounded bg-slate-100 dark:bg-slate-800 text-slate-900 dark:text-white text-xs">
                      <PlusSquare className="w-3 h-3" aria-hidden="true" />
                      Ana Ekrana Ekle
                    </strong>
                    ve ardından <strong>Ekle</strong> deyin.
                  </span>
                </li>
              </ol>

              <p className="text-xs text-slate-500 dark:text-slate-400 pt-1">
                Kurduktan sonra ana ekrandaki <strong>KombiKlavuz</strong> simgesinden açın; tüm arama, müşteri kaydı, ölçüm ve PDF özellikleri tam ekran ve internetsiz ortamda da çalışır.
              </p>
            </div>

            <div className="mt-5 flex items-center gap-2">
              <button
                type="button"
                onClick={handleCopyUrl}
                className="flex-1 inline-flex items-center justify-center gap-1.5 h-10 px-3 rounded-lg bg-orange-600 hover:bg-orange-500 text-white text-xs font-semibold transition-colors cursor-pointer"
              >
                {copied ? (
                  <>
                    <Check className="w-4 h-4" aria-hidden="true" />
                    <span>Bağlantı Kopyalandı</span>
                  </>
                ) : (
                  <>
                    <Copy className="w-4 h-4" aria-hidden="true" />
                    <span>Safari Bağlantısını Kopyala</span>
                  </>
                )}
              </button>
              <button
                type="button"
                onClick={() => setShowGuide(false)}
                className="h-10 px-4 rounded-lg border border-slate-200 dark:border-slate-700 text-xs font-medium text-slate-700 dark:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800 cursor-pointer"
              >
                Tamam
              </button>
            </div>
          </div>
        </div>,
          document.body
        )}
    </>
  );
}
