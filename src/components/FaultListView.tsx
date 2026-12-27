import {
  AlertOctagon,
  AlertTriangle,
  Bookmark,
  ChevronRight,
  Info,
  Layers,
  Search,
  SlidersHorizontal,
  X,
} from 'lucide-react';
import {
  BoilerBrand,
  FaultCategory,
  FaultCode,
  FaultSeverity,
} from '../types/boiler';
import { FAULT_CATEGORY_LABELS, SEVERITY_LABELS } from '../data/brands';
import { getAllKwOptions, getBrandKwOptions } from '../utils/boilerUtils';

interface FaultListViewProps {
  brands: BoilerBrand[];
  selectedBrand: BoilerBrand | null;
  selectedModelId: string | 'all';
  selectedKw: string | 'all';
  onSelectBrand: (brandId: string | 'all') => void;
  onSelectModel: (brandId: string, modelId: string | 'all') => void;
  onChangeKw: (kw: string | 'all') => void;
  onClearBrand: () => void;
  faults: FaultCode[];
  selectedFaultId: string | null;
  onSelectFault: (fault: FaultCode) => void;
  searchQuery: string;
  onChangeSearch: (q: string) => void;
  category: FaultCategory | 'all';
  onChangeCategory: (c: FaultCategory | 'all') => void;
  severity: FaultSeverity | 'all';
  onChangeSeverity: (s: FaultSeverity | 'all') => void;
  onlyFavorites: boolean;
  onToggleOnlyFavorites: () => void;
  favoriteIds: string[];
  onToggleFavorite: (faultId: string) => void;
  onJumpToParameters: () => void;
  onOpenModelsCatalog: () => void;
}

const SEVERITY_OPTIONS: (FaultSeverity | 'all')[] = [
  'all',
  'critical',
  'warning',
  'info',
];

const CATEGORY_OPTIONS: (FaultCategory | 'all')[] = [
  'all',
  'ignition',
  'pressure',
  'sensor',
  'fan_flue',
  'overheat',
  'pcb_power',
];

function SeverityLabel({ severity }: { severity: FaultSeverity }) {
  if (severity === 'critical') {
    return (
      <span className="inline-flex items-center gap-1 text-xs font-medium text-red-700 dark:text-red-400 whitespace-nowrap">
        <AlertOctagon className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
        <span>Kritik</span>
      </span>
    );
  }
  if (severity === 'warning') {
    return (
      <span className="inline-flex items-center gap-1 text-xs font-medium text-amber-700 dark:text-amber-400 whitespace-nowrap">
        <AlertTriangle className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
        <span>Uyarı</span>
      </span>
    );
  }
  return (
    <span className="inline-flex items-center gap-1 text-xs font-medium text-sky-700 dark:text-sky-400 whitespace-nowrap">
      <Info className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
      <span>Bilgi</span>
    </span>
  );
}

