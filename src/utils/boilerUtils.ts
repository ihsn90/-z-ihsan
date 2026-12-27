import {
  BoilerBrand,
  BoilerModel,
  BoilerParameter,
  BoilerType,
  CustomParamOverride,
  CustomerServiceRecord,
  FaultCategory,
  FaultCode,
  FaultSeverity,
  FieldNote,
  ModelMenuGuide,
  NtcCurvePoint,
  ParameterCategory,
  ServiceMenuGuide,
  ServicePhoto,
  ServiceRecordStatus,
  ServiceRecordType,
} from '../types/boiler';

/** Türkçe karakter duyarsız ve noktalama-toleranslı arama normalizasyonu */
export function normalizeTr(input: string): string {
  return input
    .toLocaleLowerCase('tr-TR')
    .replace(/ğ/g, 'g')
    .replace(/ü/g, 'u')
    .replace(/ş/g, 's')
    .replace(/ı/g, 'i')
    .replace(/ö/g, 'o')
    .replace(/ç/g, 'c')
    .replace(/[^a-z0-9\s.-]/g, ' ')
    .replace(/\s+/g, ' ')
    .trim();
}

/** Arıza kodu karşılaştırmasında nokta/tire/boşlukları temizler (örn: F.28 == F28) */
export function compactCode(code: string): string {
  return normalizeTr(code).replace(/[.\-\s]/g, '');
}

/** "24/28 kW" -> 28, "24 kW" -> 24 olarak sayısal sıralama anahtarı üretir */
export function parseKwSortValue(kwLabel: string): number {
  const nums = kwLabel.match(/\d+/g);
  if (!nums || nums.length === 0) return 0;
  return Number(nums[nums.length - 1]);
}

export function getAllKwOptions(brands: BoilerBrand[]): string[] {
  const set = new Set<string>();
  for (const b of brands) {
    for (const m of b.models) {
      for (const kw of m.kwOptions) {
        set.add(kw);
      }
    }
  }
  return Array.from(set).sort((a, b) => {
    const diff = parseKwSortValue(a) - parseKwSortValue(b);
    return diff !== 0 ? diff : a.localeCompare(b, 'tr');
  });
}

export function getBrandKwOptions(brand: BoilerBrand): string[] {
  const set = new Set<string>();
  for (const m of brand.models) {
    for (const kw of m.kwOptions) {
      set.add(kw);
    }
  }
  return Array.from(set).sort((a, b) => {
    const diff = parseKwSortValue(a) - parseKwSortValue(b);
    return diff !== 0 ? diff : a.localeCompare(b, 'tr');
  });
}

export interface ModelVariantRow {
  key: string;
  brand: BoilerBrand;
  model: BoilerModel;
  kw: string;
  faultCount: number;
}

export interface ModelCatalogFilterOptions {
  brandId: string | 'all';
  modelId: string | 'all';
  type: BoilerType | 'all';
  kw: string | 'all';
  query: string;
}

/** Marka, model ve bireysel kW kapasitesini ayrı satırlar halinde süzer */
export function filterModelCatalog(
  brands: BoilerBrand[],
  faultCodes: FaultCode[],
  options: ModelCatalogFilterOptions
): ModelVariantRow[] {
  const normalizedQuery = normalizeTr(options.query);
  const rows: ModelVariantRow[] = [];

  for (const brand of brands) {
    if (options.brandId !== 'all' && brand.id !== options.brandId) continue;

    for (const model of brand.models) {
      if (options.modelId !== 'all' && model.id !== options.modelId) continue;
      if (options.type !== 'all' && model.type !== options.type) continue;

      const faultCount = faultCodes.filter(
        (fc) =>
          fc.brandId === brand.id &&
          (fc.modelIds.length === 0 || fc.modelIds.includes(model.id))
      ).length;

      for (const kw of model.kwOptions) {
        if (options.kw !== 'all' && kw !== options.kw) continue;

        if (normalizedQuery) {
          const hay = normalizeTr(
            `${brand.name} ${brand.shortName} ${model.name} ${model.type} ${kw} ${brand.country}`
          );
          if (!normalizedQuery.split(' ').every((token) => hay.includes(token))) {
            continue;
          }
        }

        rows.push({
          key: `${brand.id}-${model.id}-${kw}`,
          brand,
          model,
          kw,
          faultCount,
        });
      }
    }
  }

  return rows;
}

export interface FaultFilterOptions {
  brandId: string | 'all';
  modelId: string | 'all';
  kw?: string | 'all';
  category: FaultCategory | 'all';
  severity: FaultSeverity | 'all';
  query: string;
  onlyFavorites?: boolean;
  favoriteIds?: string[];
}

