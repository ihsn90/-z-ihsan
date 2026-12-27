import { useState } from 'react';
import {
  AlertOctagon,
  AlertTriangle,
  Bookmark,
  Check,
  Copy,
  Info,
  Plus,
  RotateCcw,
  Wrench,
  X,
} from 'lucide-react';
import { BoilerBrand, FaultCode } from '../types/boiler';
import { FAULT_CATEGORY_LABELS } from '../data/brands';
import { formatFaultSummary } from '../utils/boilerUtils';

interface FaultDetailDrawerProps {
  fault: FaultCode | null;
  brand: BoilerBrand | null;
  selectedKw?: string;
  isFavorite: boolean;
  onToggleFavorite: (faultId: string) => void;
  onClose: () => void;
  onCreateNoteFromFault: (fault: FaultCode) => void;
  checkedSteps: string[];
  onToggleStep: (faultId: string, stepIndex: number) => void;
  onResetSteps: (faultId: string) => void;
}

export function FaultDetailDrawer({
  fault,
  brand,
  selectedKw,
  isFavorite,
  onToggleFavorite,
  onClose,
  onCreateNoteFromFault,
  checkedSteps,
  onToggleStep,
  onResetSteps,
}: FaultDetailDrawerProps) {
  const [copied, setCopied] = useState(false);

  if (!fault || !brand) return null;

  const modelNames =
    fault.modelIds.length > 0
      ? brand.models
          .filter((m) => fault.modelIds.includes(m.id))
          .map((m) => m.name)
      : [];

  const handleCopy = async () => {
    const text = formatFaultSummary(fault, brand.name, modelNames, selectedKw);
    try {
      await navigator.clipboard.writeText(text);
      setCopied(true);
      setTimeout(() => setCopied(false), 1800);
    } catch {
      setCopied(false);
    }
  };

  const severityText =
    fault.severity === 'critical'
      ? 'Kritik · Kilitlenme'
      : fault.severity === 'warning'
      ? 'Uyarı · İşletme Kesintisi'
      : 'Bilgi / Durum Kodu';

  const completedCount = checkedSteps.length;

  return (
    <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-md overflow-hidden flex flex-col max-h-[calc(100vh-5.5rem)]">
      {/* Dark Boiler LCD Display Header */}
      <div className="bg-slate-900 text-slate-100 p-4 border-b border-slate-800">
        <div className="flex items-start justify-between gap-3">
          <div className="min-w-0">
            <div className="text-xs text-slate-400">
              {brand.name}
              <span aria-hidden="true"> · </span>
              {modelNames.length > 0 ? modelNames.join(', ') : 'Tüm Modeller'}
              {selectedKw && selectedKw !== 'all' && (
                <>
                  <span aria-hidden="true"> · </span>
                  <span className="font-mono text-slate-200">{selectedKw}</span>
                </>
              )}
            </div>
            <div className="flex items-baseline gap-3 mt-1.5">
              <div className="font-mono text-3xl font-bold tracking-tight tabular-nums text-amber-400">
                {fault.code}
              </div>
              <div className="text-xs text-slate-300 flex items-center gap-1.5">
                {fault.severity === 'critical' ? (
                  <AlertOctagon className="w-3.5 h-3.5 text-red-400 shrink-0" aria-hidden="true" />
                ) : fault.severity === 'warning' ? (
                  <AlertTriangle className="w-3.5 h-3.5 text-amber-400 shrink-0" aria-hidden="true" />
                ) : (
                  <Info className="w-3.5 h-3.5 text-sky-400 shrink-0" aria-hidden="true" />
                )}
                <span>{severityText}</span>
              </div>
            </div>
          </div>

          <button
            type="button"
            onClick={onClose}
            aria-label="Detay panelini kapat"
            className="p-1.5 rounded text-slate-400 hover:text-white hover:bg-slate-800 transition-colors cursor-pointer"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <h2 className="font-display text-base font-semibold text-white mt-3 leading-snug">
          {fault.title}
        </h2>
        <p className="text-xs text-slate-300 mt-1 leading-relaxed">
          {fault.summary}
        </p>

        {/* Action Strip */}
        <div className="flex items-center gap-2 mt-4">
          <button
            type="button"
            onClick={() => onToggleFavorite(fault.id)}
            aria-pressed={isFavorite}
            className={`inline-flex items-center gap-1.5 px-2.5 py-1.5 text-xs font-medium rounded border whitespace-nowrap shrink-0 transition-colors cursor-pointer ${
              isFavorite
                ? 'bg-orange-600 border-orange-500 text-white'
                : 'bg-slate-800 border-slate-700 text-slate-200 hover:bg-slate-700'
            }`}
          >
            <Bookmark
              className={`w-3.5 h-3.5 ${isFavorite ? 'fill-current' : ''}`}
              aria-hidden="true"
            />
            <span>{isFavorite ? 'Favoride' : 'Favori'}</span>
          </button>

          <button
            type="button"
            onClick={handleCopy}
            className="inline-flex items-center gap-1.5 px-2.5 py-1.5 text-xs font-medium rounded border border-slate-700 bg-slate-800 text-slate-200 hover:bg-slate-700 whitespace-nowrap shrink-0 transition-colors cursor-pointer"
          >
            {copied ? (
              <>
                <Check className="w-3.5 h-3.5 text-emerald-400" aria-hidden="true" />
                <span>Kopyalandı</span>
              </>
            ) : (
              <>
                <Copy className="w-3.5 h-3.5" aria-hidden="true" />
                <span>Kopyala</span>
              </>
            )}
          </button>

          <button
            type="button"
            onClick={() => onCreateNoteFromFault(fault)}
            className="inline-flex items-center gap-1.5 px-2.5 py-1.5 text-xs font-medium rounded border border-slate-700 bg-slate-800 text-slate-200 hover:bg-slate-700 whitespace-nowrap shrink-0 transition-colors cursor-pointer"
          >
            <Plus className="w-3.5 h-3.5" aria-hidden="true" />
            <span>Saha Notu</span>
          </button>
        </div>
      </div>

      {/* Scrollable Diagnostic Body */}
      <div className="p-4 overflow-y-auto space-y-5 text-sm">
        {/* Key Metadata Row */}
        <div className="grid grid-cols-2 gap-3 pb-4 border-b border-slate-200 dark:border-slate-800 text-xs">
          <div>
            <div className="text-slate-500 dark:text-slate-400">Kategori</div>
            <div className="font-medium text-slate-900 dark:text-slate-100 mt-0.5">
              {FAULT_CATEGORY_LABELS[fault.category]}
            </div>
          </div>
          <div>
            <div className="text-slate-500 dark:text-slate-400">Reset Durumu</div>
            <div className="font-medium text-slate-900 dark:text-slate-100 mt-0.5">
              {fault.resetRequired ? 'Reset gerekir' : 'Otomatik düzelebilir'}
            </div>
          </div>
        </div>

        {/* Probable Causes */}
        <section>
          <h3 className="text-xs font-semibold text-slate-500 dark:text-slate-400 mb-2">
            Olası Nedenler
          </h3>
          <ul className="space-y-1.5 text-xs text-slate-700 dark:text-slate-300 leading-relaxed list-disc pl-4">
            {fault.causes.map((cause, i) => (
              <li key={i}>{cause}</li>
            ))}
          </ul>
        </section>

        {/* Interactive Diagnostic Steps */}
        <section className="pt-4 border-t border-slate-200 dark:border-slate-800">
          <div className="flex items-center justify-between mb-2.5">
            <h3 className="text-xs font-semibold text-slate-500 dark:text-slate-400">
              Adım Adım Kontrol Sırası
            </h3>
            <div className="flex items-center gap-2 text-xs text-slate-500 dark:text-slate-400 tabular-nums">
              <span>
                {completedCount}/{fault.steps.length}
              </span>
              {completedCount > 0 && (
                <button
                  type="button"
                  onClick={() => onResetSteps(fault.id)}
                  aria-label="Kontrol işaretlerini sıfırla"
                  className="inline-flex items-center gap-1 text-orange-700 dark:text-orange-400 hover:underline cursor-pointer"
                >
                  <RotateCcw className="w-3 h-3" aria-hidden="true" />
                  <span>Sıfırla</span>
                </button>
              )}
            </div>
          </div>

          <div className="space-y-2">
            {fault.steps.map((step, index) => {
              const stepKey = String(index);
              const isChecked = checkedSteps.includes(stepKey);
              return (
                <label
                  key={stepKey}
                  className={`flex items-start gap-2.5 p-2.5 rounded-md border text-xs leading-relaxed cursor-pointer transition-colors ${
                    isChecked
                      ? 'bg-emerald-50/70 dark:bg-emerald-950/25 border-emerald-200 dark:border-emerald-900/60 text-slate-500 dark:text-slate-400 line-through'
                      : 'bg-slate-50 dark:bg-slate-800/50 border-slate-200 dark:border-slate-800 text-slate-800 dark:text-slate-200 hover:border-slate-300 dark:hover:border-slate-700'
                  }`}
                >
                  <input
                    type="checkbox"
                    checked={isChecked}
                    onChange={() => onToggleStep(fault.id, index)}
                    className="mt-0.5 rounded border-slate-300 accent-orange-700 cursor-pointer shrink-0"
                  />
                  <span>
                    <strong className="font-mono font-semibold mr-1.5 no-underline">
                      {index + 1}.
                    </strong>
                    {step}
                  </span>
                </label>
              );
            })}
          </div>
        </section>

        {/* Parts To Check */}
        <section className="pt-4 border-t border-slate-200 dark:border-slate-800">
          <h3 className="text-xs font-semibold text-slate-500 dark:text-slate-400 mb-2 flex items-center gap-1.5">
            <Wrench className="w-3.5 h-3.5" aria-hidden="true" />
            <span>Kontrol Edilecek Parçalar</span>
          </h3>
          <p className="text-xs text-slate-700 dark:text-slate-300 leading-relaxed">
            {fault.partsToCheck.join(' · ')}
          </p>
        </section>

        {/* Technician Tip */}
        {fault.technicianTip && (
          <section className="p-3 rounded-md bg-amber-50 dark:bg-amber-950/30 border border-amber-200 dark:border-amber-900/60">
            <div className="text-xs font-semibold text-amber-900 dark:text-amber-300 mb-1">
              Usta / Saha Notu
            </div>
            <p className="text-xs text-amber-800 dark:text-amber-200/90 leading-relaxed">
              {fault.technicianTip}
            </p>
          </section>
        )}
      </div>
    </div>
  );
}
