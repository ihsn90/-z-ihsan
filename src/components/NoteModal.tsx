import { useEffect, useState } from 'react';
import { X } from 'lucide-react';
import { BoilerBrand } from '../types/boiler';
import {
  getBrandKwOptions,
  NoteDraft,
  validateNoteDraft,
} from '../utils/boilerUtils';

interface NoteModalProps {
  open: boolean;
  brands: BoilerBrand[];
  initialDraft: NoteDraft;
  editingNoteId: string | null;
  onClose: () => void;
  onSubmit: (draft: NoteDraft, editingId: string | null) => void;
}

export function NoteModal({
  open,
  brands,
  initialDraft,
  editingNoteId,
  onClose,
  onSubmit,
}: NoteModalProps) {
  const [draft, setDraft] = useState<NoteDraft>(initialDraft);
  const [errors, setErrors] = useState<Partial<Record<keyof NoteDraft, string>>>({});

  useEffect(() => {
    if (open) {
      setDraft(initialDraft);
      setErrors({});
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

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const validation = validateNoteDraft(draft);
    if (!validation.valid) {
      setErrors(validation.errors);
      return;
    }
    onSubmit(draft, editingNoteId);
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center p-4"
      role="dialog"
      aria-modal="true"
      aria-labelledby="note-modal-title"
    >
      <div
        className="fixed inset-0 bg-slate-950/60 backdrop-blur-[1px]"
        onClick={onClose}
        aria-hidden="true"
      />
      <div className="relative z-10 w-full max-w-lg max-h-[90dvh] flex flex-col bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-md shadow-xl overflow-hidden">
        <div className="flex items-center justify-between px-5 py-3.5 border-b border-slate-200 dark:border-slate-800 shrink-0">
          <h2
            id="note-modal-title"
            className="font-display text-base font-semibold text-slate-900 dark:text-white"
          >
            {editingNoteId ? 'Saha Notunu Düzenle' : 'Yeni Saha Notu Ekle'}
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

        <form onSubmit={handleSubmit} className="flex-1 overflow-y-auto p-5 pb-[max(1.25rem,env(safe-area-inset-bottom))] space-y-3.5" noValidate>
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
            <div>
              <label
                htmlFor="note-brand"
                className="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-1"
              >
                Marka *
              </label>
              <select
                id="note-brand"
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
                htmlFor="note-model"
                className="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-1"
              >
                Model
              </label>
              <select
                id="note-model"
                value={draft.modelId}
                disabled={!activeBrand}
                onChange={(e) =>
                  setDraft({ ...draft, modelId: e.target.value, powerKw: '' })
                }
                className="w-full h-9 px-2.5 text-xs bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-md text-slate-900 dark:text-white disabled:opacity-50 focus:outline-none focus:border-orange-600"
              >
                <option value="">Genel / Belirtilmedi</option>
                {activeBrand?.models.map((m) => (
                  <option key={m.id} value={m.id}>
                    {m.name}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label
                htmlFor="note-kw"
                className="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-1"
              >
                kW Kapasitesi
              </label>
              <select
                id="note-kw"
                value={draft.powerKw}
                disabled={!activeBrand}
                onChange={(e) => setDraft({ ...draft, powerKw: e.target.value })}
                className="w-full h-9 px-2.5 text-xs font-mono bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-md text-slate-900 dark:text-white disabled:opacity-50 focus:outline-none focus:border-orange-600"
              >
                <option value="">Belirtilmedi</option>
                {kwOptions.map((kw) => (
                  <option key={kw} value={kw}>
                    {kw}
                  </option>
                ))}
              </select>
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
            <div>
              <label
                htmlFor="note-code"
                className="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-1"
              >
                Arıza Kodu
              </label>
              <input
                id="note-code"
                type="text"
                value={draft.faultCode}
                onChange={(e) => setDraft({ ...draft, faultCode: e.target.value })}
                placeholder="Örn: F28, E01"
                className="w-full h-9 px-3 text-xs font-mono bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-md text-slate-900 dark:text-white focus:outline-none focus:border-orange-600"
              />
            </div>

            <div className="sm:col-span-2">
              <label
                htmlFor="note-title"
                className="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-1"
              >
                Kısa Başlık / Belirti *
              </label>
              <input
                id="note-title"
                type="text"
                value={draft.title}
                onChange={(e) => setDraft({ ...draft, title: e.target.value })}
                placeholder="Örn: Sifon tıkanıklığı sonrası ateşleme kesildi"
                className="w-full h-9 px-3 text-xs bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-md text-slate-900 dark:text-white focus:outline-none focus:border-orange-600"
              />
              {errors.title && (
                <p className="text-[11px] text-red-600 dark:text-red-400 mt-1">
                  {errors.title}
                </p>
              )}
            </div>
          </div>

          <div>
            <label
              htmlFor="note-solution"
              className="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-1"
            >
              Uygulanan Çözüm / Değişen Parça *
            </label>
            <textarea
              id="note-solution"
              rows={3}
              value={draft.solution}
              onChange={(e) => setDraft({ ...draft, solution: e.target.value })}
              placeholder="Yapılan kontroller, ölçümler ve uygulanan çözüm..."
              className="w-full p-3 text-xs bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-md text-slate-900 dark:text-white focus:outline-none focus:border-orange-600 resize-none"
            />
            {errors.solution && (
              <p className="text-[11px] text-red-600 dark:text-red-400 mt-1">
                {errors.solution}
              </p>
            )}
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div>
              <label
                htmlFor="note-param"
                className="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-1"
              >
                Parametre Notu
              </label>
              <input
                id="note-param"
                type="text"
                value={draft.parameterNote}
                onChange={(e) =>
                  setDraft({ ...draft, parameterNote: e.target.value })
                }
                placeholder="Örn: d.00 = 14 kW, P01 = %70"
                className="w-full h-9 px-3 text-xs font-mono bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-md text-slate-900 dark:text-white focus:outline-none focus:border-orange-600"
              />
            </div>

            <div>
              <label
                htmlFor="note-location"
                className="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-1"
              >
                İlçe / Adres Notu
              </label>
              <input
                id="note-location"
                type="text"
                value={draft.customerLocation}
                onChange={(e) =>
                  setDraft({ ...draft, customerLocation: e.target.value })
                }
                placeholder="Örn: Kadıköy / Daire 4"
                className="w-full h-9 px-3 text-xs bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-md text-slate-900 dark:text-white focus:outline-none focus:border-orange-600"
              />
            </div>
          </div>

          <div className="flex items-center justify-end gap-2 pt-3 border-t border-slate-200 dark:border-slate-800">
            <button
              type="button"
              onClick={onClose}
              className="px-3.5 py-2 text-xs font-medium text-slate-700 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800 rounded-md cursor-pointer"
            >
              Vazgeç
            </button>
            <button
              type="submit"
              className="px-4 py-2 text-xs font-semibold text-white bg-orange-700 hover:bg-orange-800 rounded-md cursor-pointer"
            >
              {editingNoteId ? 'Güncelle' : 'Notu Kaydet'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
