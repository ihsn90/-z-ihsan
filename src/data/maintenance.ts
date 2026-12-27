import { MaintenanceCheckItem, NtcCurvePoint } from '../types/boiler';

export const MAINTENANCE_CHECKLIST: MaintenanceCheckItem[] = [
  {
    id: 'm1',
    group: 'Güvenlik ve Ön Kontrol',
    label: 'Elektrik sigortası, faz-nötr polarite ve topraklama ölçümü',
    detail: 'Nötr-toprak gerilimi 2V altında olmalı; yüksekse iyonizasyon hatası (E01/F28/6A) tetiklenebilir.',
    critical: true,
  },
  {
    id: 'm2',
    group: 'Güvenlik ve Ön Kontrol',
    label: 'Gaz kesme vanası ve fleks bağlantı sızdırmazlık testi',
    detail: 'Köpük veya gaz dedektörü ile giriş rekoru ve gaz valfi bağlantı noktaları kontrol edilir.',
    critical: true,
  },
  {
    id: 'm3',
    group: 'Hidrolik ve Basınç',
    label: 'Genleşme tankı ön gaz basıncı ölçümü',
    detail: 'Kombi suyu tamamen boşaltılmışken azot/hava basıncı 0,8 – 1,0 bar aralığında olmalıdır.',
    critical: true,
  },
  {
    id: 'm4',
    group: 'Hidrolik ve Basınç',
    label: 'Kalorifer dönüş filtresi ve manyetik tortu tutucu temizliği',
    detail: 'Tıkalı filtre delta-T yükselmesine, pompa zorlanmasına ve sirkülasyon hatasına yol açar.',
  },
  {
    id: 'm5',
    group: 'Hidrolik ve Basınç',
    label: 'Otomatik hava purjörü ve emniyet ventili (3 bar) kontrolü',
    detail: 'Purjör kapağı açık ve sızdırmasız olmalı; emniyet ventilinde kireç/damlama olmamalıdır.',
  },
  {
    id: 'm6',
    group: 'Hidrolik ve Basınç',
    label: 'Tesisat doldurma musluğu sızdırmazlık ve soğuk basınç ayarı',
    detail: 'Soğuk tesisatta ideal dolum basıncı 1,2 – 1,5 bar; ısındığında 2,0 barı aşmamalıdır.',
  },
  {
    id: 'm7',
    group: 'Yanma ve Yoğuşma',
    label: 'Ana eşanjör / yanma odası fırça ve vakum temizliği',
    detail: 'Yoğuşmalı modellerde alüminyum-silisyum veya paslanmaz çelik kanatçıklar özel solüsyonla durulanır.',
    critical: true,
  },
  {
    id: 'm8',
    group: 'Yanma ve Yoğuşma',
    label: 'Brülör, ateşleme ve iyonizasyon elektrodu kontrolü',
    detail: 'Elektrot ucu ince zımpara ile temizlenir; porselende çatlak varsa mutlaka yenilenir. Boşluk ~3,5-4 mm.',
  },
  {
    id: 'm9',
    group: 'Yanma ve Yoğuşma',
    label: 'Yoğuşma sifonu ve drenaj hattı temizliği',
    detail: 'Tıkalı sifon su birikmesine ve ateşleme/baca arızalarına neden olur; temizlik sonrası su ile doldurulur.',
    critical: true,
  },
  {
    id: 'm10',
    group: 'Yanma ve Yoğuşma',
    label: 'Fan kanatları ve hava-baca sızdırmazlık contası kontrolü',
    detail: 'Hermetik/yoğuşmalı baca eğimi kombiye doğru ~3° olmalı; iç içe boru contaları kontrol edilir.',
  },
  {
    id: 'm11',
    group: 'Elektronik ve Test',
    label: 'NTC sensör soketleri, oksitlenme ve kablo demeti kontrolü',
    detail: 'Gerekirse multimetre ile oda sıcaklığında direnç değeri ölçülür (10 kΩ / 12 kΩ / 20 kΩ).',
  },
  {
    id: 'm12',
    group: 'Elektronik ve Test',
    label: 'Gaz valfi statik/dinamik basınç veya CO₂ baca gazı analizi',
    detail: 'Tam yoğuşmalı cihazlarda doğal gaz için tipik CO₂: min %8,5–9,0 · max %8,8–9,5 (model kataloğuna göre).',
    critical: true,
  },
  {
    id: 'm13',
    group: 'Elektronik ve Test',
    label: '3 yollu vana geçiş testi (Kalorifer ↔ Sıcak Su)',
    detail: 'Musluk açıldığında petek gidiş borusu ısınmamalı; sıcak su debisi ve sıcaklık kararlılığı test edilir.',
  },
];