export function filterAndRankFaultCodes(
  codes: FaultCode[],
  brands: BoilerBrand[],
  options: FaultFilterOptions
): FaultCode[] {
  const brandMap = new Map(brands.map((b) => [b.id, b]));
  const normalizedQuery = normalizeTr(options.query);
  const compactQuery = compactCode(options.query);
  const favoriteSet = new Set(options.favoriteIds ?? []);

  // Belirli bir kW seçildiyse o kW değerini destekleyen modellerin kümesini oluştur
  let kwAllowedModelIds: Set<string> | null = null;
  if (options.kw && options.kw !== 'all') {
    kwAllowedModelIds = new Set<string>();
    for (const b of brands) {
      if (options.brandId !== 'all' && b.id !== options.brandId) continue;
      for (const m of b.models) {
        if (m.kwOptions.includes(options.kw)) {
          kwAllowedModelIds.add(m.id);
        }
      }
    }
  }

  const matched = codes.filter((fc) => {
    if (options.brandId !== 'all' && fc.brandId !== options.brandId) return false;
    if (
      options.modelId !== 'all' &&
      fc.modelIds.length > 0 &&
      !fc.modelIds.includes(options.modelId)
    ) {
      return false;
    }
    if (kwAllowedModelIds) {
      const brand = brandMap.get(fc.brandId);
      const brandHasKw = brand?.models.some((m) => kwAllowedModelIds!.has(m.id));
      if (!brandHasKw) return false;
      if (
        fc.modelIds.length > 0 &&
        !fc.modelIds.some((mid) => kwAllowedModelIds!.has(mid))
      ) {
        return false;
      }
    }
    if (options.category !== 'all' && fc.category !== options.category) return false;
    if (options.severity !== 'all' && fc.severity !== options.severity) return false;
    if (options.onlyFavorites && !favoriteSet.has(fc.id)) return false;

    if (!normalizedQuery) return true;

    const brand = brandMap.get(fc.brandId);
    const haystack = normalizeTr(
      [
        fc.code,
        compactCode(fc.code),
        brand?.name ?? '',
        brand?.shortName ?? '',
        fc.title,
        fc.summary,
        fc.causes.join(' '),
        fc.steps.join(' '),
        fc.partsToCheck.join(' '),
        fc.technicianTip ?? '',
      ].join(' ')
    );

    if (compactQuery && compactCode(fc.code).includes(compactQuery)) return true;
    return normalizedQuery.split(' ').every((token) => haystack.includes(token));
  });

  if (!normalizedQuery) {
    return [...matched].sort((a, b) => {
      const bA = brandMap.get(a.brandId)?.name ?? a.brandId;
      const bB = brandMap.get(b.brandId)?.name ?? b.brandId;
      if (bA !== bB) return bA.localeCompare(bB, 'tr');
      return a.code.localeCompare(b.code, 'tr', { numeric: true });
    });
  }

  return [...matched].sort((a, b) => {
    const score = (fc: FaultCode): number => {
      const cCode = compactCode(fc.code);
      if (cCode === compactQuery) return 100;
      if (compactQuery && cCode.startsWith(compactQuery)) return 80;
      if (compactQuery && cCode.includes(compactQuery)) return 60;
      if (normalizeTr(fc.title).includes(normalizedQuery)) return 40;
      return 10;
    };
    const diff = score(b) - score(a);
    if (diff !== 0) return diff;
    return a.code.localeCompare(b.code, 'tr', { numeric: true });
  });
}

export interface ParameterFilterOptions {
  brandId: string;
  modelId: string | 'all';
  category: ParameterCategory | 'all';
  query: string;
}

export function filterParameters(
  params: BoilerParameter[],
  options: ParameterFilterOptions
): BoilerParameter[] {
  const normalizedQuery = normalizeTr(options.query);
  const compactQuery = compactCode(options.query);

  return params.filter((p) => {
    if (p.brandId !== options.brandId) return false;
    if (
      options.modelId !== 'all' &&
      p.modelIds.length > 0 &&
      !p.modelIds.includes(options.modelId)
    ) {
      return false;
    }
    if (options.category !== 'all' && p.category !== options.category) return false;
    if (!normalizedQuery) return true;

    const haystack = normalizeTr(`${p.code} ${p.name} ${p.description} ${p.unit}`);
    if (compactQuery && compactCode(p.code).includes(compactQuery)) return true;
    return normalizedQuery.split(' ').every((token) => haystack.includes(token));
  });
}

export type InsulationLevel = 'good' | 'medium' | 'poor';
export type EmitterType = 'radiator' | 'underfloor';

export interface HeatingEstimate {
  estimatedLossKw: number;
  recommendedBoilerKw: number;
  suggestedPowerLimitPct: number;
  suggestedMaxSupplyTempC: number;
  recommendedDeltaTC: string;
}

export function estimateHeatingCapacity(
  areaM2: number,
  insulation: InsulationLevel,
  emitter: EmitterType
): HeatingEstimate {
  const safeArea = Math.max(20, Math.min(600, Number.isFinite(areaM2) ? areaM2 : 100));
  const wPerM2 = insulation === 'good' ? 65 : insulation === 'medium' ? 90 : 120;
  const emitterMultiplier = emitter === 'underfloor' ? 0.92 : 1.0;

  const lossKw = Number(((safeArea * wPerM2 * emitterMultiplier) / 1000).toFixed(1));

  let recommendedBoilerKw = 24;
  if (lossKw > 28) recommendedBoilerKw = 35;
  else if (lossKw > 22) recommendedBoilerKw = 30;
  else if (lossKw > 17) recommendedBoilerKw = 28;

  const rawPct = Math.round((lossKw / recommendedBoilerKw) * 100);
  const suggestedPowerLimitPct = Math.max(35, Math.min(100, rawPct));

  return {
    estimatedLossKw: lossKw,
    recommendedBoilerKw,
    suggestedPowerLimitPct,
    suggestedMaxSupplyTempC: emitter === 'underfloor' ? 45 : 65,
    recommendedDeltaTC: emitter === 'underfloor' ? '5 – 8 °C' : '15 – 20 °C',
  };
}

export function lookupNtcResistance(
  points: NtcCurvePoint[],
  tempC: number,
  nominal: '10k' | '12k' | '20k'
): number {
  if (points.length === 0) return 0;
  const sorted = [...points].sort((a, b) => a.tempC - b.tempC);
  const key = nominal === '10k' ? 'ohm10k' : nominal === '12k' ? 'ohm12k' : 'ohm20k';

  if (tempC <= sorted[0].tempC) return sorted[0][key];
  if (tempC >= sorted[sorted.length - 1].tempC) return sorted[sorted.length - 1][key];

  for (let i = 0; i < sorted.length - 1; i++) {
    const low = sorted[i];
    const high = sorted[i + 1];
    if (tempC >= low.tempC && tempC <= high.tempC) {
      const ratio = (tempC - low.tempC) / (high.tempC - low.tempC);
      return Math.round(low[key] + ratio * (high[key] - low[key]));
    }
  }
  return sorted[0][key];
}

