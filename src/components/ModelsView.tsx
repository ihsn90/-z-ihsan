import { Fragment, useMemo, useState } from 'react';
import {
  AlertCircle,
  AlertTriangle,
  ChevronDown,
  ChevronUp,
  KeyRound,
  Layers,
  Search,
  SlidersHorizontal,
  X,
} from 'lucide-react';
import {
  BoilerBrand,
  BoilerType,
  FaultCode,
  ServiceMenuGuide,
} from '../types/boiler';
import {
  filterModelCatalog,
  getAllKwOptions,
  getBrandKwOptions,
  getModelMenuGuide,
} from '../utils/boilerUtils';

interface ModelsViewProps {
  brands: BoilerBrand[];
  faultCodes: FaultCode[];
  guides: ServiceMenuGuide[];
  selectedBrandId: string | 'all';
  selectedModelId: string | 'all';
  selectedKw: string | 'all';
  onSelectBrand: (brandId: string | 'all') => void;
  onSelectModel: (brandId: string, modelId: string | 'all') => void;
  onSelectKw: (kw: string | 'all') => void;
  onOpenFaults: (brandId: string, modelId: string, kw: string) => void;
  onOpenParameters: (brandId: string, modelId: string, kw: string) => void;
}

const BOILER_TYPES: (BoilerType | 'all')[] = [
  'all',
  'Tam Yoğuşmalı',
  'Hermetik',
  'Yarı Yoğuşmalı',
  'Konvansiyonel',
];