export const NTC_CURVE_POINTS: NtcCurvePoint[] = [
  { tempC: 0, ohm10k: 32650, ohm12k: 39180, ohm20k: 65300 },
  { tempC: 10, ohm10k: 19900, ohm12k: 23880, ohm20k: 39800 },
  { tempC: 20, ohm10k: 12490, ohm12k: 14990, ohm20k: 24980 },
  { tempC: 25, ohm10k: 10000, ohm12k: 12000, ohm20k: 20000 },
  { tempC: 30, ohm10k: 8057, ohm12k: 9668, ohm20k: 16114 },
  { tempC: 40, ohm10k: 5327, ohm12k: 6392, ohm20k: 10654 },
  { tempC: 50, ohm10k: 3603, ohm12k: 4324, ohm20k: 7206 },
  { tempC: 60, ohm10k: 2488, ohm12k: 2986, ohm20k: 4976 },
  { tempC: 70, ohm10k: 1752, ohm12k: 2102, ohm20k: 3504 },
  { tempC: 80, ohm10k: 1258, ohm12k: 1510, ohm20k: 2516 },
  { tempC: 90, ohm10k: 917, ohm12k: 1100, ohm20k: 1834 },
];

export const FIELD_MEASUREMENT_REFS = [
  {
    title: 'İyonizasyon Akımı',
    normal: '3 – 12 µA DC',
    note: '1,5 µA altına düştüğünde kart alevi görmez ve ateşleme kilidine geçer. Elektrot konumu ve topraklama kontrol edilir.',
  },
  {
    title: 'Tesisat Su Basıncı (Soğuk)',
    normal: '1,2 – 1,5 bar',
    note: '0,6 bar altında düşük basınç arızası verir; 2,8–3,0 barda emniyet ventili tahliyeye geçer.',
  },
  {
    title: 'Genleşme Tankı Ön Basıncı',
    normal: '0,8 – 1,0 bar',
    note: 'Ölçüm mutlaka tesisat suyu tahliye edilmiş ve vana kapalıyken yapılır. Yıllık bakımda kontrol edilmelidir.',
  },
  {
    title: 'Doğal Gaz Giriş Basıncı',
    normal: '20 – 21 mbar (G20)',
    note: 'Maksimum yükte dinamik basınç 17 mbar altına düşüyorsa regülatör, sayaç veya tesisat çapı kontrol edilmelidir.',
  },
  {
    title: 'Gidiş / Dönüş Sıcaklık Farkı (ΔT)',
    normal: '15 – 20 °C (Yoğuşmalı)',
    note: 'Radyatör sistemlerinde 20 °C civarı ΔT verimli yoğuşma sağlar. Çok yüksek ΔT filtre tıkanıklığına veya pompa hızına işaret eder.',
  },
  {
    title: 'Faz – Nötr / Nötr – Toprak',
    normal: '220–240 V / < 2 V AC',
    note: 'Özellikle eski binalarda nötr-toprak kaçak gerilimi kart resetlemesi ve alev algılama sorunları yaratır.',
  },
];
