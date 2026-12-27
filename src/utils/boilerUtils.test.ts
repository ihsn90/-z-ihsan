import test from 'node:test';
import assert from 'node:assert/strict';
import {
  addMonthsToIsoDate,
  calculateWarrantyEndDate,
  compactCode,
  estimateHeatingCapacity,
  evaluateGasValveCheck,
  evaluateIgnitionMeasurement,
  evaluateNumericRange,
  evaluatePressureSwitch,
  filterAndRankFaultCodes,
  filterCustomerRecords,
  filterModelCatalog,
  filterNotes,
  filterParameters,
  formatCustomerRecordSummary,
  formatFaultSummary,
  formatMaintenanceReminderMessage,
  formatOhm,
  formatSpacedAmountInput,
  formatTlSpaced,
  getAllKwOptions,
  getCustomerKey,
  getCustomerMaintenanceInfo,
  getModelMenuGuide,
  getPcbProfileForModel,
  groupRecordsByCustomer,
  lookupNtcResistance,
  normalizeTr,
  parseKwSortValue,
  parseSpacedAmount,
  validateCustomerRecordDraft,
  validateNoteDraft,
} from './boilerUtils';
import { BOILER_BRANDS } from '../data/brands';
import { FAULT_CODES } from '../data/faultCodes';
import { BOILER_PARAMETERS, SERVICE_MENU_GUIDES } from '../data/parameters';
import { PCB_PROFILES } from '../data/pcbProfiles';
import { NTC_CURVE_POINTS } from '../data/maintenance';
import { buildFullAppHtml } from './appHtmlExport';

test('normalizeTr normalizes Turkish characters accurately', () => {
  assert.equal(normalizeTr('Ateşleme Işık Şalteri Çağrı ÖĞÜ'), 'atesleme isik salteri cagri ogu');
  assert.equal(compactCode('F.28'), 'f28');
  assert.equal(compactCode('11-64'), '1164');
});

test('all 15 requested boiler brands are present with separated kwOptions', () => {
  const expectedIds = [
    'eca',
    'demirdokum',
    'viessmann',
    'buderus',
    'bosch',
    'baymak',
    'alarko',
    'ferroli',
    'copa',
    'daikin',
    'vaillant',
    'airfel',
    'warmhaus',
    'immergas',
    'protherm',
  ];
  const ids = BOILER_BRANDS.map((b) => b.id);
  for (const id of expectedIds) {
    assert.ok(ids.includes(id), `Missing brand: ${id}`);
    const brand = BOILER_BRANDS.find((b) => b.id === id)!;
    assert.ok(brand.models.length >= 3, `Brand ${id} should have at least 3 models`);
    for (const model of brand.models) {
      assert.ok(model.kwOptions.length >= 1, `Model ${model.id} must have kwOptions`);
    }
    assert.ok(
      FAULT_CODES.some((f) => f.brandId === id),
      `Brand ${id} should have fault codes`
    );
    assert.ok(
      BOILER_PARAMETERS.some((p) => p.brandId === id),
      `Brand ${id} should have parameters`
    );
  }
});

test('getAllKwOptions and filterModelCatalog separate brand, model, and individual kW', () => {
  assert.equal(parseKwSortValue('24/28 kW'), 28);
  assert.equal(parseKwSortValue('45 kW'), 45);

  const kwList = getAllKwOptions(BOILER_BRANDS);
  assert.ok(kwList.includes('24 kW'));
  assert.ok(kwList.includes('35 kW'));
  assert.ok(kwList.includes('45 kW'));

  const only45 = filterModelCatalog(BOILER_BRANDS, FAULT_CODES, {
    brandId: 'all',
    modelId: 'all',
    type: 'all',
    kw: '45 kW',
    query: '',
  });
  assert.equal(only45.length, 1);
  assert.equal(only45[0].brand.id, 'eca');
  assert.equal(only45[0].model.id, 'eca-proteus-premix');

  const ecaProteus = filterModelCatalog(BOILER_BRANDS, FAULT_CODES, {
    brandId: 'eca',
    modelId: 'eca-proteus-premix',
    type: 'all',
    kw: 'all',
    query: '',
  });
  assert.equal(ecaProteus.length, 6);
});

