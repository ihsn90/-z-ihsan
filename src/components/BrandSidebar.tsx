import { useMemo, useState } from 'react';
import {
  Bookmark,
  ChevronDown,
  ChevronRight,
  ClipboardCheck,
  Layers,
  Moon,
  Phone,
  Search,
  SlidersHorizontal,
  Sun,
  Users,
  X,
} from 'lucide-react';
import { ActiveView, BoilerBrand, FaultCode } from '../types/boiler';
import { OWNER_BRANDING } from '../data/brands';
import { normalizeTr } from '../utils/boilerUtils';

interface BrandSidebarProps {
  brands: BoilerBrand[];
  faultCodes: FaultCode[];
  activeView: ActiveView;
  onChangeView: (view: ActiveView) => void;
  selectedBrandId: string | 'all';
  selectedModelId: string | 'all';
  onSelectBrand: (brandId: string | 'all') => void;
  onSelectModel: (brandId: string, modelId: string | 'all') => void;
  isDark: boolean;
  onToggleDark: () => void;
  mobileOpen: boolean;
  onCloseMobile: () => void;
}

const DRAWER_SECTIONS: { id: ActiveView; label: string; icon: typeof Search }[] = [
  { id: 'faults', label: 'Arıza Kodları', icon: Search },
  { id: 'models', label: 'Modeller & kW', icon: Layers },
  { id: 'parameters', label: 'Parametreler', icon: SlidersHorizontal },
  { id: 'maintenance', label: 'Bakım & Ölçüm', icon: ClipboardCheck },
  { id: 'customers', label: 'Müşteriler', icon: Users },
  { id: 'notes', label: 'Notlarım', icon: Bookmark },
];

