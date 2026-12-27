import { useMemo, useState } from 'react';
import {
  AlertTriangle,
  CheckCircle2,
  Cpu,
  Download,
  Flame,
  Gauge,
  Info,
  ShieldAlert,
  Wind,
  Wrench,
  Zap,
} from 'lucide-react';
import { DIAGNOSTIC_IMAGES, PCB_TEST_POINTS } from '../data/diagnostics';
import { BOILER_BRANDS, OWNER_BRANDING } from '../data/brands';
import { OWNER_LOGO_URL } from '../data/brandAssets';
import { PCB_PROFILES } from '../data/pcbProfiles';
import {
  evaluateGasValveCheck,
  evaluateIgnitionMeasurement,
  evaluateNumericRange,
  evaluatePressureSwitch,
  getPcbProfileForModel,
  MeasurementVerdict,
} from '../utils/boilerUtils';
import {
  buildMeasurementReportHtml,
  downloadHtmlFile,
  imageUrlToDataUrl,
  MeasurementReportRow,
} from '../utils/reportExport';

interface BoardDiagnosticsSectionProps {
  mode: 'pcb' | 'parts';
}

function VerdictBanner({ verdict }: { verdict: MeasurementVerdict }) {
  const styles =
    verdict.status === 'ok'
      ? 'bg-emerald-50 dark:bg-emerald-950/30 border-emerald-200 dark:border-emerald-900/60 text-emerald-800 dark:text-emerald-300'
      : verdict.status === 'warn'
        ? 'bg-amber-50 dark:bg-amber-950/30 border-amber-200 dark:border-amber-900/60 text-amber-800 dark:text-amber-300'
        : verdict.status === 'fail'
          ? 'bg-red-50 dark:bg-red-950/30 border-red-200 dark:border-red-900/60 text-red-800 dark:text-red-300'
          : 'bg-slate-50 dark:bg-slate-800/60 border-slate-200 dark:border-slate-700 text-slate-600 dark:text-slate-300';

  const Icon =
    verdict.status === 'ok'
      ? CheckCircle2
      : verdict.status === 'warn' || verdict.status === 'fail'
        ? AlertTriangle
        : Info;

  return (
    <div className={`border rounded-md p-3 flex items-start gap-2.5 text-xs ${styles}`}>
      <Icon className="w-4 h-4 shrink-0 mt-0.5" aria-hidden="true" />
      <div>
        <div className="font-semibold">{verdict.title}</div>
        <div className="mt-0.5 opacity-90">{verdict.detail}</div>
      </div>
    </div>
  );
}