export function ModelsView({
  brands,
  faultCodes,
  guides,
  selectedBrandId,
  selectedModelId,
  selectedKw,
  onSelectBrand,
  onSelectModel,
  onSelectKw,
  onOpenFaults,
  onOpenParameters,
}: ModelsViewProps) {
  const [query, setQuery] = useState('');
  const [boilerType, setBoilerType] = useState<BoilerType | 'all'>('all');
  const [expandedRowKey, setExpandedRowKey] = useState<string | null>(null);

  const guideMap = useMemo(
    () => new Map(guides.map((g) => [g.brandId, g])),
    [guides]
  );

  const activeBrand = useMemo(
    () =>
      selectedBrandId === 'all'
        ? null
        : brands.find((b) => b.id === selectedBrandId) ?? null,
    [brands, selectedBrandId]
  );

  const activeGuide = activeBrand ? guideMap.get(activeBrand.id) : undefined;
  const activeModelGuide = useMemo(
    () => getModelMenuGuide(activeGuide, selectedModelId),
    [activeGuide, selectedModelId]
  );

  const kwOptions = useMemo(
    () =>
      activeBrand ? getBrandKwOptions(activeBrand) : getAllKwOptions(brands),
    [activeBrand, brands]
  );

  const rows = useMemo(
    () =>
      filterModelCatalog(brands, faultCodes, {
        brandId: selectedBrandId,
        modelId: selectedModelId,
        type: boilerType,
        kw: selectedKw,
        query,
      }),
    [brands, faultCodes, selectedBrandId, selectedModelId, boilerType, selectedKw, query]
  );

  const summary = useMemo(() => {
    const brandSet = new Set<string>();
    const modelSet = new Set<string>();
    for (const r of rows) {
      brandSet.add(r.brand.id);
      modelSet.add(`${r.brand.id}:${r.model.id}`);
    }
    return {
      brandCount: brandSet.size,
      modelCount: modelSet.size,
      variantCount: rows.length,
    };
  }, [rows]);

  const hasFilters =
    selectedBrandId !== 'all' ||
    selectedModelId !== 'all' ||
    boilerType !== 'all' ||
    selectedKw !== 'all' ||
    query.trim() !== '';

  const resetAllFilters = () => {
    onSelectBrand('all');
    onSelectKw('all');
    setBoilerType('all');
    setQuery('');
    setExpandedRowKey(null);
  };

  return (
    <div className="space-y-5">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-end sm:justify-between gap-3 pb-4 border-b border-slate-200 dark:border-slate-800">
        <div>
          <div className="flex items-center gap-2 text-xs text-slate-500 dark:text-slate-400 mb-1">
            <span>Marka, Model ve Kapasite Ayrımı</span>
          </div>
          <h1 className="font-display text-2xl font-bold tracking-tight text-slate-900 dark:text-white text-balance">
            Kombi Modelleri ve kW Kataloğu
          </h1>
          <p className="text-sm text-slate-600 dark:text-slate-400 mt-1">
            Her marka, model ve bireysel kW kapasitesini ayrı ayrı süzün; ilgili arıza kodlarına veya servis parametrelerine tek tıkla geçin.
          </p>
        </div>

        <div className="flex items-center gap-4 text-xs text-slate-600 dark:text-slate-300 tabular-nums shrink-0">
          <div>
            <div className="text-slate-400 dark:text-slate-500">Marka</div>
            <div className="font-mono text-base font-bold text-slate-900 dark:text-white">
              {summary.brandCount}
            </div>
          </div>
          <div className="h-7 w-px bg-slate-200 dark:bg-slate-800" aria-hidden="true" />
          <div>
            <div className="text-slate-400 dark:text-slate-500">Model</div>
            <div className="font-mono text-base font-bold text-slate-900 dark:text-white">
              {summary.modelCount}
            </div>
          </div>
          <div className="h-7 w-px bg-slate-200 dark:bg-slate-800" aria-hidden="true" />
          <div>
            <div className="text-slate-400 dark:text-slate-500">kW Seçeneği</div>
            <div className="font-mono text-base font-bold text-orange-700 dark:text-orange-400">
              {summary.variantCount}
            </div>
          </div>
        </div>
      </div>

      {/* Independent Filters: Search + Marka + Model + Cihaz Tipi + kW */}
      <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-md p-3.5 space-y-3">
        <div className="relative">
          <Search
            className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none"
            aria-hidden="true"
          />
          <input
            type="search"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Marka, model, kW veya tip ara: Proteus, 35 kW, Nitromix, Tam Yoğuşmalı..."
            aria-label="Model ve kW ara"
            className="w-full h-10 pl-9 pr-9 text-sm bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-md text-slate-900 dark:text-slate-100 placeholder:text-slate-400 focus:outline-none focus:border-orange-600 dark:focus:border-orange-500"
          />
          {query && (
            <button
              type="button"
              onClick={() => setQuery('')}
              aria-label="Aramayı temizle"
              className="absolute right-2.5 top-1/2 -translate-y-1/2 p-1 text-slate-400 hover:text-slate-700 dark:hover:text-slate-200 cursor-pointer"
            >
              <X className="w-4 h-4" />
            </button>
          )}
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-2.5">
          <div>
            <label
              htmlFor="catalog-brand-select"
              className="block text-[11px] font-medium text-slate-500 dark:text-slate-400 mb-1"
            >
              Marka
            </label>
            <select
              id="catalog-brand-select"
              value={selectedBrandId}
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
              htmlFor="catalog-model-select"
              className="block text-[11px] font-medium text-slate-500 dark:text-slate-400 mb-1"
            >
              Model
            </label>
            <select
              id="catalog-model-select"
              value={selectedModelId}
              disabled={!activeBrand}
              onChange={(e) => {
                if (activeBrand) onSelectModel(activeBrand.id, e.target.value);
              }}
              className="w-full h-9 px-2.5 text-xs font-medium bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-md text-slate-900 dark:text-slate-100 disabled:opacity-50 focus:outline-none focus:border-orange-600"
            >
              <option value="all">
                {activeBrand
                  ? `Tüm Modeller (${activeBrand.models.length})`
                  : 'Önce marka seçin'}
              </option>
              {activeBrand?.models.map((m) => (
                <option key={m.id} value={m.id}>
                  {m.name}
                </option>
              ))}
            </select>
          </div>

          <div>
            <label
              htmlFor="catalog-type-select"
              className="block text-[11px] font-medium text-slate-500 dark:text-slate-400 mb-1"
            >
              Cihaz Tipi
            </label>
            <select
              id="catalog-type-select"
              value={boilerType}
              onChange={(e) => setBoilerType(e.target.value as BoilerType | 'all')}
              className="w-full h-9 px-2.5 text-xs font-medium bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-md text-slate-900 dark:text-slate-100 focus:outline-none focus:border-orange-600"
            >
              {BOILER_TYPES.map((t) => (
                <option key={t} value={t}>
                  {t === 'all' ? 'Tüm Cihaz Tipleri' : t}
                </option>
              ))}
            </select>
          </div>

          <div>
            <label
              htmlFor="catalog-kw-select"
              className="block text-[11px] font-medium text-slate-500 dark:text-slate-400 mb-1"
            >
              kW Kapasitesi
            </label>
            <select
              id="catalog-kw-select"
              value={selectedKw}
              onChange={(e) => onSelectKw(e.target.value)}
              className="w-full h-9 px-2.5 text-xs font-medium font-mono bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-md text-slate-900 dark:text-slate-100 focus:outline-none focus:border-orange-600"
            >
              <option value="all">Tüm kW Değerleri</option>
              {kwOptions.map((kw) => (
                <option key={kw} value={kw}>
                  {kw}
                </option>
              ))}
            </select>
          </div>
        </div>
      </div>

      {/* Active Brand / Model Parameter Entry Guide Banner */}
      {activeBrand && activeGuide && (
        <section className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-md p-4">
          <div className="flex flex-col md:flex-row md:items-start justify-between gap-4">
            <div className="flex-1 min-w-0">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <h2 className="font-display text-sm font-semibold text-slate-900 dark:text-white flex items-center gap-2">
                  <KeyRound className="w-4 h-4 text-orange-700 dark:text-orange-400 shrink-0" aria-hidden="true" />
                  <span>
                    {activeModelGuide
                      ? `${activeBrand.name} — ${activeModelGuide.label} Parametre Menüsü Girişi`
                      : `${activeGuide.title} — Giriş Açıklaması`}
                  </span>
                </h2>
                {activeModelGuide && (
                  <button
                    type="button"
                    onClick={() => onSelectModel(activeBrand.id, 'all')}
                    className="text-xs font-medium text-orange-700 dark:text-orange-400 hover:underline cursor-pointer"
                  >
                    Tüm modelleri göster
                  </button>
                )}
              </div>

              {activeModelGuide && (
                <div className="mt-1.5 text-xs text-slate-600 dark:text-slate-300">
                  <span className="text-slate-500 dark:text-slate-400">Tuşlar: </span>
                  <span className="font-mono font-semibold text-orange-700 dark:text-orange-400">
                    {activeModelGuide.keyCombo}
                  </span>
                </div>
              )}

              <ol className="mt-2 space-y-1 text-xs text-slate-700 dark:text-slate-300 leading-relaxed list-decimal pl-5">
                {(activeModelGuide?.entrySteps ?? activeGuide.entrySteps).map((step, i) => (
                  <li key={i}>{step}</li>
                ))}
              </ol>

              {activeModelGuide?.note && (
                <p className="mt-2 text-xs text-slate-500 dark:text-slate-400">
                  <span className="font-semibold text-slate-700 dark:text-slate-300">Not: </span>
                  {activeModelGuide.note}
                </p>
              )}
            </div>

            <div className="md:w-56 shrink-0 space-y-1.5 md:border-l border-slate-200 dark:border-slate-800 md:pl-4 text-xs">
              {(activeModelGuide?.accessCode ?? activeGuide.accessCode) && (
                <div>
                  <div className="text-slate-500 dark:text-slate-400">Erişim / Şifre</div>
                  <div className="font-mono font-semibold text-slate-900 dark:text-white mt-0.5">
                    {activeModelGuide?.accessCode ?? activeGuide.accessCode}
                  </div>
                </div>
              )}
              <div>
                <div className="text-slate-500 dark:text-slate-400">Çıkış</div>
                <div className="text-slate-800 dark:text-slate-200 mt-0.5">
                  {activeModelGuide?.exitSteps ?? activeGuide.exitSteps}
                </div>
              </div>
            </div>
          </div>

          <div className="mt-3 pt-2.5 border-t border-slate-100 dark:border-slate-800 flex items-start gap-2 text-xs text-amber-800 dark:text-amber-300">
            <AlertTriangle className="w-3.5 h-3.5 shrink-0 mt-0.5" aria-hidden="true" />
            <span>{activeGuide.caution}</span>
          </div>
        </section>
      )}

      {/* Count & Clear Row */}
      <div className="flex items-center justify-between text-xs text-slate-500 dark:text-slate-400">
        <span className="inline-flex items-center gap-1.5 tabular-nums">
          <Layers className="w-3.5 h-3.5" aria-hidden="true" />
          <span>{rows.length} ayrı model / kW kaydı listeleniyor</span>
        </span>
        {hasFilters && (
          <button
            type="button"
            onClick={resetAllFilters}
            className="text-orange-700 dark:text-orange-400 font-medium hover:underline cursor-pointer"
          >
            Filtreleri temizle
          </button>
        )}
      </div>

      {/* Separated Model & kW Table */}
      {rows.length === 0 ? (
        <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-md p-10 text-center">
          <p className="font-display text-base font-semibold text-slate-900 dark:text-white">
            Eşleşen model veya kW kaydı bulunamadı
          </p>
          <p className="text-sm text-slate-600 dark:text-slate-400 mt-1 max-w-md mx-auto">
            Seçili marka, cihaz tipi veya kW kapasitesini değiştirerek tüm modelleri görüntüleyebilirsiniz.
          </p>
          {hasFilters && (
            <button
              type="button"
              onClick={resetAllFilters}
              className="mt-4 px-4 py-2 text-xs font-semibold text-white bg-orange-700 hover:bg-orange-800 rounded-md transition-colors cursor-pointer"
            >
              Tüm Modelleri Göster
            </button>
          )}
        </div>
      ) : (
        <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-md overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse">
              <thead>
                <tr className="border-b border-slate-200 dark:border-slate-800 bg-slate-50/80 dark:bg-slate-800/40 text-xs font-medium text-slate-500 dark:text-slate-400">
                  <th className="py-2.5 pl-4 pr-3 whitespace-nowrap">Marka</th>
                  <th className="py-2.5 px-3 whitespace-nowrap">Model</th>
                  <th className="py-2.5 px-3 whitespace-nowrap hidden md:table-cell">Cihaz Tipi</th>
                  <th className="py-2.5 px-3 whitespace-nowrap">kW Kapasitesi</th>
                  <th className="py-2.5 px-3 hidden lg:table-cell">Parametre Girişi</th>
                  <th className="py-2.5 px-3 whitespace-nowrap hidden sm:table-cell">Arıza Kodu</th>
                  <th className="py-2.5 pl-3 pr-4 text-right whitespace-nowrap">İşlem</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
                {rows.map((row) => {
                  const brandGuide = guideMap.get(row.brand.id);
                  const modelGuide = getModelMenuGuide(brandGuide, row.model.id);
                  const isExpanded = expandedRowKey === row.key;

                  return (
                    <Fragment key={row.key}>
                      <tr className="hover:bg-slate-50/80 dark:hover:bg-slate-800/40 transition-colors">
                        <td className="py-2.5 pl-4 pr-3 whitespace-nowrap align-middle">
                          <div className="text-xs font-semibold text-slate-900 dark:text-white">
                            {row.brand.name}
                          </div>
                          <div className="text-[11px] text-slate-400 dark:text-slate-500 hidden lg:block">
                            {row.brand.country}
                          </div>
                        </td>
                        <td className="py-2.5 px-3 align-middle min-w-[140px]">
                          <div className="text-sm font-medium text-slate-900 dark:text-slate-100">
                            {row.model.name}
                          </div>
                          <div className="text-[11px] text-slate-500 dark:text-slate-400 md:hidden">
                            {row.model.type}
                          </div>
                          {modelGuide && (
                            <div className="font-mono text-[10px] text-orange-700 dark:text-orange-400 lg:hidden mt-0.5 leading-snug">
                              {modelGuide.keyCombo}
                            </div>
                          )}
                        </td>
                        <td className="py-2.5 px-3 whitespace-nowrap hidden md:table-cell align-middle text-xs text-slate-600 dark:text-slate-300">
                          {row.model.type}
                        </td>
                        <td className="py-2.5 px-3 whitespace-nowrap align-middle">
                          <span className="font-mono text-sm font-bold tabular-nums text-orange-700 dark:text-orange-400">
                            {row.kw}
                          </span>
                        </td>
                        <td className="py-2.5 px-3 hidden lg:table-cell align-middle max-w-[230px]">
                          {modelGuide ? (
                            <div className="text-xs leading-snug">
                              <div className="font-mono text-[11px] font-medium text-slate-800 dark:text-slate-200">
                                {modelGuide.keyCombo}
                              </div>
                              {modelGuide.accessCode && (
                                <div className="text-[11px] text-slate-500 dark:text-slate-400 mt-0.5">
                                  Şifre: <span className="font-mono">{modelGuide.accessCode}</span>
                                </div>
                              )}
                            </div>
                          ) : (
                            <span className="text-xs text-slate-400">—</span>
                          )}
                        </td>
                        <td className="py-2.5 px-3 whitespace-nowrap hidden sm:table-cell align-middle font-mono text-xs tabular-nums text-slate-600 dark:text-slate-400">
                          {row.faultCount}
                        </td>
                        <td className="py-2.5 pl-3 pr-4 text-right whitespace-nowrap align-middle">
                          <div className="inline-flex items-center gap-1.5">
                            {brandGuide && (
                              <button
                                type="button"
                                onClick={() =>
                                  setExpandedRowKey(isExpanded ? null : row.key)
                                }
                                aria-expanded={isExpanded}
                                aria-label={`${row.brand.name} ${row.model.name} parametre giriş adımlarını ${isExpanded ? 'gizle' : 'göster'}`}
                                className={`inline-flex items-center gap-1 px-2 py-1.5 text-xs font-medium rounded transition-colors cursor-pointer ${
                                  isExpanded
                                    ? 'bg-orange-700 text-white dark:bg-orange-600'
                                    : 'text-slate-700 dark:text-slate-200 bg-slate-100 dark:bg-slate-800 hover:bg-slate-200 dark:hover:bg-slate-700'
                                }`}
                              >
                                <KeyRound className="w-3.5 h-3.5" aria-hidden="true" />
                                <span className="hidden xl:inline">Giriş</span>
                                {isExpanded ? (
                                  <ChevronUp className="w-3 h-3" aria-hidden="true" />
                                ) : (
                                  <ChevronDown className="w-3 h-3" aria-hidden="true" />
                                )}
                              </button>
                            )}
                            <button
                              type="button"
                              onClick={() => onOpenFaults(row.brand.id, row.model.id, row.kw)}
                              className="inline-flex items-center gap-1 px-2.5 py-1.5 text-xs font-medium text-slate-800 dark:text-slate-100 bg-slate-100 dark:bg-slate-800 hover:bg-orange-700 hover:text-white dark:hover:bg-orange-600 rounded transition-colors cursor-pointer"
                            >
                              <AlertCircle className="w-3.5 h-3.5" aria-hidden="true" />
                              <span>Arıza</span>
                            </button>
                            <button
                              type="button"
                              onClick={() => onOpenParameters(row.brand.id, row.model.id, row.kw)}
                              className="inline-flex items-center gap-1 px-2.5 py-1.5 text-xs font-medium text-slate-800 dark:text-slate-100 bg-slate-100 dark:bg-slate-800 hover:bg-slate-900 hover:text-white dark:hover:bg-slate-600 rounded transition-colors cursor-pointer"
                            >
                              <SlidersHorizontal className="w-3.5 h-3.5" aria-hidden="true" />
                              <span className="hidden sm:inline">Parametre</span>
                            </button>
                          </div>
                        </td>
                      </tr>
                      {isExpanded && brandGuide && (
                        <tr className="bg-slate-50/90 dark:bg-slate-800/50">
                          <td colSpan={7} className="px-4 py-3">
                            <div className="flex flex-col md:flex-row md:items-start justify-between gap-3 text-xs">
                              <div className="flex-1 min-w-0">
                                <div className="font-semibold text-slate-900 dark:text-white flex items-center gap-1.5">
                                  <KeyRound className="w-3.5 h-3.5 text-orange-700 dark:text-orange-400 shrink-0" aria-hidden="true" />
                                  <span>
                                    {row.brand.name} {row.model.name} — Parametre Menüsü Nasıl Girilir?
                                  </span>
                                </div>
                                {modelGuide && (
                                  <div className="mt-1 text-slate-600 dark:text-slate-300">
                                    <span>Tuşlar: </span>
                                    <span className="font-mono font-semibold text-orange-700 dark:text-orange-400">
                                      {modelGuide.keyCombo}
                                    </span>
                                  </div>
                                )}
                                <ol className="mt-2 space-y-1 text-slate-700 dark:text-slate-300 leading-relaxed list-decimal pl-5">
                                  {(modelGuide?.entrySteps ?? brandGuide.entrySteps).map(
                                    (step, idx) => (
                                      <li key={idx}>{step}</li>
                                    )
                                  )}
                                </ol>
                                {modelGuide?.note && (
                                  <p className="mt-2 text-slate-500 dark:text-slate-400">
                                    <span className="font-semibold text-slate-700 dark:text-slate-300">Not: </span>
                                    {modelGuide.note}
                                  </p>
                                )}
                              </div>
                              <div className="md:w-56 shrink-0 space-y-1.5 md:border-l border-slate-200 dark:border-slate-700 md:pl-3.5">
                                {(modelGuide?.accessCode ?? brandGuide.accessCode) && (
                                  <div>
                                    <div className="text-slate-500 dark:text-slate-400">Erişim / Şifre</div>
                                    <div className="font-mono font-semibold text-slate-900 dark:text-white mt-0.5">
                                      {modelGuide?.accessCode ?? brandGuide.accessCode}
                                    </div>
                                  </div>
                                )}
                                <div>
                                  <div className="text-slate-500 dark:text-slate-400">Çıkış</div>
                                  <div className="text-slate-800 dark:text-slate-200 mt-0.5">
                                    {modelGuide?.exitSteps ?? brandGuide.exitSteps}
                                  </div>
                                </div>
                              </div>
                            </div>
                          </td>
                        </tr>
                      )}
                    </Fragment>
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