export function formatOhm(ohm: number): string {
  if (ohm >= 1000) {
    return `${(ohm / 1000).toFixed(2).replace('.', ',')} kΩ`;
  }
  return `${Math.round(ohm)} Ω`;
}

export function formatFaultSummary(
  fault: FaultCode,
  brandName: string,
  modelNames: string[],
  selectedKw?: string
): string {
  const modelsText = modelNames.length > 0 ? modelNames.join(', ') : 'Tüm Seriler';
  const kwText = selectedKw && selectedKw !== 'all' ? ` · ${selectedKw}` : '';
  return [
    `${brandName} (${modelsText}${kwText}) — Arıza Kodu: ${fault.code}`,
    fault.title,
    `Özet: ${fault.summary}`,
    `Reset: ${fault.resetRequired ? 'Gerekir' : 'Otomatik düzelebilir'}`,
    '',
    'Kontrol Sırası:',
    ...fault.steps.map((s, idx) => `${idx + 1}. ${s}`),
    '',
    `Kontrol Edilecek Parçalar: ${fault.partsToCheck.join(', ')}`,
    '',
    'Öz Isıtma Sistemleri · İhsan Öz · 0505 944 04 42',
  ].join('\n');
}

export function getModelMenuGuide(
  guide: ServiceMenuGuide | undefined,
  modelId: string | 'all'
): ModelMenuGuide | null {
  if (!guide?.modelGuides || modelId === 'all') return null;
  return guide.modelGuides.find((mg) => mg.modelIds.includes(modelId)) ?? null;
}

export function formatParameterSummary(
  brandName: string,
  params: BoilerParameter[],
  overrides: Record<string, CustomParamOverride>,
  selectedKw?: string,
  menuGuide?: {
    label: string;
    keyCombo?: string;
    accessCode?: string;
    entrySteps: string[];
    exitSteps: string;
  }
): string {
  const kwText = selectedKw && selectedKw !== 'all' ? ` (${selectedKw})` : '';
  const lines = [`${brandName}${kwText} — Servis Parametre Özeti`, ''];
  if (menuGuide) {
    lines.push(`Giriş (${menuGuide.label}):`);
    if (menuGuide.keyCombo) lines.push(`Tuşlar: ${menuGuide.keyCombo}`);
    if (menuGuide.accessCode) lines.push(`Şifre / Erişim: ${menuGuide.accessCode}`);
    menuGuide.entrySteps.forEach((step, idx) => {
      lines.push(`${idx + 1}. ${step}`);
    });
    lines.push(`Çıkış: ${menuGuide.exitSteps}`, '');
  }
  for (const p of params) {
    const custom = overrides[p.id];
    const applied = custom?.appliedValue ? ` | Uygulanan: ${custom.appliedValue}` : '';
    const note = custom?.note ? ` (${custom.note})` : '';
    lines.push(`${p.code} · ${p.name} — Fabrika: ${p.factoryDefault} / Saha: ${p.recommendedField}${applied}${note}`);
  }
  lines.push('', 'Öz Isıtma Sistemleri · İhsan Öz · 0505 944 04 42');
  return lines.join('\n');
}

export interface NoteDraft {
  brandId: string;
  modelId: string;
  powerKw: string;
  faultCode: string;
  title: string;
  solution: string;
  parameterNote: string;
  customerLocation: string;
}

export interface NoteValidationResult {
  valid: boolean;
  errors: Partial<Record<keyof NoteDraft, string>>;
}

export function validateNoteDraft(draft: NoteDraft): NoteValidationResult {
  const errors: Partial<Record<keyof NoteDraft, string>> = {};
  if (!draft.brandId.trim()) errors.brandId = 'Marka seçin.';
  if (!draft.title.trim()) errors.title = 'Kısa başlık veya arıza özeti girin.';
  if (!draft.solution.trim()) errors.solution = 'Uygulanan çözüm veya saha notu yazın.';
  return {
    valid: Object.keys(errors).length === 0,
    errors,
  };
}

export function filterNotes(
  notes: FieldNote[],
  brands: BoilerBrand[],
  brandId: string | 'all',
  query: string
): FieldNote[] {
  const brandMap = new Map(brands.map((b) => [b.id, b]));
  const normalizedQuery = normalizeTr(query);
  return notes
    .filter((n) => {
      if (brandId !== 'all' && n.brandId !== brandId) return false;
      if (!normalizedQuery) return true;
      const brand = brandMap.get(n.brandId);
      const model = brand?.models.find((m) => m.id === n.modelId);
      const hay = normalizeTr(
        `${brand?.name ?? ''} ${model?.name ?? ''} ${n.powerKw ?? ''} ${n.faultCode} ${n.title} ${n.solution} ${n.parameterNote} ${n.customerLocation}`
      );
      return normalizedQuery.split(' ').every((token) => hay.includes(token));
    })
    .sort((a, b) => b.updatedAt.localeCompare(a.updatedAt));
}

export function safeReadStorage<T>(key: string, fallback: T): T {
  try {
    const raw = window.localStorage.getItem(key);
    if (!raw) return fallback;
    return JSON.parse(raw) as T;
  } catch {
    return fallback;
  }
}

export function safeWriteStorage<T>(key: string, value: T): void {
  try {
    window.localStorage.setItem(key, JSON.stringify(value));
  } catch {
    // depolama kotası veya gizli sekme durumunda sessiz geç
  }
}