export function BrandSidebar({
  brands,
  faultCodes,
  activeView,
  onChangeView,
  selectedBrandId,
  selectedModelId,
  onSelectBrand,
  onSelectModel,
  isDark,
  onToggleDark,
  mobileOpen,
  onCloseMobile,
}: BrandSidebarProps) {
  const [brandQuery, setBrandQuery] = useState('');

  const faultCounts = useMemo(() => {
    const map = new Map<string, number>();
    for (const fc of faultCodes) {
      map.set(fc.brandId, (map.get(fc.brandId) ?? 0) + 1);
    }
    return map;
  }, [faultCodes]);

  const filteredBrands = useMemo(() => {
    const q = normalizeTr(brandQuery);
    if (!q) return brands;
    return brands.filter((b) => {
      const hay = normalizeTr(
        `${b.name} ${b.shortName} ${b.models.map((m) => `${m.name} ${m.kwOptions.join(' ')}`).join(' ')}`
      );
      return hay.includes(q);
    });
  }, [brands, brandQuery]);

  const handleSelectBrand = (brandId: string | 'all') => {
    onSelectBrand(brandId);
    if (brandId === 'all') onCloseMobile();
  };

  const handleSelectModel = (brandId: string, modelId: string | 'all') => {
    onSelectModel(brandId, modelId);
    onCloseMobile();
  };

  const sidebarContent = (
    <div className="flex flex-col h-full pt-[env(safe-area-inset-top)] pb-[env(safe-area-inset-bottom)] bg-white dark:bg-slate-900 border-r border-slate-200 dark:border-slate-800">
      <div className="p-3.5 border-b border-slate-200 dark:border-slate-800 md:hidden">
        <div className="flex items-center justify-between mb-2">
          <h2 className="text-xs font-semibold text-slate-500 dark:text-slate-400">
            Bölümler
          </h2>
          <button
            type="button"
            onClick={onCloseMobile}
            aria-label="Menüyü kapat"
            className="p-1.5 rounded text-slate-500 hover:text-slate-900 dark:text-slate-400 dark:hover:text-white cursor-pointer"
          >
            <X className="w-4 h-4" />
          </button>
        </div>
        <div className="grid grid-cols-2 gap-1.5">
          {DRAWER_SECTIONS.map((sec) => {
            const Icon = sec.icon;
            const isActive = activeView === sec.id;
            return (
              <button
                key={sec.id}
                type="button"
                onClick={() => {
                  onChangeView(sec.id);
                  onCloseMobile();
                }}
                className={`flex items-center gap-1.5 px-2 py-2 text-[11px] font-medium rounded-md border text-left transition-colors cursor-pointer ${
                  isActive
                    ? 'bg-orange-700 border-orange-700 text-white'
                    : 'bg-slate-50 dark:bg-slate-800 border-slate-200 dark:border-slate-700 text-slate-700 dark:text-slate-200'
                }`}
              >
                <Icon className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
                <span className="truncate">{sec.label}</span>
              </button>
            );
          })}
        </div>
      </div>

      <div className="p-4 border-b border-slate-200 dark:border-slate-800">
        <div className="flex items-center justify-between mb-3">
          <h2 className="text-xs font-semibold text-slate-500 dark:text-slate-400">
            Marka ve Modeller ({brands.length})
          </h2>
          <button
            type="button"
            onClick={onCloseMobile}
            aria-label="Marka listesini kapat"
            className="hidden md:inline-flex lg:hidden p-1.5 rounded text-slate-500 hover:text-slate-900 dark:text-slate-400 dark:hover:text-white cursor-pointer"
          >
            <X className="w-4 h-4" />
          </button>
        </div>
        <div className="relative">
          <Search
            className="w-3.5 h-3.5 text-slate-400 absolute left-2.5 top-1/2 -translate-y-1/2 pointer-events-none"
            aria-hidden="true"
          />
          <input
            type="search"
            value={brandQuery}
            onChange={(e) => setBrandQuery(e.target.value)}
            placeholder="Marka, model veya kW..."
            aria-label="Marka, model veya kW ara"
            className="w-full h-9 pl-8 pr-3 text-xs bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-md text-slate-900 dark:text-slate-100 placeholder:text-slate-400 focus:outline-none focus:border-orange-600 dark:focus:border-orange-500 transition-colors"
          />
        </div>
      </div>

      <nav
        aria-label="Kombi markaları"
        className="flex-1 overflow-y-auto px-2 py-2 space-y-0.5"
      >
        <button
          type="button"
          onClick={() => handleSelectBrand('all')}
          className={`w-full flex items-center justify-between px-3 py-2 text-left text-sm rounded-md transition-colors cursor-pointer ${
            selectedBrandId === 'all'
              ? 'bg-orange-50 dark:bg-orange-950/40 text-orange-800 dark:text-orange-300 font-semibold'
              : 'text-slate-700 dark:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800'
          }`}
        >
          <span>Tüm Markalar</span>
          <span className="font-mono text-xs tabular-nums text-slate-500 dark:text-slate-400">
            {faultCodes.length}
          </span>
        </button>

        <div className="pt-1 border-t border-slate-100 dark:border-slate-800 mt-1 space-y-0.5">
          {filteredBrands.length === 0 ? (
            <p className="px-3 py-4 text-xs text-slate-500 dark:text-slate-400">
              Eşleşen marka veya model bulunamadı.
            </p>
          ) : (
            filteredBrands.map((brand) => {
              const isSelected = selectedBrandId === brand.id;
              const count = faultCounts.get(brand.id) ?? 0;
              return (
                <div key={brand.id}>
                  <button
                    type="button"
                    onClick={() => handleSelectBrand(brand.id)}
                    aria-expanded={isSelected}
                    className={`w-full flex items-center justify-between px-3 py-2 text-left text-sm rounded-md transition-colors cursor-pointer ${
                      isSelected
                        ? 'bg-orange-50 dark:bg-orange-950/40 text-orange-800 dark:text-orange-300 font-semibold'
                        : 'text-slate-700 dark:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800'
                    }`}
                  >
                    <span className="flex items-center gap-1.5 min-w-0">
                      {isSelected ? (
                        <ChevronDown className="w-3.5 h-3.5 shrink-0 opacity-75" aria-hidden="true" />
                      ) : (
                        <ChevronRight className="w-3.5 h-3.5 shrink-0 opacity-45" aria-hidden="true" />
                      )}
                      <span className="truncate">{brand.name}</span>
                    </span>
                    <span className="font-mono text-xs tabular-nums text-slate-500 dark:text-slate-400 shrink-0 ml-2">
                      {count}
                    </span>
                  </button>

                  {isSelected && (
                    <div className="pl-6 pr-1 py-1 space-y-0.5">
                      <button
                        type="button"
                        onClick={() => handleSelectModel(brand.id, 'all')}
                        className={`w-full text-left px-2.5 py-1.5 text-xs rounded transition-colors cursor-pointer ${
                          selectedModelId === 'all'
                            ? 'text-orange-700 dark:text-orange-400 font-semibold bg-slate-100/80 dark:bg-slate-800/80'
                            : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white hover:bg-slate-50 dark:hover:bg-slate-800/50'
                        }`}
                      >
                        Tüm Modeller ({brand.models.length})
                      </button>
                      {brand.models.map((model) => {
                        const isModelActive = selectedModelId === model.id;
                        return (
                          <button
                            key={model.id}
                            type="button"
                            onClick={() => handleSelectModel(brand.id, model.id)}
                            className={`w-full text-left px-2.5 py-1.5 text-xs rounded transition-colors cursor-pointer ${
                              isModelActive
                                ? 'text-orange-700 dark:text-orange-400 font-semibold bg-slate-100/80 dark:bg-slate-800/80'
                                : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white hover:bg-slate-50 dark:hover:bg-slate-800/50'
                            }`}
                          >
                            <div className="truncate">{model.name}</div>
                            <div className="text-[11px] text-slate-400 dark:text-slate-500 truncate">
                              {model.type}
                            </div>
                            <div className="font-mono text-[10px] text-slate-500 dark:text-slate-400 mt-0.5 leading-snug">
                              {model.kwOptions.join(' · ')}
                            </div>
                          </button>
                        );
                      })}
                    </div>
                  )}
                </div>
              );
            })
          )}
        </div>
      </nav>

      {/* İhsan Öz Contact Card */}
      <div className="px-3.5 py-3 border-t border-slate-200 dark:border-slate-800 bg-slate-50/70 dark:bg-slate-950/40">
        <div className="text-[11px] font-semibold text-slate-500 dark:text-slate-400">
          {OWNER_BRANDING.companyName}
        </div>
        <div className="flex items-center justify-between gap-2 mt-1">
          <span className="text-xs font-semibold text-slate-900 dark:text-white">
            {OWNER_BRANDING.ownerName}
          </span>
          <a
            href={OWNER_BRANDING.phoneHref}
            className="inline-flex items-center gap-1 font-mono text-xs font-semibold text-orange-700 dark:text-orange-400 hover:underline whitespace-nowrap"
          >
            <Phone className="w-3 h-3 shrink-0" aria-hidden="true" />
            <span>{OWNER_BRANDING.phoneDisplay}</span>
          </a>
        </div>
      </div>

      {/* Theme Switcher */}
      <div className="p-3 border-t border-slate-200 dark:border-slate-800 flex items-center justify-between">
        <span className="text-xs text-slate-500 dark:text-slate-400">
          Görünüm
        </span>
        <button
          type="button"
          onClick={onToggleDark}
          aria-label={isDark ? 'Açık temaya geç' : 'Koyu temaya geç'}
          className="inline-flex items-center gap-1.5 px-2.5 py-1.5 text-xs font-medium text-slate-700 dark:text-slate-200 bg-slate-100 dark:bg-slate-800 hover:bg-slate-200 dark:hover:bg-slate-700 rounded-md transition-colors cursor-pointer"
        >
          {isDark ? (
            <>
              <Sun className="w-3.5 h-3.5" aria-hidden="true" />
              <span>Açık</span>
            </>
          ) : (
            <>
              <Moon className="w-3.5 h-3.5" aria-hidden="true" />
              <span>Koyu</span>
            </>
          )}
        </button>
      </div>
    </div>
  );

  return (
    <>
      {/* Desktop persistent sidebar */}
      <aside className="hidden lg:block w-64 shrink-0 h-[calc(100vh-4rem)] sticky top-16">
        {sidebarContent}
      </aside>

      {/* Mobile slide-over drawer */}
      {mobileOpen && (
        <div
          className="fixed inset-0 z-50 lg:hidden flex"
          role="dialog"
          aria-modal="true"
          aria-label="Marka ve model seçici"
        >
          <div
            className="fixed inset-0 bg-slate-950/50 backdrop-blur-[1px]"
            onClick={onCloseMobile}
            aria-hidden="true"
          />
          <div className="relative z-10 w-72 max-w-[85vw] h-full shadow-xl">
            {sidebarContent}
          </div>
        </div>
      )}
    </>
  );
}
