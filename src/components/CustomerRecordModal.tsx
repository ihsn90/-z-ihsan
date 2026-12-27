import { useEffect, useRef, useState } from 'react';
import { Camera, ImagePlus, ShieldCheck, Trash2, X } from 'lucide-react';
import {
  BoilerBrand,
  ServicePhoto,
  ServiceRecordStatus,
  ServiceRecordType,
} from '../types/boiler';
import { WARRANTY_DURATION_OPTIONS } from '../data/diagnostics';
import {
  addMonthsToIsoDate,
  calculateWarrantyEndDate,
  CustomerRecordDraft,
  formatSpacedAmountInput,
  formatTlSpaced,
  getBrandKwOptions,
  parseSpacedAmount,
  validateCustomerRecordDraft,
} from '../utils/boilerUtils';
import { compressImageFile } from '../utils/customerStorage';

interface CustomerRecordModalProps {
  open: boolean;
  brands: BoilerBrand[];
  initialDraft: CustomerRecordDraft;
  editingId: string | null;
  onClose: () => void;
  onSubmit: (draft: CustomerRecordDraft, editingId: string | null) => void;
}

const MAX_PHOTOS = 6;

const RECORD_TYPES: { id: ServiceRecordType; label: string }[] = [
  { id: 'maintenance', label: 'Kombi Bakımı' },
  { id: 'fault', label: 'Arıza Servisi' },
  { id: 'installation', label: 'Montaj' },
];

const STATUS_OPTIONS: { id: ServiceRecordStatus; label: string }[] = [
  { id: 'completed', label: 'Tamamlandı' },
  { id: 'pending', label: 'Bekliyor' },
  { id: 'followup', label: 'Tekrar Kontrol' },
];

