import { useMemo, useRef, useState } from 'react';
import {
  AlertTriangle,
  ArrowLeft,
  BellRing,
  Calendar,
  CalendarClock,
  Camera,
  Check,
  Clock,
  Copy,
  Download,
  Edit3,
  FileCode2,
  FileDown,
  MapPin,
  Phone,
  Plus,
  Search,
  ShieldCheck,
  Trash2,
  Upload,
  Users,
  Wrench,
  X,
} from 'lucide-react';
import {
  BoilerBrand,
  CustomerServiceRecord,
  ServicePhoto,
  ServiceRecordStatus,
  ServiceRecordType,
} from '../types/boiler';
import {
  OWNER_BRANDING,
  SERVICE_RECORD_STATUS_LABELS,
  SERVICE_RECORD_TYPE_LABELS,
} from '../data/brands';
import { OWNER_LOGO_URL } from '../data/brandAssets';
import {
  CustomerMaintenanceInfo,
  CustomerProfileSummary,
  filterCustomerRecords,
  formatCustomerRecordSummary,
  formatDateTr,
  formatMaintenanceReminderMessage,
  formatRecordPriceDisplay,
  formatTlSpaced,
  getCustomerKey,
  getCustomerMaintenanceInfo,
  groupRecordsByCustomer,
} from '../utils/boilerUtils';
import {
  buildCustomerArchiveHtml,
  buildCustomerReportHtml,
  downloadCustomerPdf,
  downloadHtmlFile,
  imageUrlToDataUrl,
} from '../utils/reportExport';

interface CustomersViewProps {
  brands: BoilerBrand[];
  records: CustomerServiceRecord[];
  isLoading: boolean;
  onAddRecord: () => void;
  onAddVisitForCustomer: (
    profile: CustomerProfileSummary,
    recordType: 'maintenance' | 'fault'
  ) => void;
  onEditRecord: (record: CustomerServiceRecord) => void;
  onDeleteRecord: (recordId: string) => void;
  onImportRecords: (imported: CustomerServiceRecord[]) => void;
}

const TYPE_FILTERS: (ServiceRecordType | 'all')[] = [
  'all',
  'maintenance',
  'fault',
  'installation',
];

const STATUS_FILTERS: (ServiceRecordStatus | 'all')[] = [
  'all',
  'completed',
  'pending',
  'followup',
];

