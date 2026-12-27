import { useMemo, useState } from 'react';
import { Calculator, ClipboardCheck, Cpu, RotateCcw, Thermometer, Zap } from 'lucide-react';
import {
  FIELD_MEASUREMENT_REFS,
  MAINTENANCE_CHECKLIST,
  NTC_CURVE_POINTS,
} from '../data/maintenance';
import {
  EmitterType,
  estimateHeatingCapacity,
  formatOhm,
  InsulationLevel,
  lookupNtcResistance,
} from '../utils/boilerUtils';
import { BoardDiagnosticsSection } from './BoardDiagnosticsSection';

interface MaintenanceViewProps {
  checkedIds: string[];
  onToggleItem: (id: string) => void;
  onResetChecklist: () => void;
}

type MaintenanceTab = 'pcb' | 'parts' | 'checklist' | 'tools';

const TABS: { id: MaintenanceTab; label: string; icon: typeof Cpu }[] = [
  { id: 'pcb', label: 'Anakart Kontrol', icon: Cpu },
  { id: 'parts', label: 'Ateşleme & Prosestat', icon: Zap },
  { id: 'checklist', label: 'Bakım Listesi', icon: ClipboardCheck },
  { id: 'tools', label: 'NTC & Güç Hesap', icon: Calculator },
];