export function BoardDiagnosticsSection({ mode }: BoardDiagnosticsSectionProps) {
  // Brand & Model PCB Profile selector
  const [selectedBrandId, setSelectedBrandId] = useState(BOILER_BRANDS[0].id);
  const [selectedModelId, setSelectedModelId] = useState<string>('all');
  const [profileReadings, setProfileReadings] = useState<Record<string, string>>({});

  // PCB Interactive Photo State
  const [selectedPointId, setSelectedPointId] = useState(PCB_TEST_POINTS[0].id);
  const [pcbReadings, setPcbReadings] = useState<Record<string, string>>({});

  // Pressure Switch State
  const [psStandbyOhm, setPsStandbyOhm] = useState('');
  const [psRunningOhm, setPsRunningOhm] = useState('');
  const [psPressurePa, setPsPressurePa] = useState('');

  // Ignition & Ionization State
  const [ignUa, setIgnUa] = useState('');
  const [ignNeutralGroundV, setIgnNeutralGroundV] = useState('');
  const [ignGapMm, setIgnGapMm] = useState('');

  // Gas Valve State
  const [gasStaticMbar, setGasStaticMbar] = useState('');
  const [gasDynamicMbar, setGasDynamicMbar] = useState('');
  const [gasCoilOhm, setGasCoilOhm] = useState('');

  const [exporting, setExporting] = useState(false);

  const activeBrand = useMemo(
    () => BOILER_BRANDS.find((b) => b.id === selectedBrandId) ?? BOILER_BRANDS[0],
    [selectedBrandId]
  );

  const activeProfile = useMemo(
    () => getPcbProfileForModel(PCB_PROFILES, activeBrand.id, selectedModelId),
    [activeBrand.id, selectedModelId]
  );

  const activePoint =
    PCB_TEST_POINTS.find((pt) => pt.id === selectedPointId) ?? PCB_TEST_POINTS[0];
  const activeReading = pcbReadings[activePoint.id] ?? '';
  const activeVerdict = evaluateNumericRange(
    activeReading,
    activePoint.min,
    activePoint.max,
    activePoint.unit
  );

  const psVerdict = evaluatePressureSwitch(psStandbyOhm, psRunningOhm, psPressurePa);
  const ignVerdict = evaluateIgnitionMeasurement(
    ignUa,
    ignNeutralGroundV,
    ignGapMm
  );
  const gasVerdict = evaluateGasValveCheck(
    gasStaticMbar,
    gasDynamicMbar,
    gasCoilOhm
  );

  const handleExportPcbReport = async () => {
    setExporting(true);
    try {
      const logo = await imageUrlToDataUrl(OWNER_LOGO_URL);
      const profileRows: MeasurementReportRow[] = (activeProfile?.diagnostics ?? []).map(
        (d) => {
          const key = `${activeProfile!.id}:${d.id}`;
          const val = profileReadings[key] ?? '';
          const base = evaluateNumericRange(val, d.min, d.max, d.unit);
          const verdict: MeasurementVerdict =
            base.status === 'ok'
              ? { ...base, title: 'Aralıkta → Karar', detail: d.ifInRange }
              : base.status === 'fail'
                ? { ...base, title: 'Aralık Dışı → Karar', detail: d.ifOutOfRange }
                : base;
          return {
            group: `${activeBrand.name} (${activeProfile!.label})`,
            point: `${d.symptom} (${d.checkTarget})`,
            expected: d.expectedRange,
            measured: val ? `${val} ${d.unit}` : '',
            verdict,
          };
        }
      );
      const visualRows: MeasurementReportRow[] = PCB_TEST_POINTS.map((pt) => {
        const val = pcbReadings[pt.id] ?? '';
        const verdict = evaluateNumericRange(val, pt.min, pt.max, pt.unit);
        return {
          group: 'Genel PCB Şeması',
          point: `${pt.number}. ${pt.name}`,
          expected: pt.expectedRange,
          measured: val ? `${val} ${pt.unit}` : '',
          verdict,
        };
      });
      const title = `${activeBrand.name} Anakart (PCB) Arıza Ölçüm Raporu`;
      const html = buildMeasurementReportHtml(
        title,
        [...profileRows, ...visualRows],
        logo
      );
      downloadHtmlFile(
        `anakart-olcum-${activeBrand.id}-${new Date().toISOString().slice(0, 10)}.html`,
        html
      );
    } finally {
      setExporting(false);
    }
  };

  const handleExportPartsReport = async () => {
    setExporting(true);
    try {
      const logo = await imageUrlToDataUrl(OWNER_LOGO_URL);
      const rows: MeasurementReportRow[] = [
        {
          group: 'Hava Prosestatı',
          point: 'Kontak (NO-C) ve Basınç Farkı',
          expected: 'Beklemede: Açık · Çalışırken: 0–2 Ω · >40 Pa',
          measured: [
            psStandbyOhm && `Bekleme: ${psStandbyOhm} Ω`,
            psRunningOhm && `Çalışma: ${psRunningOhm} Ω`,
            psPressurePa && `${psPressurePa} Pa`,
          ]
            .filter(Boolean)
            .join(' / '),
          verdict: psVerdict,
        },
        {
          group: 'Ateşleme / İyonizasyon',
          point: 'İyonizasyon, Nötr-Toprak, Elektrot Boşluğu',
          expected: '3–10 µA · <2 V AC · 3–4,5 mm',
          measured: [
            ignUa && `${ignUa} µA`,
            ignNeutralGroundV && `N-PE: ${ignNeutralGroundV} V`,
            ignGapMm && `Aralık: ${ignGapMm} mm`,
          ]
            .filter(Boolean)
            .join(' / '),
          verdict: ignVerdict,
        },
        {
          group: 'Gaz Valfi / NTC',
          point: 'Statik/Dinamik Gaz Basıncı & Bobin Direnci',
          expected: 'Statik 20–25 mbar · Dinamik 18–23 mbar',
          measured: [
            gasStaticMbar && `Statik: ${gasStaticMbar} mbar`,
            gasDynamicMbar && `Dinamik: ${gasDynamicMbar} mbar`,
            gasCoilOhm && `Bobin: ${gasCoilOhm} Ω`,
          ]
            .filter(Boolean)
            .join(' / '),
          verdict: gasVerdict,
        },
      ];
      const html = buildMeasurementReportHtml(
        'Ateşleme, Prosestat ve Gaz Valfi Ölçüm Raporu',
        rows,
        logo
      );
      downloadHtmlFile(`parca-olcum-${new Date().toISOString().slice(0, 10)}.html`, html);
    } finally {
      setExporting(false);
    }
  };

  if (mode === 'pcb') {
    return (
      <div className="space-y-5">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div>
            <h2 className="font-display text-lg font-bold text-slate-900 dark:text-white flex items-center gap-2">
              <Cpu className="w-5 h-5 text-orange-700 dark:text-orange-400" aria-hidden="true" />
              <span>Marka &amp; Modele Göre Anakart (PCB) Arıza Kontrolü</span>
            </h2>
            <p className="text-xs text-slate-600 dark:text-slate-400 mt-0.5">
              Kombi markasını ve modelini seçerek anakart bilgilerini görün; ölçüm değerini girerek arızanın <strong>anakarttan mı</strong> yoksa <strong>dış parçadan mı</strong> kaynaklandığını bulun.
            </p>
          </div>
          <button
            type="button"
            disabled={exporting}
            onClick={handleExportPcbReport}
            className="inline-flex items-center gap-1.5 h-9 px-3.5 text-xs font-semibold bg-slate-900 dark:bg-slate-100 text-white dark:text-slate-900 hover:bg-orange-700 dark:hover:bg-orange-500 dark:hover:text-white rounded-md cursor-pointer shrink-0 disabled:opacity-50"
          >
            <Download className="w-3.5 h-3.5" aria-hidden="true" />
            <span>HTML Rapor İndir</span>
          </button>
        </div>

        {/* Brand & Model Selector for PCB Info */}
        <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-md p-4 space-y-4">
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div>
              <label
                htmlFor="pcb-brand-select"
                className="block text-[11px] font-medium text-slate-500 dark:text-slate-400 mb-1"
              >
                Kombi Markası (15 Marka)
              </label>
              <select
                id="pcb-brand-select"
                value={selectedBrandId}
                onChange={(e) => {
                  setSelectedBrandId(e.target.value);
                  setSelectedModelId('all');
                }}
                className="w-full h-9 px-2.5 text-xs font-medium bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-md text-slate-900 dark:text-white focus:outline-none focus:border-orange-600"
              >
                {BOILER_BRANDS.map((b) => (
                  <option key={b.id} value={b.id}>
                    {b.name}
                  </option>
                ))}
              </select>
            </div>
            <div>
              <label
                htmlFor="pcb-model-select"
                className="block text-[11px] font-medium text-slate-500 dark:text-slate-400 mb-1"
              >
                Model / Seri
              </label>
              <select
                id="pcb-model-select"
                value={selectedModelId}
                onChange={(e) => setSelectedModelId(e.target.value)}
                className="w-full h-9 px-2.5 text-xs font-medium bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-md text-slate-900 dark:text-white focus:outline-none focus:border-orange-600"
              >
                <option value="all">Varsayılan / Tüm {activeBrand.name} Modelleri</option>
                {activeBrand.models.map((m) => (
                  <option key={m.id} value={m.id}>
                    {m.name} ({m.type})
                  </option>
                ))}
              </select>
            </div>
          </div>

          {activeProfile && (
            <div className="space-y-4 pt-3 border-t border-slate-100 dark:border-slate-800">
              <div className="flex flex-wrap items-baseline justify-between gap-2">
                <h3 className="font-display text-base font-bold text-slate-900 dark:text-white">
                  {activeBrand.name} — {activeProfile.label} Anakart Kimliği
                </h3>
                <span className="font-mono text-xs font-semibold text-orange-700 dark:text-orange-400">
                  {activeProfile.boardPlatform}
                </span>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-2.5 text-xs">
                <div className="bg-slate-50 dark:bg-slate-800/50 border border-slate-200 dark:border-slate-700 rounded p-2.5">
                  <div className="text-[11px] text-slate-500 dark:text-slate-400">Sigorta Tipi</div>
                  <div className="font-mono font-semibold text-slate-900 dark:text-white mt-0.5">{activeProfile.fuseSpec}</div>
                </div>
                <div className="bg-slate-50 dark:bg-slate-800/50 border border-slate-200 dark:border-slate-700 rounded p-2.5">
                  <div className="text-[11px] text-slate-500 dark:text-slate-400">Besleme Hattı</div>
                  <div className="font-mono font-semibold text-slate-900 dark:text-white mt-0.5">{activeProfile.supplySpec}</div>
                </div>
                <div className="bg-slate-50 dark:bg-slate-800/50 border border-slate-200 dark:border-slate-700 rounded p-2.5">
                  <div className="text-[11px] text-slate-500 dark:text-slate-400">NTC Sensör Tipi</div>
                  <div className="font-mono font-semibold text-orange-700 dark:text-orange-400 mt-0.5">{activeProfile.ntcSpec}</div>
                </div>
                <div className="bg-slate-50 dark:bg-slate-800/50 border border-slate-200 dark:border-slate-700 rounded p-2.5">
                  <div className="text-[11px] text-slate-500 dark:text-slate-400">Fan Altyapısı</div>
                  <div className="font-medium text-slate-900 dark:text-white mt-0.5">{activeProfile.fanSpec}</div>
                </div>
                <div className="bg-slate-50 dark:bg-slate-800/50 border border-slate-200 dark:border-slate-700 rounded p-2.5 sm:col-span-2">
                  <div className="text-[11px] text-slate-500 dark:text-slate-400">Gaz Valfi</div>
                  <div className="font-medium text-slate-900 dark:text-white mt-0.5">{activeProfile.gasValveSpec}</div>
                </div>
              </div>

              <div className="text-xs bg-amber-50/70 dark:bg-amber-950/20 border border-amber-200 dark:border-amber-900/50 rounded-md p-3">
                <div className="font-semibold text-amber-900 dark:text-amber-300 mb-1">
                  Bu Kartta Sık Görülen Arızalar
                </div>
                <ul className="list-disc list-inside space-y-0.5 text-amber-800 dark:text-amber-200/90">
                  {activeProfile.commonBoardFaults.map((f, i) => (
                    <li key={i}>{f}</li>
                  ))}
                </ul>
              </div>

              {/* Measurement-based Fault Part Finder Matrix */}
              <div className="space-y-2.5">
                <h4 className="font-display text-sm font-bold text-slate-900 dark:text-white flex items-center gap-1.5">
                  <Wrench className="w-4 h-4 text-orange-700 dark:text-orange-400" aria-hidden="true" />
                  <span>Arıza Anında Hangi Parça Arızalı? (Ölçüm Girin &amp; Teşhis Edin)</span>
                </h4>
                <div className="grid grid-cols-1 lg:grid-cols-2 gap-3">
                  {activeProfile.diagnostics.map((check) => {
                    const key = `${activeProfile.id}:${check.id}`;
                    const rawVal = profileReadings[key] ?? '';
                    const evalResult = evaluateNumericRange(
                      rawVal,
                      check.min,
                      check.max,
                      check.unit
                    );
                    const hasVal = rawVal.trim().length > 0;
                    const decisionBox =
                      evalResult.status === 'ok'
                        ? {
                            cls: 'bg-emerald-50 dark:bg-emerald-950/30 border-emerald-200 dark:border-emerald-900/60 text-emerald-900 dark:text-emerald-200',
                            label: 'Ölçüm normal aralıkta → Şüpheli parça:',
                            text: check.ifInRange,
                          }
                        : evalResult.status === 'fail'
                          ? {
                              cls: 'bg-red-50 dark:bg-red-950/30 border-red-200 dark:border-red-900/60 text-red-900 dark:text-red-200',
                              label: 'Ölçüm aralık dışı → Arızalı bölüm:',
                              text: check.ifOutOfRange,
                            }
                          : null;
                    return (
                      <div
                        key={check.id}
                        className="border border-slate-200 dark:border-slate-700 rounded-md p-3.5 bg-slate-50/40 dark:bg-slate-800/30 flex flex-col gap-2"
                      >
                        <div className="flex items-start justify-between gap-2">
                          <div>
                            <div className="text-xs font-bold text-slate-900 dark:text-white">
                              {check.symptom}
                            </div>
                            <div className="text-[11px] font-mono font-semibold text-orange-700 dark:text-orange-400">
                              {check.faultCodeHint}
                            </div>
                          </div>
                          <span
                            className={`text-[10px] font-semibold shrink-0 ${
                              check.powerState === 'Enerji Kapalı'
                                ? 'text-emerald-700 dark:text-emerald-400'
                                : 'text-red-700 dark:text-red-400'
                            }`}
                          >
                            {check.powerState}
                          </span>
                        </div>
                        <div className="text-[11px] text-slate-600 dark:text-slate-300 leading-relaxed">
                          <strong>Ölçüm noktası:</strong> {check.measureWhere}
                        </div>
                        <div className="flex items-center gap-2 text-xs">
                          <span className="text-[11px] text-slate-500 dark:text-slate-400 shrink-0">
                            {check.meterMode} ({check.expectedRange}):
                          </span>
                          <input
                            type="text"
                            inputMode="decimal"
                            value={rawVal}
                            onChange={(e) =>
                              setProfileReadings((prev) => ({
                                ...prev,
                                [key]: e.target.value,
                              }))
                            }
                            aria-label={`${check.symptom} ölçüm değeri`}
                            placeholder={check.unit}
                            className="w-24 h-8 px-2 text-xs font-mono bg-white dark:bg-slate-900 border border-slate-300 dark:border-slate-600 rounded text-slate-900 dark:text-white focus:outline-none focus:border-orange-600 ml-auto"
                          />
                        </div>
                        {hasVal && decisionBox ? (
                          <div className={`border rounded p-2 text-[11px] leading-relaxed ${decisionBox.cls}`}>
                            <div className="font-bold">{decisionBox.label}</div>
                            <div className="mt-0.5">{decisionBox.text}</div>
                          </div>
                        ) : (
                          <div className="text-[11px] text-slate-500 dark:text-slate-400 pt-1 border-t border-slate-200/70 dark:border-slate-700/70 space-y-0.5">
                            <div><strong className="text-emerald-700 dark:text-emerald-400">Normal ise:</strong> {check.ifInRange}</div>
                            <div><strong className="text-red-700 dark:text-red-400">Dışındaysa:</strong> {check.ifOutOfRange}</div>
                          </div>
                        )}
                      </div>
                    );
                  })}
                </div>
              </div>
            </div>
          )}
        </div>

        {/* Interactive Board Photo + Inspector */}
        <div className="grid grid-cols-1 xl:grid-cols-[minmax(0,1.25fr)_minmax(0,1fr)] gap-5 items-start">
          <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-md overflow-hidden">
            <div className="px-4 py-2.5 border-b border-slate-200 dark:border-slate-800 text-xs font-semibold text-slate-800 dark:text-slate-200">
              Genel Kombi Anakartı (PCB) Görsel Ölçüm Noktaları (1–8)
            </div>
            <div className="relative bg-slate-950 select-none">
              <img
                src={DIAGNOSTIC_IMAGES.pcbBoard}
                alt="Kombi anakartı (PCB) ölçüm noktaları"
                className="w-full h-auto block"
              />
              {PCB_TEST_POINTS.map((pt) => {
                const isActive = pt.id === activePoint.id;
                const val = pcbReadings[pt.id] ?? '';
                const v = val
                  ? evaluateNumericRange(val, pt.min, pt.max, pt.unit)
                  : null;
                const ringClass = isActive
                  ? 'bg-orange-600 border-white text-white scale-110 z-20'
                  : v?.status === 'ok'
                    ? 'bg-emerald-600 border-white text-white z-10'
                    : v?.status === 'fail'
                      ? 'bg-red-600 border-white text-white z-10'
                      : 'bg-slate-950/90 border-orange-400 text-white hover:bg-orange-600 z-10';
                return (
                  <button
                    key={pt.id}
                    type="button"
                    onClick={() => setSelectedPointId(pt.id)}
                    style={{ left: `${pt.xPct}%`, top: `${pt.yPct}%` }}
                    aria-label={`${pt.number}. ${pt.name}`}
                    className={`absolute -translate-x-1/2 -translate-y-1/2 w-7 h-7 sm:w-8 sm:h-8 rounded-full border-2 font-mono text-xs font-bold flex items-center justify-center shadow-lg transition-transform cursor-pointer ${ringClass}`}
                  >
                    {pt.number}
                  </button>
                );
              })}
            </div>
            <div className="px-3.5 py-2.5 bg-slate-50 dark:bg-slate-800/60 border-t border-slate-200 dark:border-slate-800 flex flex-wrap gap-x-4 gap-y-1 text-[11px] text-slate-600 dark:text-slate-300">
              <span><strong>Siyah/Turuncu:</strong> Ölçülmedi</span>
              <span className="text-emerald-700 dark:text-emerald-400"><strong>Yeşil:</strong> Normal</span>
              <span className="text-red-700 dark:text-red-400"><strong>Kırmızı:</strong> Aralık Dışı</span>
            </div>
          </div>

          {/* Active Point Inspector */}
          <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-md p-4 sm:p-5 space-y-4">
            <div className="flex items-start justify-between gap-2 pb-3 border-b border-slate-100 dark:border-slate-800">
              <div>
                <div className="text-[11px] font-mono font-semibold text-orange-700 dark:text-orange-400">
                  Test Noktası #{activePoint.number}
                </div>
                <h3 className="font-display text-base font-bold text-slate-900 dark:text-white mt-0.5">
                  {activePoint.name}
                </h3>
              </div>
              <span
                className={`text-[11px] font-semibold shrink-0 ${
                  activePoint.powerState === 'Enerji Kapalı'
                    ? 'text-emerald-700 dark:text-emerald-400'
                    : 'text-red-700 dark:text-red-400'
                }`}
              >
                {activePoint.powerState}
              </span>
            </div>

            <div className="grid grid-cols-2 gap-3 text-xs">
              <div className="bg-slate-50 dark:bg-slate-800/60 border border-slate-200 dark:border-slate-700 rounded p-2.5">
                <div className="text-[11px] text-slate-500 dark:text-slate-400">
                  Multimetre Kademesi
                </div>
                <div className="font-semibold text-slate-900 dark:text-white mt-0.5">
                  {activePoint.meterMode}
                </div>
              </div>
              <div className="bg-slate-50 dark:bg-slate-800/60 border border-slate-200 dark:border-slate-700 rounded p-2.5">
                <div className="text-[11px] text-slate-500 dark:text-slate-400">
                  Beklenen Değer
                </div>
                <div className="font-mono font-bold text-orange-700 dark:text-orange-400 mt-0.5">
                  {activePoint.expectedRange}
                </div>
              </div>
            </div>

            {/* Live Input */}
            <div className="space-y-2">
              <label
                htmlFor="pcb-reading-input"
                className="block text-xs font-medium text-slate-700 dark:text-slate-300"
              >
                Ölçtüğünüz Değeri Girin ({activePoint.unit})
              </label>
              <div className="flex items-center gap-2">
                <input
                  id="pcb-reading-input"
                  type="text"
                  inputMode="decimal"
                  value={activeReading}
                  onChange={(e) =>
                    setPcbReadings((prev) => ({
                      ...prev,
                      [activePoint.id]: e.target.value,
                    }))
                  }
                  placeholder={`Örn: ${activePoint.min ?? 10}`}
                  className="flex-1 h-9 px-3 text-sm font-mono bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-md text-slate-900 dark:text-white focus:outline-none focus:border-orange-600"
                />
                <span className="text-xs font-mono font-semibold text-slate-500 dark:text-slate-400 shrink-0 w-12">
                  {activePoint.unit}
                </span>
              </div>
              <VerdictBanner verdict={activeVerdict} />
            </div>

            <div className="text-xs space-y-1">
              <div className="font-semibold text-slate-800 dark:text-slate-200">
                Arızalı Olduğunda Belirti
              </div>
              <p className="text-slate-600 dark:text-slate-400">
                {activePoint.symptomWhenFaulty}
              </p>
            </div>

            <div className="text-xs space-y-1.5">
              <div className="font-semibold text-slate-800 dark:text-slate-200">
                Kontrol Adımları
              </div>
              <ol className="list-decimal list-inside space-y-1 text-slate-600 dark:text-slate-300 leading-relaxed">
                {activePoint.checkSteps.map((step, i) => (
                  <li key={i}>{step}</li>
                ))}
              </ol>
            </div>

            {activePoint.safetyNote && (
              <div className="flex items-start gap-2 text-xs text-red-700 dark:text-red-300 bg-red-50 dark:bg-red-950/30 border border-red-200 dark:border-red-900/60 rounded-md p-2.5">
                <ShieldAlert className="w-4 h-4 shrink-0 mt-0.5" aria-hidden="true" />
                <span>{activePoint.safetyNote}</span>
              </div>
            )}
          </div>
        </div>

        {/* Summary Checklist Table */}
        <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-md overflow-hidden">
          <div className="px-4 py-3 border-b border-slate-200 dark:border-slate-800 flex items-center justify-between">
            <h3 className="font-display text-sm font-semibold text-slate-900 dark:text-white">
              Tüm Anakart Kontrol Noktaları (1–8)
            </h3>
            <span className="text-[11px] text-slate-500 dark:text-slate-400">
              Satıra tıklayarak seçin
            </span>
          </div>
          <div className="overflow-x-auto">
            <table className="w-full text-xs text-left border-collapse">
              <thead>
                <tr className="bg-slate-50 dark:bg-slate-800/50 text-slate-500 dark:text-slate-400 border-b border-slate-200 dark:border-slate-800">
                  <th className="py-2 px-3 w-10">#</th>
                  <th className="py-2 px-3">Bölge / Parça</th>
                  <th className="py-2 px-3">Kademe</th>
                  <th className="py-2 px-3">Beklenen</th>
                  <th className="py-2 px-3">Girilen</th>
                  <th className="py-2 px-3">Durum</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
                {PCB_TEST_POINTS.map((pt) => {
                  const val = pcbReadings[pt.id] ?? '';
                  const v = evaluateNumericRange(val, pt.min, pt.max, pt.unit);
                  const isSelected = pt.id === activePoint.id;
                  return (
                    <tr
                      key={pt.id}
                      onClick={() => setSelectedPointId(pt.id)}
                      className={`cursor-pointer transition-colors ${
                        isSelected
                          ? 'bg-orange-50/70 dark:bg-orange-950/20'
                          : 'hover:bg-slate-50 dark:hover:bg-slate-800/40'
                      }`}
                    >
                      <td className="py-2 px-3 font-mono font-bold text-orange-700 dark:text-orange-400">
                        {pt.number}
                      </td>
                      <td className="py-2 px-3 font-medium text-slate-900 dark:text-slate-100">
                        {pt.name}
                      </td>
                      <td className="py-2 px-3 text-slate-600 dark:text-slate-300">
                        {pt.meterMode}
                      </td>
                      <td className="py-2 px-3 font-mono text-slate-700 dark:text-slate-200">
                        {pt.expectedRange}
                      </td>
                      <td className="py-2 px-3 font-mono font-semibold text-slate-900 dark:text-white">
                        {val ? `${val} ${pt.unit}` : '—'}
                      </td>
                      <td
                        className={`py-2 px-3 font-semibold ${
                          v.status === 'ok'
                            ? 'text-emerald-700 dark:text-emerald-400'
                            : v.status === 'fail'
                              ? 'text-red-700 dark:text-red-400'
                              : 'text-slate-400'
                        }`}
                      >
                        {val ? v.title : 'Bekliyor'}
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </div>
      </div>
    );
  }

  // mode === 'parts'
  return (
    <div className="space-y-5">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div>
          <h2 className="font-display text-lg font-bold text-slate-900 dark:text-white flex items-center gap-2">
            <Zap className="w-5 h-5 text-orange-700 dark:text-orange-400" aria-hidden="true" />
            <span>Ateşleme, Hava Prosestatı ve Gaz Valfi Ölçümü</span>
          </h2>
          <p className="text-xs text-slate-600 dark:text-slate-400 mt-0.5">
            Saha ölçüm değerlerinizi girerek parçaların sağlamlık kontrolünü yapın ve HTML ölçüm raporu alın.
          </p>
        </div>
        <button
          type="button"
          disabled={exporting}
          onClick={handleExportPartsReport}
          className="inline-flex items-center gap-1.5 h-9 px-3.5 text-xs font-semibold bg-slate-900 dark:bg-slate-100 text-white dark:text-slate-900 hover:bg-orange-700 dark:hover:bg-orange-500 dark:hover:text-white rounded-md cursor-pointer shrink-0 disabled:opacity-50"
        >
          <Download className="w-3.5 h-3.5" aria-hidden="true" />
          <span>Ölçüm Raporunu HTML İndir</span>
        </button>
      </div>

      <div className="grid grid-cols-1 xl:grid-cols-3 gap-5 items-stretch">
        {/* 1. Hava Prosestatı */}
        <article className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-md overflow-hidden flex flex-col">
          <div className="aspect-[4/3] bg-slate-900 overflow-hidden">
            <img
              src={DIAGNOSTIC_IMAGES.airPressureSwitch}
              alt="Hava prosestatı (1-2-3 uçları ve silikon hortumlar)"
              className="w-full h-full object-cover"
            />
          </div>
          <div className="p-4 flex-1 flex flex-col gap-3">
            <div>
              <h3 className="font-display text-base font-bold text-slate-900 dark:text-white flex items-center gap-1.5">
                <Wind className="w-4 h-4 text-orange-700 dark:text-orange-400" aria-hidden="true" />
                <span>Hava Prosestatı Ölçümü</span>
              </h3>
              <p className="text-[11px] text-slate-500 dark:text-slate-400 mt-1 leading-relaxed">
                <strong>1 (COM):</strong> Ortak · <strong>2 (NC):</strong> Fan dururken kapalı · <strong>3 (NO):</strong> Fan çalışınca kapanır. Silikon hortumlarda su/çatlak ve ventüri tıkanıklığını kontrol edin.
              </p>
            </div>

            <div className="grid grid-cols-1 gap-2.5 text-xs">
              <div>
                <label htmlFor="ps-standby" className="block text-[11px] font-medium text-slate-600 dark:text-slate-300 mb-1">
                  Fan Dururken NO–COM Direnci (Ω) — Açık olmalı (OL / &gt;10 Ω)
                </label>
                <input
                  id="ps-standby"
                  type="text"
                  inputMode="decimal"
                  value={psStandbyOhm}
                  onChange={(e) => setPsStandbyOhm(e.target.value)}
                  placeholder="Örn: 9999 (Açık Devre)"
                  className="w-full h-9 px-3 text-xs font-mono bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-md text-slate-900 dark:text-white focus:outline-none focus:border-orange-600"
                />
              </div>
              <div>
                <label htmlFor="ps-running" className="block text-[11px] font-medium text-slate-600 dark:text-slate-300 mb-1">
                  Fan Çalışırken NO–COM Direnci (Ω) — Beklenen: 0 – 2 Ω
                </label>
                <input
                  id="ps-running"
                  type="text"
                  inputMode="decimal"
                  value={psRunningOhm}
                  onChange={(e) => setPsRunningOhm(e.target.value)}
                  placeholder="Örn: 0.4"
                  className="w-full h-9 px-3 text-xs font-mono bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-md text-slate-900 dark:text-white focus:outline-none focus:border-orange-600"
                />
              </div>
              <div>
                <label htmlFor="ps-pa" className="block text-[11px] font-medium text-slate-600 dark:text-slate-300 mb-1">
                  Fark Basınç (Pa) — Beklenen: ≥ 40 Pa
                </label>
                <input
                  id="ps-pa"
                  type="text"
                  inputMode="decimal"
                  value={psPressurePa}
                  onChange={(e) => setPsPressurePa(e.target.value)}
                  placeholder="Örn: 65"
                  className="w-full h-9 px-3 text-xs font-mono bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-md text-slate-900 dark:text-white focus:outline-none focus:border-orange-600"
                />
              </div>
            </div>

            <div className="mt-auto pt-1">
              <VerdictBanner verdict={psVerdict} />
            </div>
          </div>
        </article>

        {/* 2. Ateşleme & İyonizasyon */}
        <article className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-md overflow-hidden flex flex-col">
          <div className="aspect-[4/3] bg-slate-900 overflow-hidden">
            <img
              src={DIAGNOSTIC_IMAGES.ignitionElectrode}
              alt="Ateşleme ve iyonizasyon elektrodu seti"
              className="w-full h-full object-cover"
            />
          </div>
          <div className="p-4 flex-1 flex flex-col gap-3">
            <div>
              <h3 className="font-display text-base font-bold text-slate-900 dark:text-white flex items-center gap-1.5">
                <Flame className="w-4 h-4 text-orange-700 dark:text-orange-400" aria-hidden="true" />
                <span>Ateşleme & İyonizasyon Ölçümü</span>
              </h3>
              <p className="text-[11px] text-slate-500 dark:text-slate-400 mt-1 leading-relaxed">
                İyonizasyon kablosuna seri bağlanarak <strong>µA DC</strong> akım ölçülür. Porselen çatlağı, oksitli uç veya ters faz/nötr doğrudan E01 / F28 / 6A arızası verir.
              </p>
            </div>

            <div className="grid grid-cols-1 gap-2.5 text-xs">
              <div>
                <label htmlFor="ign-ua" className="block text-[11px] font-medium text-slate-600 dark:text-slate-300 mb-1">
                  İyonizasyon Akımı (µA DC) — Sağlıklı: 3,0 – 10 µA
                </label>
                <input
                  id="ign-ua"
                  type="text"
                  inputMode="decimal"
                  value={ignUa}
                  onChange={(e) => setIgnUa(e.target.value)}
                  placeholder="Örn: 5.2"
                  className="w-full h-9 px-3 text-xs font-mono bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-md text-slate-900 dark:text-white focus:outline-none focus:border-orange-600"
                />
              </div>
              <div>
                <label htmlFor="ign-ng" className="block text-[11px] font-medium text-slate-600 dark:text-slate-300 mb-1">
                  Nötr – Toprak Gerilimi (V AC) — Beklenen: &lt; 2,0 V
                </label>
                <input
                  id="ign-ng"
                  type="text"
                  inputMode="decimal"
                  value={ignNeutralGroundV}
                  onChange={(e) => setIgnNeutralGroundV(e.target.value)}
                  placeholder="Örn: 0.6"
                  className="w-full h-9 px-3 text-xs font-mono bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-md text-slate-900 dark:text-white focus:outline-none focus:border-orange-600"
                />
              </div>
              <div>
                <label htmlFor="ign-gap" className="block text-[11px] font-medium text-slate-600 dark:text-slate-300 mb-1">
                  Ateşleme Elektrot Aralığı (mm) — Beklenen: 3,0 – 4,5 mm
                </label>
                <input
                  id="ign-gap"
                  type="text"
                  inputMode="decimal"
                  value={ignGapMm}
                  onChange={(e) => setIgnGapMm(e.target.value)}
                  placeholder="Örn: 3.5"
                  className="w-full h-9 px-3 text-xs font-mono bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-md text-slate-900 dark:text-white focus:outline-none focus:border-orange-600"
                />
              </div>
            </div>

            <div className="mt-auto pt-1">
              <VerdictBanner verdict={ignVerdict} />
            </div>
          </div>
        </article>

        {/* 3. Gaz Valfi & NTC */}
        <article className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-md overflow-hidden flex flex-col">
          <div className="aspect-[4/3] bg-slate-900 overflow-hidden">
            <img
              src={DIAGNOSTIC_IMAGES.gasValveNtc}
              alt="Kombi gaz valfi bloğu ve NTC sensör probları"
              className="w-full h-full object-cover"
            />
          </div>
          <div className="p-4 flex-1 flex flex-col gap-3">
            <div>
              <h3 className="font-display text-base font-bold text-slate-900 dark:text-white flex items-center gap-1.5">
                <Gauge className="w-4 h-4 text-orange-700 dark:text-orange-400" aria-hidden="true" />
                <span>Gaz Valfi & NTC Sensör Ölçümü</span>
              </h3>
              <p className="text-[11px] text-slate-500 dark:text-slate-400 mt-1 leading-relaxed">
                U-manometre ile giriş gaz basıncını, multimetre ile bobin direncini ölçün. NTC direnç kontrolünü <strong>NTC &amp; Güç Hesap</strong> sekmesinden karşılaştırın.
              </p>
            </div>

            <div className="grid grid-cols-1 gap-2.5 text-xs">
              <div>
                <label htmlFor="gas-static" className="block text-[11px] font-medium text-slate-600 dark:text-slate-300 mb-1">
                  Statik Gaz Basıncı (mbar) — Tipik: 20 – 25 mbar
                </label>
                <input
                  id="gas-static"
                  type="text"
                  inputMode="decimal"
                  value={gasStaticMbar}
                  onChange={(e) => setGasStaticMbar(e.target.value)}
                  placeholder="Örn: 22"
                  className="w-full h-9 px-3 text-xs font-mono bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-md text-slate-900 dark:text-white focus:outline-none focus:border-orange-600"
                />
              </div>
              <div>
                <label htmlFor="gas-dynamic" className="block text-[11px] font-medium text-slate-600 dark:text-slate-300 mb-1">
                  Dinamik Gaz Basıncı (mbar) — Yükte: 18 – 23 mbar
                </label>
                <input
                  id="gas-dynamic"
                  type="text"
                  inputMode="decimal"
                  value={gasDynamicMbar}
                  onChange={(e) => setGasDynamicMbar(e.target.value)}
                  placeholder="Örn: 20"
                  className="w-full h-9 px-3 text-xs font-mono bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-md text-slate-900 dark:text-white focus:outline-none focus:border-orange-600"
                />
              </div>
              <div>
                <label htmlFor="gas-coil" className="block text-[11px] font-medium text-slate-600 dark:text-slate-300 mb-1">
                  Valf Bobin Direnci (Ω) — Mod: ~70–150 / Ana: ~1 000–6 000
                </label>
                <input
                  id="gas-coil"
                  type="text"
                  inputMode="decimal"
                  value={gasCoilOhm}
                  onChange={(e) => setGasCoilOhm(e.target.value)}
                  placeholder="Örn: 110"
                  className="w-full h-9 px-3 text-xs font-mono bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-md text-slate-900 dark:text-white focus:outline-none focus:border-orange-600"
                />
              </div>
            </div>

            <div className="mt-auto pt-1">
              <VerdictBanner verdict={gasVerdict} />
            </div>
          </div>
        </article>
      </div>
    </div>
  );
}