export interface CustomerRecordDraft {
  recordType: ServiceRecordType;
  status: ServiceRecordStatus;
  serviceDate: string;
  nextMaintenanceDate: string;
  customerName: string;
  customerPhone: string;
  address: string;
  brandId: string;
  modelId: string;
  powerKw: string;
  faultCode: string;
  description: string;
  partsReplaced: string;
  priceText: string;
  laborCostText: string;
  partsCostText: string;
  warrantyDuration: string;
  warrantyEndDate: string;
  warrantyNote: string;
  photos: ServicePhoto[];
}

export interface CustomerRecordValidationResult {
  valid: boolean;
  errors: Partial<Record<keyof CustomerRecordDraft, string>>;
}

/** "10 000" / "10.000,50" / "10000 TL" -> 10000 / 10000.5 */
export function parseSpacedAmount(input: string): number {
  const cleaned = input
    .replace(/tl/gi, '')
    .replace(/₺/g, '')
    .replace(/\s+/g, '')
    .trim();
  if (!cleaned) return 0;
  // Hem nokta hem virgül varsa son virgül ondalıktır
  if (cleaned.includes(',') && cleaned.includes('.')) {
    const num = Number(cleaned.replace(/\./g, '').replace(',', '.'));
    return Number.isFinite(num) && num >= 0 ? num : 0;
  }
  if (cleaned.includes(',')) {
    const num = Number(cleaned.replace(',', '.'));
    return Number.isFinite(num) && num >= 0 ? num : 0;
  }
  // Birden fazla nokta binlik ayırıcıdır (ör. 1.000.000)
  const dotParts = cleaned.split('.');
  if (dotParts.length > 2) {
    const num = Number(dotParts.join(''));
    return Number.isFinite(num) && num >= 0 ? num : 0;
  }
  if (dotParts.length === 2 && dotParts[1].length === 3) {
    const num = Number(dotParts.join(''));
    return Number.isFinite(num) && num >= 0 ? num : 0;
  }
  const num = Number(cleaned);
  return Number.isFinite(num) && num >= 0 ? num : 0;
}

/** Yazarken para tutarını boşluklu binlik biçimde ayırır: "10000" -> "10 000" */
export function formatSpacedAmountInput(raw: string): string {
  const onlyValid = raw.replace(/[^\d.,]/g, '').replace(/\./g, '');
  if (!onlyValid) return '';
  const commaIdx = onlyValid.indexOf(',');
  const intRaw = commaIdx >= 0 ? onlyValid.slice(0, commaIdx) : onlyValid;
  const fracRaw =
    commaIdx >= 0
      ? onlyValid
          .slice(commaIdx + 1)
          .replace(/,/g, '')
          .slice(0, 2)
      : '';
  const trimmedInt = intRaw.replace(/^0+(?=\d)/, '');
  const grouped = (trimmedInt || (commaIdx >= 0 ? '0' : '')).replace(
    /\B(?=(\d{3})+(?!\d))/g,
    ' '
  );
  return commaIdx >= 0 ? `${grouped},${fracRaw}` : grouped;
}

/** 10000 -> "10 000 TL", 1250.5 -> "1 250,50 TL" */
export function formatTlSpaced(amount: number): string {
  const safe = Number.isFinite(amount) && amount >= 0 ? amount : 0;
  const hasDecimals = Math.round(safe * 100) % 100 !== 0;
  const fixed = hasDecimals ? safe.toFixed(2) : String(Math.round(safe));
  const [intPart, fracPart] = fixed.split('.');
  const grouped = intPart.replace(/\B(?=(\d{3})+(?!\d))/g, ' ');
  return fracPart ? `${grouped},${fracPart} TL` : `${grouped} TL`;
}

/** Kayıttaki işçilik + parça toplamını veya eski priceText değerini boşluklu biçimde döner */
export function getRecordTotalAmount(record: CustomerServiceRecord): number {
  const labor = typeof record.laborCost === 'number' ? record.laborCost : 0;
  const parts = typeof record.partsCost === 'number' ? record.partsCost : 0;
  if (labor > 0 || parts > 0) {
    return Number((labor + parts).toFixed(2));
  }
  return record.priceText ? parseSpacedAmount(record.priceText) : 0;
}

export function formatRecordPriceDisplay(record: CustomerServiceRecord): string {
  const total = getRecordTotalAmount(record);
  if (total > 0) return formatTlSpaced(total);
  return record.priceText?.trim() || '';
}

/** ISO tarihe (YYYY-MM-DD) ay ekler; ay sonu taşmalarını güvenli şekilde kırpar */
export function addMonthsToIsoDate(isoDate: string, months: number): string {
  if (!isoDate || !/^\d{4}-\d{2}-\d{2}$/.test(isoDate) || !Number.isFinite(months)) {
    return '';
  }
  const [y, m, d] = isoDate.split('-').map(Number);
  const dt = new Date(Date.UTC(y, m - 1 + months, d));
  const expectedMonth = (((m - 1 + months) % 12) + 12) % 12;
  if (dt.getUTCMonth() !== expectedMonth) {
    dt.setUTCDate(0);
  }
  return dt.toISOString().slice(0, 10);
}

/** İşlem tarihine göre garanti bitiş tarihini (YYYY-MM-DD) hesaplar */
export function calculateWarrantyEndDate(
  serviceDate: string,
  duration: string
): string {
  const monthsMap: Record<string, number> = {
    '6 Ay': 6,
    '1 Yıl': 12,
    '2 Yıl': 24,
    '3 Yıl': 36,
  };
  const addMonths = monthsMap[duration];
  if (!addMonths) return '';
  return addMonthsToIsoDate(serviceDate, addMonths);
}