test('filterAndRankFaultCodes filters by kW and keeps exact match first', () => {
  const results = filterAndRankFaultCodes(FAULT_CODES, BOILER_BRANDS, {
    brandId: 'all',
    modelId: 'all',
    category: 'all',
    severity: 'all',
    query: 'F28',
  });
  assert.ok(results.length >= 3);
  assert.equal(compactCode(results[0].code), 'f28');

  const only35 = filterAndRankFaultCodes(FAULT_CODES, BOILER_BRANDS, {
    brandId: 'all',
    modelId: 'all',
    kw: '35 kW',
    category: 'all',
    severity: 'all',
    query: '',
  });
  assert.ok(only35.length > 0);
  // Copa Eomix Plus sadece 24/28 kW ama Copa Eon 35 kW destekler
  assert.ok(!only35.some((f) => f.brandId === 'baymak' && f.id === 'bay-e160'));
});

test('filterAndRankFaultCodes supports Turkish keyword search and model filtering', () => {
  const results = filterAndRankFaultCodes(FAULT_CODES, BOILER_BRANDS, {
    brandId: 'buderus',
    modelId: 'all',
    category: 'all',
    severity: 'all',
    query: 'alev olusmadi',
  });
  assert.ok(results.some((r) => r.code === '6A'));

  const vitodens = filterAndRankFaultCodes(FAULT_CODES, BOILER_BRANDS, {
    brandId: 'viessmann',
    modelId: 'vie-vitodens-050w',
    category: 'all',
    severity: 'all',
    query: '',
  });
  assert.ok(vitodens.some((f) => f.code === 'F30'));
  assert.ok(!vitodens.some((f) => f.code === 'F5'));
});

test('filterParameters filters by brand, category, and code', () => {
  const results = filterParameters(BOILER_PARAMETERS, {
    brandId: 'vaillant',
    modelId: 'all',
    category: 'heating',
    query: 'd00',
  });
  assert.equal(results.length, 1);
  assert.equal(results[0].code, 'd.00');
});

test('estimateHeatingCapacity and lookupNtcResistance calculate accurately', () => {
  const rad = estimateHeatingCapacity(120, 'medium', 'radiator');
  assert.equal(rad.estimatedLossKw, 10.8);
  assert.equal(rad.recommendedBoilerKw, 24);
  assert.equal(rad.suggestedMaxSupplyTempC, 65);

  assert.equal(lookupNtcResistance(NTC_CURVE_POINTS, 25, '10k'), 10000);
  assert.equal(formatOhm(10000), '10,00 kΩ');
});

test('formatFaultSummary includes owner branding and phone number', () => {
  const fault = FAULT_CODES[0];
  const text = formatFaultSummary(fault, 'E.C.A.', ['Proteus Premix'], '35 kW');
  assert.ok(text.includes('35 kW'));
  assert.ok(text.includes('İhsan Öz'));
  assert.ok(text.includes('0505 944 04 42'));
});

test('validateNoteDraft and filterNotes handle powerKw correctly', () => {
  const invalid = validateNoteDraft({
    brandId: '',
    modelId: '',
    powerKw: '',
    faultCode: '',
    title: '  ',
    solution: '',
    parameterNote: '',
    customerLocation: '',
  });
  assert.equal(invalid.valid, false);

  const notes = [
    {
      id: 'n1',
      brandId: 'eca',
      modelId: 'eca-proteus-premix',
      powerKw: '35 kW',
      faultCode: 'E01',
      title: 'İyonizasyon değişti',
      solution: 'Yeni elektrot takıldı',
      parameterNote: '',
      customerLocation: 'Ataşehir',
      createdAt: '2026-12-01T10:00:00Z',
      updatedAt: '2026-12-01T10:00:00Z',
    },
  ];
  const matched = filterNotes(notes, BOILER_BRANDS, 'all', '35 kw');
  assert.equal(matched.length, 1);
});

