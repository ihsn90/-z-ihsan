import { useMemo, useState } from 'react';
import {
  AlertTriangle,
  Check,
  Copy,
  Edit3,
  KeyRound,
  Save,
  Search,
  X,
} from 'lucide-react';
import {
  BoilerBrand,
  BoilerParameter,
  CustomParamOverride,
  ParameterCategory,
  ServiceMenuGuide,
} from '../types/boiler';
import { PARAMETER_CATEGORY_LABELS } from '../data/brands';
import {
  filterParameters,
  formatParameterSummary,
  getBrandKwOptions,
  getModelMenuGuide,
} from '../utils/boilerUtils';

interface ParameterViewProps {
  brands: BoilerBrand[];
  activeBrand: BoilerBrand;
  onChangeBrand: (brandId: string) => void;
  selectedModelId: string | 'all';
  onSelectModel: (brandId: string, modelId: string | 'all') => void;
  selectedKw: string | 'all';
  onChangeKw: (kw: string | 'all') => void;
  parameters: BoilerParameter[];
  guides: ServiceMenuGuide[];
  overrides: Record<string, CustomParamOverride>;
  onSaveOverride: (paramId: string, appliedValue: string, note: string) => void;
  onClearOverride: (paramId: string) => void;
}

const PARAM_CATEGORIES: (ParameterCategory | 'all')[] = [
  'all',
  'heating',
  'pump',
  'dhw',
  'curve',
  'system',
];