export function formatDateTr(isoDate?: string): string {
  if (!isoDate) return '';
  const parts = isoDate.split('-');
  if (parts.length !== 3) return isoDate;
  return `${parts[2]}.${parts[1]}.${parts[0]}`;
}

export interface MeasurementVerdict {
  status: 'ok' | 'warn' | 'fail' | 'neutral';
  title: string;
  detail: string;
}

export function evaluateNumericRange(
  rawValue: string,
  min?: number,
  max?: number,
  unit = ''
): MeasurementVerdict {
  const trimmed = rawValue.trim();
  if (!trimmed) {
    return { status: 'neutral', title: 'Ölçüm girilmedi', detail: 'Değeri girerek kontrol edebilirsiniz.' };
  }
  const num = Number(trimmed.replace(',', '.').replace(/\s+/g, ''));
  if (!Number.isFinite(num)) {
    return { status: 'neutral', title: 'Sayısal değer girin', detail: 'Örnek: 230 veya 3,5' };
  }
  if (min !== undefined && num < min) {
    return {
      status: 'fail',
      title: 'Düşük Değer (Arıza Riski)',
      detail: `Ölçülen ${num} ${unit} alt sınırın (${min} ${unit}) altında.`,
    };
  }
  if (max !== undefined && num > max) {
    return {
      status: 'fail',
      title: 'Yüksek Değer (Arıza Riski)',
      detail: `Ölçülen ${num} ${unit} üst sınırın (${max} ${unit}) üzerinde.`,
    };
  }
  return {
    status: 'ok',
    title: 'Normal / Sağlam',
    detail: `Ölçülen ${num} ${unit} beklenen aralıkta.`,
  };
}

export function evaluatePressureSwitch(
  standbyNoOhmRaw: string,
  runningNoOhmRaw: string,
  pressurePaRaw: string
): MeasurementVerdict {
  const standby = standbyNoOhmRaw.trim()
    ? Number(standbyNoOhmRaw.replace(',', '.'))
    : NaN;
  const running = runningNoOhmRaw.trim()
    ? Number(runningNoOhmRaw.replace(',', '.'))
    : NaN;
  const pa = pressurePaRaw.trim() ? Number(pressurePaRaw.replace(',', '.')) : NaN;

  if (Number.isNaN(standby) && Number.isNaN(running) && Number.isNaN(pa)) {
    return {
      status: 'neutral',
      title: 'Değer bekleniyor',
      detail: 'Beklemede NO-C (açık olmalı), fan çalışırken NO-C (0–2 Ω) veya Pa değerini girin.',
    };
  }
  if (!Number.isNaN(standby) && standby < 10) {
    return {
      status: 'fail',
      title: 'Kontak Yapışmış',
      detail: 'Fan dururken NO-C kontağı kapalı okunuyor; prosestat değiştirilmelidir.',
    };
  }
  if (!Number.isNaN(running) && running > 5) {
    return {
      status: 'fail',
      title: 'Kontak Kapanmıyor',
      detail: 'Fan çalışırken NO-C direnci yüksek (>5 Ω); ventüri, silikon hortum veya prosestat arızalı.',
    };
  }
  if (!Number.isNaN(pa) && pa < 40) {
    return {
      status: 'warn',
      title: 'Düşük Basınç Farkı',
      detail: 'Ölçülen basınç düşük (<40 Pa); baca tıkanıklığı, kirli fan kanadı veya hortum çatlağı kontrol edin.',
    };
  }
  return {
    status: 'ok',
    title: 'Prosestat Sağlam',
    detail: 'Kontak davranışı ve/veya basınç farkı normal çalışma aralığında.',
  };
}

export function evaluateIgnitionMeasurement(
  ionizationUaRaw: string,
  neutralGroundVRaw: string,
  gapMmRaw: string
): MeasurementVerdict {
  const ua = ionizationUaRaw.trim() ? Number(ionizationUaRaw.replace(',', '.')) : NaN;
  const ngV = neutralGroundVRaw.trim() ? Number(neutralGroundVRaw.replace(',', '.')) : NaN;
  const gap = gapMmRaw.trim() ? Number(gapMmRaw.replace(',', '.')) : NaN;

  if (Number.isNaN(ua) && Number.isNaN(ngV) && Number.isNaN(gap)) {
    return {
      status: 'neutral',
      title: 'Değer bekleniyor',
      detail: 'İyonizasyon (µA), nötr-toprak (V AC) veya elektrot aralığını (mm) girin.',
    };
  }
  if (!Number.isNaN(ngV) && ngV > 2.5) {
    return {
      status: 'fail',
      title: 'Yüksek Nötr-Toprak Gerilimi',
      detail: `${ngV} V AC ölçüldü (>2,5 V); topraklama hattı ve nötr bağlantısı kontrol edilmelidir.`,
    };
  }
  if (!Number.isNaN(ua) && ua < 1.5) {
    return {
      status: 'fail',
      title: 'Zayıf / Yok İyonizasyon Akımı',
      detail: `${ua} µA ölçüldü (<1,5 µA); elektrodu temizleyin, porselen/kablo ve gaz-hava ayarını kontrol edin.`,
    };
  }
  if (!Number.isNaN(ua) && ua < 3.0) {
    return {
      status: 'warn',
      title: 'Sınırda Alev Sinyali',
      detail: `${ua} µA ölçüldü (1,5–3 µA); bakım ve elektrot temizliği önerilir.`,
    };
  }
  if (!Number.isNaN(gap) && (gap < 2.5 || gap > 5.0)) {
    return {
      status: 'warn',
      title: 'Elektrot Aralığı Düzeltilmeli',
      detail: `${gap} mm girildi; tipik ateşleme elektrotu boşluğu 3,0 – 4,5 mm arasındadır.`,
    };
  }
  return {
    status: 'ok',
    title: 'Ateşleme / İyonizasyon Sağlam',
    detail: 'Alev algılama akımı, elektrot boşluğu ve topraklama referansı normal.',
  };
}