test('every brand and model has a valid service parameter entry guide', () => {
  for (const brand of BOILER_BRANDS) {
    const guide = SERVICE_MENU_GUIDES.find((g) => g.brandId === brand.id);
    assert.ok(guide, `Missing service menu guide for brand: ${brand.id}`);
    assert.ok(guide.entrySteps.length >= 2, `Guide ${brand.id} must have entry steps`);
    assert.ok(guide.modelGuides && guide.modelGuides.length >= 2, `Guide ${brand.id} must differentiate models`);

    const modelIdSet = new Set(brand.models.map((m) => m.id));
    const coveredIds = new Set<string>();
    for (const mg of guide.modelGuides) {
      assert.ok(mg.keyCombo.trim().length > 0, `Missing keyCombo for ${mg.label}`);
      assert.ok(mg.entrySteps.length >= 2, `Missing entrySteps for ${mg.label}`);
      for (const mid of mg.modelIds) {
        assert.ok(modelIdSet.has(mid), `Unknown modelId ${mid} in ${brand.id} modelGuides`);
        coveredIds.add(mid);
      }
    }
    for (const model of brand.models) {
      assert.ok(coveredIds.has(model.id), `Model ${brand.id}/${model.id} is not covered by modelGuides`);
    }
  }

  const ddGuide = SERVICE_MENU_GUIDES.find((g) => g.brandId === 'demirdokum');
  const nitromix = getModelMenuGuide(ddGuide, 'dd-nitromix');
  const atron = getModelMenuGuide(ddGuide, 'dd-atron');
  assert.ok(nitromix && atron);
  assert.notEqual(nitromix.keyCombo, atron.keyCombo);
  assert.ok(nitromix.accessCode?.includes('96'));

  const vieGuide = SERVICE_MENU_GUIDES.find((g) => g.brandId === 'viessmann');
  const v050 = getModelMenuGuide(vieGuide, 'vie-vitodens-050w');
  const vp100 = getModelMenuGuide(vieGuide, 'vie-vitopend-100w');
  assert.ok(v050 && vp100);
  assert.notEqual(v050.keyCombo, vp100.keyCombo);
});