export function ParameterView({
  brands,
  activeBrand,
  onChangeBrand,
  selectedModelId,
  onSelectModel,
  selectedKw,
  onChangeKw,
  parameters,
  guides,
  overrides,
  onSaveOverride,
  onClearOverride,
}: ParameterViewProps) {
  const [query, setQuery] = useState('');
  const [category, setCategory] = useState<ParameterCategory | 'all'>('all');
  const [editingId, setEditingId] = useState<string | null>(null);
  const [draftValue, setDraftValue] = useState('');
  const [draftNote, setDraftNote] = useState('');
  const [copied, setCopied] = useState(false);

  const guide = guides.find((g) => g.brandId === activeBrand.id);
  const activeModelGuide = useMemo(
    () => getModelMenuGuide(guide, selectedModelId),
    [guide, selectedModelId]
  );
  const selectedModel = activeBrand.models.find((m) => m.id === selectedModelId);
  const kwOptions = selectedModel
    ? selectedModel.kwOptions
    : getBrandKwOptions(activeBrand);

  const filteredParams = useMemo(
    () =>
      filterParameters(parameters, {
        brandId: activeBrand.id,
        modelId: selectedModelId,
        category,
        query,
      }),
    [parameters, activeBrand.id, selectedModelId, category, query]
  );

  const startEdit = (param: BoilerParameter) => {
    const existing = overrides[param.id];
    setEditingId(param.id);
    setDraftValue(existing?.appliedValue ?? '');
    setDraftNote(existing?.note ?? '');
  };

  const commitEdit = (paramId: string) => {
    if (!draftValue.trim() && !draftNote.trim()) {
      onClearOverride(paramId);
    } else {
      onSaveOverride(paramId, draftValue.trim(), draftNote.trim());
    }
    setEditingId(null);
  };

  const handleCopySummary = async () => {
    const copyGuide = activeModelGuide
      ? {
          label: activeModelGuide.label,
          keyCombo: activeModelGuide.keyCombo,
          accessCode: activeModelGuide.accessCode ?? guide?.accessCode,
          entrySteps: activeModelGuide.entrySteps,
          exitSteps: activeModelGuide.exitSteps ?? guide?.exitSteps ?? '',
        }
      : guide
        ? {
            label: guide.title,
            accessCode: guide.accessCode,
            entrySteps: guide.entrySteps,
            exitSteps: guide.exitSteps,
          }
        : undefined;

    const text = formatParameterSummary(
      activeBrand.name,
      filteredParams,
      overrides,
      selectedKw,
      copyGuide
    );
    try {
      await navigator.clipboard.writeText(text);
      setCopied(true);
      setTimeout(() => setCopied(false), 1800);
    } catch {
      setCopied(false);
    }
  };

  const displayedSteps = activeModelGuide?.entrySteps ?? guide?.entrySteps ?? [];
  const displayedAccessCode = activeModelGuide?.accessCode ?? guide?.accessCode;
  const displayedExitSteps = activeModelGuide?.exitSteps ?? guide?.exitSteps ?? '';

  return (
    <div className="space-y-5">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 pb-4 border-b border-slate-200 dark:border-slate-800">
        <div>
          <div className="text-xs text-slate-500 dark:text-slate-400 mb-1">
            Servis Menüsü ve Parametre Ayarları
          </div>
          <h1 className="font-display text-2xl font-bold tracking-tight text-slate-900 dark:text-white text-balance">
            {activeBrand.name} Parametre Ayarları
          </h1>
          <p className="text-sm text-slate-600 dark:text-slate-400 mt-1">
            Servis menüsü giriş adımları, fabrika değerleri ve sahada uyguladığınız kendi kayıtlarınız.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <label className="sr-only" htmlFor="param-brand-select">
            Marka seç
          </label>
          <select
            id="param-brand-select"
            value={activeBrand.id}
            onChange={(e) => onChangeBrand(e.target.value)}
            className="h-9 px-3 text-xs font-medium bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 rounded-md text-slate-900 dark:text-slate-100 focus:outline-none focus:border-orange-600"
          >
            {brands.map((b) => (
              <option key={b.id} value={b.id}>
                {b.name}
              </option>
            ))}
          </select>

          <label className="sr-only" htmlFor="param-model-select">
            Model seç
          </label>
          <select
            id="param-model-select"
            value={selectedModelId}
            onChange={(e) => onSelectModel(activeBrand.id, e.target.value)}
            className="h-9 px-3 text-xs font-medium bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 rounded-md text-slate-900 dark:text-slate-100 focus:outline-none focus:border-orange-600"
          >
            <option value="all">Tüm Modeller</option>
            {activeBrand.models.map((m) => (
              <option key={m.id} value={m.id}>
                {m.name}
              </option>
            ))}
          </select>

          <label className="sr-only" htmlFor="param-kw-select">
            kW seç
          </label>
          <select
            id="param-kw-select"
            value={selectedKw}
            onChange={(e) => onChangeKw(e.target.value)}
            className="h-9 px-3 text-xs font-medium font-mono bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 rounded-md text-slate-900 dark:text-slate-100 focus:outline-none focus:border-orange-600"
          >
            <option value="all">Tüm kW</option>
            {kwOptions.map((kw) => (
              <option key={kw} value={kw}>
                {kw}
              </option>
            ))}
          </select>

          <button
            type="button"
            onClick={handleCopySummary}
            className="inline-flex items-center gap-1.5 h-9 px-3 text-xs font-semibold bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 hover:border-orange-600 rounded-md text-slate-800 dark:text-slate-100 transition-colors cursor-pointer whitespace-nowrap"
          >
            {copied ? (
              <>
                <Check className="w-3.5 h-3.5 text-emerald-600" aria-hidden="true" />
                <span>Kopyalandı</span>
              </>
            ) : (
              <>
                <Copy className="w-3.5 h-3.5" aria-hidden="true" />
                <span>Listeyi Kopyala</span>
              </>
            )}
          </button>
        </div>
      </div>

      {/* Service Menu Entry Guide */}
      {guide && (
        <section className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-md p-4 lg:p-5">
          <div className="flex flex-col md:flex-row md:items-start justify-between gap-4">
            <div className="flex-1 min-w-0">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <h2 className="font-display text-base font-semibold text-slate-900 dark:text-white flex items-center gap-2">
                  <KeyRound className="w-4 h-4 text-orange-700 dark:text-orange-400 shrink-0" aria-hidden="true" />
                  <span>
                    {activeModelGuide
                      ? `${activeBrand.name} — ${activeModelGuide.label} Menü Girişi`
                      : guide.title}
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
                <div className="mt-2 text-xs text-slate-600 dark:text-slate-300">
                  <span className="text-slate-500 dark:text-slate-400">Tuş kombinasyonu: </span>
                  <span className="font-mono font-semibold text-orange-700 dark:text-orange-400">
                    {activeModelGuide.keyCombo}
                  </span>
                </div>
              )}

              <ol className="mt-2.5 space-y-1.5 text-xs text-slate-700 dark:text-slate-300 leading-relaxed list-decimal pl-5">
                {displayedSteps.map((step, i) => (
                  <li key={i}>{step}</li>
                ))}
              </ol>

              {activeModelGuide?.note && (
                <p className="mt-2.5 text-xs text-slate-500 dark:text-slate-400">
                  <span className="font-semibold text-slate-700 dark:text-slate-300">Not: </span>
                  {activeModelGuide.note}
                </p>
              )}
            </div>

            <div className="md:w-64 shrink-0 space-y-2 md:border-l border-slate-200 dark:border-slate-800 md:pl-4 text-xs">
              {displayedAccessCode && (
                <div>
                  <div className="text-slate-500 dark:text-slate-400">Erişim / Şifre</div>
                  <div className="font-mono font-semibold text-slate-900 dark:text-white mt-0.5">
                    {displayedAccessCode}
                  </div>
                </div>
              )}
              <div>
                <div className="text-slate-500 dark:text-slate-400">Çıkış</div>
                <div className="text-slate-800 dark:text-slate-200 mt-0.5">
                  {displayedExitSteps}
                </div>
              </div>
            </div>
          </div>

          {guide.modelGuides && guide.modelGuides.length > 0 && (
            <div className="mt-4 pt-3.5 border-t border-slate-100 dark:border-slate-800">
              <div className="text-xs font-semibold text-slate-800 dark:text-slate-200 mb-2.5">
                {activeBrand.name} Modellerine Göre Parametre Menüsüne Nasıl Girilir?
              </div>
              <div className="grid grid-cols-1 lg:grid-cols-2 gap-3">
                {guide.modelGuides.map((mg) => {
                  const isActive =
                    selectedModelId !== 'all' && mg.modelIds.includes(selectedModelId);
                  return (
                    <div
                      key={mg.label}
                      className={`p-3 rounded-md border transition-colors ${
                        isActive
                          ? 'bg-orange-50/70 dark:bg-orange-950/30 border-orange-400 dark:border-orange-700'
                          : 'bg-slate-50/70 dark:bg-slate-800/40 border-slate-200 dark:border-slate-700'
                      }`}
                    >
                      <div className="flex items-start justify-between gap-2">
                        <div>
                          <div className="text-xs font-bold text-slate-900 dark:text-white">
                            {mg.label}
                          </div>
                          <div className="font-mono text-[11px] font-semibold text-orange-700 dark:text-orange-400 mt-0.5">
                            Tuşlar: {mg.keyCombo}
                          </div>
                        </div>
                        <button
                          type="button"
                          onClick={() =>
                            onSelectModel(activeBrand.id, isActive ? 'all' : mg.modelIds[0])
                          }
                          className={`text-[11px] font-semibold px-2 py-1 rounded shrink-0 cursor-pointer transition-colors ${
                            isActive
                              ? 'bg-orange-700 text-white'
                              : 'bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 text-slate-700 dark:text-slate-200 hover:border-orange-500'
                          }`}
                        >
                          {isActive ? 'Seçili' : 'Seç'}
                        </button>
                      </div>
                      {(mg.accessCode ?? guide.accessCode) && (
                        <div className="text-[11px] text-slate-600 dark:text-slate-300 mt-1">
                          <strong>Şifre / Erişim:</strong>{' '}
                          <span className="font-mono text-slate-900 dark:text-white">
                            {mg.accessCode ?? guide.accessCode}
                          </span>
                        </div>
                      )}
                      <ol className="mt-2 space-y-1 text-[11px] text-slate-700 dark:text-slate-300 leading-relaxed list-decimal pl-4">
                        {mg.entrySteps.map((step, idx) => (
                          <li key={idx}>{step}</li>
                        ))}
                      </ol>
                      <div className="text-[11px] text-slate-500 dark:text-slate-400 mt-1.5">
                        <strong>Çıkış:</strong> {mg.exitSteps ?? guide.exitSteps}
                      </div>
                      {mg.note && (
                        <div className="text-[11px] text-amber-800 dark:text-amber-300 mt-1">
                          <strong>Not:</strong> {mg.note}
                        </div>
                      )}
                    </div>
                  );
                })}
              </div>
            </div>
          )}

          <div className="mt-4 pt-3 border-t border-slate-100 dark:border-slate-800 flex items-start gap-2 text-xs text-amber-800 dark:text-amber-300">
            <AlertTriangle className="w-4 h-4 shrink-0 mt-0.5" aria-hidden="true" />
            <span>{guide.caution}</span>
          </div>
        </section>
      )}

      {/* Search & Category Filter */}
      <div className="flex flex-col md:flex-row md:items-center gap-2.5">
        <div className="relative flex-1">
          <Search
            className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none"
            aria-hidden="true"
          />
          <input
            type="search"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Parametre kodu veya adı ara: d.00, P01, pompa, güç, eğri..."
            aria-label="Parametre ara"
            className="w-full h-10 pl-9 pr-8 text-sm bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-md text-slate-900 dark:text-slate-100 placeholder:text-slate-400 focus:outline-none focus:border-orange-600"
          />
          {query && (
            <button
              type="button"
              onClick={() => setQuery('')}
              aria-label="Parametre aramasını temizle"
              className="absolute right-2.5 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-700 cursor-pointer"
            >
              <X className="w-4 h-4" />
            </button>
          )}
        </div>

        <div className="flex items-center gap-1 overflow-x-auto pb-1 md:pb-0">
          {PARAM_CATEGORIES.map((cat) => (
            <button
              key={cat}
              type="button"
              onClick={() => setCategory(cat)}
              className={`px-2.5 py-1.5 text-xs font-medium rounded-md whitespace-nowrap shrink-0 transition-colors cursor-pointer ${
                category === cat
                  ? 'bg-slate-200 dark:bg-slate-700 text-slate-900 dark:text-white'
                  : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white hover:bg-slate-100 dark:hover:bg-slate-800'
              }`}
            >
              {PARAMETER_CATEGORY_LABELS[cat]}
            </button>
          ))}
        </div>
      </div>

      {/* Parameters Data Table */}
      <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-md overflow-hidden">
        {filteredParams.length === 0 ? (
          <div className="p-8 text-center text-sm text-slate-600 dark:text-slate-400">
            Arama kriterlerine uygun parametre bulunamadı.
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse">
              <thead>
                <tr className="border-b border-slate-200 dark:border-slate-800 bg-slate-50/80 dark:bg-slate-800/40 text-xs font-medium text-slate-500 dark:text-slate-400">
                  <th className="py-2.5 pl-4 pr-3 whitespace-nowrap">Kod</th>
                  <th className="py-2.5 px-3">Parametre ve Açıklama</th>
                  <th className="py-2.5 px-3 whitespace-nowrap">Aralık</th>
                  <th className="py-2.5 px-3 whitespace-nowrap">Fabrika</th>
                  <th className="py-2.5 px-3 whitespace-nowrap">Önerilen Saha</th>
                  <th className="py-2.5 pl-3 pr-4 whitespace-nowrap">Saha Kaydım</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
                {filteredParams.map((param) => {
                  const custom = overrides[param.id];
                  const isEditing = editingId === param.id;

                  return (
                    <tr
                      key={param.id}
                      className="hover:bg-slate-50/80 dark:hover:bg-slate-800/40 align-top"
                    >
                      <td className="py-3 pl-4 pr-3 whitespace-nowrap">
                        <span className="font-mono text-sm font-bold text-slate-900 dark:text-white tabular-nums">
                          {param.code}
                        </span>
                      </td>
                      <td className="py-3 px-3 min-w-[240px]">
                        <div className="text-sm font-medium text-slate-900 dark:text-slate-100">
                          {param.name}
                        </div>
                        <div className="text-xs text-slate-500 dark:text-slate-400 mt-0.5 leading-relaxed">
                          {param.description}
                        </div>
                        <div className="text-[11px] text-slate-400 dark:text-slate-500 mt-1">
                          {PARAMETER_CATEGORY_LABELS[param.category]} · Birim: {param.unit}
                        </div>
                      </td>
                      <td className="py-3 px-3 whitespace-nowrap font-mono text-xs text-slate-700 dark:text-slate-300 tabular-nums">
                        {param.range}
                      </td>
                      <td className="py-3 px-3 whitespace-nowrap font-mono text-xs text-slate-600 dark:text-slate-400 tabular-nums">
                        {param.factoryDefault}
                      </td>
                      <td className="py-3 px-3 whitespace-nowrap font-mono text-xs font-semibold text-orange-700 dark:text-orange-400 tabular-nums">
                        {param.recommendedField}
                      </td>
                      <td className="py-3 pl-3 pr-4 min-w-[180px]">
                        {isEditing ? (
                          <div className="space-y-1.5">
                            <input
                              type="text"
                              value={draftValue}
                              onChange={(e) => setDraftValue(e.target.value)}
                              placeholder="Örn: 70%"
                              aria-label={`${param.code} uygulanan değer`}
                              className="w-full h-8 px-2 text-xs font-mono bg-white dark:bg-slate-800 border border-slate-300 dark:border-slate-600 rounded text-slate-900 dark:text-white focus:outline-none focus:border-orange-600"
                            />
                            <input
                              type="text"
                              value={draftNote}
                              onChange={(e) => setDraftNote(e.target.value)}
                              placeholder="Not (opsiyonel)"
                              aria-label={`${param.code} saha notu`}
                              className="w-full h-8 px-2 text-xs bg-white dark:bg-slate-800 border border-slate-300 dark:border-slate-600 rounded text-slate-900 dark:text-white focus:outline-none focus:border-orange-600"
                            />
                            <div className="flex items-center gap-1.5">
                              <button
                                type="button"
                                onClick={() => commitEdit(param.id)}
                                className="inline-flex items-center gap-1 px-2.5 py-1 text-xs font-semibold text-white bg-orange-700 hover:bg-orange-800 rounded cursor-pointer"
                              >
                                <Save className="w-3 h-3" aria-hidden="true" />
                                <span>Kaydet</span>
                              </button>
                              <button
                                type="button"
                                onClick={() => setEditingId(null)}
                                className="px-2 py-1 text-xs text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white cursor-pointer"
                              >
                                İptal
                              </button>
                            </div>
                          </div>
                        ) : (
                          <div className="flex items-start justify-between gap-2">
                            <div className="text-xs">
                              {custom ? (
                                <>
                                  <div className="font-mono font-semibold text-emerald-700 dark:text-emerald-400 tabular-nums">
                                    {custom.appliedValue || 'Not var'}
                                  </div>
                                  {custom.note && (
                                    <div className="text-slate-500 dark:text-slate-400 mt-0.5">
                                      {custom.note}
                                    </div>
                                  )}
                                </>
                              ) : (
                                <span className="text-slate-400 dark:text-slate-500">
                                  Kayıt yok
                                </span>
                              )}
                            </div>
                            <button
                              type="button"
                              onClick={() => startEdit(param)}
                              aria-label={`${param.code} saha kaydını düzenle`}
                              className="p-1.5 rounded text-slate-400 hover:text-orange-700 dark:hover:text-orange-400 hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors cursor-pointer shrink-0"
                            >
                              <Edit3 className="w-3.5 h-3.5" />
                            </button>
                          </div>
                        )}
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </div>
  );
}
