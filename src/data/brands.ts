import { BoilerBrand } from '../types/boiler';

export const OWNER_BRANDING = {
  companyName: 'Öz Isıtma Sistemleri',
  ownerName: 'İhsan Öz',
  phoneDisplay: '0505 944 04 42',
  phoneHref: 'tel:05059440442',
  logoSrc: '/assets/aistudio/WhatsApp_Image_2023-08-23_at_21.33.33_90c7539f.jpeg',
};

export const BOILER_BRANDS: BoilerBrand[] = [
  {
    id: 'eca',
    name: 'E.C.A.',
    shortName: 'ECA',
    country: 'Türkiye',
    summary: 'Yüksek servis ağına sahip yerli üretim tam yoğuşmalı ve hermetik seriler.',
    models: [
      { id: 'eca-proteus-premix', name: 'Proteus Premix', type: 'Tam Yoğuşmalı', powerKw: '24 / 28 / 30 / 35 / 42 / 45 kW', kwOptions: ['24 kW', '28 kW', '30 kW', '35 kW', '42 kW', '45 kW'] },
      { id: 'eca-confeo-premix', name: 'Confeo Premix', type: 'Tam Yoğuşmalı', powerKw: '24 / 30 / 35 kW', kwOptions: ['24 kW', '30 kW', '35 kW'] },
      { id: 'eca-calora-premix', name: 'Calora Premix', type: 'Tam Yoğuşmalı', powerKw: '24 kW', kwOptions: ['24 kW'] },
      { id: 'eca-citius-premix', name: 'Citius Premix', type: 'Tam Yoğuşmalı', powerKw: '24 / 28 kW', kwOptions: ['24 kW', '28 kW'] },
      { id: 'eca-proteus-plus', name: 'Proteus Plus / Blue', type: 'Hermetik', powerKw: '24 / 28 kW', kwOptions: ['24 kW', '28 kW'] },
      { id: 'eca-gelios', name: 'Gelios Plus', type: 'Hermetik', powerKw: '24 kW', kwOptions: ['24 kW'] },
    ],
  },
  {
    id: 'demirdokum',
    name: 'Demirdöküm',
    shortName: 'DD',
    country: 'Türkiye / Vaillant Group',
    summary: 'F-kodlu teşhis mimarisi kullanan yaygın premix ve konvansiyonel kombiler.',
    models: [
      { id: 'dd-nitromix', name: 'Nitromix', type: 'Tam Yoğuşmalı', powerKw: '24 / 28 / 35 kW', kwOptions: ['24 kW', '28 kW', '35 kW'] },
      { id: 'dd-atromix', name: 'Atromix', type: 'Tam Yoğuşmalı', powerKw: '20 / 24 / 28 kW', kwOptions: ['20 kW', '24 kW', '28 kW'] },
      { id: 'dd-ademix', name: 'Ademix', type: 'Tam Yoğuşmalı', powerKw: '18 / 24 kW', kwOptions: ['18 kW', '24 kW'] },
      { id: 'dd-atron', name: 'Atron Condense / H', type: 'Hermetik', powerKw: '24 / 28 kW', kwOptions: ['24 kW', '28 kW'] },
      { id: 'dd-nitron', name: 'Nitron Plus', type: 'Hermetik', powerKw: '24 / 28 / 30 kW', kwOptions: ['24 kW', '28 kW', '30 kW'] },
      { id: 'dd-nepto', name: 'Nepto', type: 'Hermetik', powerKw: '20 / 24 kW', kwOptions: ['20 kW', '24 kW'] },
    ],
  },
  {
    id: 'vaillant',
    name: 'Vaillant',
    shortName: 'VAI',
    country: 'Almanya',
    summary: 'd-kodlu teşhis parametreleri ve eBUS iletişim altyapılı premium seriler.',
    models: [
      { id: 'vai-ecotec-intro', name: 'ecoTEC Intro', type: 'Tam Yoğuşmalı', powerKw: '18/24 · 24/28 kW', kwOptions: ['18/24 kW', '24/28 kW'] },
      { id: 'vai-ecotec-pro', name: 'ecoTEC Pro', type: 'Tam Yoğuşmalı', powerKw: '23/28 · 28/34 kW', kwOptions: ['23/28 kW', '28/34 kW'] },
      { id: 'vai-ecotec-pure', name: 'ecoTEC Pure', type: 'Tam Yoğuşmalı', powerKw: '23/28 kW', kwOptions: ['23/28 kW'] },
      { id: 'vai-ecotec-plus', name: 'ecoTEC Plus', type: 'Tam Yoğuşmalı', powerKw: '24 / 30 / 35 kW', kwOptions: ['24 kW', '30 kW', '35 kW'] },
      { id: 'vai-turbotec-pro', name: 'turboTEC Pro', type: 'Hermetik', powerKw: '24 / 28 kW', kwOptions: ['24 kW', '28 kW'] },
    ],
  },
  {
    id: 'viessmann',
    name: 'Viessmann',
    shortName: 'VIE',
    country: 'Almanya',
    summary: 'Paslanmaz çelik Inox-Radial eşanjörlü Vitodens ve Vitopend ailesi.',
    models: [
      { id: 'vie-vitodens-050w', name: 'Vitodens 050-W', type: 'Tam Yoğuşmalı', powerKw: '19 / 25 / 32 kW', kwOptions: ['19 kW', '25 kW', '32 kW'] },
      { id: 'vie-vitodens-100w', name: 'Vitodens 100-W', type: 'Tam Yoğuşmalı', powerKw: '19 / 25 / 32 / 35 kW', kwOptions: ['19 kW', '25 kW', '32 kW', '35 kW'] },
      { id: 'vie-vitodens-111w', name: 'Vitodens 111-W', type: 'Tam Yoğuşmalı', powerKw: '25 / 32 kW (Boylerli)', kwOptions: ['25 kW', '32 kW'] },
      { id: 'vie-vitopend-100w', name: 'Vitopend 100-W (WH1D/A1HB)', type: 'Hermetik', powerKw: '24 / 30 kW', kwOptions: ['24 kW', '30 kW'] },
    ],
  },
  {
    id: 'buderus',
    name: 'Buderus',
    shortName: 'BUD',
    country: 'Almanya / Bosch Termoteknik',
    summary: 'Bosch ile ortak EMS altyapısına sahip GB062 / GB072 / GB122i ve U072 serileri.',
    models: [
      { id: 'bud-gb062', name: 'Logamax Plus GB062', type: 'Tam Yoğuşmalı', powerKw: '24 kW', kwOptions: ['24 kW'] },
      { id: 'bud-gb072', name: 'Logamax Plus GB072', type: 'Tam Yoğuşmalı', powerKw: '14 / 24 kW', kwOptions: ['14 kW', '24 kW'] },
      { id: 'bud-gb122i', name: 'Logamax Plus GB122i', type: 'Tam Yoğuşmalı', powerKw: '20 / 24 kW', kwOptions: ['20 kW', '24 kW'] },
      { id: 'bud-u072', name: 'Logamax U072', type: 'Hermetik', powerKw: '24 / 28 / 35 kW', kwOptions: ['24 kW', '28 kW', '35 kW'] },
    ],
  },
  {
    id: 'bosch',
    name: 'Bosch',
    shortName: 'BOS',
    country: 'Almanya',
    summary: 'Condens ve Gaz serilerinde 6A/EA ve üç haneli alt teşhis kodları bulunur.',
    models: [
      { id: 'bos-condens-1200w', name: 'Condens 1200 W', type: 'Tam Yoğuşmalı', powerKw: '24 kW', kwOptions: ['24 kW'] },
      { id: 'bos-condens-2200iw', name: 'Condens 2200i W', type: 'Tam Yoğuşmalı', powerKw: '20 / 24 kW', kwOptions: ['20 kW', '24 kW'] },
      { id: 'bos-condens-2300iw', name: 'Condens 2300i W', type: 'Tam Yoğuşmalı', powerKw: '24 kW', kwOptions: ['24 kW'] },
      { id: 'bos-condens-2500w', name: 'Condens 2500 W', type: 'Tam Yoğuşmalı', powerKw: '24 / 28 kW', kwOptions: ['24 kW', '28 kW'] },
      { id: 'bos-classic-condens', name: 'Classic Condens', type: 'Tam Yoğuşmalı', powerKw: '24 / 28 / 35 kW', kwOptions: ['24 kW', '28 kW', '35 kW'] },
      { id: 'bos-gaz-6000w', name: 'Gaz 6000 W', type: 'Hermetik', powerKw: '24 / 28 / 35 kW', kwOptions: ['24 kW', '28 kW', '35 kW'] },
    ],
  },
  {
    id: 'baymak',
    name: 'Baymak',
    shortName: 'BAY',
    country: 'Türkiye / BDR Thermea',
    summary: 'E01–E168 arası hata kodları ve F/P menüleri ile BDR platformu.',
    models: [
      { id: 'bay-duotec-compact', name: 'Duo Tec Compact', type: 'Tam Yoğuşmalı', powerKw: '24 / 30 kW', kwOptions: ['24 kW', '30 kW'] },
      { id: 'bay-lunatec', name: 'Luna Tec', type: 'Tam Yoğuşmalı', powerKw: '24 / 30 kW', kwOptions: ['24 kW', '30 kW'] },
      { id: 'bay-lambert-attivo', name: 'Lambert Attivo', type: 'Tam Yoğuşmalı', powerKw: '24 kW', kwOptions: ['24 kW'] },
      { id: 'bay-ecotec', name: 'Eco Tec', type: 'Tam Yoğuşmalı', powerKw: '24 kW', kwOptions: ['24 kW'] },
      { id: 'bay-novadens', name: 'Brötje Novadens Extra', type: 'Tam Yoğuşmalı', powerKw: '24 / 28 / 33 kW', kwOptions: ['24 kW', '28 kW', '33 kW'] },
      { id: 'bay-falke-condens', name: 'Falke Condens', type: 'Tam Yoğuşmalı', powerKw: '24 kW', kwOptions: ['24 kW'] },
    ],
  },
  {
    id: 'alarko',
    name: 'Alarko',
    shortName: 'ALA',
    country: 'Türkiye / Carrier',
    summary: 'Seradens ve Super Fit serilerinde düşük emisyonlu premix brülör yapısı.',
    models: [
      { id: 'ala-seradens-super', name: 'Seradens Super', type: 'Tam Yoğuşmalı', powerKw: '24 / 28 / 35 kW', kwOptions: ['24 kW', '28 kW', '35 kW'] },
      { id: 'ala-seradens-super-plus', name: 'Seradens Super Plus', type: 'Tam Yoğuşmalı', powerKw: '24 / 28 / 35 kW', kwOptions: ['24 kW', '28 kW', '35 kW'] },
      { id: 'ala-superfit-suf', name: 'Super Fit SUF', type: 'Tam Yoğuşmalı', powerKw: '24 / 28 kW', kwOptions: ['24 kW', '28 kW'] },
      { id: 'ala-trend', name: 'Trend / Aldens', type: 'Hermetik', powerKw: '24 kW', kwOptions: ['24 kW'] },
    ],
  },
  {
    id: 'ferroli',
    name: 'Ferroli',
    shortName: 'FER',
    country: 'İtalya',
    summary: 'A (kalıcı kilit) ve F (otomatik/geçici) ön ekli çift katmanlı hata sistemi.',
    models: [
      { id: 'fer-bluehelix-tech', name: 'Bluehelix Tech RRT', type: 'Tam Yoğuşmalı', powerKw: '24 / 28 / 34 kW', kwOptions: ['24 kW', '28 kW', '34 kW'] },
      { id: 'fer-bluehelix-alpha', name: 'Bluehelix Alpha', type: 'Tam Yoğuşmalı', powerKw: '24 / 28 kW', kwOptions: ['24 kW', '28 kW'] },
      { id: 'fer-divatech-d', name: 'Divatech D', type: 'Hermetik', powerKw: '24 / 32 kW', kwOptions: ['24 kW', '32 kW'] },
      { id: 'fer-domiproject-f24', name: 'Domiproject F24', type: 'Hermetik', powerKw: '24 kW', kwOptions: ['24 kW'] },
      { id: 'fer-diva-condens', name: 'Diva Condens', type: 'Yarı Yoğuşmalı', powerKw: '24 / 28 kW', kwOptions: ['24 kW', '28 kW'] },
    ],
  },
  {
    id: 'copa',
    name: 'Copa',
    shortName: 'COP',
    country: 'Türkiye',
    summary: 'Kompakt kasa tasarımına sahip Eon ve Eomix tam yoğuşmalı yerli kombiler.',
    models: [
      { id: 'cop-eon', name: 'Eon Premix', type: 'Tam Yoğuşmalı', powerKw: '24 / 28 / 30 / 35 kW', kwOptions: ['24 kW', '28 kW', '30 kW', '35 kW'] },
      { id: 'cop-eomix', name: 'Eomix', type: 'Tam Yoğuşmalı', powerKw: '20 / 24 kW', kwOptions: ['20 kW', '24 kW'] },
      { id: 'cop-eomix-plus', name: 'Eomix Plus', type: 'Tam Yoğuşmalı', powerKw: '24 / 28 kW', kwOptions: ['24 kW', '28 kW'] },
    ],
  },
  {
    id: 'daikin',
    name: 'Daikin',
    shortName: 'DAI',
    country: 'Japonya / Türkiye Üretim',
    summary: 'NDJ Premix ve D2CND serilerinde tireli alt kodlu (11-64 vb.) gelişmiş teşhis.',
    models: [
      { id: 'dai-ndj', name: 'Premix NDJ', type: 'Tam Yoğuşmalı', powerKw: '24 / 28 / 35 kW', kwOptions: ['24 kW', '28 kW', '35 kW'] },
      { id: 'dai-d2cnd', name: 'D2CND', type: 'Tam Yoğuşmalı', powerKw: '24 / 28 / 35 kW', kwOptions: ['24 kW', '28 kW', '35 kW'] },
      { id: 'dai-d2tnd', name: 'D2TND', type: 'Tam Yoğuşmalı', powerKw: '24 / 28 kW', kwOptions: ['24 kW', '28 kW'] },
    ],
  },
  {
    id: 'airfel',
    name: 'Airfel',
    shortName: 'AIR',
    country: 'Türkiye / Daikin Group',
    summary: 'Daikin çatısı altında üretilen Digifel ve Maestro Smart yoğuşmalı seriler.',
    models: [
      { id: 'air-digifel-premix', name: 'Digifel Premix', type: 'Tam Yoğuşmalı', powerKw: '24 / 28 / 35 kW', kwOptions: ['24 kW', '28 kW', '35 kW'] },
      { id: 'air-digifel-condense', name: 'Digifel Condense', type: 'Yarı Yoğuşmalı', powerKw: '24 kW', kwOptions: ['24 kW'] },
      { id: 'air-digifel-duo', name: 'Digifel Duo', type: 'Hermetik', powerKw: '24 / 28 kW', kwOptions: ['24 kW', '28 kW'] },
      { id: 'air-maestro-smart', name: 'Maestro Smart Premix', type: 'Tam Yoğuşmalı', powerKw: '24 / 28 kW', kwOptions: ['24 kW', '28 kW'] },
    ],
  },
  {
    id: 'warmhaus',
    name: 'Warmhaus',
    shortName: 'WRM',
    country: 'Türkiye',
    summary: 'Yüksek modülasyon oranlı Ewa, Enerwa ve Minerwa tam yoğuşmalı seriler.',
    models: [
      { id: 'wrm-ewa', name: 'Ewa', type: 'Tam Yoğuşmalı', powerKw: '24 kW', kwOptions: ['24 kW'] },
      { id: 'wrm-enerwa', name: 'Enerwa / Enerwa Plus', type: 'Tam Yoğuşmalı', powerKw: '24 / 28 / 32 kW', kwOptions: ['24 kW', '28 kW', '32 kW'] },
      { id: 'wrm-minerwa', name: 'Minerwa', type: 'Tam Yoğuşmalı', powerKw: '25 / 31 kW', kwOptions: ['25 kW', '31 kW'] },
      { id: 'wrm-priwa', name: 'Priwa', type: 'Tam Yoğuşmalı', powerKw: '24 / 28 kW', kwOptions: ['24 kW', '28 kW'] },
    ],
  },
  {
    id: 'immergas',
    name: 'Immergas',
    shortName: 'IMM',
    country: 'İtalya',
    summary: 'Victrix ve Eolo ailelerinde E-serisi dijital arıza ve P-serisi parametre yapısı.',
    models: [
      { id: 'imm-victrix-tera', name: 'Victrix Tera', type: 'Tam Yoğuşmalı', powerKw: '24 / 28 / 32 / 38 kW', kwOptions: ['24 kW', '28 kW', '32 kW', '38 kW'] },
      { id: 'imm-victrix-omnia', name: 'Victrix Omnia', type: 'Tam Yoğuşmalı', powerKw: '25 kW', kwOptions: ['25 kW'] },
      { id: 'imm-victrix-exa', name: 'Victrix Exa', type: 'Tam Yoğuşmalı', powerKw: '24 / 28 kW', kwOptions: ['24 kW', '28 kW'] },
      { id: 'imm-eolo-star', name: 'Eolo Star', type: 'Hermetik', powerKw: '24 kW', kwOptions: ['24 kW'] },
      { id: 'imm-eolo-mythos', name: 'Eolo Mythos', type: 'Hermetik', powerKw: '24 kW', kwOptions: ['24 kW'] },
    ],
  },
  {
    id: 'protherm',
    name: 'Protherm',
    shortName: 'PRO',
    country: 'Slovakya / Vaillant Group',
    summary: 'Demirdöküm ve Vaillant ile benzer F-kod ve d-parametre mantığı kullanır.',
    models: [
      { id: 'pro-puma-condens', name: 'Puma Condens', type: 'Tam Yoğuşmalı', powerKw: '18/24 · 24/28 kW', kwOptions: ['18/24 kW', '24/28 kW'] },
      { id: 'pro-lynx-condens', name: 'Lynx Condens', type: 'Tam Yoğuşmalı', powerKw: '24 / 28 / 30 kW', kwOptions: ['24 kW', '28 kW', '30 kW'] },
      { id: 'pro-gepard-condens', name: 'Gepard Condens', type: 'Tam Yoğuşmalı', powerKw: '24 / 28 kW', kwOptions: ['24 kW', '28 kW'] },
      { id: 'pro-jaguar', name: 'Jaguar', type: 'Hermetik', powerKw: '24 kW', kwOptions: ['24 kW'] },
      { id: 'pro-pantera', name: 'Pantera', type: 'Hermetik', powerKw: '24 / 28 kW', kwOptions: ['24 kW', '28 kW'] },
    ],
  },
];