export function CustomerRecordModal({
  open,
  brands,
  initialDraft,
  editingId,
  onClose,
  onSubmit,
}: CustomerRecordModalProps) {
  const [draft, setDraft] = useState<CustomerRecordDraft>(initialDraft);
  const [errors, setErrors] = useState<
    Partial<Record<keyof CustomerRecordDraft, string>>
  >({});
  const [photoError, setPhotoError] = useState<string | null>(null);
  const [processingPhotos, setProcessingPhotos] = useState(false);
  const fileInputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    if (open) {
      setDraft(initialDraft);
      setErrors({});
      setPhotoError(null);
      setProcessingPhotos(false);
    }
  }, [open, initialDraft]);

  if (!open) return null;

  const activeBrand = brands.find((b) => b.id === draft.brandId);
  const activeModel = activeBrand?.models.find((m) => m.id === draft.modelId);
  const kwOptions = activeModel
    ? activeModel.kwOptions
    : activeBrand
      ? getBrandKwOptions(activeBrand)
      : [];

  const laborNum = parseSpacedAmount(draft.laborCostText);
  const partsNum = parseSpacedAmount(draft.partsCostText);
  const liveTotal = Number((laborNum + partsNum).toFixed(2));

  const handlePhotoSelect = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const fileList = e.target.files;
    if (!fileList || fileList.length === 0) return;

    const remainingSlots = MAX_PHOTOS - draft.photos.length;
    if (remainingSlots <= 0) {
      setPhotoError(`Bir kayda en fazla ${MAX_PHOTOS} fotoğraf eklenebilir.`);
      e.target.value = '';
      return;
    }

    const files = Array.from(fileList).slice(0, remainingSlots);
    const skippedCount = fileList.length - files.length;

    setProcessingPhotos(true);
    setPhotoError(null);

    const added: ServicePhoto[] = [];
    let invalidFound = false;

    for (const file of files) {
      if (!file.type.startsWith('image/')) {
        invalidFound = true;
        continue;
      }
      try {
        const dataUrl = await compressImageFile(file);
        added.push({
          id: `photo-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`,
          dataUrl,
          caption: '',
          addedAt: new Date().toISOString(),
        });
      } catch {
        invalidFound = true;
      }
    }

    if (added.length > 0) {
      setDraft((prev) => ({ ...prev, photos: [...prev.photos, ...added] }));
    }

    if (invalidFound) {
      setPhotoError('Bazı dosyalar görsel olmadığı veya okunamadığı için eklenmedi.');
    } else if (skippedCount > 0) {
      setPhotoError(`En fazla ${MAX_PHOTOS} fotoğraf sınırı nedeniyle ${skippedCount} dosya atlandı.`);
    }

    setProcessingPhotos(false);
    e.target.value = '';
  };

  const handleRemovePhoto = (photoId: string) => {
    setDraft((prev) => ({
      ...prev,
      photos: prev.photos.filter((p) => p.id !== photoId),
    }));
    setPhotoError(null);
  };

  const handleCaptionChange = (photoId: string, caption: string) => {
    setDraft((prev) => ({
      ...prev,
      photos: prev.photos.map((p) => (p.id === photoId ? { ...p, caption } : p)),
    }));
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const validation = validateCustomerRecordDraft(draft);
    if (!validation.valid) {
      setErrors(validation.errors);
      return;
    }
    onSubmit(draft, editingId);
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center p-3 sm:p-4"
      role="dialog"
      aria-modal="true"
      aria-labelledby="customer-modal-title"
    >
      <div
        className="fixed inset-0 bg-slate-950/60 backdrop-blur-[1px]"
        onClick={onClose}
        aria-hidden="true"
      />
      <div className="relative z-10 w-full max-w-2xl max-h-[90dvh] flex flex-col bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-md shadow-xl overflow-hidden">
        <div className="flex items-center justify-between px-5 py-3.5 border-b border-slate-200 dark:border-slate-800 shrink-0">
          <h2
            id="customer-modal-title"
            className="font-display text-base font-semibold text-slate-900 dark:text-white"
          >
            {editingId
              ? 'Müşteri Kaydını Düzenle'
              : 'Yeni Müşteri Bakım / Arıza Kaydı'}
          </h2>
          <button
            type="button"
            onClick={onClose}
            aria-label="Pencereyi kapat"
            className="p-1.5 rounded text-slate-400 hover:text-slate-800 dark:hover:text-white cursor-pointer"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <form
          onSubmit={handleSubmit}
          className="flex-1 overflow-y-auto p-5 space-y-4"
          noValidate
        >
          {/* Record Type & Status */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div>
              <span className="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-1.5">
                İşlem Türü
              </span>
              <div className="grid grid-cols-3 gap-1.5">
                {RECORD_TYPES.map((t) => (
                  <button
                    key={t.id}
                    type="button"
                    onClick={() =>
                      setDraft((prev) => ({
                        ...prev,
                        recordType: t.id,
                        nextMaintenanceDate:
                          t.id === 'maintenance' && !prev.nextMaintenanceDate && prev.serviceDate
                            ? addMonthsToIsoDate(prev.serviceDate, 12)
                            : prev.nextMaintenanceDate,
                      }))
                    }
                    className={`h-9 px-2 text-xs font-medium rounded-md border transition-colors cursor-pointer whitespace-nowrap ${
                      draft.recordType === t.id
                        ? 'bg-orange-700 border-orange-700 text-white'
                        : 'bg-slate-50 dark:bg-slate-800 border-slate-200 dark:border-slate-700 text-slate-700 dark:text-slate-300 hover:border-orange-500'
                    }`}
                  >
                    {t.label}
                  </button>
                ))}
              </div>
            </div>

            <div>
              <label
                htmlFor="cust-status"
                className="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-1.5"
              >
                Durum
              </label>
              <select
                id="cust-status"
                value={draft.status}
                onChange={(e) =>
                  setDraft({
                    ...draft,
                    status: e.target.value as ServiceRecordStatus,
                  })
                }
                className="w-full h-9 px-2.5 text-xs bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-md text-slate-900 dark:text-white focus:outline-none focus:border-orange-600"
              >
                {STATUS_OPTIONS.map((opt) => (
                  <option key={opt.id} value={opt.id}>
                    {opt.label}
                  </option>
                ))}
              </select>
            </div>
          </div>

          {/* Customer Info */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div>
              <label
                htmlFor="cust-name"
                className="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-1"
              >
                Müşteri Adı Soyadı *
              </label>
              <input
                id="cust-name"
                type="text"
                value={draft.customerName}
                onChange={(e) =>
                  setDraft({ ...draft, customerName: e.target.value })
                }
                placeholder="Örn: Ahmet Yılmaz"
                className="w-full h-9 px-3 text-xs bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-md text-slate-900 dark:text-white focus:outline-none focus:border-orange-600"
              />
              {errors.customerName && (
                <p className="text-[11px] text-red-600 dark:text-red-400 mt-1">
                  {errors.customerName}
                </p>
              )}
            </div>

            <div>
              <label
                htmlFor="cust-phone"
                className="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-1"
              >
                Telefon
              </label>
              <input
                id="cust-phone"
                type="tel"
                value={draft.customerPhone}
                onChange={(e) =>
                  setDraft({ ...draft, customerPhone: e.target.value })
                }
                placeholder="Örn: 0532 000 00 00"
                className="w-full h-9 px-3 text-xs font-mono bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-md text-slate-900 dark:text-white focus:outline-none focus:border-orange-600"
              />
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
            <div className="sm:col-span-1">
              <label
                htmlFor="cust-date"
                className="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-1"
              >
                İşlem Tarihi *
              </label>
              <input
                id="cust-date"
                type="date"
                value={draft.serviceDate}
                onChange={(e) => {
                  const nextDate = e.target.value;
                  const nextEnd = draft.warrantyDuration
                    ? calculateWarrantyEndDate(nextDate, draft.warrantyDuration)
                    : draft.warrantyEndDate;
                  const autoNext =
                    draft.recordType === 'maintenance' && !editingId
                      ? addMonthsToIsoDate(nextDate, 12)
                      : draft.nextMaintenanceDate;
                  setDraft({
                    ...draft,
                    serviceDate: nextDate,
                    warrantyEndDate: nextEnd,
                    nextMaintenanceDate: autoNext,
                  });
                }}
                className="w-full h-9 px-2.5 text-xs font-mono bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-md text-slate-900 dark:text-white focus:outline-none focus:border-orange-600"
              />
              {errors.serviceDate && (
                <p className="text-[11px] text-red-600 dark:text-red-400 mt-1">
                  {errors.serviceDate}
                </p>
              )}
            </div>

            <div className="sm:col-span-2">
              <label
                htmlFor="cust-address"
                className="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-1"
              >
                Adres / İlçe / Daire
              </label>
              <input
                id="cust-address"
                type="text"
                value={draft.address}
                onChange={(e) => setDraft({ ...draft, address: e.target.value })}
                placeholder="Örn: Ataşehir, Atatürk Mah. No:12 D:4"
                className="w-full h-9 px-3 text-xs bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-md text-slate-900 dark:text-white focus:outline-none focus:border-orange-600"
              />
            </div>
          </div>

          {/* Boiler Brand / Model / kW / Fault Code */}
          <div className="grid grid-cols-1 sm:grid-cols-4 gap-3 pt-2 border-t border-slate-100 dark:border-slate-800">
            <div>
              <label
                htmlFor="cust-brand"
                className="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-1"
              >
                Kombi Marka *
              </label>
              <select
                id="cust-brand"
                value={draft.brandId}
                onChange={(e) =>
                  setDraft({
                    ...draft,
                    brandId: e.target.value,
                    modelId: '',
                    powerKw: '',
                  })
                }
                className="w-full h-9 px-2.5 text-xs bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-md text-slate-900 dark:text-white focus:outline-none focus:border-orange-600"
              >
                <option value="">Marka seçin</option>
                {brands.map((b) => (
                  <option key={b.id} value={b.id}>
                    {b.name}
                  </option>
                ))}
              </select>
              {errors.brandId && (
                <p className="text-[11px] text-red-600 dark:text-red-400 mt-1">
                  {errors.brandId}
                </p>
              )}
            </div>

            <div>
              <label
                htmlFor="cust-model"
                className="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-1"
              >
                Model
              </label>
              <select
                id="cust-model"
                value={draft.modelId}
                disabled={!activeBrand}
                onChange={(e) =>
                  setDraft({ ...draft, modelId: e.target.value, powerKw: '' })
                }
                className="w-full h-9 px-2.5 text-xs bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-md text-slate-900 dark:text-white disabled:opacity-50 focus:outline-none focus:border-orange-600"
              >
                <option value="">Belirtilmedi</option>
                {activeBrand?.models.map((m) => (
                  <option key={m.id} value={m.id}>
                    {m.name}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label
                htmlFor="cust-kw"
                className="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-1"
              >
                kW
              </label>
              <select
                id="cust-kw"
                value={draft.powerKw}
                disabled={!activeBrand}
                onChange={(e) => setDraft({ ...draft, powerKw: e.target.value })}
                className="w-full h-9 px-2.5 text-xs font-mono bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-md text-slate-900 dark:text-white disabled:opacity-50 focus:outline-none focus:border-orange-600"
              >
                <option value="">—</option>
                {kwOptions.map((kw) => (
                  <option key={kw} value={kw}>
                    {kw}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label
                htmlFor="cust-fault-code"
                className="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-1"
              >
                Arıza Kodu
              </label>
              <input
                id="cust-fault-code"
                type="text"
                value={draft.faultCode}
                onChange={(e) =>
                  setDraft({ ...draft, faultCode: e.target.value })
                }
                placeholder="Örn: F28, E01"
                className="w-full h-9 px-3 text-xs font-mono bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-md text-slate-900 dark:text-white focus:outline-none focus:border-orange-600"
              />
            </div>
          </div>

          {/* Description */}
          <div>
            <label
              htmlFor="cust-desc"
              className="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-1"
            >
              Yapılan Bakım / Arıza Tespiti ve İşlem *
            </label>
            <textarea
              id="cust-desc"
              rows={3}
              value={draft.description}
              onChange={(e) =>
                setDraft({ ...draft, description: e.target.value })
              }
              placeholder="Örn: Yıllık bakım yapıldı, genleşme tankı 1.0 bar basıldı, sifon temizlendi, yanma testi normal..."
              className="w-full p-3 text-xs bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-md text-slate-900 dark:text-white focus:outline-none focus:border-orange-600 resize-none"
            />
            {errors.description && (
              <p className="text-[11px] text-red-600 dark:text-red-400 mt-1">
                {errors.description}
              </p>
            )}
          </div>

          {/* Parts Replaced & Next Maintenance */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div>
              <label
                htmlFor="cust-parts"
                className="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-1"
              >
                Değişen / Takılan Parçalar
              </label>
              <input
                id="cust-parts"
                type="text"
                value={draft.partsReplaced}
                onChange={(e) =>
                  setDraft({ ...draft, partsReplaced: e.target.value })
                }
                placeholder="Örn: Anakart, Prosestat, İyonizasyon"
                className="w-full h-9 px-3 text-xs bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-md text-slate-900 dark:text-white focus:outline-none focus:border-orange-600"
              />
            </div>

            <div>
              <div className="flex items-center justify-between gap-2 mb-1">
                <label
                  htmlFor="cust-next-date"
                  className="block text-xs font-medium text-slate-700 dark:text-slate-300"
                >
                  Sonraki Bakım Tarihi
                </label>
                <button
                  type="button"
                  onClick={() => {
                    if (!draft.serviceDate) return;
                    setDraft({
                      ...draft,
                      nextMaintenanceDate: addMonthsToIsoDate(draft.serviceDate, 12),
                    });
                  }}
                  className="text-[11px] font-semibold text-emerald-700 dark:text-emerald-400 hover:underline cursor-pointer"
                >
                  +1 Yıl Ekle
                </button>
              </div>
              <input
                id="cust-next-date"
                type="date"
                value={draft.nextMaintenanceDate}
                onChange={(e) =>
                  setDraft({ ...draft, nextMaintenanceDate: e.target.value })
                }
                className="w-full h-9 px-2.5 text-xs font-mono bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-md text-slate-900 dark:text-white focus:outline-none focus:border-orange-600"
              />
            </div>
          </div>

          {/* Space-separated Cost Calculation */}
          <div className="pt-3 border-t border-slate-100 dark:border-slate-800 space-y-2.5">
            <div className="text-xs font-semibold text-slate-800 dark:text-slate-200">
              Ücret Hesabı (Örn: 10 000 TL biçiminde otomatik ayrılır)
            </div>
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 items-end">
              <div>
                <label
                  htmlFor="cust-labor-cost"
                  className="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-1"
                >
                  İşçilik (TL)
                </label>
                <input
                  id="cust-labor-cost"
                  type="text"
                  inputMode="decimal"
                  value={draft.laborCostText}
                  onChange={(e) =>
                    setDraft({
                      ...draft,
                      laborCostText: formatSpacedAmountInput(e.target.value),
                    })
                  }
                  placeholder="Örn: 2 500"
                  className="w-full h-9 px-3 text-xs font-mono tabular-nums bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-md text-slate-900 dark:text-white focus:outline-none focus:border-orange-600"
                />
              </div>

              <div>
                <label
                  htmlFor="cust-parts-cost"
                  className="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-1"
                >
                  Parça Tutarı (TL)
                </label>
                <input
                  id="cust-parts-cost"
                  type="text"
                  inputMode="decimal"
                  value={draft.partsCostText}
                  onChange={(e) =>
                    setDraft({
                      ...draft,
                      partsCostText: formatSpacedAmountInput(e.target.value),
                    })
                  }
                  placeholder="Örn: 7 500"
                  className="w-full h-9 px-3 text-xs font-mono tabular-nums bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-md text-slate-900 dark:text-white focus:outline-none focus:border-orange-600"
                />
              </div>

              <div className="h-9 px-3 rounded-md border border-orange-200 dark:border-orange-900/60 bg-orange-50/70 dark:bg-orange-950/30 flex items-center justify-between gap-2">
                <span className="text-[11px] font-medium text-orange-800 dark:text-orange-300">
                  Toplam
                </span>
                <span
                  data-testid="live-total-price"
                  className="font-mono text-sm font-bold tabular-nums text-orange-700 dark:text-orange-400"
                >
                  {formatTlSpaced(liveTotal)}
                </span>
              </div>
            </div>
          </div>

          {/* Part Warranty Section */}
          <div className="pt-3 border-t border-slate-100 dark:border-slate-800 space-y-2.5">
            <div className="text-xs font-semibold text-slate-800 dark:text-slate-200 flex items-center gap-1.5">
              <ShieldCheck className="w-3.5 h-3.5 text-emerald-700 dark:text-emerald-400" aria-hidden="true" />
              <span>Takılan Parçanın Garantisi</span>
            </div>
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
              <div>
                <label
                  htmlFor="cust-warranty-duration"
                  className="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-1"
                >
                  Garanti Süresi
                </label>
                <select
                  id="cust-warranty-duration"
                  value={draft.warrantyDuration}
                  onChange={(e) => {
                    const duration = e.target.value;
                    const endDate = calculateWarrantyEndDate(
                      draft.serviceDate,
                      duration
                    );
                    setDraft({
                      ...draft,
                      warrantyDuration: duration,
                      warrantyEndDate: endDate,
                    });
                  }}
                  className="w-full h-9 px-2.5 text-xs bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-md text-slate-900 dark:text-white focus:outline-none focus:border-orange-600"
                >
                  {WARRANTY_DURATION_OPTIONS.map((opt) => (
                    <option key={opt.value} value={opt.value}>
                      {opt.label}
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label
                  htmlFor="cust-warranty-end"
                  className="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-1"
                >
                  Garanti Bitiş Tarihi
                </label>
                <input
                  id="cust-warranty-end"
                  type="date"
                  value={draft.warrantyEndDate}
                  onChange={(e) =>
                    setDraft({ ...draft, warrantyEndDate: e.target.value })
                  }
                  className="w-full h-9 px-2.5 text-xs font-mono bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-md text-slate-900 dark:text-white focus:outline-none focus:border-orange-600"
                />
              </div>

              <div>
                <label
                  htmlFor="cust-warranty-note"
                  className="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-1"
                >
                  Garanti Notu / Seri No
                </label>
                <input
                  id="cust-warranty-note"
                  type="text"
                  value={draft.warrantyNote}
                  onChange={(e) =>
                    setDraft({ ...draft, warrantyNote: e.target.value })
                  }
                  placeholder="Örn: Orijinal parça, faturası teslim"
                  className="w-full h-9 px-3 text-xs bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-md text-slate-900 dark:text-white focus:outline-none focus:border-orange-600"
                />
              </div>
            </div>
          </div>

          {/* Photo Upload Section */}
          <div className="pt-3 border-t border-slate-200 dark:border-slate-800 space-y-2.5">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div>
                <span className="text-xs font-semibold text-slate-800 dark:text-slate-200 flex items-center gap-1.5">
                  <Camera className="w-3.5 h-3.5 text-orange-700 dark:text-orange-400" aria-hidden="true" />
                  <span>Fotoğraflar ({draft.photos.length}/{MAX_PHOTOS})</span>
                </span>
                <p className="text-[11px] text-slate-500 dark:text-slate-400 mt-0.5">
                  Kombi etiketi, arıza ekranı veya bakım öncesi/sonrası görsel ekleyin. Otomatik sıkıştırılarak cihazda saklanır.
                </p>
              </div>

              <button
                type="button"
                disabled={processingPhotos || draft.photos.length >= MAX_PHOTOS}
                onClick={() => fileInputRef.current?.click()}
                className="inline-flex items-center gap-1.5 h-8 px-3 text-xs font-semibold bg-slate-900 dark:bg-slate-100 text-white dark:text-slate-900 hover:bg-orange-700 dark:hover:bg-orange-500 dark:hover:text-white rounded-md disabled:opacity-40 cursor-pointer transition-colors"
              >
                <ImagePlus className="w-3.5 h-3.5" aria-hidden="true" />
                <span>{processingPhotos ? 'İşleniyor...' : 'Resim Ekle'}</span>
              </button>
              <input
                ref={fileInputRef}
                type="file"
                accept="image/*"
                multiple
                onChange={handlePhotoSelect}
                className="hidden"
                aria-label="Kombi veya arıza fotoğrafı seç"
              />
            </div>

            {photoError && (
              <p className="text-[11px] text-red-600 dark:text-red-400">
                {photoError}
              </p>
            )}

            {draft.photos.length > 0 && (
              <div className="grid grid-cols-2 sm:grid-cols-3 gap-2.5">
                {draft.photos.map((photo) => (
                  <div
                    key={photo.id}
                    className="bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-md overflow-hidden"
                  >
                    <div className="relative aspect-[4/3] bg-slate-200 dark:bg-slate-950">
                      <img
                        src={photo.dataUrl}
                        alt={photo.caption || 'Servis fotoğrafı'}
                        className="w-full h-full object-cover"
                      />
                      <button
                        type="button"
                        onClick={() => handleRemovePhoto(photo.id)}
                        aria-label="Fotoğrafı kaldır"
                        className="absolute top-1.5 right-1.5 p-1 rounded bg-slate-950/75 text-white hover:bg-red-600 cursor-pointer"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                      </button>
                    </div>
                    <input
                      type="text"
                      value={photo.caption ?? ''}
                      onChange={(e) =>
                        handleCaptionChange(photo.id, e.target.value)
                      }
                      placeholder="Açıklama (ör. etiket)"
                      aria-label="Fotoğraf açıklaması"
                      className="w-full h-7 px-2 text-[11px] bg-white dark:bg-slate-900 border-t border-slate-200 dark:border-slate-700 text-slate-800 dark:text-slate-100 placeholder:text-slate-400 focus:outline-none"
                    />
                  </div>
                ))}
              </div>
            )}
          </div>

          {/* Actions */}
          <div className="flex items-center justify-end gap-2 pt-3 pb-[max(0.5rem,env(safe-area-inset-bottom))] border-t border-slate-200 dark:border-slate-800">
            <button
              type="button"
              onClick={onClose}
              className="px-3.5 py-2 text-xs font-medium text-slate-700 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800 rounded-md cursor-pointer"
            >
              Vazgeç
            </button>
            <button
              type="submit"
              disabled={processingPhotos}
              className="px-4 py-2 text-xs font-semibold text-white bg-orange-700 hover:bg-orange-800 rounded-md disabled:opacity-50 cursor-pointer"
            >
              {editingId ? 'Kaydı Güncelle' : 'Kaydet'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