export function evaluateGasValveCheck(
  staticMbarRaw: string,
  dynamicMbarRaw: string,
  coilOhmRaw: string
): MeasurementVerdict {
  const st = staticMbarRaw.trim() ? Number(staticMbarRaw.replace(',', '.')) : NaN;
  const dy = dynamicMbarRaw.trim() ? Number(dynamicMbarRaw.replace(',', '.')) : NaN;
  const ohm = coilOhmRaw.trim() ? Number(coilOhmRaw.replace(',', '.')) : NaN;

  if (Number.isNaN(st) && Number.isNaN(dy) && Number.isNaN(ohm)) {
    return {
      status: 'neutral',
      title: 'Değer bekleniyor',
      detail: 'Doğalgaz statik/dinamik basınç (mbar) veya valf bobin direncini (Ω) girin.',
    };
  }
  if (!Number.isNaN(dy) && (dy < 16 || dy > 25)) {
    return {
      status: 'fail',
      title: 'Dinamik Gaz Basıncı Aralık Dışı',
      detail: `${dy} mbar ölçüldü (normal: 18 – 23 mbar); sayaç regülatörü ve gaz hattını kontrol edin.`,
    };
  }
  if (!Number.isNaN(st) && (st < 18 || st > 28)) {
    return {
      status: 'warn',
      title: 'Statik Gaz Basıncı Sınır Dışı',
      detail: `${st} mbar ölçüldü (tipik doğalgaz: 20 – 25 mbar).`,
    };
  }
  if (!Number.isNaN(ohm) && (ohm < 10 || ohm > 15000)) {
    return {
      status: 'fail',
      title: 'Bobin Direnci Anormal',
      detail: `${ohm} Ω okundu; açık veya kısa devre şüphesi (modele göre modülasyon ~70–150 Ω, ana bobin ~1 000–6 000 Ω).`,
    };
  }
  return {
    status: 'ok',
    title: 'Gaz Besleme / Bobin Normal',
    detail: 'Girilen gaz basıncı ve/veya bobin direnci tipik çalışma aralığında.',
  };
}

export function validateCustomerRecordDraft(
  draft: CustomerRecordDraft
): CustomerRecordValidationResult {
  const errors: Partial<Record<keyof CustomerRecordDraft, string>> = {};
  if (!draft.customerName.trim()) errors.customerName = 'Müşteri adı soyadı girin.';
  if (!draft.serviceDate.trim()) errors.serviceDate = 'İşlem tarihi seçin.';
  if (!draft.brandId.trim()) errors.brandId = 'Kombi markası seçin.';
  if (!draft.description.trim()) {
    errors.description = 'Yapılan bakım veya arıza bilgisini yazın.';
  }
  return {
    valid: Object.keys(errors).length === 0,
    errors,
  };
}

export interface CustomerRecordFilterOptions {
  recordType: ServiceRecordType | 'all';
  status: ServiceRecordStatus | 'all';
  brandId: string | 'all';
  query: string;
}

export function filterCustomerRecords(
  records: CustomerServiceRecord[],
  brands: BoilerBrand[],
  options: CustomerRecordFilterOptions
): CustomerServiceRecord[] {
  const brandMap = new Map(brands.map((b) => [b.id, b]));
  const normalizedQuery = normalizeTr(options.query);
  const compactQuery = compactCode(options.query);

  return records
    .filter((rec) => {
      if (options.recordType !== 'all' && rec.recordType !== options.recordType) return false;
      if (options.status !== 'all' && rec.status !== options.status) return false;
      if (options.brandId !== 'all' && rec.brandId !== options.brandId) return false;
      if (!normalizedQuery) return true;

      const brand = brandMap.get(rec.brandId);
      const model = brand?.models.find((m) => m.id === rec.modelId);
      const hay = normalizeTr(
        [
          rec.customerName,
          rec.customerPhone,
          rec.address,
          brand?.name ?? '',
          model?.name ?? '',
          rec.powerKw ?? '',
          rec.faultCode ?? '',
          rec.description,
          rec.partsReplaced ?? '',
          rec.warrantyDuration ?? '',
          rec.warrantyNote ?? '',
          rec.priceText ?? '',
        ].join(' ')
      );
      if (compactQuery && rec.faultCode && compactCode(rec.faultCode).includes(compactQuery)) {
        return true;
      }
      return normalizedQuery.split(' ').every((token) => hay.includes(token));
    })
    .sort((a, b) => {
      const dateDiff = b.serviceDate.localeCompare(a.serviceDate);
      return dateDiff !== 0 ? dateDiff : b.updatedAt.localeCompare(a.updatedAt);
    });
}