export function MaintenanceView({
  checkedIds,
  onToggleItem,
  onResetChecklist,
}: MaintenanceViewProps) {
  const [activeTab, setActiveTab] = useState<MaintenanceTab>('pcb');
  const [tempC, setTempC] = useState(25);
  const [areaM2, setAreaM2] = useState(110);
  const [insulation, setInsulation] = useState<InsulationLevel>('medium');
  const [emitter, setEmitter] = useState<EmitterType>('radiator');

  const checkedSet = new Set(checkedIds);
  const progressPct = Math.round(
    (checkedIds.length / MAINTENANCE_CHECKLIST.length) * 100
  );

  const groups = useMemo(() => {
    const map = new Map<string, typeof MAINTENANCE_CHECKLIST>();
    for (const item of MAINTENANCE_CHECKLIST) {
      const list = map.get(item.group) ?? [];
      list.push(item);
      map.set(item.group, list);
    }
    return Array.from(map.entries());
  }, []);

  const capacity = useMemo(
    () => estimateHeatingCapacity(areaM2, insulation, emitter),
    [areaM2, insulation, emitter]
  );

  const ntc10k = lookupNtcResistance(NTC_CURVE_POINTS, tempC, '10k');
  const ntc12k = lookupNtcResistance(NTC_CURVE_POINTS, tempC, '12k');
  const ntc20k = lookupNtcResistance(NTC_CURVE_POINTS, tempC, '20k');

  return (
    <div className="space-y-5">
      {/* Header */}
      <div className="pb-4 border-b border-slate-200 dark:border-slate-800 space-y-4">
        <div>
          <div className="text-xs text-slate-500 dark:text-slate-400 mb-1">
            Saha Ölçüm, Anakart Kontrolü ve Bakım Araçları
          </div>
          <h1 className="font-display text-2xl font-bold tracking-tight text-slate-900 dark:text-white text-balance">
            Bakım, Anakart ve Parça Ölçüm Rehberi
          </h1>
          <p className="text-sm text-slate-600 dark:text-slate-400 mt-1">
            Görsel anakart test noktaları, ateşleme/prosestat/gaz valfi ölçümleri, yıllık bakım listesi ve NTC/güç hesaplayıcıları.
          </p>
        </div>

        {/* Sub-navigation Tabs */}
        <div
          role="tablist"
          aria-label="Bakım ve ölçüm sekmeleri"
          className="flex items-center gap-2 overflow-x-auto pb-1"
        >
          {TABS.map((tab) => {
            const Icon = tab.icon;
            const isActive = activeTab === tab.id;
            return (
              <button
                key={tab.id}
                role="tab"
                type="button"
                aria-selected={isActive}
                onClick={() => setActiveTab(tab.id)}
                className={`inline-flex items-center gap-1.5 h-9 px-3.5 text-xs font-semibold rounded-md border whitespace-nowrap shrink-0 transition-colors cursor-pointer ${
                  isActive
                    ? 'bg-orange-700 border-orange-700 text-white'
                    : 'bg-white dark:bg-slate-900 border-slate-200 dark:border-slate-700 text-slate-700 dark:text-slate-300 hover:border-orange-500'
                }`}
              >
                <Icon className="w-3.5 h-3.5" aria-hidden="true" />
                <span>{tab.label}</span>
              </button>
            );
          })}
        </div>
      </div>

      {activeTab === 'pcb' && <BoardDiagnosticsSection mode="pcb" />}
      {activeTab === 'parts' && <BoardDiagnosticsSection mode="parts" />}

      {activeTab === 'tools' && (
      <div className="space-y-6">
      {/* Top Row: Capacity Calculator & NTC Lookup */}
      <div className="grid grid-cols-1 xl:grid-cols-2 gap-5 items-stretch">
        {/* Heating Capacity Estimator */}
        <section className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-md p-5 flex flex-col">
          <div className="flex items-center gap-2 mb-4">
            <Calculator className="w-4 h-4 text-orange-700 dark:text-orange-400" aria-hidden="true" />
            <h2 className="font-display text-base font-semibold text-slate-900 dark:text-white">
              Isıl Güç ve Parametre Limiti Tahmini
            </h2>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
            <div>
              <label
                htmlFor="calc-area"
                className="block text-xs font-medium text-slate-600 dark:text-slate-400 mb-1"
              >
                Daire Alanı (m²)
              </label>
              <input
                id="calc-area"
                type="number"
                min={20}
                max={600}
                value={areaM2}
                onChange={(e) => setAreaM2(Number(e.target.value) || 20)}
                className="w-full h-9 px-3 text-sm font-mono tabular-nums bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-md text-slate-900 dark:text-white focus:outline-none focus:border-orange-600"
              />
            </div>

            <div>
              <label
                htmlFor="calc-insulation"
                className="block text-xs font-medium text-slate-600 dark:text-slate-400 mb-1"
              >
                Yalıtım Durumu
              </label>
              <select
                id="calc-insulation"
                value={insulation}
                onChange={(e) => setInsulation(e.target.value as InsulationLevel)}
                className="w-full h-9 px-2.5 text-xs bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-md text-slate-900 dark:text-white focus:outline-none focus:border-orange-600"
              >
                <option value="good">İyi (Mantolama + Çift Cam)</option>
                <option value="medium">Orta (Standart)</option>
                <option value="poor">Zayıf (Ara kat dışı / Eski)</option>
              </select>
            </div>

            <div>
              <label
                htmlFor="calc-emitter"
                className="block text-xs font-medium text-slate-600 dark:text-slate-400 mb-1"
              >
                Tesisat Tipi
              </label>
              <select
                id="calc-emitter"
                value={emitter}
                onChange={(e) => setEmitter(e.target.value as EmitterType)}
                className="w-full h-9 px-2.5 text-xs bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-md text-slate-900 dark:text-white focus:outline-none focus:border-orange-600"
              >
                <option value="radiator">Panel Radyatör</option>
                <option value="underfloor">Yerden Isıtma</option>
              </select>
            </div>
          </div>

          <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 mt-5 pt-4 border-t border-slate-200 dark:border-slate-800">
            <div>
              <div className="text-[11px] text-slate-500 dark:text-slate-400">
                Tahmini İhtiyaç
              </div>
              <div className="font-mono text-lg font-bold text-slate-900 dark:text-white tabular-nums mt-0.5">
                {String(capacity.estimatedLossKw).replace('.', ',')} kW
              </div>
            </div>
            <div>
              <div className="text-[11px] text-slate-500 dark:text-slate-400">
                Önerilen Kombi
              </div>
              <div className="font-mono text-lg font-bold text-slate-900 dark:text-white tabular-nums mt-0.5">
                {capacity.recommendedBoilerKw} kW
              </div>
            </div>
            <div>
              <div className="text-[11px] text-slate-500 dark:text-slate-400">
                Önerilen Güç Limiti
              </div>
              <div className="font-mono text-lg font-bold text-orange-700 dark:text-orange-400 tabular-nums mt-0.5">
                %{capacity.suggestedPowerLimitPct}
              </div>
            </div>
            <div>
              <div className="text-[11px] text-slate-500 dark:text-slate-400">
                Maks. Gidiş Sınırı
              </div>
              <div className="font-mono text-lg font-bold text-slate-900 dark:text-white tabular-nums mt-0.5">
                {capacity.suggestedMaxSupplyTempC} °C
              </div>
            </div>
          </div>

          <div className="mt-4 overflow-x-auto border border-slate-200 dark:border-slate-800 rounded">
            <table className="w-full text-xs text-right border-collapse">
              <thead>
                <tr className="bg-slate-50 dark:bg-slate-800/50 text-slate-500 dark:text-slate-400 border-b border-slate-200 dark:border-slate-800">
                  <th className="py-1.5 px-2.5 text-left">Alan (m²)</th>
                  <th className="py-1.5 px-2.5">Isı Kaybı</th>
                  <th className="py-1.5 px-2.5">Kombi</th>
                  <th className="py-1.5 px-2.5">Güç Limiti</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 dark:divide-slate-800 font-mono tabular-nums text-slate-700 dark:text-slate-300">
                {[
                  { area: '60 – 80 m²', loss: '5,4 – 7,2 kW', kw: '24 kW', pct: '%35 – 40' },
                  { area: '80 – 110 m²', loss: '7,2 – 9,9 kW', kw: '24 kW', pct: '%40 – 50' },
                  { area: '110 – 145 m²', loss: '9,9 – 13,1 kW', kw: '24 kW', pct: '%50 – 65' },
                  { area: '145 – 185 m²', loss: '13,1 – 16,7 kW', kw: '24 / 28 kW', pct: '%65 – 75' },
                  { area: '185 – 230 m²', loss: '16,7 – 20,7 kW', kw: '28 / 30 kW', pct: '%70 – 85' },
                  { area: '230 – 300 m²', loss: '20,7 – 27,0 kW', kw: '30 / 35 kW', pct: '%80 – 95' },
                ].map((row) => (
                  <tr key={row.area}>
                    <td className="py-1.5 px-2.5 text-left font-sans font-medium">{row.area}</td>
                    <td className="py-1.5 px-2.5">{row.loss}</td>
                    <td className="py-1.5 px-2.5">{row.kw}</td>
                    <td className="py-1.5 px-2.5 text-orange-700 dark:text-orange-400 font-semibold">{row.pct}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>

          <p className="text-xs text-slate-500 dark:text-slate-400 mt-auto pt-3">
            Hedef ΔT: <strong className="text-slate-800 dark:text-slate-200">{capacity.recommendedDeltaTC}</strong>. Ön hesaplamadır; tavan yüksekliği ve cepheye göre servis parametresinde ince ayar yapın.
          </p>
        </section>

        {/* NTC Sensor Resistance Calculator */}
        <section className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-md p-5 flex flex-col">
          <div className="flex items-center justify-between gap-2 mb-4">
            <div className="flex items-center gap-2">
              <Thermometer className="w-4 h-4 text-orange-700 dark:text-orange-400" aria-hidden="true" />
              <h2 className="font-display text-base font-semibold text-slate-900 dark:text-white">
                NTC Sensör Direnç Hesaplayıcı
              </h2>
            </div>
            <span className="font-mono text-sm font-bold text-slate-900 dark:text-white tabular-nums">
              {tempC} °C
            </span>
          </div>

          <div className="space-y-2">
            <label htmlFor="ntc-slider" className="text-xs text-slate-600 dark:text-slate-400">
              Ölçülen boru / ortam sıcaklığını seçin (0 – 90 °C):
            </label>
            <input
              id="ntc-slider"
              type="range"
              min={0}
              max={90}
              step={1}
              value={tempC}
              onChange={(e) => setTempC(Number(e.target.value))}
              className="w-full accent-orange-700 cursor-pointer"
            />
          </div>

          <div className="grid grid-cols-3 gap-3 mt-4 pt-4 border-t border-slate-200 dark:border-slate-800">
            <div>
              <div className="text-[11px] text-slate-500 dark:text-slate-400">
                10 kΩ Tip (Yaygın)
              </div>
              <div className="font-mono text-base font-bold text-orange-700 dark:text-orange-400 tabular-nums mt-0.5">
                {formatOhm(ntc10k)}
              </div>
            </div>
            <div>
              <div className="text-[11px] text-slate-500 dark:text-slate-400">
                12 kΩ Tip
              </div>
              <div className="font-mono text-base font-bold text-slate-900 dark:text-white tabular-nums mt-0.5">
                {formatOhm(ntc12k)}
              </div>
            </div>
            <div>
              <div className="text-[11px] text-slate-500 dark:text-slate-400">
                20 kΩ Tip
              </div>
              <div className="font-mono text-base font-bold text-slate-900 dark:text-white tabular-nums mt-0.5">
                {formatOhm(ntc20k)}
              </div>
            </div>
          </div>

          <div className="mt-4 overflow-x-auto border border-slate-200 dark:border-slate-800 rounded">
            <table className="w-full text-xs text-right border-collapse">
              <thead>
                <tr className="bg-slate-50 dark:bg-slate-800/50 text-slate-500 dark:text-slate-400 border-b border-slate-200 dark:border-slate-800">
                  <th className="py-1.5 px-2.5 text-left">°C</th>
                  <th className="py-1.5 px-2.5">10 kΩ</th>
                  <th className="py-1.5 px-2.5">12 kΩ</th>
                  <th className="py-1.5 px-2.5">20 kΩ</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 dark:divide-slate-800 font-mono tabular-nums text-slate-700 dark:text-slate-300">
                {NTC_CURVE_POINTS.filter((_, idx) => idx % 2 === 0 || NTC_CURVE_POINTS[idx].tempC === 25).map((pt) => (
                  <tr key={pt.tempC}>
                    <td className="py-1.5 px-2.5 text-left font-semibold">{pt.tempC} °C</td>
                    <td className="py-1.5 px-2.5">{formatOhm(pt.ohm10k)}</td>
                    <td className="py-1.5 px-2.5">{formatOhm(pt.ohm12k)}</td>
                    <td className="py-1.5 px-2.5">{formatOhm(pt.ohm20k)}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </section>
      </div>

      {/* Field Measurement Reference Grid */}
      <section>
        <h2 className="font-display text-base font-semibold text-slate-900 dark:text-white mb-3">
          Hızlı Saha Ölçüm Eşikleri
        </h2>
        <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-3">
          {FIELD_MEASUREMENT_REFS.map((ref) => (
            <div
              key={ref.title}
              className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-md p-4"
            >
              <div className="text-xs text-slate-500 dark:text-slate-400">
                {ref.title}
              </div>
              <div className="font-mono text-base font-bold text-slate-900 dark:text-white tabular-nums mt-1">
                {ref.normal}
              </div>
              <p className="text-xs text-slate-600 dark:text-slate-400 mt-1.5 leading-relaxed">
                {ref.note}
              </p>
            </div>
          ))}
        </div>
      </section>
      </div>
      )}

      {/* Interactive Annual Maintenance Checklist */}
      {activeTab === 'checklist' && (
      <section className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-md p-5">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pb-4 border-b border-slate-200 dark:border-slate-800">
          <div>
            <h2 className="font-display text-base font-semibold text-slate-900 dark:text-white">
              Yıllık Periyodik Bakım Kontrol Listesi
            </h2>
            <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5 tabular-nums">
              {checkedIds.length} / {MAINTENANCE_CHECKLIST.length} adım tamamlandı (%{progressPct})
            </p>
          </div>
          {checkedIds.length > 0 && (
            <button
              type="button"
              onClick={onResetChecklist}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium text-orange-700 dark:text-orange-400 border border-slate-200 dark:border-slate-700 hover:bg-slate-50 dark:hover:bg-slate-800 rounded-md cursor-pointer self-start"
            >
              <RotateCcw className="w-3.5 h-3.5" aria-hidden="true" />
              <span>Listeyi Sıfırla</span>
            </button>
          )}
        </div>

        <div className="h-1.5 w-full bg-slate-100 dark:bg-slate-800 rounded-full overflow-hidden mt-3 mb-5">
          <div
            className="h-full bg-orange-700 dark:bg-orange-500 transition-all duration-200"
            style={{ width: `${progressPct}%` }}
          />
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
          {groups.map(([groupName, items]) => (
            <div key={groupName}>
              <h3 className="text-xs font-semibold text-slate-500 dark:text-slate-400 mb-2.5">
                {groupName}
              </h3>
              <div className="space-y-2">
                {items.map((item) => {
                  const isChecked = checkedSet.has(item.id);
                  return (
                    <label
                      key={item.id}
                      className={`flex items-start gap-2.5 p-3 rounded-md border cursor-pointer transition-colors ${
                        isChecked
                          ? 'bg-emerald-50/70 dark:bg-emerald-950/25 border-emerald-200 dark:border-emerald-900/60'
                          : 'bg-slate-50/60 dark:bg-slate-800/40 border-slate-200 dark:border-slate-800 hover:border-slate-300 dark:hover:border-slate-700'
                      }`}
                    >
                      <input
                        type="checkbox"
                        checked={isChecked}
                        onChange={() => onToggleItem(item.id)}
                        className="mt-0.5 rounded accent-orange-700 cursor-pointer shrink-0"
                      />
                      <div className="text-xs leading-relaxed">
                        <div
                          className={`font-medium ${
                            isChecked
                              ? 'line-through text-slate-500 dark:text-slate-400'
                              : 'text-slate-900 dark:text-slate-100'
                          }`}
                        >
                          {item.label}
                          {item.critical && !isChecked && (
                            <span className="ml-1.5 text-[11px] font-normal text-red-700 dark:text-red-400">
                              · Kritik
                            </span>
                          )}
                        </div>
                        <div className="text-slate-500 dark:text-slate-400 mt-0.5">
                          {item.detail}
                        </div>
                      </div>
                    </label>
                  );
                })}
              </div>
            </div>
          ))}
        </div>
      </section>
      )}
    </div>
  );
}
