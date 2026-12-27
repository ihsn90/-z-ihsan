import { useMemo, useRef, useState } from 'react';
import {
  Bookmark,
  Download,
  Edit3,
  Plus,
  Search,
  Trash2,
  Upload,
} from 'lucide-react';
import { BoilerBrand, FaultCode, FieldNote } from '../types/boiler';
import { filterNotes } from '../utils/boilerUtils';

interface NotesViewProps {
  brands: BoilerBrand[];
  notes: FieldNote[];
  faultCodes: FaultCode[];
  favoriteIds: string[];
  onAddNote: () => void;
  onEditNote: (note: FieldNote) => void;
  onDeleteNote: (noteId: string) => void;
  onOpenFavoriteFault: (fault: FaultCode) => void;
  onToggleFavorite: (faultId: string) => void;
  onImportNotes: (imported: FieldNote[]) => void;
}

export function NotesView({
  brands,
  notes,
  faultCodes,
  favoriteIds,
  onAddNote,
  onEditNote,
  onDeleteNote,
  onOpenFavoriteFault,
  onToggleFavorite,
  onImportNotes,
}: NotesViewProps) {
  const [brandFilter, setBrandFilter] = useState<string | 'all'>('all');
  const [query, setQuery] = useState('');
  const [importFeedback, setImportFeedback] = useState<string | null>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);

  const brandMap = useMemo(
    () => new Map(brands.map((b) => [b.id, b])),
    [brands]
  );

  const favoriteFaults = useMemo(() => {
    const favSet = new Set(favoriteIds);
    return faultCodes.filter((fc) => favSet.has(fc.id));
  }, [faultCodes, favoriteIds]);

  const filteredNotes = useMemo(
    () => filterNotes(notes, brands, brandFilter, query),
    [notes, brands, brandFilter, query]
  );

  const handleExport = () => {
    const blob = new Blob([JSON.stringify(notes, null, 2)], {
      type: 'application/json',
    });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `kombiklavuz-notlar-${new Date().toISOString().slice(0, 10)}.json`;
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
        (item): item is FieldNote =>
          item &&
          typeof item.id === 'string' &&
          typeof item.brandId === 'string' &&
          typeof item.title === 'string' &&
          typeof item.solution === 'string'
      );
      onImportNotes(valid);
      setImportFeedback(`${valid.length} saha notu içe aktarıldı.`);
    } catch {
      setImportFeedback('Dosya okunamadı. Geçerli bir yedek dosyası seçin.');
    } finally {
      e.target.value = '';
    }
  };

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 pb-4 border-b border-slate-200 dark:border-slate-800">
        <div>
          <div className="text-xs text-slate-500 dark:text-slate-400 mb-1">
            Kişisel Servis Hafızası
          </div>
          <h1 className="font-display text-2xl font-bold tracking-tight text-slate-900 dark:text-white text-balance">
            Saha Notlarım ve Favoriler
          </h1>
          <p className="text-sm text-slate-600 dark:text-slate-400 mt-1">
            Çözdüğünüz arızaları, uyguladığınız parametreleri ve sık baktığınız kodları bu cihazda saklayın.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={handleExport}
            disabled={notes.length === 0}
            className="inline-flex items-center gap-1.5 h-9 px-3 text-xs font-medium bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 rounded-md text-slate-700 dark:text-slate-200 hover:border-slate-400 disabled:opacity-40 cursor-pointer"
          >
            <Download className="w-3.5 h-3.5" aria-hidden="true" />
            <span>Yedek İndir</span>
          </button>

          <button
            type="button"
            onClick={() => fileInputRef.current?.click()}
            className="inline-flex items-center gap-1.5 h-9 px-3 text-xs font-medium bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 rounded-md text-slate-700 dark:text-slate-200 hover:border-slate-400 cursor-pointer"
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
            onClick={onAddNote}
            className="inline-flex items-center gap-1.5 h-9 px-3.5 text-xs font-semibold text-white bg-orange-700 hover:bg-orange-800 rounded-md cursor-pointer"
          >
            <Plus className="w-3.5 h-3.5" aria-hidden="true" />
            <span>Yeni Not</span>
          </button>
        </div>
      </div>

      {importFeedback && (
        <div className="text-xs text-slate-700 dark:text-slate-200 bg-slate-100 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-md px-3 py-2 flex items-center justify-between">
          <span>{importFeedback}</span>
          <button
            type="button"
            onClick={() => setImportFeedback(null)}
            className="text-slate-500 hover:text-slate-900 dark:hover:text-white cursor-pointer"
          >
            Kapat
          </button>
        </div>
      )}

      {/* Bookmarked Fault Codes */}
      <section>
        <div className="flex items-center gap-2 mb-3">
          <Bookmark className="w-4 h-4 text-orange-700 dark:text-orange-400" aria-hidden="true" />
          <h2 className="font-display text-base font-semibold text-slate-900 dark:text-white">
            Favori Arıza Kodları ({favoriteFaults.length})
          </h2>
        </div>

        {favoriteFaults.length === 0 ? (
          <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-md p-5 text-xs text-slate-500 dark:text-slate-400">
            Henüz favori arıza kodu eklemediniz. Arıza Kodları listesinde yer imi simgesine tıklayarak sık baktığınız kodları buraya sabitleyebilirsiniz.
          </div>
        ) : (
          <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-3 gap-3">
            {favoriteFaults.map((fc) => {
              const brand = brandMap.get(fc.brandId);
              return (
                <div
                  key={fc.id}
                  className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-md p-3.5 flex items-start justify-between gap-3 hover:border-orange-500/60 transition-colors"
                >
                  <button
                    type="button"
                    onClick={() => onOpenFavoriteFault(fc)}
                    className="text-left min-w-0 flex-1 cursor-pointer"
                  >
                    <div className="text-xs text-slate-500 dark:text-slate-400">
                      {brand?.name ?? fc.brandId}
                    </div>
                    <div className="flex items-baseline gap-2 mt-0.5">
                      <span className="font-mono text-base font-bold text-slate-900 dark:text-white tabular-nums">
                        {fc.code}
                      </span>
                      <span className="text-xs font-medium text-slate-700 dark:text-slate-300 truncate">
                        {fc.title}
                      </span>
                    </div>
                  </button>
                  <button
                    type="button"
                    onClick={() => onToggleFavorite(fc.id)}
                    aria-label={`${brand?.name ?? ''} ${fc.code} favorilerden çıkar`}
                    className="p-1 text-orange-700 dark:text-orange-400 hover:bg-slate-100 dark:hover:bg-slate-800 rounded cursor-pointer shrink-0"
                  >
                    <Bookmark className="w-4 h-4 fill-current" />
                  </button>
                </div>
              );
            })}
          </div>
        )}
      </section>

      {/* Field Notes Section */}
      <section className="space-y-3">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2.5">
          <h2 className="font-display text-base font-semibold text-slate-900 dark:text-white">
            Kayıtlı Saha Notları ({filteredNotes.length})
          </h2>

          <div className="flex items-center gap-2">
            <div className="relative flex-1 sm:w-64">
              <Search
                className="w-3.5 h-3.5 text-slate-400 absolute left-2.5 top-1/2 -translate-y-1/2 pointer-events-none"
                aria-hidden="true"
              />
              <input
                type="search"
                value={query}
                onChange={(e) => setQuery(e.target.value)}
                placeholder="Not, konum veya kod ara..."
                aria-label="Notlarda ara"
                className="w-full h-9 pl-8 pr-3 text-xs bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 rounded-md text-slate-900 dark:text-slate-100 focus:outline-none focus:border-orange-600"
              />
            </div>

            <select
              value={brandFilter}
              onChange={(e) => setBrandFilter(e.target.value)}
              aria-label="Markaya göre notları süz"
              className="h-9 px-2.5 text-xs bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 rounded-md text-slate-900 dark:text-slate-100 focus:outline-none focus:border-orange-600"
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

        {filteredNotes.length === 0 ? (
          <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-md p-10 text-center">
            <p className="font-display text-base font-semibold text-slate-900 dark:text-white">
              {notes.length === 0 ? 'Henüz saha notu eklenmedi' : 'Eşleşen not bulunamadı'}
            </p>
            <p className="text-sm text-slate-500 dark:text-slate-400 mt-1 max-w-md mx-auto">
              {notes.length === 0
                ? 'Yaptığınız arıza müdahalelerini, değişen parçaları ve özel parametre ayarlarını kaydederek kendi servis arşivinizi oluşturabilirsiniz.'
                : 'Arama ifadesini veya marka filtresini temizleyin.'}
            </p>
            {notes.length === 0 && (
              <button
                type="button"
                onClick={onAddNote}
                className="mt-4 px-4 py-2 text-xs font-semibold text-white bg-orange-700 hover:bg-orange-800 rounded-md cursor-pointer"
              >
                İlk Notu Ekle
              </button>
            )}
          </div>
        ) : (
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-3">
            {filteredNotes.map((note) => {
              const brand = brandMap.get(note.brandId);
              const model = brand?.models.find((m) => m.id === note.modelId);
              const dateText = new Date(note.updatedAt).toLocaleDateString('tr-TR', {
                day: '2-digit',
                month: 'short',
                year: 'numeric',
              });

              return (
                <article
                  key={note.id}
                  className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-md p-4 flex flex-col justify-between gap-3"
                >
                  <div>
                    <div className="flex items-start justify-between gap-2">
                      <div className="text-xs text-slate-500 dark:text-slate-400">
                        {brand?.name ?? note.brandId}
                        {model ? ` · ${model.name}` : ''}
                        {note.powerKw ? (
                          <>
                            <span aria-hidden="true"> · </span>
                            <span className="font-mono font-medium text-slate-700 dark:text-slate-300">
                              {note.powerKw}
                            </span>
                          </>
                        ) : null}
                        {note.faultCode ? (
                          <>
                            <span aria-hidden="true"> · </span>
                            <span className="font-mono font-bold text-slate-900 dark:text-white">
                              {note.faultCode}
                            </span>
                          </>
                        ) : null}
                      </div>
                      <span className="text-[11px] text-slate-400 tabular-nums shrink-0">
                        {dateText}
                      </span>
                    </div>

                    <h3 className="font-display text-sm font-semibold text-slate-900 dark:text-white mt-1.5">
                      {note.title}
                    </h3>
                    <p className="text-xs text-slate-700 dark:text-slate-300 mt-1 leading-relaxed whitespace-pre-line">
                      {note.solution}
                    </p>

                    {(note.parameterNote || note.customerLocation) && (
                      <div className="mt-2.5 pt-2 border-t border-slate-100 dark:border-slate-800 text-[11px] text-slate-500 dark:text-slate-400 flex flex-wrap gap-x-3 gap-y-1">
                        {note.parameterNote && (
                          <span>Parametre: <strong className="font-mono text-slate-700 dark:text-slate-200">{note.parameterNote}</strong></span>
                        )}
                        {note.customerLocation && (
                          <span>Konum: {note.customerLocation}</span>
                        )}
                      </div>
                    )}
                  </div>

                  <div className="flex items-center justify-end gap-1 pt-1">
                    <button
                      type="button"
                      onClick={() => onEditNote(note)}
                      aria-label={`"${note.title}" notunu düzenle`}
                      className="inline-flex items-center gap-1 px-2.5 py-1 text-xs text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800 rounded cursor-pointer"
                    >
                      <Edit3 className="w-3.5 h-3.5" aria-hidden="true" />
                      <span>Düzenle</span>
                    </button>
                    <button
                      type="button"
                      onClick={() => onDeleteNote(note.id)}
                      aria-label={`"${note.title}" notunu sil`}
                      className="inline-flex items-center gap-1 px-2.5 py-1 text-xs text-red-700 dark:text-red-400 hover:bg-red-50 dark:hover:bg-red-950/40 rounded cursor-pointer"
                    >
                      <Trash2 className="w-3.5 h-3.5" aria-hidden="true" />
                      <span>Sil</span>
                    </button>
                  </div>
                </article>
              );
            })}
          </div>
        )}
      </section>
    </div>
  );
}