export function formatCustomerRecordSummary(
  record: CustomerServiceRecord,
  brandName: string,
  modelName: string
): string {
  const typeLabel =
    record.recordType === 'maintenance'
      ? 'Kombi Bakımı'
      : record.recordType === 'fault'
        ? 'Arıza Servisi'
        : 'Montaj / Devreye Alma';
  const statusLabel =
    record.status === 'completed'
      ? 'Tamamlandı'
      : record.status === 'pending'
        ? 'Bekliyor'
        : 'Tekrar Kontrol';

  const deviceParts = [brandName];
  if (modelName) deviceParts.push(modelName);
  if (record.powerKw) deviceParts.push(record.powerKw);

  const lines = [
    `Servis Kaydı — ${typeLabel} (${statusLabel})`,
    `Müşteri: ${record.customerName}`,
  ];
  if (record.customerPhone) lines.push(`Telefon: ${record.customerPhone}`);
  if (record.address) lines.push(`Adres: ${record.address}`);
  lines.push(`Tarih: ${formatDateTr(record.serviceDate)}`);
  lines.push(`Cihaz: ${deviceParts.join(' · ')}`);
  if (record.faultCode) lines.push(`Arıza Kodu: ${record.faultCode}`);
  lines.push(`Yapılan İşlem: ${record.description}`);
  if (record.partsReplaced) lines.push(`Değişen Parçalar: ${record.partsReplaced}`);
  if (record.warrantyDuration) {
    const endTxt = record.warrantyEndDate
      ? ` (Bitiş: ${formatDateTr(record.warrantyEndDate)})`
      : '';
    lines.push(`Parça Garantisi: ${record.warrantyDuration}${endTxt}`);
    if (record.warrantyNote) lines.push(`Garanti Notu: ${record.warrantyNote}`);
  }
  if (typeof record.laborCost === 'number' && record.laborCost > 0) {
    lines.push(`İşçilik: ${formatTlSpaced(record.laborCost)}`);
  }
  if (typeof record.partsCost === 'number' && record.partsCost > 0) {
    lines.push(`Parça Tutarı: ${formatTlSpaced(record.partsCost)}`);
  }
  const priceDisplay = formatRecordPriceDisplay(record);
  if (priceDisplay) lines.push(`Toplam Tutar: ${priceDisplay}`);
  if (record.nextMaintenanceDate) {
    lines.push(`Sonraki Bakım Tarihi: ${formatDateTr(record.nextMaintenanceDate)}`);
  }
  if (record.photos.length > 0) {
    lines.push(`Ekli Fotoğraf: ${record.photos.length} adet`);
  }
  lines.push('', 'Öz Isıtma Sistemleri · İhsan Öz · 0505 944 04 42');
  return lines.join('\n');
}

export interface CustomerProfileSummary {
  key: string;
  customerName: string;
  customerPhone: string;
  address: string;
  primaryBrandId: string;
  primaryModelId: string;
  primaryPowerKw: string;
  visits: CustomerServiceRecord[];
  totalVisits: number;
  maintenanceCount: number;
  faultCount: number;
  installationCount: number;
  photoCount: number;
  totalSpent: number;
  firstVisitDate: string;
  lastVisitDate: string;
  lastMaintenanceDate: string;
  nextMaintenanceDate: string;
}

/** Aynı müşterinin tüm bakım/arıza ziyaretlerini tek profil anahtarı altında birleştirir */
export function getCustomerKey(record: {
  customerName: string;
  customerPhone?: string;
}): string {
  const normName = normalizeTr(record.customerName);
  const digitsPhone = (record.customerPhone ?? '').replace(/\D+/g, '').slice(-10);
  return digitsPhone ? `${normName}|${digitsPhone}` : normName;
}

export function groupRecordsByCustomer(
  records: CustomerServiceRecord[]
): CustomerProfileSummary[] {
  const map = new Map<string, CustomerServiceRecord[]>();
  for (const rec of records) {
    const key = getCustomerKey(rec);
    const list = map.get(key) ?? [];
    list.push(rec);
    map.set(key, list);
  }

  const summaries: CustomerProfileSummary[] = [];
  for (const [key, list] of map.entries()) {
    const sortedDesc = [...list].sort((a, b) => {
      const dateDiff = b.serviceDate.localeCompare(a.serviceDate);
      return dateDiff !== 0 ? dateDiff : b.updatedAt.localeCompare(a.updatedAt);
    });
    const latest = sortedDesc[0];
    const earliest = sortedDesc[sortedDesc.length - 1];
    const lastMaint =
      sortedDesc.find((r) => r.recordType === 'maintenance')?.serviceDate ?? '';
    const nextMaint =
      sortedDesc.find((r) => Boolean(r.nextMaintenanceDate))?.nextMaintenanceDate ?? '';

    let maintenanceCount = 0;
    let faultCount = 0;
    let installationCount = 0;
    let photoCount = 0;
    let totalSpent = 0;

    for (const r of sortedDesc) {
      if (r.recordType === 'maintenance') maintenanceCount += 1;
      else if (r.recordType === 'fault') faultCount += 1;
      else installationCount += 1;
      photoCount += r.photos.length;
      totalSpent += getRecordTotalAmount(r);
    }

    summaries.push({
      key,
      customerName: latest.customerName,
      customerPhone: sortedDesc.find((r) => r.customerPhone.trim())?.customerPhone ?? '',
      address: sortedDesc.find((r) => r.address.trim())?.address ?? '',
      primaryBrandId: latest.brandId,
      primaryModelId: latest.modelId,
      primaryPowerKw: latest.powerKw ?? '',
      visits: sortedDesc,
      totalVisits: sortedDesc.length,
      maintenanceCount,
      faultCount,
      installationCount,
      photoCount,
      totalSpent: Number(totalSpent.toFixed(2)),
      firstVisitDate: earliest.serviceDate,
      lastVisitDate: latest.serviceDate,
      lastMaintenanceDate: lastMaint,
      nextMaintenanceDate: nextMaint,
    });
  }

  return summaries.sort((a, b) => {
    const diff = b.lastVisitDate.localeCompare(a.lastVisitDate);
    return diff !== 0 ? diff : a.customerName.localeCompare(b.customerName, 'tr');
  });
}

export type MaintenanceDueStatus = 'overdue' | 'due_soon' | 'upcoming' | 'none';

export interface CustomerMaintenanceInfo {
  status: MaintenanceDueStatus;
  nextDate: string;
  basedOnDate: string;
  basedOnType: 'explicit' | 'maintenance' | 'visit' | 'none';
  isAutoCalculated: boolean;
  daysRemaining: number | null;
  statusLabel: string;
}