export function CustomersView({
  brands,
  records,
  isLoading,
  onAddRecord,
  onAddVisitForCustomer,
  onEditRecord,
  onDeleteRecord,
  onImportRecords,
}: CustomersViewProps) {
  const [query, setQuery] = useState('');
  const [typeFilter, setTypeFilter] = useState<ServiceRecordType | 'all'>('all');
  const [statusFilter, setStatusFilter] = useState<ServiceRecordStatus | 'all'>('all');
  const [brandFilter, setBrandFilter] = useState<string | 'all'>('all');
  const [viewMode, setViewMode] = useState<'profiles' | 'records'>('profiles');
  const [onlyDueMaintenance, setOnlyDueMaintenance] = useState(false);
  const [selectedCustomerKey, setSelectedCustomerKey] = useState<string | null>(null);
  const [copiedId, setCopiedId] = useState<string | null>(null);
  const [copiedReminderKey, setCopiedReminderKey] = useState<string | null>(null);
  const [confirmDeleteId, setConfirmDeleteId] = useState<string | null>(null);
  const [lightbox, setLightbox] = useState<{
    photo: ServicePhoto;
    customerName: string;
  } | null>(null);
  const [importFeedback, setImportFeedback] = useState<string | null>(null);
  const [pdfBusyId, setPdfBusyId] = useState<string | null>(null);
  const [exportFeedback, setExportFeedback] = useState<string | null>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);

  const todayIso = useMemo(() => new Date().toISOString().slice(0, 10), []);

  const brandMap = useMemo(
    () => new Map(brands.map((b) => [b.id, b])),
    [brands]
  );

  const allProfiles = useMemo(
    () => groupRecordsByCustomer(records),
    [records]
  );

  const maintenanceByKey = useMemo(() => {
    const map = new Map<string, CustomerMaintenanceInfo>();
    for (const p of allProfiles) {
      map.set(p.key, getCustomerMaintenanceInfo(p, todayIso));
    }
    return map;
  }, [allProfiles, todayIso]);

  const dueMaintenanceProfiles = useMemo(() => {
    return allProfiles
      .map((profile) => ({
        profile,
        info: maintenanceByKey.get(profile.key) ?? getCustomerMaintenanceInfo(profile, todayIso),
      }))
      .filter((item) => item.info.status === 'overdue' || item.info.status === 'due_soon')
      .sort((a, b) => (a.info.daysRemaining ?? 9999) - (b.info.daysRemaining ?? 9999));
  }, [allProfiles, maintenanceByKey, todayIso]);

  const activeProfile = useMemo(
    () =>
      selectedCustomerKey
        ? allProfiles.find((p) => p.key === selectedCustomerKey) ?? null
        : null,
    [allProfiles, selectedCustomerKey]
  );

  const filteredRecords = useMemo(
    () =>
      filterCustomerRecords(records, brands, {
        recordType: typeFilter,
        status: statusFilter,
        brandId: brandFilter,
        query,
      }),
    [records, brands, typeFilter, statusFilter, brandFilter, query]
  );

  const filteredProfiles = useMemo(() => {
    const grouped = groupRecordsByCustomer(filteredRecords);
    if (!onlyDueMaintenance) return grouped;
    return grouped
      .filter((p) => {
        const info = maintenanceByKey.get(p.key);
        return info?.status === 'overdue' || info?.status === 'due_soon';
      })
      .sort((a, b) => {
        const da = maintenanceByKey.get(a.key)?.daysRemaining ?? 9999;
        const db = maintenanceByKey.get(b.key)?.daysRemaining ?? 9999;
        return da - db;
      });
  }, [filteredRecords, onlyDueMaintenance, maintenanceByKey]);

  const stats = useMemo(() => {
    let maintenance = 0;
    let fault = 0;
    let photoCount = 0;
    for (const rec of records) {
      if (rec.recordType === 'maintenance') maintenance += 1;
      if (rec.recordType === 'fault') fault += 1;
      photoCount += rec.photos.length;
    }
    let overdueCount = 0;
    let dueSoonCount = 0;
    for (const item of dueMaintenanceProfiles) {
      if (item.info.status === 'overdue') overdueCount += 1;
      if (item.info.status === 'due_soon') dueSoonCount += 1;
    }
    return {
      customerCount: allProfiles.length,
      total: records.length,
      maintenance,
      fault,
      photoCount,
      overdueCount,
      dueSoonCount,
    };
  }, [records, allProfiles.length, dueMaintenanceProfiles]);

  const handleCopyReminder = async (
    profile: CustomerProfileSummary,
    info: CustomerMaintenanceInfo
  ) => {
    const brand = brandMap.get(profile.primaryBrandId);
    const model = brand?.models.find((m) => m.id === profile.primaryModelId);
    const message = formatMaintenanceReminderMessage(
      profile,
      brand?.name ?? profile.primaryBrandId,
      model?.name ?? '',
      info
    );
    try {
      await navigator.clipboard.writeText(message);
      setCopiedReminderKey(profile.key);
      setExportFeedback(`${profile.customerName} için bakım hatırlatma mesajı kopyalandı.`);
      setTimeout(
        () => setCopiedReminderKey((curr) => (curr === profile.key ? null : curr)),
        2000
      );
    } catch {
      setCopiedReminderKey(null);
    }
  };

  const handleCopySummary = async (record: CustomerServiceRecord) => {
    const brand = brandMap.get(record.brandId);
    const model = brand?.models.find((m) => m.id === record.modelId);
    const text = formatCustomerRecordSummary(
      record,
      brand?.name ?? record.brandId,
      model?.name ?? ''
    );
    try {
      await navigator.clipboard.writeText(text);
      setCopiedId(record.id);
      setTimeout(() => setCopiedId((curr) => (curr === record.id ? null : curr)), 1800);
    } catch {
      setCopiedId(null);
    }
  };

  const handleExport = () => {
    const blob = new Blob([JSON.stringify(records, null, 2)], {
      type: 'application/json',
    });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `oz-isitma-musteriler-${new Date().toISOString().slice(0, 10)}.json`;
    a.rel = 'noopener';
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    window.setTimeout(() => URL.revokeObjectURL(url), 15000);
  };

  const handleImportFile = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    try {
      const text = await file.text();
      const parsed = JSON.parse(text);
      if (!Array.isArray(parsed)) {
        setImportFeedback('Geçersiz dosya biçimi: JSON listesi bekleniyor.');
        return;
      }
      const valid = parsed.filter(
        (item): item is CustomerServiceRecord =>
          item &&
          typeof item.id === 'string' &&
          typeof item.customerName === 'string' &&
          typeof item.brandId === 'string' &&
          typeof item.serviceDate === 'string' &&
          typeof item.description === 'string' &&
          Array.isArray(item.photos)
      );
      onImportRecords(valid);
      setImportFeedback(`${valid.length} müşteri kaydı içe aktarıldı.`);
    } catch {
      setImportFeedback('Dosya okunamadı. Geçerli bir yedek dosyası seçin.');
    } finally {
      e.target.value = '';
    }
  };

  const handleDownloadPdf = async (record: CustomerServiceRecord) => {
    const brand = brandMap.get(record.brandId);
    const model = brand?.models.find((m) => m.id === record.modelId);
    setPdfBusyId(record.id);
    setExportFeedback(null);
    try {
      await downloadCustomerPdf(
        record,
        brand?.name ?? record.brandId,
        model?.name ?? '',
        OWNER_LOGO_URL
      );
      setExportFeedback(`${record.customerName} için PDF servis raporu indirildi.`);
    } catch {
      setExportFeedback('PDF oluşturulurken hata oluştu. HTML İndir seçeneğini kullanabilirsiniz.');
    } finally {
      setPdfBusyId(null);
    }
  };

  const handleDownloadHtml = async (record: CustomerServiceRecord) => {
    const brand = brandMap.get(record.brandId);
    const model = brand?.models.find((m) => m.id === record.modelId);
    const logo = await imageUrlToDataUrl(OWNER_LOGO_URL);
    const html = buildCustomerReportHtml(
      record,
      brand?.name ?? record.brandId,
      model?.name ?? '',
      logo
    );
    downloadHtmlFile(
      `servis-raporu-${record.serviceDate}-${record.id.slice(-6)}.html`,
      html
    );
    setExportFeedback(`${record.customerName} için HTML servis raporu indirildi.`);
  };

  const handleDownloadArchiveHtml = async (
    targetRecords: CustomerServiceRecord[],
    filenameSuffix: string
  ) => {
    const logo = await imageUrlToDataUrl(OWNER_LOGO_URL);
    const html = buildCustomerArchiveHtml(targetRecords, brands, logo);
    downloadHtmlFile(
      `oz-isitma-${filenameSuffix}-${new Date().toISOString().slice(0, 10)}.html`,
      html
    );
    setExportFeedback(`${targetRecords.length} kayıtlı HTML arşiv indirildi.`);
  };

  const renderRecordCard = (rec: CustomerServiceRecord, showProfileJump: boolean) => {
    const brand = brandMap.get(rec.brandId);
    const model = brand?.models.find((m) => m.id === rec.modelId);
    const isCopied = copiedId === rec.id;
    const isConfirmingDelete = confirmDeleteId === rec.id;
    const statusColorClass =
      rec.status === 'completed'
        ? 'text-emerald-700 dark:text-emerald-400'
        : rec.status === 'followup'
          ? 'text-amber-700 dark:text-amber-400'
          : 'text-slate-600 dark:text-slate-300';

    return (
      <article
        key={rec.id}
        className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-md p-4 flex flex-col justify-between gap-3"
      >
        <div className="space-y-2.5">
          {/* Top Row: Type + Status + Date */}
          <div className="flex flex-wrap items-center justify-between gap-2 text-xs pb-2 border-b border-slate-100 dark:border-slate-800">
            <div className="flex items-center gap-2">
              <span
                className={`font-semibold ${
                  rec.recordType === 'fault'
                    ? 'text-orange-700 dark:text-orange-400'
                    : rec.recordType === 'maintenance'
                      ? 'text-emerald-700 dark:text-emerald-400'
                      : 'text-slate-800 dark:text-slate-200'
                }`}
              >
                {SERVICE_RECORD_TYPE_LABELS[rec.recordType]}
              </span>
              <span className="text-slate-300 dark:text-slate-700" aria-hidden="true">·</span>
              <span className={`font-medium ${statusColorClass}`}>
                {SERVICE_RECORD_STATUS_LABELS[rec.status]}
              </span>
            </div>
            <span className="inline-flex items-center gap-1 font-mono text-[11px] font-semibold text-slate-600 dark:text-slate-300 tabular-nums">
              <Calendar className="w-3 h-3 text-orange-700 dark:text-orange-400" aria-hidden="true" />
              <span>{formatDateTr(rec.serviceDate)}</span>
            </span>
          </div>

          {/* Customer Info (hidden inside profile detail header if redundant) */}
          {showProfileJump && (
            <div className="flex flex-col sm:flex-row sm:items-start justify-between gap-1.5">
              <div>
                <button
                  type="button"
                  onClick={() => setSelectedCustomerKey(getCustomerKey(rec))}
                  className="font-display text-base font-bold text-slate-900 dark:text-white hover:text-orange-700 dark:hover:text-orange-400 transition-colors cursor-pointer text-left"
                >
                  {rec.customerName}
                </button>
                {rec.address && (
                  <div className="flex items-start gap-1 text-xs text-slate-500 dark:text-slate-400 mt-0.5">
                    <MapPin className="w-3.5 h-3.5 shrink-0 mt-0.5" aria-hidden="true" />
                    <span>{rec.address}</span>
                  </div>
                )}
              </div>

              {rec.customerPhone && (
                <a
                  href={`tel:${rec.customerPhone.replace(/\s+/g, '')}`}
                  className="inline-flex items-center gap-1 text-xs font-mono font-semibold text-orange-700 dark:text-orange-400 hover:underline shrink-0"
                >
                  <Phone className="w-3.5 h-3.5" aria-hidden="true" />
                  <span>{rec.customerPhone}</span>
                </a>
              )}
            </div>
          )}

          {/* Boiler Info Line */}
          <div className="text-xs text-slate-600 dark:text-slate-300 flex flex-wrap items-center gap-x-1.5 gap-y-0.5">
            <span className="font-semibold text-slate-900 dark:text-white">
              {brand?.name ?? rec.brandId}
            </span>
            {model && <span>· {model.name}</span>}
            {rec.powerKw && (
              <span className="font-mono text-slate-700 dark:text-slate-200">
                · {rec.powerKw}
              </span>
            )}
            {rec.faultCode && (
              <span className="font-mono font-bold text-orange-700 dark:text-orange-400">
                · Kod: {rec.faultCode}
              </span>
            )}
          </div>

          {/* Description */}
          <p className="text-xs text-slate-700 dark:text-slate-300 leading-relaxed whitespace-pre-line">
            {rec.description}
          </p>

          {/* Parts / Warranty / Price Breakdown / Next Maintenance */}
          {(rec.partsReplaced ||
            rec.warrantyDuration ||
            rec.warrantyEndDate ||
            rec.laborCost ||
            rec.partsCost ||
            rec.priceText ||
            rec.nextMaintenanceDate) && (
            <div className="pt-2 border-t border-slate-100 dark:border-slate-800 space-y-1.5 text-[11px] text-slate-500 dark:text-slate-400">
              <div className="flex flex-wrap gap-x-4 gap-y-1">
                {rec.partsReplaced && (
                  <span>
                    Değişen parça:{' '}
                    <strong className="font-medium text-slate-800 dark:text-slate-200">
                      {rec.partsReplaced}
                    </strong>
                  </span>
                )}
                {rec.warrantyDuration && (
                  <span className="inline-flex items-center gap-1 text-emerald-700 dark:text-emerald-400">
                    <ShieldCheck className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
                    <span>
                      Garanti: <strong>{rec.warrantyDuration}</strong>
                      {rec.warrantyEndDate
                        ? ` (Bitiş: ${formatDateTr(rec.warrantyEndDate)})`
                        : ''}
                    </span>
                  </span>
                )}
                {rec.nextMaintenanceDate && (
                  <span>
                    Sonraki bakım:{' '}
                    <strong className="font-mono font-medium text-emerald-700 dark:text-emerald-400">
                      {formatDateTr(rec.nextMaintenanceDate)}
                    </strong>
                  </span>
                )}
              </div>
              {rec.warrantyNote && (
                <div className="text-[11px] text-slate-500 dark:text-slate-400">
                  Garanti notu:{' '}
                  <span className="text-slate-700 dark:text-slate-300">{rec.warrantyNote}</span>
                </div>
              )}
              {(() => {
                const totalText = formatRecordPriceDisplay(rec);
                const hasBreakdown =
                  (typeof rec.laborCost === 'number' && rec.laborCost > 0) ||
                  (typeof rec.partsCost === 'number' && rec.partsCost > 0);
                if (!totalText) return null;
                return (
                  <div className="flex flex-wrap items-center gap-x-3 gap-y-0.5 tabular-nums">
                    {hasBreakdown && typeof rec.laborCost === 'number' && rec.laborCost > 0 && (
                      <span>
                        İşçilik:{' '}
                        <strong className="font-mono text-slate-700 dark:text-slate-200">
                          {formatTlSpaced(rec.laborCost)}
                        </strong>
                      </span>
                    )}
                    {hasBreakdown && typeof rec.partsCost === 'number' && rec.partsCost > 0 && (
                      <span>
                        Parça:{' '}
                        <strong className="font-mono text-slate-700 dark:text-slate-200">
                          {formatTlSpaced(rec.partsCost)}
                        </strong>
                      </span>
                    )}
                    <span>
                      Toplam:{' '}
                      <strong className="font-mono font-bold text-orange-700 dark:text-orange-400">
                        {totalText}
                      </strong>
                    </span>
                  </div>
                );
              })()}
            </div>
          )}

          {/* Photo Thumbnails */}
          {rec.photos.length > 0 && (
            <div className="pt-2 space-y-1.5">
              <div className="text-[11px] text-slate-500 dark:text-slate-400 flex items-center gap-1">
                <Camera className="w-3 h-3" aria-hidden="true" />
                <span>{rec.photos.length} fotoğraf (büyütmek için tıklayın)</span>
              </div>
              <div className="grid grid-cols-3 sm:grid-cols-4 gap-2">
                {rec.photos.map((photo) => (
                  <button
                    key={photo.id}
                    type="button"
                    onClick={() =>
                      setLightbox({
                        photo,
                        customerName: rec.customerName,
                      })
                    }
                    className="group text-left rounded overflow-hidden border border-slate-200 dark:border-slate-700 hover:border-orange-500 transition-colors cursor-pointer bg-slate-100 dark:bg-slate-800"
                  >
                    <div className="aspect-[4/3] overflow-hidden">
                      <img
                        src={photo.dataUrl}
                        alt={photo.caption || `${rec.customerName} fotoğraf`}
                        className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-200"
                      />
                    </div>
                    {photo.caption && (
                      <div className="px-1.5 py-0.5 text-[10px] text-slate-600 dark:text-slate-300 truncate">
                        {photo.caption}
                      </div>
                    )}
                  </button>
                ))}
              </div>
            </div>
          )}
        </div>

        {/* Card Actions */}
        <div className="flex flex-wrap items-center justify-end gap-1.5 pt-2 border-t border-slate-100 dark:border-slate-800">
          {showProfileJump && (
            <button
              type="button"
              onClick={() => setSelectedCustomerKey(getCustomerKey(rec))}
              className="inline-flex items-center gap-1 px-2.5 py-1.5 text-xs font-medium text-orange-700 dark:text-orange-400 hover:bg-orange-50 dark:hover:bg-orange-950/30 rounded cursor-pointer mr-auto"
            >
              <Clock className="w-3.5 h-3.5" aria-hidden="true" />
              <span>Geçmiş</span>
            </button>
          )}

          <button
            type="button"
            disabled={pdfBusyId === rec.id}
            onClick={() => handleDownloadPdf(rec)}
            className="inline-flex items-center gap-1 px-2.5 py-1.5 text-xs font-semibold text-white bg-orange-700 hover:bg-orange-800 rounded cursor-pointer disabled:opacity-50"
          >
            <FileDown className="w-3.5 h-3.5" aria-hidden="true" />
            <span>{pdfBusyId === rec.id ? 'Hazırlanıyor...' : 'PDF İndir'}</span>
          </button>

          <button
            type="button"
            onClick={() => handleDownloadHtml(rec)}
            className="inline-flex items-center gap-1 px-2.5 py-1.5 text-xs font-medium text-slate-700 dark:text-slate-200 bg-slate-100 dark:bg-slate-800 hover:bg-slate-200 dark:hover:bg-slate-700 rounded cursor-pointer"
          >
            <FileCode2 className="w-3.5 h-3.5" aria-hidden="true" />
            <span>HTML İndir</span>
          </button>

          <button
            type="button"
            onClick={() => handleCopySummary(rec)}
            className="inline-flex items-center gap-1 px-2.5 py-1.5 text-xs text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800 rounded cursor-pointer"
          >
            {isCopied ? (
              <>
                <Check className="w-3.5 h-3.5 text-emerald-600" aria-hidden="true" />
                <span>Kopyalandı</span>
              </>
            ) : (
              <>
                <Copy className="w-3.5 h-3.5" aria-hidden="true" />
                <span>Özeti Kopyala</span>
              </>
            )}
          </button>

          <button
            type="button"
            onClick={() => onEditRecord(rec)}
            aria-label={`${rec.customerName} kaydını düzenle`}
            className="inline-flex items-center gap-1 px-2.5 py-1.5 text-xs text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800 rounded cursor-pointer"
          >
            <Edit3 className="w-3.5 h-3.5" aria-hidden="true" />
            <span>Düzenle</span>
          </button>

          {isConfirmingDelete ? (
            <div className="inline-flex items-center gap-1">
              <button
                type="button"
                onClick={() => {
                  onDeleteRecord(rec.id);
                  setConfirmDeleteId(null);
                }}
                className="px-2.5 py-1.5 text-xs font-semibold text-white bg-red-700 hover:bg-red-800 rounded cursor-pointer"
              >
                Silmeyi Onayla
              </button>
              <button
                type="button"
                onClick={() => setConfirmDeleteId(null)}
                className="px-2 py-1.5 text-xs text-slate-500 hover:text-slate-800 dark:hover:text-white cursor-pointer"
              >
                Vazgeç
              </button>
            </div>
          ) : (
            <button
              type="button"
              onClick={() => setConfirmDeleteId(rec.id)}
              aria-label={`${rec.customerName} kaydını sil`}
              className="inline-flex items-center gap-1 px-2.5 py-1.5 text-xs text-red-700 dark:text-red-400 hover:bg-red-50 dark:hover:bg-red-950/40 rounded cursor-pointer"
            >
              <Trash2 className="w-3.5 h-3.5" aria-hidden="true" />
              <span>Sil</span>
            </button>
          )}
        </div>
      </article>
    );
  };

  // Lightbox helper reused in both list and customer profile view
  const lightboxEl = lightbox ? (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/85"
      role="dialog"
      aria-modal="true"
      aria-label="Fotoğraf önizleme"
      onClick={() => setLightbox(null)}
    >
      <div
        className="relative max-w-4xl w-full flex flex-col items-center gap-3"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="w-full flex items-center justify-between text-white text-sm">
          <div className="truncate">
            <span className="font-semibold">{lightbox.customerName}</span>
            {lightbox.photo.caption && (
              <span className="text-zinc-300"> — {lightbox.photo.caption}</span>
            )}
          </div>
          <button
            type="button"
            onClick={() => setLightbox(null)}
            aria-label="Fotoğrafı kapat"
            className="p-2 rounded-md bg-zinc-900 hover:bg-zinc-800 text-white cursor-pointer"
          >
            <X className="w-5 h-5" />
          </button>
        </div>
        <img
          src={lightbox.photo.dataUrl}
          alt={lightbox.photo.caption || lightbox.customerName}
          className="max-h-[80vh] max-w-full rounded-md object-contain bg-black"
        />
      </div>
    </div>
  ) : null;

  // === CUSTOMER DETAIL & VISIT HISTORY VIEW ===
  if (activeProfile) {
    const primaryBrand = brandMap.get(activeProfile.primaryBrandId);
    const primaryModel = primaryBrand?.models.find(
      (m) => m.id === activeProfile.primaryModelId
    );
    const deviceLine = [
      primaryBrand?.name ?? activeProfile.primaryBrandId,
      primaryModel?.name ?? '',
      activeProfile.primaryPowerKw,
    ]
      .filter(Boolean)
      .join(' · ');

    return (
      <div className="space-y-5">
        <button
          type="button"
          onClick={() => setSelectedCustomerKey(null)}
          className="inline-flex items-center gap-1.5 text-xs font-semibold text-slate-600 dark:text-slate-300 hover:text-orange-700 dark:hover:text-orange-400 cursor-pointer"
        >
          <ArrowLeft className="w-4 h-4" aria-hidden="true" />
          <span>Müşteri Listesine Dön</span>
        </button>

        {/* Customer Profile Header */}
        <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-md p-5 space-y-4">
          <div className="flex flex-col lg:flex-row lg:items-start justify-between gap-4">
            <div className="space-y-1">
              <div className="text-[11px] font-medium text-orange-700 dark:text-orange-400">
                Müşteri Servis Dosyası ve Ziyaret Geçmişi
              </div>
              <h1 className="font-display text-2xl font-bold tracking-tight text-slate-900 dark:text-white">
                {activeProfile.customerName}
              </h1>
              <div className="flex flex-wrap items-center gap-x-4 gap-y-1 text-xs text-slate-600 dark:text-slate-300 pt-0.5">
                {activeProfile.customerPhone && (
                  <a
                    href={`tel:${activeProfile.customerPhone.replace(/\s+/g, '')}`}
                    className="inline-flex items-center gap-1 font-mono font-semibold text-orange-700 dark:text-orange-400 hover:underline"
                  >
                    <Phone className="w-3.5 h-3.5" aria-hidden="true" />
                    <span>{activeProfile.customerPhone}</span>
                  </a>
                )}
                {activeProfile.address && (
                  <span className="inline-flex items-center gap-1">
                    <MapPin className="w-3.5 h-3.5 text-slate-400" aria-hidden="true" />
                    <span>{activeProfile.address}</span>
                  </span>
                )}
              </div>
              <div className="text-xs font-semibold text-slate-800 dark:text-slate-200 pt-1">
                Kayıtlı Cihaz: {deviceLine}
              </div>
            </div>

            <div className="flex flex-wrap items-center gap-2 shrink-0">
              <button
                type="button"
                onClick={() => onAddVisitForCustomer(activeProfile, 'fault')}
                className="inline-flex items-center gap-1.5 h-9 px-3.5 text-xs font-semibold text-white bg-orange-700 hover:bg-orange-800 rounded-md cursor-pointer"
              >
                <Wrench className="w-3.5 h-3.5" aria-hidden="true" />
                <span>Yeni Arıza Ekle</span>
              </button>
              <button
                type="button"
                onClick={() => onAddVisitForCustomer(activeProfile, 'maintenance')}
                className="inline-flex items-center gap-1.5 h-9 px-3.5 text-xs font-semibold text-white bg-emerald-700 hover:bg-emerald-800 rounded-md cursor-pointer"
              >
                <Plus className="w-3.5 h-3.5" aria-hidden="true" />
                <span>Yeni Bakım Ekle</span>
              </button>
              <button
                type="button"
                onClick={() =>
                  handleDownloadArchiveHtml(
                    activeProfile.visits,
                    `musteri-${activeProfile.customerName.toLowerCase().replace(/[^a-z0-9]+/gi, '-')}`
                  )
                }
                className="inline-flex items-center gap-1.5 h-9 px-3 text-xs font-medium bg-slate-100 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-md text-slate-800 dark:text-slate-200 hover:border-orange-500 cursor-pointer"
              >
                <FileCode2 className="w-3.5 h-3.5 text-orange-700 dark:text-orange-400" aria-hidden="true" />
                <span>Müşteri HTML</span>
              </button>
            </div>
          </div>

          {/* Visit Stats Strip */}
          <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-3 pt-4 border-t border-slate-100 dark:border-slate-800 text-xs tabular-nums">
            <div>
              <div className="text-[11px] text-slate-500 dark:text-slate-400">Toplam Ziyaret</div>
              <div className="font-mono text-base font-bold text-slate-900 dark:text-white mt-0.5">
                {activeProfile.totalVisits}
              </div>
            </div>
            <div>
              <div className="text-[11px] text-slate-500 dark:text-slate-400">Bakım Sayısı</div>
              <div className="font-mono text-base font-bold text-emerald-700 dark:text-emerald-400 mt-0.5">
                {activeProfile.maintenanceCount}
              </div>
            </div>
            <div>
              <div className="text-[11px] text-slate-500 dark:text-slate-400">Arıza Sayısı</div>
              <div className="font-mono text-base font-bold text-orange-700 dark:text-orange-400 mt-0.5">
                {activeProfile.faultCount}
              </div>
            </div>
            <div>
              <div className="text-[11px] text-slate-500 dark:text-slate-400">İlk Gidiş</div>
              <div className="font-mono text-sm font-semibold text-slate-800 dark:text-slate-200 mt-1">
                {formatDateTr(activeProfile.firstVisitDate)}
              </div>
            </div>
            <div>
              <div className="text-[11px] text-slate-500 dark:text-slate-400">Son Gidiş</div>
              <div className="font-mono text-sm font-semibold text-slate-800 dark:text-slate-200 mt-1">
                {formatDateTr(activeProfile.lastVisitDate)}
              </div>
            </div>
            <div>
              <div className="text-[11px] text-slate-500 dark:text-slate-400">Toplam Tutar</div>
              <div className="font-mono text-base font-bold text-orange-700 dark:text-orange-400 mt-0.5">
                {formatTlSpaced(activeProfile.totalSpent)}
              </div>
            </div>
          </div>

          {/* Periodic Maintenance Status Strip */}
          {(() => {
            const mInfo =
              maintenanceByKey.get(activeProfile.key) ??
              getCustomerMaintenanceInfo(activeProfile, todayIso);
            if (mInfo.status === 'none') return null;
            const boxStyle =
              mInfo.status === 'overdue'
                ? 'bg-red-50 dark:bg-red-950/30 border-red-200 dark:border-red-900/60'
                : mInfo.status === 'due_soon'
                  ? 'bg-amber-50 dark:bg-amber-950/30 border-amber-200 dark:border-amber-900/60'
                  : 'bg-emerald-50/70 dark:bg-emerald-950/20 border-emerald-200 dark:border-emerald-900/50';
            const statusTextColor =
              mInfo.status === 'overdue'
                ? 'text-red-700 dark:text-red-400'
                : mInfo.status === 'due_soon'
                  ? 'text-amber-800 dark:text-amber-400'
                  : 'text-emerald-700 dark:text-emerald-400';
            const isCopied = copiedReminderKey === activeProfile.key;
            return (
              <div className={`rounded-md border p-3.5 flex flex-col sm:flex-row sm:items-center justify-between gap-3 ${boxStyle}`}>
                <div className="space-y-0.5 text-xs">
                  <div className={`font-semibold flex items-center gap-1.5 ${statusTextColor}`}>
                    {mInfo.status === 'overdue' ? (
                      <AlertTriangle className="w-4 h-4 shrink-0" aria-hidden="true" />
                    ) : (
                      <CalendarClock className="w-4 h-4 shrink-0" aria-hidden="true" />
                    )}
                    <span>
                      Periyodik Bakım Durumu: {mInfo.status === 'overdue' ? 'Bakımı Geçti' : mInfo.status === 'due_soon' ? 'Bakım Zamanı Yaklaşıyor' : 'Güncel'} ({mInfo.statusLabel})
                    </span>
                  </div>
                  <div className="text-slate-700 dark:text-slate-300 tabular-nums">
                    Son bakım:{' '}
                    <strong className="font-mono">
                      {activeProfile.lastMaintenanceDate
                        ? formatDateTr(activeProfile.lastMaintenanceDate)
                        : 'Kayıt yok (son ziyaret baz alındı)'}
                    </strong>
                    {' · '}
                    Sonraki bakım:{' '}
                    <strong className="font-mono">{formatDateTr(mInfo.nextDate)}</strong>
                    {mInfo.isAutoCalculated && (
                      <span className="text-slate-500 dark:text-slate-400"> (otomatik +1 yıl)</span>
                    )}
                  </div>
                </div>
                <div className="flex flex-wrap items-center gap-1.5 shrink-0">
                  <button
                    type="button"
                    onClick={() => handleCopyReminder(activeProfile, mInfo)}
                    className="inline-flex items-center gap-1 h-8 px-2.5 text-xs font-semibold bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 rounded text-slate-800 dark:text-slate-200 hover:border-orange-500 cursor-pointer"
                  >
                    {isCopied ? (
                      <>
                        <Check className="w-3.5 h-3.5 text-emerald-600" aria-hidden="true" />
                        <span>Kopyalandı</span>
                      </>
                    ) : (
                      <>
                        <Copy className="w-3.5 h-3.5" aria-hidden="true" />
                        <span>Hatırlatma Mesajı</span>
                      </>
                    )}
                  </button>
                  {activeProfile.customerPhone && (
                    <a
                      href={`tel:${activeProfile.customerPhone.replace(/\s+/g, '')}`}
                      className="inline-flex items-center gap-1 h-8 px-2.5 text-xs font-semibold bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 rounded text-orange-700 dark:text-orange-400 hover:border-orange-500"
                    >
                      <Phone className="w-3.5 h-3.5" aria-hidden="true" />
                      <span>Ara</span>
                    </a>
                  )}
                </div>
              </div>
            );
          })()}
        </div>

        {(exportFeedback || importFeedback) && (
          <div className="text-xs text-slate-700 dark:text-slate-200 bg-slate-100 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-md px-3 py-2 flex items-center justify-between gap-2">
            <span>{exportFeedback ?? importFeedback}</span>
            <button
              type="button"
              onClick={() => {
                setExportFeedback(null);
                setImportFeedback(null);
              }}
              className="text-slate-500 hover:text-slate-900 dark:hover:text-white cursor-pointer shrink-0"
            >
              Kapat
            </button>
          </div>
        )}

        {/* Visit History Timeline */}
        <div className="space-y-3">
          <h2 className="font-display text-base font-bold text-slate-900 dark:text-white flex items-center gap-2">
            <Clock className="w-4 h-4 text-orange-700 dark:text-orange-400" aria-hidden="true" />
            <span>Gidilen Tarihler ve İşlem Geçmişi ({activeProfile.visits.length})</span>
          </h2>
          <div className="space-y-3 pl-3 border-l-2 border-orange-200 dark:border-orange-900/60">
            {activeProfile.visits.map((visit) => renderRecordCard(visit, false))}
          </div>
        </div>

        {lightboxEl}
      </div>
    );
  }

  const hasFilters =
    query.trim() !== '' ||
    typeFilter !== 'all' ||
    statusFilter !== 'all' ||
    brandFilter !== 'all' ||
    onlyDueMaintenance;

  return (
    <div className="space-y-5">
      {/* Header */}
      <div className="flex flex-col lg:flex-row lg:items-end justify-between gap-4 pb-4 border-b border-slate-200 dark:border-slate-800">
        <div>
          <div className="text-xs text-slate-500 dark:text-slate-400 mb-1">
            Müşteri Servis Takibi, Ziyaret Geçmişi ve Fotoğraf Arşivi
          </div>
          <h1 className="font-display text-2xl font-bold tracking-tight text-slate-900 dark:text-white text-balance">
            Müşteri Bakım ve Arıza Listesi
          </h1>
          <p className="text-sm text-slate-600 dark:text-slate-400 mt-1">
            Kayıtlı müşteriye tıklayarak ne zamanlar gittiğinizi görün, aynı müşteriye hızlıca yeni arıza veya bakım ekleyin.
          </p>
        </div>

        <div className="flex flex-wrap xl:flex-nowrap items-center gap-2 shrink-0">
          <button
            type="button"
            onClick={() => handleDownloadArchiveHtml(filteredRecords, 'musteri-arsivi')}
            disabled={filteredRecords.length === 0}
            className="inline-flex items-center gap-1.5 h-9 px-3 text-xs font-medium whitespace-nowrap bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 rounded-md text-slate-700 dark:text-slate-200 hover:border-orange-500 disabled:opacity-40 cursor-pointer"
          >
            <FileCode2 className="w-3.5 h-3.5 text-orange-700 dark:text-orange-400" aria-hidden="true" />
            <span>HTML Arşiv</span>
          </button>

          <button
            type="button"
            onClick={handleExport}
            disabled={records.length === 0}
            className="inline-flex items-center gap-1.5 h-9 px-3 text-xs font-medium whitespace-nowrap bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 rounded-md text-slate-700 dark:text-slate-200 hover:border-slate-400 disabled:opacity-40 cursor-pointer"
          >
            <Download className="w-3.5 h-3.5" aria-hidden="true" />
            <span>Yedek İndir</span>
          </button>

          <button
            type="button"
            onClick={() => fileInputRef.current?.click()}
            className="inline-flex items-center gap-1.5 h-9 px-3 text-xs font-medium whitespace-nowrap bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 rounded-md text-slate-700 dark:text-slate-200 hover:border-slate-400 cursor-pointer"
          >
            <Upload className="w-3.5 h-3.5" aria-hidden="true" />
            <span>İçe Aktar</span>
          </button>
          <input
            ref={fileInputRef}
            type="file"
            accept="application/json"
            onChange={handleImportFile}
            className="hidden"
          />

          <button
            type="button"
            onClick={onAddRecord}
            className="inline-flex items-center gap-1.5 h-9 px-3.5 text-xs font-semibold whitespace-nowrap text-white bg-orange-700 hover:bg-orange-800 rounded-md cursor-pointer"
          >
            <Plus className="w-3.5 h-3.5" aria-hidden="true" />
            <span>Yeni Kayıt Ekle</span>
          </button>
        </div>
      </div>

      {/* Periodic Maintenance Due Panel */}
      {dueMaintenanceProfiles.length > 0 && (
        <section
          aria-label="Periyodik bakım zamanı gelen müşteriler"
          className="bg-amber-50/70 dark:bg-amber-950/20 border border-amber-200 dark:border-amber-900/60 rounded-md p-4 space-y-3"
        >
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
            <div className="space-y-0.5">
              <h2 className="font-display text-sm font-bold text-slate-900 dark:text-white flex items-center gap-1.5">
                <BellRing className="w-4 h-4 text-orange-700 dark:text-orange-400" aria-hidden="true" />
                <span>
                  Periyodik Bakım Zamanı Gelen Müşteriler ({dueMaintenanceProfiles.length})
                </span>
              </h2>
              <p className="text-xs text-slate-600 dark:text-slate-300 tabular-nums">
                {stats.overdueCount > 0 && (
                  <span className="font-semibold text-red-700 dark:text-red-400">
                    {stats.overdueCount} geciken
                  </span>
                )}
                {stats.overdueCount > 0 && stats.dueSoonCount > 0 && <span> · </span>}
                {stats.dueSoonCount > 0 && (
                  <span className="font-semibold text-amber-800 dark:text-amber-400">
                    {stats.dueSoonCount} müşteri 30 gün içinde
                  </span>
                )}
              </p>
            </div>
            <button
              type="button"
              onClick={() => {
                setViewMode('profiles');
                setOnlyDueMaintenance((prev) => !prev);
              }}
              className="self-start sm:self-auto px-3 py-1.5 text-xs font-semibold rounded bg-white dark:bg-slate-900 border border-amber-300 dark:border-amber-800 text-slate-800 dark:text-slate-100 hover:border-orange-500 cursor-pointer"
            >
              {onlyDueMaintenance ? 'Tüm Müşterileri Göster' : 'Sadece Bakımı Gelenleri Süz'}
            </button>
          </div>

          <div className="grid grid-cols-1 lg:grid-cols-2 gap-2.5">
            {dueMaintenanceProfiles.slice(0, 6).map(({ profile, info }) => {
              const brand = brandMap.get(profile.primaryBrandId);
              const model = brand?.models.find((m) => m.id === profile.primaryModelId);
              const isOverdue = info.status === 'overdue';
              const isCopied = copiedReminderKey === profile.key;
              return (
                <div
                  key={profile.key}
                  className="bg-white dark:bg-slate-900 border border-amber-200/80 dark:border-amber-900/50 rounded-md p-3 flex flex-col sm:flex-row sm:items-center justify-between gap-2.5"
                >
                  <div className="min-w-0 space-y-0.5 text-xs">
                    <div className="flex flex-wrap items-center gap-x-2 gap-y-0.5">
                      <button
                        type="button"
                        onClick={() => setSelectedCustomerKey(profile.key)}
                        className="font-semibold text-slate-900 dark:text-white hover:text-orange-700 dark:hover:text-orange-400 cursor-pointer truncate"
                      >
                        {profile.customerName}
                      </button>
                      <span
                        className={`text-[11px] font-semibold tabular-nums ${
                          isOverdue
                            ? 'text-red-700 dark:text-red-400'
                            : 'text-amber-800 dark:text-amber-400'
                        }`}
                      >
                        {info.statusLabel}
                      </span>
                    </div>
                    <div className="text-[11px] text-slate-500 dark:text-slate-400 truncate">
                      {[brand?.name ?? profile.primaryBrandId, model?.name, profile.primaryPowerKw]
                        .filter(Boolean)
                        .join(' · ')}
                      {' · '}
                      <span className="font-mono font-medium text-slate-700 dark:text-slate-300">
                        {formatDateTr(info.nextDate)}
                      </span>
                    </div>
                  </div>
                  <div className="flex items-center gap-1.5 shrink-0">
                    {profile.customerPhone && (
                      <a
                        href={`tel:${profile.customerPhone.replace(/\s+/g, '')}`}
                        className="inline-flex items-center gap-1 h-7 px-2 text-[11px] font-semibold text-orange-700 dark:text-orange-400 bg-orange-50 dark:bg-orange-950/30 rounded hover:bg-orange-100"
                        title={profile.customerPhone}
                      >
                        <Phone className="w-3 h-3" aria-hidden="true" />
                        <span>Ara</span>
                      </a>
                    )}
                    <button
                      type="button"
                      onClick={() => handleCopyReminder(profile, info)}
                      className="inline-flex items-center gap-1 h-7 px-2 text-[11px] font-medium text-slate-700 dark:text-slate-200 bg-slate-100 dark:bg-slate-800 hover:bg-slate-200 dark:hover:bg-slate-700 rounded cursor-pointer"
                    >
                      {isCopied ? (
                        <Check className="w-3 h-3 text-emerald-600" aria-hidden="true" />
                      ) : (
                        <Copy className="w-3 h-3" aria-hidden="true" />
                      )}
                      <span>{isCopied ? 'Kopyalandı' : 'Hatırlat'}</span>
                    </button>
                    <button
                      type="button"
                      onClick={() => onAddVisitForCustomer(profile, 'maintenance')}
                      className="inline-flex items-center gap-1 h-7 px-2 text-[11px] font-semibold text-white bg-emerald-700 hover:bg-emerald-800 rounded cursor-pointer"
                    >
                      <Plus className="w-3 h-3" aria-hidden="true" />
                      <span>Bakım</span>
                    </button>
                  </div>
                </div>
              );
            })}
          </div>
        </section>
      )}

      {/* Compact Summary Strip + View Mode Switch */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div className="flex flex-wrap items-center gap-5 text-xs text-slate-600 dark:text-slate-300 tabular-nums">
          <div>
            <span className="text-slate-500 dark:text-slate-400">Müşteri: </span>
            <span className="font-mono text-sm font-bold text-slate-900 dark:text-white">
              {stats.customerCount}
            </span>
          </div>
          <div>
            <span className="text-slate-500 dark:text-slate-400">Toplam Ziyaret: </span>
            <span className="font-mono text-sm font-bold text-slate-900 dark:text-white">
              {stats.total}
            </span>
          </div>
          <div>
            <span className="text-slate-500 dark:text-slate-400">Bakım: </span>
            <span className="font-mono text-sm font-bold text-emerald-700 dark:text-emerald-400">
              {stats.maintenance}
            </span>
          </div>
          <div>
            <span className="text-slate-500 dark:text-slate-400">Arıza: </span>
            <span className="font-mono text-sm font-bold text-orange-700 dark:text-orange-400">
              {stats.fault}
            </span>
          </div>
          <div>
            <span className="text-slate-500 dark:text-slate-400">Bakımı Gelen: </span>
            <span
              className={`font-mono text-sm font-bold ${
                dueMaintenanceProfiles.length > 0
                  ? 'text-red-700 dark:text-red-400'
                  : 'text-slate-900 dark:text-white'
              }`}
            >
              {dueMaintenanceProfiles.length}
            </span>
          </div>
          <div>
            <span className="text-slate-500 dark:text-slate-400">Fotoğraf: </span>
            <span className="font-mono text-sm font-bold text-slate-900 dark:text-white">
              {stats.photoCount}
            </span>
          </div>
        </div>

        <div className="inline-flex rounded-md border border-slate-200 dark:border-slate-700 overflow-hidden shrink-0 self-start sm:self-auto">
          <button
            type="button"
            onClick={() => setViewMode('profiles')}
            className={`inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold cursor-pointer transition-colors ${
              viewMode === 'profiles'
                ? 'bg-orange-700 text-white'
                : 'bg-white dark:bg-slate-900 text-slate-600 dark:text-slate-300 hover:bg-slate-50 dark:hover:bg-slate-800'
            }`}
          >
            <Users className="w-3.5 h-3.5" aria-hidden="true" />
            <span>Müşteri Profilleri</span>
          </button>
          <button
            type="button"
            onClick={() => {
              setViewMode('records');
              setOnlyDueMaintenance(false);
            }}
            className={`inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold cursor-pointer transition-colors ${
              viewMode === 'records'
                ? 'bg-orange-700 text-white'
                : 'bg-white dark:bg-slate-900 text-slate-600 dark:text-slate-300 hover:bg-slate-50 dark:hover:bg-slate-800'
            }`}
          >
            <Clock className="w-3.5 h-3.5" aria-hidden="true" />
            <span>Tüm Kayıtlar</span>
          </button>
        </div>
      </div>

      {(importFeedback || exportFeedback) && (
        <div className="text-xs text-slate-700 dark:text-slate-200 bg-slate-100 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-md px-3 py-2 flex items-center justify-between gap-2">
          <span>{exportFeedback ?? importFeedback}</span>
          <button
            type="button"
            onClick={() => {
              setImportFeedback(null);
              setExportFeedback(null);
            }}
            className="text-slate-500 hover:text-slate-900 dark:hover:text-white cursor-pointer shrink-0"
          >
            Kapat
          </button>
        </div>
      )}

      {/* Search & Filters */}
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
            placeholder="Müşteri adı, telefon, adres, marka, arıza kodu veya parça ara..."
            aria-label="Müşteri kayıtlarında ara"
            className="w-full h-10 pl-9 pr-8 text-sm bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-md text-slate-900 dark:text-slate-100 placeholder:text-slate-400 focus:outline-none focus:border-orange-600"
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

        <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5">
          <select
            value={typeFilter}
            onChange={(e) => setTypeFilter(e.target.value as ServiceRecordType | 'all')}
            aria-label="İşlem türüne göre süz"
            className="h-9 px-2.5 text-xs font-medium bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-md text-slate-900 dark:text-slate-100 focus:outline-none focus:border-orange-600"
          >
            {TYPE_FILTERS.map((t) => (
              <option key={t} value={t}>
                {SERVICE_RECORD_TYPE_LABELS[t]}
              </option>
            ))}
          </select>

          <select
            value={statusFilter}
            onChange={(e) => setStatusFilter(e.target.value as ServiceRecordStatus | 'all')}
            aria-label="Duruma göre süz"
            className="h-9 px-2.5 text-xs font-medium bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-md text-slate-900 dark:text-slate-100 focus:outline-none focus:border-orange-600"
          >
            {STATUS_FILTERS.map((s) => (
              <option key={s} value={s}>
                {SERVICE_RECORD_STATUS_LABELS[s]}
              </option>
            ))}
          </select>

          <select
            value={brandFilter}
            onChange={(e) => setBrandFilter(e.target.value)}
            aria-label="Markaya göre süz"
            className="h-9 px-2.5 text-xs font-medium bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-md text-slate-900 dark:text-slate-100 focus:outline-none focus:border-orange-600"
          >
            <option value="all">Tüm Markalar</option>
            {brands.map((b) => (
              <option key={b.id} value={b.id}>
                {b.name}
              </option>
            ))}
          </select>
        </div>
      </div>

      {/* Content Area */}
      {isLoading ? (
        <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-md p-8 text-center text-sm text-slate-500">
          Kayıtlar yükleniyor...
        </div>
      ) : filteredRecords.length === 0 || (viewMode === 'profiles' && filteredProfiles.length === 0) ? (
        <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-md p-10 text-center">
          <p className="font-display text-base font-semibold text-slate-900 dark:text-white">
            {records.length === 0
              ? 'Henüz müşteri kaydı eklenmedi'
              : onlyDueMaintenance
                ? 'Bakım zamanı gelen müşteri bulunmuyor'
                : 'Filtreye uygun müşteri kaydı bulunamadı'}
          </p>
          <p className="text-sm text-slate-500 dark:text-slate-400 mt-1 max-w-md mx-auto">
            {records.length === 0
              ? 'Bakım ve arıza yaptığınız müşterileri marka, model, arıza kodu ve fotoğraflarıyla ekleyip geçmişe dönük hızlıca takip edin.'
              : 'Arama ifadesini veya seçili filtreleri temizleyebilirsiniz.'}
          </p>
          {records.length === 0 ? (
            <button
              type="button"
              onClick={onAddRecord}
              className="mt-4 inline-flex items-center gap-1.5 px-4 py-2 text-xs font-semibold text-white bg-orange-700 hover:bg-orange-800 rounded-md cursor-pointer"
            >
              <Plus className="w-3.5 h-3.5" aria-hidden="true" />
              <span>İlk Müşteri Kaydını Ekle</span>
            </button>
          ) : hasFilters ? (
            <button
              type="button"
              onClick={() => {
                setQuery('');
                setTypeFilter('all');
                setStatusFilter('all');
                setBrandFilter('all');
                setOnlyDueMaintenance(false);
              }}
              className="mt-4 px-4 py-2 text-xs font-medium text-orange-700 dark:text-orange-400 hover:underline cursor-pointer"
            >
              Filtreleri temizle
            </button>
          ) : null}
        </div>
      ) : viewMode === 'profiles' ? (
        <div className="grid grid-cols-1 xl:grid-cols-2 gap-4">
          {filteredProfiles.map((profile) => {
            const brand = brandMap.get(profile.primaryBrandId);
            const model = brand?.models.find((m) => m.id === profile.primaryModelId);
            const mInfo =
              maintenanceByKey.get(profile.key) ??
              getCustomerMaintenanceInfo(profile, todayIso);
            const isDue = mInfo.status === 'overdue' || mInfo.status === 'due_soon';
            const isCopied = copiedReminderKey === profile.key;
            return (
              <article
                key={profile.key}
                className={`bg-white dark:bg-slate-900 border transition-colors rounded-md p-4 flex flex-col justify-between gap-3 ${
                  mInfo.status === 'overdue'
                    ? 'border-red-300 dark:border-red-900/70 hover:border-red-500'
                    : mInfo.status === 'due_soon'
                      ? 'border-amber-300 dark:border-amber-800/70 hover:border-amber-500'
                      : 'border-slate-200 dark:border-slate-800 hover:border-orange-400 dark:hover:border-orange-600'
                }`}
              >
                <div className="space-y-2">
                  <div className="flex items-start justify-between gap-2">
                    <div>
                      <button
                        type="button"
                        onClick={() => setSelectedCustomerKey(profile.key)}
                        className="font-display text-lg font-bold text-slate-900 dark:text-white hover:text-orange-700 dark:hover:text-orange-400 text-left cursor-pointer"
                      >
                        {profile.customerName}
                      </button>
                      {profile.address && (
                        <div className="flex items-start gap-1 text-xs text-slate-500 dark:text-slate-400 mt-0.5">
                          <MapPin className="w-3.5 h-3.5 shrink-0 mt-0.5" aria-hidden="true" />
                          <span>{profile.address}</span>
                        </div>
                      )}
                    </div>
                    {profile.customerPhone && (
                      <a
                        href={`tel:${profile.customerPhone.replace(/\s+/g, '')}`}
                        className="inline-flex items-center gap-1 text-xs font-mono font-semibold text-orange-700 dark:text-orange-400 hover:underline shrink-0"
                      >
                        <Phone className="w-3.5 h-3.5" aria-hidden="true" />
                        <span>{profile.customerPhone}</span>
                      </a>
                    )}
                  </div>

                  <div className="text-xs text-slate-600 dark:text-slate-300">
                    <strong className="text-slate-900 dark:text-white">{brand?.name ?? profile.primaryBrandId}</strong>
                    {model && <span> · {model.name}</span>}
                    {profile.primaryPowerKw && <span className="font-mono"> · {profile.primaryPowerKw}</span>}
                  </div>

                  {/* Quick Visit Dates Preview */}
                  <div className="flex flex-wrap items-center gap-x-3 gap-y-1 text-[11px] text-slate-500 dark:text-slate-400 pt-2 border-t border-slate-100 dark:border-slate-800 tabular-nums">
                    <span>
                      Ziyaret:{' '}
                      <strong className="font-mono text-slate-900 dark:text-white">
                        {profile.totalVisits} kez
                      </strong>
                    </span>
                    <span>
                      Bakım:{' '}
                      <strong className="font-mono text-emerald-700 dark:text-emerald-400">
                        {profile.maintenanceCount}
                      </strong>
                    </span>
                    <span>
                      Arıza:{' '}
                      <strong className="font-mono text-orange-700 dark:text-orange-400">
                        {profile.faultCount}
                      </strong>
                    </span>
                    <span>
                      Son gidiş:{' '}
                      <strong className="font-mono text-slate-800 dark:text-slate-200">
                        {formatDateTr(profile.lastVisitDate)}
                      </strong>
                    </span>
                    {profile.totalSpent > 0 && (
                      <span>
                        Toplam:{' '}
                        <strong className="font-mono font-bold text-orange-700 dark:text-orange-400">
                          {formatTlSpaced(profile.totalSpent)}
                        </strong>
                      </span>
                    )}
                  </div>

                  {/* Next Periodic Maintenance Line */}
                  {mInfo.status !== 'none' && (
                    <div
                      className={`text-[11px] flex flex-wrap items-center justify-between gap-2 pt-1.5 tabular-nums ${
                        mInfo.status === 'overdue'
                          ? 'text-red-700 dark:text-red-400'
                          : mInfo.status === 'due_soon'
                            ? 'text-amber-800 dark:text-amber-400'
                            : 'text-slate-500 dark:text-slate-400'
                      }`}
                    >
                      <span className="inline-flex items-center gap-1 font-medium">
                        <CalendarClock className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
                        <span>
                          Sonraki bakım:{' '}
                          <strong className="font-mono">{formatDateTr(mInfo.nextDate)}</strong>
                          {' · '}
                          <strong>
                            {mInfo.status === 'overdue'
                              ? `Bakımı geçti (${mInfo.statusLabel})`
                              : mInfo.status === 'due_soon'
                                ? `Yaklaşıyor (${mInfo.statusLabel})`
                                : mInfo.statusLabel}
                          </strong>
                        </span>
                      </span>
                      {isDue && (
                        <button
                          type="button"
                          onClick={() => handleCopyReminder(profile, mInfo)}
                          className="inline-flex items-center gap-1 text-[11px] font-semibold underline cursor-pointer"
                        >
                          {isCopied ? (
                            <>
                              <Check className="w-3 h-3" aria-hidden="true" />
                              <span>Kopyalandı</span>
                            </>
                          ) : (
                            <>
                              <Copy className="w-3 h-3" aria-hidden="true" />
                              <span>Hatırlat</span>
                            </>
                          )}
                        </button>
                      )}
                    </div>
                  )}
                </div>

                {/* Actions */}
                <div className="flex flex-wrap items-center justify-between gap-2 pt-2 border-t border-slate-100 dark:border-slate-800">
                  <button
                    type="button"
                    onClick={() => setSelectedCustomerKey(profile.key)}
                    className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold text-white bg-slate-900 dark:bg-slate-100 dark:text-slate-900 hover:bg-orange-700 dark:hover:bg-orange-500 dark:hover:text-white rounded cursor-pointer transition-colors"
                  >
                    <Clock className="w-3.5 h-3.5" aria-hidden="true" />
                    <span>Geçmişi Aç ({profile.totalVisits})</span>
                  </button>

                  <div className="flex flex-wrap items-center gap-1.5">
                    <button
                      type="button"
                      onClick={() => onAddVisitForCustomer(profile, 'fault')}
                      className="inline-flex items-center gap-1 px-2.5 py-1.5 text-xs font-semibold text-orange-700 dark:text-orange-400 bg-orange-50 dark:bg-orange-950/30 hover:bg-orange-100 dark:hover:bg-orange-950/60 rounded cursor-pointer"
                    >
                      <Wrench className="w-3.5 h-3.5" aria-hidden="true" />
                      <span>+ Arıza</span>
                    </button>
                    <button
                      type="button"
                      onClick={() => onAddVisitForCustomer(profile, 'maintenance')}
                      className="inline-flex items-center gap-1 px-2.5 py-1.5 text-xs font-semibold text-emerald-700 dark:text-emerald-400 bg-emerald-50 dark:bg-emerald-950/30 hover:bg-emerald-100 dark:hover:bg-emerald-950/60 rounded cursor-pointer"
                    >
                      <Plus className="w-3.5 h-3.5" aria-hidden="true" />
                      <span>+ Bakım</span>
                    </button>
                  </div>
                </div>
              </article>
            );
          })}
        </div>
      ) : (
        <div className="grid grid-cols-1 xl:grid-cols-2 gap-4">
          {filteredRecords.map((rec) => renderRecordCard(rec, true))}
        </div>
      )}

      {lightboxEl}
    </div>
  );
}