export function FaultListView({
  brands,
  selectedBrand,
  selectedModelId,
  selectedKw,
  onSelectBrand,
  onSelectModel,
  onChangeKw,
  onClearBrand,
  faults,
  selectedFaultId,
  onSelectFault,
  searchQuery,
  onChangeSearch,
  category,
  onChangeCategory,
  severity,
  onChangeSeverity,
  onlyFavorites,
  onToggleOnlyFavorites,
  favoriteIds,
  onToggleFavorite,
  onJumpToParameters,
  onOpenModelsCatalog,
}: FaultListViewProps) {
  const brandMap = new Map(brands.map((b) => [b.id, b]));
  const favoriteSet = new Set(favoriteIds);

  const selectedModel = selectedBrand?.models.find(
    (m) => m.id === selectedModelId
  );

  const availableKwOptions = selectedModel
    ? selectedModel.kwOptions
    : selectedBrand
    ? getBrandKwOptions(selectedBrand)
    : getAllKwOptions(brands);

  const hasActiveFilters =
    searchQuery.trim() !== '' ||
    category !== 'all' ||
    severity !== 'all' ||
    selectedKw !== 'all' ||
    onlyFavorites;

  return (
    <div className="space-y-5">
      {/* Contextual Brand Header */}
      <div className="flex flex-col sm:flex-row sm:items-end sm:justify-between gap-3 pb-4 border-b border-slate-200 dark:border-slate-800">
        <div>
          <div className="flex items-center gap-2 text-xs text-slate-500 dark:text-slate-400 mb-1">
            <span>Arıza Kodları ve Çözümleri</span>
            {selectedBrand && (
              <>
                <span aria-hidden="true">/</span>
                <button
                  type="button"
                  onClick={onClearBrand}
                  className="hover:text-orange-700 dark:hover:text-orange-400 underline underline-offset-2 cursor-pointer"
                >
                  Tüm Markalar
                </button>
              </>
            )}
          </div>
          <h1 className="font-display text-2xl font-bold tracking-tight text-slate-900 dark:text-white text-balance">
            {selectedBrand
              ? selectedModel
                ? `${selectedBrand.name} ${selectedModel.name}${selectedKw !== 'all' ? ` · ${selectedKw}` : ''}`
                : `${selectedBrand.name}${selectedKw !== 'all' ? ` · ${selectedKw}` : ''} Arıza Kodları`
              : `Kombi Arıza Kodları${selectedKw !== 'all' ? ` · ${selectedKw}` : ''}`}
          </h1>
          <p className="text-sm text-slate-600 dark:text-slate-400 mt-1">
            {selectedBrand
              ? `${selectedBrand.country} · ${selectedBrand.models.length} model · ${selectedBrand.summary}`
              : 'Marka, model ve kW seçimiyle 15 kombi markası için hızlı arıza teşhisi ve çözüm sırası.'}
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2 shrink-0">
          <button
            type="button"
            onClick={onOpenModelsCatalog}
            className="inline-flex items-center gap-1.5 px-3 py-2 text-xs font-semibold text-slate-700 dark:text-slate-200 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 hover:border-slate-400 dark:hover:border-slate-500 rounded-md whitespace-nowrap transition-colors cursor-pointer"
          >
            <Layers className="w-3.5 h-3.5" aria-hidden="true" />
            <span>Modeller &amp; kW</span>
          </button>

          {selectedBrand && (
            <button
              type="button"
              onClick={onJumpToParameters}
              className="inline-flex items-center gap-1.5 px-3 py-2 text-xs font-semibold text-slate-800 dark:text-slate-100 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 hover:border-orange-600 dark:hover:border-orange-500 rounded-md whitespace-nowrap transition-colors cursor-pointer"
            >
              <SlidersHorizontal className="w-3.5 h-3.5" aria-hidden="true" />
              <span>Parametreler</span>
            </button>
          )}
        </div>
      </div>

      {/* Independent Marka / Model / kW Selector Strip */}
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-md p-3">
        <div>
          <label
            htmlFor="fault-brand-select"
            className="block text-[11px] font-medium text-slate-500 dark:text-slate-400 mb-1"
          >
            Marka
          </label>
          <select
            id="fault-brand-select"
            value={selectedBrand?.id ?? 'all'}
            onChange={(e) => onSelectBrand(e.target.value)}
            className="w-full h-9 px-2.5 text-xs font-medium bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-md text-slate-900 dark:text-slate-100 focus:outline-none focus:border-orange-600"
          >
            <option value="all">Tüm Markalar ({brands.length})</option>
            {brands.map((b) => (
              <option key={b.id} value={b.id}>
                {b.name}
              </option>
            ))}
          </select>
        </div>

        <div>
          <label
            htmlFor="fault-model-select"
            className="block text-[11px] font-medium text-slate-500 dark:text-slate-400 mb-1"
          >
            Model
          </label>
          <select
            id="fault-model-select"
            value={selectedModelId}
            disabled={!selectedBrand}
            onChange={(e) => {
              if (selectedBrand) onSelectModel(selectedBrand.id, e.target.value);
            }}
            className="w-full h-9 px-2.5 text-xs font-medium bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-md text-slate-900 dark:text-slate-100 disabled:opacity-50 focus:outline-none focus:border-orange-600"
          >
            <option value="all">
              {selectedBrand
                ? `Tüm Modeller (${selectedBrand.models.length})`
                : 'Önce marka seçin'}
            </option>
            {selectedBrand?.models.map((m) => (
              <option key={m.id} value={m.id}>
                {m.name}
              </option>
            ))}
          </select>
        </div>

        <div>
          <label
            htmlFor="fault-kw-select"
            className="block text-[11px] font-medium text-slate-500 dark:text-slate-400 mb-1"
          >
            kW Kapasitesi
          </label>
          <select
            id="fault-kw-select"
            value={selectedKw}
            onChange={(e) => onChangeKw(e.target.value)}
            className="w-full h-9 px-2.5 text-xs font-medium font-mono bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-md text-slate-900 dark:text-slate-100 focus:outline-none focus:border-orange-600"
          >
            <option value="all">Tüm kW Değerleri</option>
            {availableKwOptions.map((kw) => (
              <option key={kw} value={kw}>
                {kw}
              </option>
            ))}
          </select>
        </div>
      </div>

      {/* Search & Filter Toolbar */}
      <div className="space-y-3">
        <div className="flex flex-col sm:flex-row gap-2.5">
          <div className="relative flex-1">
            <Search
              className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none"
              aria-hidden="true"
            />
            <input
              type="search"
              value={searchQuery}
              onChange={(e) => onChangeSearch(e.target.value)}
              placeholder="Kod veya belirti ara: F28, E01, 6A, ateşleme, basınç, ntc..."
              aria-label="Arıza kodu veya belirti ara"
              className="w-full h-11 pl-10 pr-9 text-sm bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-md text-slate-900 dark:text-slate-100 placeholder:text-slate-400 focus:outline-none focus:border-orange-600 dark:focus:border-orange-500 transition-colors"
            />
            {searchQuery && (
              <button
                type="button"
                onClick={() => onChangeSearch('')}
                aria-label="Aramayı temizle"
                className="absolute right-2.5 top-1/2 -translate-y-1/2 p-1 text-slate-400 hover:text-slate-700 dark:hover:text-slate-200 cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            )}
          </div>

          <button
            type="button"
            onClick={onToggleOnlyFavorites}
            aria-pressed={onlyFavorites}
            className={`inline-flex items-center justify-center gap-1.5 h-11 px-4 text-xs font-semibold rounded-md border whitespace-nowrap shrink-0 transition-colors cursor-pointer ${
              onlyFavorites
                ? 'bg-orange-700 border-orange-700 text-white dark:bg-orange-600 dark:border-orange-600'
                : 'bg-white dark:bg-slate-900 border-slate-200 dark:border-slate-800 text-slate-700 dark:text-slate-200 hover:border-slate-300 dark:hover:border-slate-700'
            }`}
          >
            <Bookmark
              className={`w-3.5 h-3.5 ${onlyFavorites ? 'fill-current' : ''}`}
              aria-hidden="true"
            />
            <span>Favoriler ({favoriteIds.length})</span>
          </button>
        </div>

        <div className="flex flex-col gap-2">
          {/* Category Filter Bar */}
          <div className="flex flex-wrap items-center gap-1">
            {CATEGORY_OPTIONS.map((opt) => (
              <button
                key={opt}
                type="button"
                onClick={() => onChangeCategory(opt)}
                className={`px-2.5 py-1.5 text-xs font-medium rounded-md whitespace-nowrap shrink-0 transition-colors cursor-pointer ${
                  category === opt
                    ? 'bg-slate-200 dark:bg-slate-700 text-slate-900 dark:text-white'
                    : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white hover:bg-slate-100 dark:hover:bg-slate-800'
                }`}
              >
                {FAULT_CATEGORY_LABELS[opt]}
              </button>
            ))}
          </div>

          {/* Severity Segmented Control */}
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div className="flex items-center gap-1 bg-slate-100 dark:bg-slate-800/80 p-0.5 rounded-md shrink-0">
              {SEVERITY_OPTIONS.map((opt) => (
                <button
                  key={opt}
                  type="button"
                  onClick={() => onChangeSeverity(opt)}
                  className={`px-2.5 py-1 text-xs font-medium rounded whitespace-nowrap shrink-0 transition-colors cursor-pointer ${
                    severity === opt
                      ? 'bg-white dark:bg-slate-900 text-slate-900 dark:text-white shadow-xs'
                      : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white'
                  }`}
                >
                  {opt === 'critical' ? 'Kritik' : SEVERITY_LABELS[opt]}
                </button>
              ))}
            </div>
          </div>
        </div>
      </div>

      {/* Results Count Row */}
      <div className="flex items-center justify-between text-xs text-slate-500 dark:text-slate-400">
        <span className="tabular-nums">
          {faults.length} arıza kodu listeleniyor
        </span>
        {hasActiveFilters && (
          <button
            type="button"
            onClick={() => {
              onChangeSearch('');
              onChangeCategory('all');
              onChangeSeverity('all');
              onChangeKw('all');
              if (onlyFavorites) onToggleOnlyFavorites();
            }}
            className="text-orange-700 dark:text-orange-400 font-medium hover:underline cursor-pointer"
          >
            Filtreleri temizle
          </button>
        )}
      </div>

      {/* Fault Table / Empty State */}
      {faults.length === 0 ? (
        <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-md p-10 text-center">
          <p className="font-display text-base font-semibold text-slate-900 dark:text-white">
            Eşleşen arıza kodu bulunamadı
          </p>
          <p className="text-sm text-slate-600 dark:text-slate-400 mt-1 max-w-md mx-auto">
            {onlyFavorites
              ? 'Henüz favori arıza kodu eklemediniz. Herhangi bir kodu yıldızlayarak hızlı erişime alabilirsiniz.'
              : 'Arama ifadesini kısaltın (ör. F28, E01, alev, ntc) veya marka, model ve kW filtrelerini sıfırlayın.'}
          </p>
          {hasActiveFilters && (
            <button
              type="button"
              onClick={() => {
                onChangeSearch('');
                onChangeCategory('all');
                onChangeSeverity('all');
                onChangeKw('all');
                if (onlyFavorites) onToggleOnlyFavorites();
              }}
              className="mt-4 px-4 py-2 text-xs font-semibold text-white bg-orange-700 hover:bg-orange-800 rounded-md transition-colors cursor-pointer"
            >
              Tüm Kodları Göster
            </button>
          )}
        </div>
      ) : (
        <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-md overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse">
              <thead>
                <tr className="border-b border-slate-200 dark:border-slate-800 bg-slate-50/80 dark:bg-slate-800/40 text-xs font-medium text-slate-500 dark:text-slate-400">
                  <th className="py-2.5 pl-4 pr-3 whitespace-nowrap">Kod</th>
                  <th className="py-2.5 px-3 whitespace-nowrap hidden sm:table-cell">Marka</th>
                  <th className="py-2.5 px-3">Arıza Tanımı</th>
                  <th className="py-2.5 px-3 whitespace-nowrap hidden md:table-cell">Durum</th>
                  <th className="py-2.5 px-3 whitespace-nowrap hidden xl:table-cell">Reset</th>
                  <th className="py-2.5 pl-2 pr-3 w-20 text-right whitespace-nowrap">İşlem</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
                {faults.map((fc) => {
                  const brand = brandMap.get(fc.brandId);
                  const isActive = selectedFaultId === fc.id;
                  const isFav = favoriteSet.has(fc.id);
                  return (
                    <tr
                      key={fc.id}
                      onClick={() => onSelectFault(fc)}
                      className={`group cursor-pointer transition-colors ${
                        isActive
                          ? 'bg-orange-50/80 dark:bg-orange-950/30'
                          : 'hover:bg-slate-50 dark:hover:bg-slate-800/50'
                      }`}
                    >
                      <td className="py-3 pl-4 pr-3 whitespace-nowrap align-middle">
                        <span className="inline-block font-mono text-sm font-bold tabular-nums text-slate-900 dark:text-white tracking-tight">
                          {fc.code}
                        </span>
                      </td>
                      <td className="py-3 px-3 whitespace-nowrap hidden sm:table-cell align-middle text-xs font-medium text-slate-600 dark:text-slate-300">
                        {brand?.name ?? fc.brandId}
                      </td>
                      <td className="py-3 px-3 align-middle min-w-[200px]">
                        <button
                          type="button"
                          onClick={(e) => {
                            e.stopPropagation();
                            onSelectFault(fc);
                          }}
                          className="text-left focus-visible:outline-2 focus-visible:outline-orange-600 rounded cursor-pointer"
                        >
                          <div className="text-sm font-medium text-slate-900 dark:text-slate-100 group-hover:text-orange-700 dark:group-hover:text-orange-400 transition-colors">
                            {fc.title}
                          </div>
                          <div className="text-xs text-slate-500 dark:text-slate-400 mt-0.5 line-clamp-1">
                            <span className="sm:hidden font-medium text-slate-600 dark:text-slate-300">
                              {brand?.name} ·{' '}
                            </span>
                            {FAULT_CATEGORY_LABELS[fc.category]}
                            <span aria-hidden="true"> · </span>
                            {fc.summary}
                          </div>
                        </button>
                      </td>
                      <td className="py-3 px-3 whitespace-nowrap hidden md:table-cell align-middle">
                        <SeverityLabel severity={fc.severity} />
                      </td>
                      <td className="py-3 px-3 whitespace-nowrap hidden xl:table-cell align-middle text-xs text-slate-600 dark:text-slate-400">
                        {fc.resetRequired ? 'Gerekli' : 'Otomatik'}
                      </td>
                      <td className="py-3 pl-2 pr-3 text-right whitespace-nowrap align-middle">
                        <div className="inline-flex items-center gap-1">
                          <button
                            type="button"
                            onClick={(e) => {
                              e.stopPropagation();
                              onToggleFavorite(fc.id);
                            }}
                            aria-label={
                              isFav
                                ? `${brand?.name ?? ''} ${fc.code} favorilerden çıkar`
                                : `${brand?.name ?? ''} ${fc.code} favorilere ekle`
                            }
                            aria-pressed={isFav}
                            className={`p-1.5 rounded transition-colors cursor-pointer ${
                              isFav
                                ? 'text-orange-700 dark:text-orange-400'
                                : 'text-slate-400 hover:text-slate-700 dark:hover:text-slate-200'
                            }`}
                          >
                            <Bookmark
                              className={`w-4 h-4 ${isFav ? 'fill-current' : ''}`}
                            />
                          </button>
                          <ChevronRight
                            className="w-4 h-4 text-slate-300 dark:text-slate-600 group-hover:text-orange-600 transition-colors"
                            aria-hidden="true"
                          />
                        </div>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </div>
      )}
    </div>
  );
}