/** ISO (YYYY-MM-DD) tarihleri UTC gece yarısı üzerinden gün farkına çevirir */
function diffIsoDays(fromIso: string, toIso: string): number {
  const [fy, fm, fd] = fromIso.split('-').map(Number);
  const [ty, tm, td] = toIso.split('-').map(Number);
  const fromUtc = Date.UTC(fy, fm - 1, fd);
  const toUtc = Date.UTC(ty, tm - 1, td);
  return Math.round((toUtc - fromUtc) / 86_400_000);
}

/**
 * Müşterinin periyodik bakım durumunu hesaplar.
 * Kayıtta açıkça girilmiş sonraki bakım tarihi varsa onu kullanır;
 * yoksa son bakım tarihine (bakım kaydı yoksa son ziyarete) 12 ay ekler.
 */
export function getCustomerMaintenanceInfo(
  profile: Pick<
    CustomerProfileSummary,
    'nextMaintenanceDate' | 'lastMaintenanceDate' | 'lastVisitDate'
  >,
  todayIso: string = new Date().toISOString().slice(0, 10),
  dueSoonDays = 30
): CustomerMaintenanceInfo {
  let nextDate = '';
  let basedOnDate = '';
  let basedOnType: CustomerMaintenanceInfo['basedOnType'] = 'none';
  let isAutoCalculated = false;

  if (profile.nextMaintenanceDate && /^\d{4}-\d{2}-\d{2}$/.test(profile.nextMaintenanceDate)) {
    nextDate = profile.nextMaintenanceDate;
    basedOnDate = profile.lastMaintenanceDate || profile.lastVisitDate;
    basedOnType = 'explicit';
  } else if (
    profile.lastMaintenanceDate &&
    /^\d{4}-\d{2}-\d{2}$/.test(profile.lastMaintenanceDate)
  ) {
    nextDate = addMonthsToIsoDate(profile.lastMaintenanceDate, 12);
    basedOnDate = profile.lastMaintenanceDate;
    basedOnType = 'maintenance';
    isAutoCalculated = true;
  } else if (profile.lastVisitDate && /^\d{4}-\d{2}-\d{2}$/.test(profile.lastVisitDate)) {
    nextDate = addMonthsToIsoDate(profile.lastVisitDate, 12);
    basedOnDate = profile.lastVisitDate;
    basedOnType = 'visit';
    isAutoCalculated = true;
  }

  if (!nextDate || !/^\d{4}-\d{2}-\d{2}$/.test(todayIso)) {
    return {
      status: 'none',
      nextDate: '',
      basedOnDate: '',
      basedOnType: 'none',
      isAutoCalculated: false,
      daysRemaining: null,
      statusLabel: 'Tarih yok',
    };
  }

  const daysRemaining = diffIsoDays(todayIso, nextDate);
  if (daysRemaining < 0) {
    return {
      status: 'overdue',
      nextDate,
      basedOnDate,
      basedOnType,
      isAutoCalculated,
      daysRemaining,
      statusLabel: `${Math.abs(daysRemaining)} gün gecikti`,
    };
  }
  if (daysRemaining === 0) {
    return {
      status: 'due_soon',
      nextDate,
      basedOnDate,
      basedOnType,
      isAutoCalculated,
      daysRemaining: 0,
      statusLabel: 'Bugün bakım zamanı',
    };
  }
  if (daysRemaining <= dueSoonDays) {
    return {
      status: 'due_soon',
      nextDate,
      basedOnDate,
      basedOnType,
      isAutoCalculated,
      daysRemaining,
      statusLabel: `${daysRemaining} gün kaldı`,
    };
  }
  return {
    status: 'upcoming',
    nextDate,
    basedOnDate,
    basedOnType,
    isAutoCalculated,
    daysRemaining,
    statusLabel: `${daysRemaining} gün kaldı`,
  };
}

/** WhatsApp / SMS için hazır Türkçe periyodik bakım hatırlatma metni */
export function formatMaintenanceReminderMessage(
  profile: Pick<CustomerProfileSummary, 'customerName' | 'primaryPowerKw'>,
  brandName: string,
  modelName: string,
  info: CustomerMaintenanceInfo
): string {
  const device = [brandName, modelName, profile.primaryPowerKw].filter(Boolean).join(' ');
  const datePart = info.nextDate ? formatDateTr(info.nextDate) : 'bu dönem';
  const urgency =
    info.status === 'overdue'
      ? `(${datePart} tarihinde dolmuş görünüyor)`
      : info.status === 'due_soon'
        ? `(planlanan tarih: ${datePart})`
        : `(sonraki bakım tarihi: ${datePart})`;

  return [
    `Merhaba ${profile.customerName},`,
    `${device} kombinizin yıllık periyodik bakım zamanı gelmiştir ${urgency}.`,
    'Düzenli bakım; yakıt tasarrufu, güvenli çalışma ve kış öncesi arızaların önlenmesi açısından önemlidir.',
    'Uygun gün ve saatinizi iletirseniz randevu oluşturabiliriz.',
    '',
    'Öz Isıtma Sistemleri · İhsan Öz · 0505 944 04 42',
  ].join('\n');
}

export function getPcbProfileForModel<
  T extends { brandId: string; modelIds: string[] }
>(profiles: T[], brandId: string, modelId: string | 'all'): T | null {
  const brandProfiles = profiles.filter((p) => p.brandId === brandId);
  if (brandProfiles.length === 0) return null;
  if (modelId !== 'all') {
    const exact = brandProfiles.find((p) => p.modelIds.includes(modelId));
    if (exact) return exact;
  }
  return brandProfiles[0];
}