test('validateCustomerRecordDraft, filterCustomerRecords, and formatCustomerRecordSummary work correctly', () => {
  const invalid = validateCustomerRecordDraft({
    recordType: 'maintenance',
    status: 'completed',
    serviceDate: '',
    nextMaintenanceDate: '',
    customerName: ' ',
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
  assert.equal(invalid.valid, false);
  assert.ok(invalid.errors.customerName);
  assert.ok(invalid.errors.serviceDate);
  assert.ok(invalid.errors.brandId);
  assert.ok(invalid.errors.description);

  const records = [
    {
      id: 'c1',
      recordType: 'maintenance' as const,
      status: 'completed' as const,
      serviceDate: '2026-12-20',
      nextMaintenanceDate: '2027-12-20',
      customerName: 'Ahmet Yılmaz',
      customerPhone: '0532 111 22 33',
      address: 'Ataşehir D:4',
      brandId: 'demirdokum',
      modelId: 'dd-nitromix',
      powerKw: '24 kW',
      faultCode: '',
      description: 'Yıllık bakım ve sifon temizliği yapıldı.',
      partsReplaced: 'Conta',
      priceText: '1.500 TL',
      photos: [{ id: 'p1', dataUrl: 'data:image/jpeg;base64,abc', caption: 'Etiket', addedAt: '2026-12-20T10:00:00Z' }],
      createdAt: '2026-12-20T10:00:00Z',
      updatedAt: '2026-12-20T10:00:00Z',
    },
    {
      id: 'c2',
      recordType: 'fault' as const,
      status: 'pending' as const,
      serviceDate: '2026-12-25',
      customerName: 'Ayşe Demir',
      customerPhone: '0533 444 55 66',
      address: 'Kadıköy',
      brandId: 'vaillant',
      modelId: 'vai-ecotec-pro',
      powerKw: '23/28 kW',
      faultCode: 'F.28',
      description: 'Ateşleme hatası, elektrot siparişi verildi.',
      photos: [],
      createdAt: '2026-12-25T10:00:00Z',
      updatedAt: '2026-12-25T10:00:00Z',
    },
  ];

  const onlyFault = filterCustomerRecords(records, BOILER_BRANDS, {
    recordType: 'fault',
    status: 'all',
    brandId: 'all',
    query: 'f28',
  });
  assert.equal(onlyFault.length, 1);
  assert.equal(onlyFault[0].id, 'c2');

  const byCustomerTr = filterCustomerRecords(records, BOILER_BRANDS, {
    recordType: 'all',
    status: 'all',
    brandId: 'all',
    query: 'ahmet yilmaz atasehir',
  });
  assert.equal(byCustomerTr.length, 1);
  assert.equal(byCustomerTr[0].id, 'c1');

  const summary = formatCustomerRecordSummary(records[0], 'Demirdöküm', 'Nitromix');
  assert.ok(summary.includes('Ahmet Yılmaz'));
  assert.ok(summary.includes('Ekli Fotoğraf: 1 adet'));
  assert.ok(summary.includes('İhsan Öz'));
  assert.ok(summary.includes('0505 944 04 42'));
});

test('spaced currency helpers format and parse amounts like 10 000 TL', () => {
  assert.equal(formatSpacedAmountInput('10000'), '10 000');
  assert.equal(formatSpacedAmountInput('2500,5'), '2 500,5');
  assert.equal(formatSpacedAmountInput('1250000'), '1 250 000');
  assert.equal(parseSpacedAmount('10 000 TL'), 10000);
  assert.equal(parseSpacedAmount('2.500,50'), 2500.5);
  assert.equal(parseSpacedAmount('7 500'), 7500);
  assert.equal(formatTlSpaced(10000), '10 000 TL');
  assert.equal(formatTlSpaced(1250.5), '1 250,50 TL');

  const summary = formatCustomerRecordSummary(
    {
      id: 'w1',
      recordType: 'fault',
      status: 'completed',
      serviceDate: '2026-01-15',
      customerName: 'Mehmet Kaya',
      customerPhone: '0532 000 00 00',
      address: 'Üsküdar',
      brandId: 'eca',
      modelId: 'eca-proteus-premix',
      description: 'Anakart değişti',
      partsReplaced: 'Anakart',
      laborCost: 2500,
      partsCost: 7500,
      warrantyDuration: '2 Yıl',
      warrantyEndDate: '2028-01-15',
      warrantyNote: 'Orijinal parça',
      photos: [],
      createdAt: '2026-01-15T10:00:00Z',
      updatedAt: '2026-01-15T10:00:00Z',
    },
    'E.C.A.',
    'Proteus Premix'
  );
  assert.ok(summary.includes('İşçilik: 2 500 TL'));
  assert.ok(summary.includes('Parça Tutarı: 7 500 TL'));
  assert.ok(summary.includes('Toplam Tutar: 10 000 TL'));
  assert.ok(summary.includes('Parça Garantisi: 2 Yıl (Bitiş: 15.01.2028)'));
});

test('calculateWarrantyEndDate handles standard durations and month-end overflow', () => {
  assert.equal(calculateWarrantyEndDate('2026-03-10', '6 Ay'), '2026-09-10');
  assert.equal(calculateWarrantyEndDate('2026-03-10', '1 Yıl'), '2027-03-10');
  assert.equal(calculateWarrantyEndDate('2026-03-10', '2 Yıl'), '2028-03-10');
  assert.equal(calculateWarrantyEndDate('2026-03-10', 'Garantisiz'), '');
  assert.equal(calculateWarrantyEndDate('2024-02-29', '1 Yıl'), '2025-02-28');
});

test('PCB, pressure switch, ignition, and gas valve evaluators classify values accurately', () => {
  assert.equal(evaluateNumericRange('230', 210, 245, 'V AC').status, 'ok');
  assert.equal(evaluateNumericRange('180', 210, 245, 'V AC').status, 'fail');
  assert.equal(evaluateNumericRange('', 210, 245, 'V AC').status, 'neutral');

  assert.equal(evaluatePressureSwitch('9999', '0.5', '60').status, 'ok');
  assert.equal(evaluatePressureSwitch('0.2', '0.5', '60').status, 'fail');
  assert.equal(evaluatePressureSwitch('9999', '50', '60').status, 'fail');
  assert.equal(evaluatePressureSwitch('9999', '0.5', '25').status, 'warn');

  assert.equal(evaluateIgnitionMeasurement('5.4', '0.6', '3.5').status, 'ok');
  assert.equal(evaluateIgnitionMeasurement('0.8', '0.6', '3.5').status, 'fail');
  assert.equal(evaluateIgnitionMeasurement('2.2', '0.6', '3.5').status, 'warn');
  assert.equal(evaluateIgnitionMeasurement('5.4', '4.2', '3.5').status, 'fail');

  assert.equal(evaluateGasValveCheck('22', '20', '110').status, 'ok');
  assert.equal(evaluateGasValveCheck('22', '12', '110').status, 'fail');
  assert.equal(evaluateGasValveCheck('32', '20', '110').status, 'warn');
  assert.equal(evaluateGasValveCheck('22', '20', '0').status, 'fail');
});

test('groupRecordsByCustomer merges multiple visits for the same customer and sorts newest first', () => {
  const visits = [
    {
      id: 'v1',
      recordType: 'maintenance' as const,
      status: 'completed' as const,
      serviceDate: '2025-11-10',
      customerName: 'Ahmet Yılmaz',
      customerPhone: '0532 111 22 33',
      address: 'Ataşehir',
      brandId: 'eca',
      modelId: 'eca-proteus-premix',
      description: 'İlk bakım',
      laborCost: 1500,
      photos: [],
      createdAt: '2025-11-10T10:00:00Z',
      updatedAt: '2025-11-10T10:00:00Z',
    },
    {
      id: 'v2',
      recordType: 'fault' as const,
      status: 'completed' as const,
      serviceDate: '2026-12-27',
      customerName: 'ahmet yilmaz',
      customerPhone: '05321112233',
      address: 'Ataşehir',
      brandId: 'eca',
      modelId: 'eca-proteus-premix',
      faultCode: 'E01',
      description: 'Anakart değişti',
      laborCost: 2500,
      partsCost: 7500,
      photos: [],
      createdAt: '2026-12-27T10:00:00Z',
      updatedAt: '2026-12-27T10:00:00Z',
    },
  ];

  assert.equal(getCustomerKey(visits[0]), getCustomerKey(visits[1]));
  const grouped = groupRecordsByCustomer(visits);
  assert.equal(grouped.length, 1);
  assert.equal(grouped[0].totalVisits, 2);
  assert.equal(grouped[0].maintenanceCount, 1);
  assert.equal(grouped[0].faultCount, 1);
  assert.equal(grouped[0].totalSpent, 11500);
  assert.equal(grouped[0].firstVisitDate, '2025-11-10');
  assert.equal(grouped[0].lastVisitDate, '2026-12-27');
  assert.equal(grouped[0].visits[0].id, 'v2');
});

test('every brand and model has a PCB diagnostic profile with fault-part checks', () => {
  for (const brand of BOILER_BRANDS) {
    for (const model of brand.models) {
      const profile = getPcbProfileForModel(PCB_PROFILES, brand.id, model.id);
      assert.ok(profile, `Missing PCB profile for ${brand.id}/${model.id}`);
      assert.ok(profile.modelIds.includes(model.id), `Model ${model.id} not explicitly listed in ${profile.id}`);
      assert.ok(profile.diagnostics.length >= 6, `PCB profile ${profile.id} must include diagnostic checks`);
    }
  }
  const bud = getPcbProfileForModel(PCB_PROFILES, 'buderus', 'bud-gb072');
  assert.ok(bud && bud.ntcSpec.includes('12 kΩ'));
});

test('buildFullAppHtml produces standalone escaped offline HTML with all sections', () => {
  const html = buildFullAppHtml({
    brands: BOILER_BRANDS,
    faultCodes: FAULT_CODES,
    parameters: BOILER_PARAMETERS,
    guides: SERVICE_MENU_GUIDES,
    pcbProfiles: PCB_PROFILES,
    customers: [
      {
        id: 'c-due',
        recordType: 'maintenance',
        status: 'completed',
        serviceDate: '2025-12-10',
        customerName: 'Ayşe Demir',
        customerPhone: '0533 222 33 44',
        address: 'Kadıköy',
        brandId: 'eca',
        modelId: 'eca-proteus-premix',
        description: 'Yıllık bakım yapıldı',
        photos: [],
        createdAt: '2025-12-10T10:00:00Z',
        updatedAt: '2025-12-10T10:00:00Z',
      },
    ],
    notes: [
      {
        id: 'n-xss',
        brandId: 'eca',
        modelId: 'eca-proteus-premix',
        faultCode: 'E01',
        title: 'Test </script><script>alert(1)</script>',
        solution: 'Güvenli kaçış testi',
        parameterNote: '',
        customerLocation: 'İstanbul',
        createdAt: '2026-12-27T10:00:00Z',
        updatedAt: '2026-12-27T10:00:00Z',
      },
    ],
  });
  assert.ok(html.startsWith('<!doctype html>'));
  assert.ok(html.includes('Öz Isıtma Sistemleri'));
  assert.ok(html.includes('Proteus Premix'));
  assert.ok(html.includes('Logamax Plus GB072'));
  assert.ok(html.includes('12 kΩ @ 25 °C'));
  assert.ok(html.includes('Anakart Arıza Bulma'));
  assert.ok(html.includes('Periyodik Bakım Zamanı Gelen Müşteriler'));
  assert.ok(html.includes('Ayşe Demir'));
  assert.ok(html.includes('id="r-models"'));
  assert.ok(!html.includes('</script><script>alert(1)'));
});

test('getCustomerMaintenanceInfo and reminder message handle overdue, due soon, upcoming, and auto +12 months', () => {
  assert.equal(addMonthsToIsoDate('2024-02-29', 12), '2025-02-28');
  assert.equal(addMonthsToIsoDate('2026-01-31', 1), '2026-02-28');

  const overdue = getCustomerMaintenanceInfo(
    {
      nextMaintenanceDate: '',
      lastMaintenanceDate: '2025-12-10',
      lastVisitDate: '2026-05-01',
    },
    '2026-12-27'
  );
  assert.equal(overdue.status, 'overdue');
  assert.equal(overdue.nextDate, '2026-12-10');
  assert.equal(overdue.isAutoCalculated, true);
  assert.equal(overdue.daysRemaining, -17);
  assert.equal(overdue.statusLabel, '17 gün gecikti');

  const dueSoon = getCustomerMaintenanceInfo(
    {
      nextMaintenanceDate: '2027-01-10',
      lastMaintenanceDate: '2026-01-10',
      lastVisitDate: '2026-01-10',
    },
    '2026-12-27'
  );
  assert.equal(dueSoon.status, 'due_soon');
  assert.equal(dueSoon.isAutoCalculated, false);
  assert.equal(dueSoon.daysRemaining, 14);
  assert.equal(dueSoon.statusLabel, '14 gün kaldı');

  const upcoming = getCustomerMaintenanceInfo(
    {
      nextMaintenanceDate: '2027-06-01',
      lastMaintenanceDate: '2026-06-01',
      lastVisitDate: '2026-06-01',
    },
    '2026-12-27'
  );
  assert.equal(upcoming.status, 'upcoming');

  const msg = formatMaintenanceReminderMessage(
    { customerName: 'Mehmet Kaya', primaryPowerKw: '24 kW' },
    'E.C.A.',
    'Proteus Premix',
    overdue
  );
  assert.ok(msg.includes('Mehmet Kaya'));
  assert.ok(msg.includes('E.C.A. Proteus Premix 24 kW'));
  assert.ok(msg.includes('10.12.2026'));
  assert.ok(msg.includes('0505 944 04 42'));
});

