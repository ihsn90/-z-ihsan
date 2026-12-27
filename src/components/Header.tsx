import { useState } from 'react';
import { FileCode2, Menu, Plus } from 'lucide-react';
import { ActiveView } from '../types/boiler';
import { OWNER_BRANDING } from '../data/brands';
import { OWNER_LOGO_URL } from '../data/brandAssets';
import { PWAInstallButton } from './PWAInstallButton';

interface HeaderProps {
  activeView: ActiveView;
  onChangeView: (view: ActiveView) => void;
  onOpenAddNote: () => void;
  onOpenAddCustomer: () => void;
  onExportFullHtml: () => void;
  onOpenMobileSidebar: () => void;
}

const NAV_ITEMS: { id: ActiveView; label: string }[] = [
  { id: 'faults', label: 'Arıza Kodları' },
  { id: 'models', label: 'Modeller & kW' },
  { id: 'parameters', label: 'Parametreler' },
  { id: 'maintenance', label: 'Bakım & Ölçüm' },
  { id: 'customers', label: 'Müşteriler' },
  { id: 'notes', label: 'Notlarım' },
];

export function Header({
  activeView,
  onChangeView,
  onOpenAddNote,
  onOpenAddCustomer,
  onExportFullHtml,
  onOpenMobileSidebar,
}: HeaderProps) {
  const [logoFailed, setLogoFailed] = useState(false);

  return (
    <header className="sticky top-0 z-30 min-h-16 pt-[env(safe-area-inset-top)] bg-black text-white border-b border-zinc-800 px-2.5 sm:px-4 lg:px-6 flex items-center justify-between gap-2 sm:gap-3 lg:gap-6">
      {/* Zone 1: Brand Logo on seamless pure black background */}
      <div className="flex items-center gap-2 sm:gap-3 shrink-0 min-w-0">
        <button
          type="button"
          onClick={onOpenMobileSidebar}
          aria-label="Marka ve model listesini aç"
          className="lg:hidden inline-flex items-center justify-center w-9 h-9 rounded-md text-zinc-200 hover:bg-zinc-900 focus-visible:outline-2 focus-visible:outline-orange-500 transition-colors cursor-pointer shrink-0"
        >
          <Menu className="w-5 h-5" />
        </button>

        <button
          type="button"
          onClick={() => onChangeView('faults')}
          aria-label={`${OWNER_BRANDING.companyName} — Ana sayfaya dön`}
          className="flex items-center shrink-0 focus-visible:outline-2 focus-visible:outline-orange-500 rounded cursor-pointer"
        >
          {logoFailed ? (
            <span className="font-display text-sm sm:text-lg font-bold tracking-tight text-orange-500 whitespace-nowrap">
              {OWNER_BRANDING.companyName}
            </span>
          ) : (
            <div className="relative h-8 sm:h-12 aspect-[3.4/1] overflow-hidden bg-black">
              <img
                src={OWNER_LOGO_URL}
                alt={OWNER_BRANDING.companyName}
                referrerPolicy="no-referrer"
                onError={() => setLogoFailed(true)}
                className="w-[128%] max-w-none h-auto absolute left-[-9.5%] top-[-18%] select-none pointer-events-none"
              />
            </div>
          )}
        </button>
      </div>

      {/* Zone 2: 6 Single-line Navigation Links */}
      <nav
        aria-label="Ana menü"
        className="hidden md:flex items-center gap-4 lg:gap-6 overflow-x-auto"
      >
        {NAV_ITEMS.map((item) => {
          const isActive = activeView === item.id;
          return (
            <button
              key={item.id}
              type="button"
              onClick={() => onChangeView(item.id)}
              aria-current={isActive ? 'page' : undefined}
              className={`relative py-5 text-sm font-medium whitespace-nowrap shrink-0 transition-colors focus-visible:outline-2 focus-visible:outline-orange-500 cursor-pointer ${
                isActive
                  ? 'text-orange-400'
                  : 'text-zinc-300 hover:text-white'
              }`}
            >
              {item.label}
              {isActive && (
                <span
                  aria-hidden="true"
                  className="absolute inset-x-0 bottom-0 h-0.5 bg-orange-500"
                />
              )}
            </button>
          );
        })}
      </nav>

      {/* Zone 3: PWA Install, Standalone HTML Export & Primary Action */}
      <div className="flex items-center gap-1.5 sm:gap-2 shrink-0">
        <PWAInstallButton />

        <button
          type="button"
          onClick={onExportFullHtml}
          title="Tüm özellikleriyle çalışan tek dosya HTML (GitHub Pages ve telefon için) indir"
          aria-label="Programın tam HTML dosyasını indir"
          className="inline-flex items-center gap-1.5 px-2.5 sm:px-3 py-2 text-xs font-medium text-zinc-200 bg-zinc-900 hover:bg-zinc-800 border border-zinc-700 rounded-md whitespace-nowrap shrink-0 transition-colors focus-visible:outline-2 focus-visible:outline-orange-500 cursor-pointer"
        >
          <FileCode2 className="w-3.5 h-3.5 text-orange-400" aria-hidden="true" />
          <span className="hidden sm:inline">HTML İndir</span>
        </button>

        <button
          type="button"
          onClick={activeView === 'customers' ? onOpenAddCustomer : onOpenAddNote}
          className="inline-flex items-center gap-1 sm:gap-1.5 px-2.5 sm:px-3.5 py-2 text-xs font-semibold text-white bg-orange-600 hover:bg-orange-500 rounded-md whitespace-nowrap shrink-0 transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-orange-500 cursor-pointer"
        >
          <Plus className="w-3.5 h-3.5" aria-hidden="true" />
          <span>{activeView === 'customers' ? 'Kayıt Ekle' : 'Not Ekle'}</span>
        </button>
      </div>
    </header>
  );
}