export const FAULT_CATEGORY_LABELS: Record<string, string> = {
  all: 'Tümü',
  ignition: 'Ateşleme / Gaz',
  pressure: 'Basınç / Hidrolik',
  sensor: 'Sensör (NTC)',
  fan_flue: 'Fan / Baca',
  pcb_power: 'Anakart / Elektrik',
  overheat: 'Aşırı Isınma',
};

export const SEVERITY_LABELS: Record<string, string> = {
  all: 'Tümü',
  critical: 'Kritik (Kilitlenme)',
  warning: 'Uyarı',
  info: 'Bilgi',
};

export const PARAMETER_CATEGORY_LABELS: Record<string, string> = {
  all: 'Tümü',
  heating: 'Güç / Isıtma',
  dhw: 'Sıcak Su (DHW)',
  pump: 'Pompa / Sirkülasyon',
  curve: 'Eğri / Termostat',
  system: 'Sistem / Gaz',
};

export const SERVICE_RECORD_TYPE_LABELS: Record<string, string> = {
  all: 'Tüm İşlemler',
  maintenance: 'Kombi Bakımı',
  fault: 'Arıza Servisi',
  installation: 'Montaj / Devreye Alma',
};

export const SERVICE_RECORD_STATUS_LABELS: Record<string, string> = {
  all: 'Tüm Durumlar',
  completed: 'Tamamlandı',
  pending: 'Bekliyor',
  followup: 'Tekrar Kontrol',
};
