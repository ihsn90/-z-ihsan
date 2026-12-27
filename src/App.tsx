import { useEffect, useMemo, useState } from 'react';
import {
  Bookmark,
  ClipboardCheck,
  Layers,
  Phone,
  Search,
  SlidersHorizontal,
  Users,
} from 'lucide-react';
import { Header } from './components/Header';
import { BrandSidebar } from './components/BrandSidebar';
import { FaultListView } from './components/FaultListView';
import { ModelsView } from './components/ModelsView';
import { FaultDetailDrawer } from './components/FaultDetailDrawer';
import { ParameterView } from './components/ParameterView';
import { MaintenanceView } from './components/MaintenanceView';
import { CustomersView } from './components/CustomersView';
import { CustomerRecordModal } from './components/CustomerRecordModal';
import { NotesView } from './components/NotesView';
import { NoteModal } from './components/NoteModal';
import { OfflineIndicator } from './components/OfflineIndicator';
import { BOILER_BRANDS, OWNER_BRANDING } from './data/brands';
import { FAULT_CODES } from './data/faultCodes';
import { BOILER_PARAMETERS, SERVICE_MENU_GUIDES } from './data/parameters';
import { PCB_PROFILES } from './data/pcbProfiles';
import { downloadFullAppHtml } from './utils/appHtmlExport';
import {
  ActiveView,
  CustomParamOverride,
  CustomerServiceRecord,
  FaultCategory,
  FaultCode,
  FaultSeverity,
  FieldNote,
} from './types/boiler';
import {
  CustomerProfileSummary,
  CustomerRecordDraft,
  filterAndRankFaultCodes,
  formatSpacedAmountInput,
  formatTlSpaced,
  NoteDraft,
  parseSpacedAmount,
  safeReadStorage,
  safeWriteStorage,
} from './utils/boilerUtils';
import {
  bulkSaveCustomerRecords,
  deleteCustomerRecord,
  loadCustomerRecords,
  saveCustomerRecord,
} from './utils/customerStorage';

const STORAGE_KEYS = {
  favorites: 'kombiklavuz_favorites_v1',
  notes: 'kombiklavuz_notes_v1',
  paramOverrides: 'kombiklavuz_param_overrides_v1',
  maintenanceChecked: 'kombiklavuz_maintenance_v1',
  faultSteps: 'kombiklavuz_fault_steps_v1',
  theme: 'kombiklavuz_theme_v1',
};

const EMPTY_DRAFT: NoteDraft = {
  brandId: '',
  modelId: '',
  powerKw: '',
  faultCode: '',
  title: '',
  solution: '',
  parameterNote: '',
  customerLocation: '',
};

const todayIso = () => new Date().toISOString().slice(0, 10);

const createEmptyCustomerDraft = (): CustomerRecordDraft => ({
  recordType: 'maintenance',
  status: 'completed',
  serviceDate: todayIso(),
  nextMaintenanceDate: '',
  customerName: '',
  customerPhone: '',
  address: '',
  brandId: '',
  modelId: '',
  powerKw: '',
  faultCode: '',
  description: '',
  partsReplaced: '',
  priceText: '',
  laborCostText: '',
  partsCostText: '',
  warrantyDuration: '',
  warrantyEndDate: '',
  warrantyNote: '',
  photos: [],
});

const MOBILE_NAV: { id: ActiveView; label: string; icon: typeof Search }[] = [
  { id: 'faults', label: 'Arıza', icon: Search },
  { id: 'models', label: 'Model', icon: Layers },
  { id: 'parameters', label: 'Param.', icon: SlidersHorizontal },
  { id: 'maintenance', label: 'Ölçüm', icon: ClipboardCheck },
  { id: 'customers', label: 'Müşteri', icon: Users },
  { id: 'notes', label: 'Notlar', icon: Bookmark },
];

export default function App() {
  const [activeView, setActiveView] = useState<ActiveView>('faults');
  const [selectedBrandId, setSelectedBrandId] = useState<string | 'all'>('all');
  const [selectedModelId, setSelectedModelId] = useState<string | 'all'>('all');
  const [selectedKw, setSelectedKw] = useState<string | 'all'>('all');
  const [searchQuery, setSearchQuery] = useState('');
  const [categoryFilter, setCategoryFilter] = useState<FaultCategory | 'all'>('all');
  const [severityFilter, setSeverityFilter] = useState<FaultSeverity | 'all'>('all');
  const [onlyFavorites, setOnlyFavorites] = useState(false);
  const [selectedFaultId, setSelectedFaultId] = useState<string | null>('vai-f28');
  const [mobileDetailOpen, setMobileDetailOpen] = useState(false);
  const [mobileSidebarOpen, setMobileSidebarOpen] = useState(false);

  // Persistent state
  const [favoriteIds, setFavoriteIds] = useState<string[]>(() =>
    safeReadStorage(STORAGE_KEYS.favorites, [])
  );
  const [notes, setNotes] = useState<FieldNote[]>(() =>
    safeReadStorage(STORAGE_KEYS.notes, [])
  );
  const [customers, setCustomers] = useState<CustomerServiceRecord[]>([]);
  const [customersLoading, setCustomersLoading] = useState(true);
  const [paramOverrides, setParamOverrides] = useState<
    Record<string, CustomParamOverride>
  >(() => safeReadStorage(STORAGE_KEYS.paramOverrides, {}));
  const [maintenanceChecked, setMaintenanceChecked] = useState<string[]>(() =>
    safeReadStorage(STORAGE_KEYS.maintenanceChecked, [])
  );
  const [faultStepChecks, setFaultStepChecks] = useState<Record<string, string[]>>(() =>
    safeReadStorage(STORAGE_KEYS.faultSteps, {})
  );
  const [isDark, setIsDark] = useState<boolean>(() =>
    safeReadStorage(STORAGE_KEYS.theme, false)
  );

  // Note Modal state
  const [noteModalOpen, setNoteModalOpen] = useState(false);
  const [editingNoteId, setEditingNoteId] = useState<string | null>(null);
  const [noteDraft, setNoteDraft] = useState<NoteDraft>(EMPTY_DRAFT);

  // Customer Record Modal state
  const [customerModalOpen, setCustomerModalOpen] = useState(false);
  const [editingCustomerId, setEditingCustomerId] = useState<string | null>(null);
  const [customerDraft, setCustomerDraft] = useState<CustomerRecordDraft>(
    createEmptyCustomerDraft
  );

  useEffect(() => {
    let active = true;
    loadCustomerRecords()
      .then((list) => {
        if (active) setCustomers(list);
      })
      .finally(() => {
        if (active) setCustomersLoading(false);
      });
    return () => {
      active = false;
    };
  }, []);

  // Sync dark mode class on <html>
  useEffect(() => {
    const root = document.documentElement;
    if (isDark) root.classList.add('dark');
    else root.classList.remove('dark');
    safeWriteStorage(STORAGE_KEYS.theme, isDark);
  }, [isDark]);

  useEffect(() => {
    safeWriteStorage(STORAGE_KEYS.favorites, favoriteIds);
  }, [favoriteIds]);

  useEffect(() => {
    safeWriteStorage(STORAGE_KEYS.notes, notes);
  }, [notes]);

  useEffect(() => {
    safeWriteStorage(STORAGE_KEYS.paramOverrides, paramOverrides);
  }, [paramOverrides]);

  useEffect(() => {
    safeWriteStorage(STORAGE_KEYS.maintenanceChecked, maintenanceChecked);
  }, [maintenanceChecked]);

  useEffect(() => {
    safeWriteStorage(STORAGE_KEYS.faultSteps, faultStepChecks);
  }, [faultStepChecks]);

  const brandMap = useMemo(
    () => new Map(BOILER_BRANDS.map((b) => [b.id, b])),
    []
  );

  const selectedBrand =
    selectedBrandId === 'all' ? null : brandMap.get(selectedBrandId) ?? null;

  const activeParamBrand = selectedBrand ?? BOILER_BRANDS[0];

  const filteredFaults = useMemo(
    () =>
      filterAndRankFaultCodes(FAULT_CODES, BOILER_BRANDS, {
        brandId: selectedBrandId,
        modelId: selectedModelId,
        kw: selectedKw,
        category: categoryFilter,
        severity: severityFilter,
        query: searchQuery,
        onlyFavorites,
        favoriteIds,
      }),
    [
      selectedBrandId,
      selectedModelId,
      selectedKw,
      categoryFilter,
      severityFilter,
      searchQuery,
      onlyFavorites,
      favoriteIds,
    ]
  );

  const selectedFault = useMemo(
    () => FAULT_CODES.find((fc) => fc.id === selectedFaultId) ?? null,
    [selectedFaultId]
  );

  const selectedFaultBrand = selectedFault
    ? brandMap.get(selectedFault.brandId) ?? null
    : null;

  const handleSelectBrand = (brandId: string | 'all') => {
    setSelectedBrandId(brandId);
    setSelectedModelId('all');
    setSelectedKw('all');
  };

  const handleSelectModel = (brandId: string, modelId: string | 'all') => {
    setSelectedBrandId(brandId);
    setSelectedModelId(modelId);
    if (modelId !== 'all') {
      const brand = brandMap.get(brandId);
      const model = brand?.models.find((m) => m.id === modelId);
      if (model && selectedKw !== 'all' && !model.kwOptions.includes(selectedKw)) {
        setSelectedKw('all');
      }
    }
  };

  const handleJumpFromCatalog = (
    targetView: 'faults' | 'parameters',
    brandId: string,
    modelId: string,
    kw: string
  ) => {
    setSelectedBrandId(brandId);
    setSelectedModelId(modelId);
    setSelectedKw(kw);
    setActiveView(targetView);
  };

  const handleSelectFault = (fault: FaultCode) => {
    setSelectedFaultId(fault.id);
    setMobileDetailOpen(true);
  };

  const handleToggleFavorite = (faultId: string) => {
    setFavoriteIds((prev) =>
      prev.includes(faultId)
        ? prev.filter((id) => id !== faultId)
        : [...prev, faultId]
    );
  };

  const handleToggleFaultStep = (faultId: string, stepIndex: number) => {
    const key = String(stepIndex);
    setFaultStepChecks((prev) => {
      const current = prev[faultId] ?? [];
      const next = current.includes(key)
        ? current.filter((k) => k !== key)
        : [...current, key];
      return { ...prev, [faultId]: next };
    });
  };

  const handleResetFaultSteps = (faultId: string) => {
    setFaultStepChecks((prev) => {
      const next = { ...prev };
      delete next[faultId];
      return next;
    });
  };

  const handleSaveParamOverride = (
    paramId: string,
    appliedValue: string,
    note: string
  ) => {
    setParamOverrides((prev) => ({
      ...prev,
      [paramId]: {
        appliedValue,
        note,
        updatedAt: new Date().toISOString(),
      },
    }));
  };

  const handleClearParamOverride = (paramId: string) => {
    setParamOverrides((prev) => {
      const next = { ...prev };
      delete next[paramId];
      return next;
    });
  };

  const handleToggleMaintenance = (id: string) => {
    setMaintenanceChecked((prev) =>
      prev.includes(id) ? prev.filter((i) => i !== id) : [...prev, id]
    );
  };

  const openNewNoteModal = () => {
    setEditingNoteId(null);
    setNoteDraft({
      ...EMPTY_DRAFT,
      brandId: selectedBrandId === 'all' ? '' : selectedBrandId,
      modelId: selectedModelId === 'all' ? '' : selectedModelId,
      powerKw: selectedKw === 'all' ? '' : selectedKw,
    });
    setNoteModalOpen(true);
  };

  const openNoteFromFault = (fault: FaultCode) => {
    setEditingNoteId(null);
    setNoteDraft({
      brandId: fault.brandId,
      modelId:
        selectedBrandId === fault.brandId && selectedModelId !== 'all'
          ? selectedModelId
          : '',
      powerKw:
        selectedBrandId === fault.brandId && selectedKw !== 'all'
          ? selectedKw
          : '',
      faultCode: fault.code,
      title: fault.title,
      solution: '',
      parameterNote: '',
      customerLocation: '',
    });
    setNoteModalOpen(true);
  };

  const openEditNoteModal = (note: FieldNote) => {
    setEditingNoteId(note.id);
    setNoteDraft({
      brandId: note.brandId,
      modelId: note.modelId,
      powerKw: note.powerKw ?? '',
      faultCode: note.faultCode,
      title: note.title,
      solution: note.solution,
      parameterNote: note.parameterNote,
      customerLocation: note.customerLocation,
    });
    setNoteModalOpen(true);
  };

  const handleSubmitNote = (draft: NoteDraft, editId: string | null) => {
    const now = new Date().toISOString();
    if (editId) {
      setNotes((prev) =>
        prev.map((n) =>
          n.id === editId ? { ...n, ...draft, updatedAt: now } : n
        )
      );
    } else {
      const newNote: FieldNote = {
        id: `note-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
        ...draft,
        createdAt: now,
        updatedAt: now,
      };
      setNotes((prev) => [newNote, ...prev]);
      setActiveView('notes');
    }
    setNoteModalOpen(false);
  };

  const handleDeleteNote = (noteId: string) => {
    setNotes((prev) => prev.filter((n) => n.id !== noteId));
  };

  const handleImportNotes = (imported: FieldNote[]) => {
    setNotes((prev) => {
      const map = new Map(prev.map((n) => [n.id, n]));
      for (const item of imported) {
        map.set(item.id, item);
      }
      return Array.from(map.values());
    });
  };

  const openNewCustomerModal = () => {
    setEditingCustomerId(null);
    setCustomerDraft({
      ...createEmptyCustomerDraft(),
      brandId: selectedBrandId === 'all' ? '' : selectedBrandId,
      modelId: selectedModelId === 'all' ? '' : selectedModelId,
      powerKw: selectedKw === 'all' ? '' : selectedKw,
    });
    setCustomerModalOpen(true);
  };

  const openAddVisitForCustomer = (
    profile: CustomerProfileSummary,
    recordType: 'maintenance' | 'fault'
  ) => {
    setEditingCustomerId(null);
    setCustomerDraft({
      ...createEmptyCustomerDraft(),
      recordType,
      status: recordType === 'fault' ? 'pending' : 'completed',
      customerName: profile.customerName,
      customerPhone: profile.customerPhone,
      address: profile.address,
      brandId: profile.primaryBrandId,
      modelId: profile.primaryModelId,
      powerKw: profile.primaryPowerKw,
    });
    setCustomerModalOpen(true);
  };

  const handleExportFullHtml = async () => {
    await downloadFullAppHtml({
      brands: BOILER_BRANDS,
      faultCodes: FAULT_CODES,
      parameters: BOILER_PARAMETERS,
      guides: SERVICE_MENU_GUIDES,
      pcbProfiles: PCB_PROFILES,
      customers,
      notes,
    });
  };

  const openEditCustomerModal = (record: CustomerServiceRecord) => {
    setEditingCustomerId(record.id);
    setCustomerDraft({
      recordType: record.recordType,
      status: record.status,
      serviceDate: record.serviceDate,
      nextMaintenanceDate: record.nextMaintenanceDate ?? '',
      customerName: record.customerName,
      customerPhone: record.customerPhone,
      address: record.address,
      brandId: record.brandId,
      modelId: record.modelId,
      powerKw: record.powerKw ?? '',
      faultCode: record.faultCode ?? '',
      description: record.description,
      partsReplaced: record.partsReplaced ?? '',
      priceText: record.priceText ?? '',
      laborCostText:
        typeof record.laborCost === 'number' && record.laborCost > 0
          ? formatSpacedAmountInput(String(record.laborCost).replace('.', ','))
          : '',
      partsCostText:
        typeof record.partsCost === 'number' && record.partsCost > 0
          ? formatSpacedAmountInput(String(record.partsCost).replace('.', ','))
          : '',
      warrantyDuration: record.warrantyDuration ?? '',
      warrantyEndDate: record.warrantyEndDate ?? '',
      warrantyNote: record.warrantyNote ?? '',
      photos: record.photos,
    });
    setCustomerModalOpen(true);
  };

  const handleSubmitCustomer = async (
    draft: CustomerRecordDraft,
    editId: string | null
  ) => {
    const now = new Date().toISOString();
    const existing = editId ? customers.find((c) => c.id === editId) : undefined;
    const laborVal = parseSpacedAmount(draft.laborCostText);
    const partsVal = parseSpacedAmount(draft.partsCostText);
    const numericTotal = Number((laborVal + partsVal).toFixed(2));
    const computedPriceText =
      numericTotal > 0 ? formatTlSpaced(numericTotal) : draft.priceText.trim() || undefined;

    const saved: CustomerServiceRecord = {
      id:
        editId ??
        `cust-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
      recordType: draft.recordType,
      status: draft.status,
      serviceDate: draft.serviceDate,
      nextMaintenanceDate: draft.nextMaintenanceDate.trim() || undefined,
      customerName: draft.customerName.trim(),
      customerPhone: draft.customerPhone.trim(),
      address: draft.address.trim(),
      brandId: draft.brandId,
      modelId: draft.modelId,
      powerKw: draft.powerKw.trim() || undefined,
      faultCode: draft.faultCode.trim() || undefined,
      description: draft.description.trim(),
      partsReplaced: draft.partsReplaced.trim() || undefined,
      priceText: computedPriceText,
      laborCost: laborVal > 0 ? laborVal : undefined,
      partsCost: partsVal > 0 ? partsVal : undefined,
      warrantyDuration: draft.warrantyDuration.trim() || undefined,
      warrantyEndDate: draft.warrantyEndDate.trim() || undefined,
      warrantyNote: draft.warrantyNote.trim() || undefined,
      photos: draft.photos,
      createdAt: existing?.createdAt ?? now,
      updatedAt: now,
    };

    await saveCustomerRecord(saved);
    setCustomers((prev) => {
      const next = editId
        ? prev.map((c) => (c.id === editId ? saved : c))
        : [saved, ...prev];
      return next.sort((a, b) => {
        const dateDiff = b.serviceDate.localeCompare(a.serviceDate);
        return dateDiff !== 0 ? dateDiff : b.updatedAt.localeCompare(a.updatedAt);
      });
    });
    setCustomerModalOpen(false);
    setActiveView('customers');
  };

  const handleDeleteCustomer = async (recordId: string) => {
    await deleteCustomerRecord(recordId);
    setCustomers((prev) => prev.filter((c) => c.id !== recordId));
  };

  const handleImportCustomers = async (imported: CustomerServiceRecord[]) => {
    await bulkSaveCustomerRecords(imported);
    setCustomers((prev) => {
      const map = new Map(prev.map((c) => [c.id, c]));
      for (const item of imported) {
        map.set(item.id, item);
      }
      return Array.from(map.values()).sort((a, b) => {
        const dateDiff = b.serviceDate.localeCompare(a.serviceDate);
        return dateDiff !== 0 ? dateDiff : b.updatedAt.localeCompare(a.updatedAt);
      });
    });
  };

  return (
    <div className="min-h-screen flex flex-col bg-slate-50 dark:bg-slate-950 text-slate-900 dark:text-slate-100">
      <Header
        activeView={activeView}
        onChangeView={(view) => setActiveView(view)}
        onOpenAddNote={openNewNoteModal}
        onOpenAddCustomer={openNewCustomerModal}
        onExportFullHtml={handleExportFullHtml}
        onOpenMobileSidebar={() => setMobileSidebarOpen(true)}
      />

      <div className="flex flex-1 min-w-0">
        <BrandSidebar
          brands={BOILER_BRANDS}
          faultCodes={FAULT_CODES}
          activeView={activeView}
          onChangeView={(view) => setActiveView(view)}
          selectedBrandId={activeView === 'parameters' ? activeParamBrand.id : selectedBrandId}
          selectedModelId={selectedModelId}
          onSelectBrand={handleSelectBrand}
          onSelectModel={handleSelectModel}
          isDark={isDark}
          onToggleDark={() => setIsDark((d) => !d)}
          mobileOpen={mobileSidebarOpen}
          onCloseMobile={() => setMobileSidebarOpen(false)}
        />

        <main className="flex-1 min-w-0 flex flex-col p-4 lg:p-6 pb-[calc(72px+env(safe-area-inset-bottom))] md:pb-8">
          <div className="flex-1">
            {activeView === 'faults' && (
              <div
                className={
                  selectedFault
                    ? 'grid grid-cols-1 xl:grid-cols-[minmax(0,1fr)_390px] gap-5 items-start'
                    : ''
                }
              >
                <FaultListView
                  brands={BOILER_BRANDS}
                  selectedBrand={selectedBrand}
                  selectedModelId={selectedModelId}
                  selectedKw={selectedKw}
                  onSelectBrand={handleSelectBrand}
                  onSelectModel={handleSelectModel}
                  onChangeKw={setSelectedKw}
                  onClearBrand={() => handleSelectBrand('all')}
                  faults={filteredFaults}
                  selectedFaultId={selectedFaultId}
                  onSelectFault={handleSelectFault}
                  searchQuery={searchQuery}
                  onChangeSearch={setSearchQuery}
                  category={categoryFilter}
                  onChangeCategory={setCategoryFilter}
                  severity={severityFilter}
                  onChangeSeverity={setSeverityFilter}
                  onlyFavorites={onlyFavorites}
                  onToggleOnlyFavorites={() => setOnlyFavorites((v) => !v)}
                  favoriteIds={favoriteIds}
                  onToggleFavorite={handleToggleFavorite}
                  onJumpToParameters={() => setActiveView('parameters')}
                  onOpenModelsCatalog={() => setActiveView('models')}
                />

                {/* Desktop inline sticky detail panel */}
                {selectedFault && selectedFaultBrand && (
                  <aside className="hidden xl:block sticky top-20">
                    <FaultDetailDrawer
                      fault={selectedFault}
                      brand={selectedFaultBrand}
                      selectedKw={
                        selectedBrandId === selectedFault.brandId && selectedKw !== 'all'
                          ? selectedKw
                          : undefined
                      }
                      isFavorite={favoriteIds.includes(selectedFault.id)}
                      onToggleFavorite={handleToggleFavorite}
                      onClose={() => setSelectedFaultId(null)}
                      onCreateNoteFromFault={openNoteFromFault}
                      checkedSteps={faultStepChecks[selectedFault.id] ?? []}
                      onToggleStep={handleToggleFaultStep}
                      onResetSteps={handleResetFaultSteps}
                    />
                  </aside>
                )}
              </div>
            )}

            {activeView === 'models' && (
              <ModelsView
                brands={BOILER_BRANDS}
                faultCodes={FAULT_CODES}
                guides={SERVICE_MENU_GUIDES}
                selectedBrandId={selectedBrandId}
                selectedModelId={selectedModelId}
                selectedKw={selectedKw}
                onSelectBrand={handleSelectBrand}
                onSelectModel={handleSelectModel}
                onSelectKw={setSelectedKw}
                onOpenFaults={(brandId, modelId, kw) =>
                  handleJumpFromCatalog('faults', brandId, modelId, kw)
                }
                onOpenParameters={(brandId, modelId, kw) =>
                  handleJumpFromCatalog('parameters', brandId, modelId, kw)
                }
              />
            )}

            {activeView === 'parameters' && (
              <ParameterView
                brands={BOILER_BRANDS}
                activeBrand={activeParamBrand}
                onChangeBrand={handleSelectBrand}
                selectedModelId={
                  selectedBrandId === activeParamBrand.id ? selectedModelId : 'all'
                }
                onSelectModel={handleSelectModel}
                selectedKw={selectedKw}
                onChangeKw={setSelectedKw}
                parameters={BOILER_PARAMETERS}
                guides={SERVICE_MENU_GUIDES}
                overrides={paramOverrides}
                onSaveOverride={handleSaveParamOverride}
                onClearOverride={handleClearParamOverride}
              />
            )}

            {activeView === 'maintenance' && (
              <MaintenanceView
                checkedIds={maintenanceChecked}
                onToggleItem={handleToggleMaintenance}
                onResetChecklist={() => setMaintenanceChecked([])}
              />
            )}

            {activeView === 'customers' && (
              <CustomersView
                brands={BOILER_BRANDS}
                records={customers}
                isLoading={customersLoading}
                onAddRecord={openNewCustomerModal}
                onAddVisitForCustomer={openAddVisitForCustomer}
                onEditRecord={openEditCustomerModal}
                onDeleteRecord={handleDeleteCustomer}
                onImportRecords={handleImportCustomers}
              />
            )}

            {activeView === 'notes' && (
              <NotesView
                brands={BOILER_BRANDS}
                notes={notes}
                faultCodes={FAULT_CODES}
                favoriteIds={favoriteIds}
                onAddNote={openNewNoteModal}
                onEditNote={openEditNoteModal}
                onDeleteNote={handleDeleteNote}
                onOpenFavoriteFault={(fc) => {
                  setSelectedBrandId(fc.brandId);
                  setSelectedModelId('all');
                  setSelectedKw('all');
                  setSelectedFaultId(fc.id);
                  setActiveView('faults');
                  setMobileDetailOpen(true);
                }}
                onToggleFavorite={handleToggleFavorite}
                onImportNotes={handleImportNotes}
              />
            )}
          </div>

          {/* Subtle Branded Footer */}
          <footer className="mt-10 pt-4 border-t border-slate-200 dark:border-slate-800 flex flex-col sm:flex-row sm:items-center justify-between gap-2 text-xs text-slate-500 dark:text-slate-400">
            <div className="flex flex-wrap items-center gap-x-2 gap-y-1">
              <span className="font-semibold text-slate-800 dark:text-slate-200">
                {OWNER_BRANDING.companyName}
              </span>
              <span aria-hidden="true">·</span>
              <span>{OWNER_BRANDING.ownerName}</span>
            </div>
            <a
              href={OWNER_BRANDING.phoneHref}
              className="inline-flex items-center gap-1.5 font-mono font-semibold text-orange-700 dark:text-orange-400 hover:underline w-fit"
            >
              <Phone className="w-3.5 h-3.5" aria-hidden="true" />
              <span>{OWNER_BRANDING.phoneDisplay}</span>
            </a>
          </footer>
        </main>
      </div>

      {/* Mobile / Tablet Fault Detail Modal (< xl) */}
      {mobileDetailOpen && selectedFault && selectedFaultBrand && (
        <div
          className="fixed inset-0 z-50 xl:hidden flex items-end sm:items-center justify-center p-0 sm:p-4"
          role="dialog"
          aria-modal="true"
          aria-label={`${selectedFaultBrand.name} ${selectedFault.code} detayı`}
        >
          <div
            className="fixed inset-0 bg-slate-950/60 backdrop-blur-[1px]"
            onClick={() => setMobileDetailOpen(false)}
            aria-hidden="true"
          />
          <div className="relative z-10 w-full sm:max-w-lg max-h-[90dvh] pb-[env(safe-area-inset-bottom)]">
            <FaultDetailDrawer
              fault={selectedFault}
              brand={selectedFaultBrand}
              selectedKw={
                selectedBrandId === selectedFault.brandId && selectedKw !== 'all'
                  ? selectedKw
                  : undefined
              }
              isFavorite={favoriteIds.includes(selectedFault.id)}
              onToggleFavorite={handleToggleFavorite}
              onClose={() => setMobileDetailOpen(false)}
              onCreateNoteFromFault={(fc) => {
                setMobileDetailOpen(false);
                openNoteFromFault(fc);
              }}
              checkedSteps={faultStepChecks[selectedFault.id] ?? []}
              onToggleStep={handleToggleFaultStep}
              onResetSteps={handleResetFaultSteps}
            />
          </div>
        </div>
      )}

      {/* Mobile Bottom Navigation (6 items, respects iPhone safe area) */}
      <nav
        aria-label="Mobil alt menü"
        className="md:hidden fixed bottom-0 inset-x-0 z-30 min-h-[54px] pb-[env(safe-area-inset-bottom)] bg-white/95 dark:bg-slate-900/95 backdrop-blur border-t border-slate-200 dark:border-slate-800 grid grid-cols-6"
      >
        {MOBILE_NAV.map((item) => {
          const Icon = item.icon;
          const isActive = activeView === item.id;
          return (
            <button
              key={item.id}
              type="button"
              onClick={() => setActiveView(item.id)}
              aria-current={isActive ? 'page' : undefined}
              className={`flex flex-col items-center justify-center gap-0.5 py-1.5 text-[10px] font-medium transition-colors cursor-pointer ${
                isActive
                  ? 'text-orange-700 dark:text-orange-400'
                  : 'text-slate-500 dark:text-slate-400'
              }`}
            >
              <Icon className="w-4 h-4" aria-hidden="true" />
              <span className="whitespace-nowrap">{item.label}</span>
            </button>
          );
        })}
      </nav>

      {/* Add / Edit Field Note Modal */}
      <NoteModal
        open={noteModalOpen}
        brands={BOILER_BRANDS}
        initialDraft={noteDraft}
        editingNoteId={editingNoteId}
        onClose={() => setNoteModalOpen(false)}
        onSubmit={handleSubmitNote}
      />

      {/* Add / Edit Customer Maintenance / Fault Record Modal */}
      <CustomerRecordModal
        open={customerModalOpen}
        brands={BOILER_BRANDS}
        initialDraft={customerDraft}
        editingId={editingCustomerId}
        onClose={() => setCustomerModalOpen(false)}
        onSubmit={handleSubmitCustomer}
      />

      <OfflineIndicator />
    </div>
  );
}
