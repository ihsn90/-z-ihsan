import pcbBoardImg from '../assets/images/boiler_pcb_board_1798371633778.jpg';
import ignitionElectrodeImg from '../assets/images/ignition_electrode_1798371634843.jpg';
import airPressureSwitchImg from '../assets/images/air_pressure_switch_1798371635284.jpg';
import gasValveNtcImg from '../assets/images/gas_valve_ntc_1798371634687.jpg';

export const DIAGNOSTIC_IMAGES = {
  pcbBoard: pcbBoardImg,
  ignitionElectrode: ignitionElectrodeImg,
  airPressureSwitch: airPressureSwitchImg,
  gasValveNtc: gasValveNtcImg,
};

export interface PcbTestPoint {
  id: string;
  number: number;
  name: string;
  xPct: number;
  yPct: number;
  meterMode: string;
  expectedRange: string;
  unit: string;
  min?: number;
  max?: number;
  powerState: 'Enerji Kapalı' | 'Enerji Açık (Dikkat)';
  symptomWhenFaulty: string;
  checkSteps: string[];
  safetyNote?: string;
}

export const PCB_TEST_POINTS: PcbTestPoint[] = [
  {
    id: 'mains-terminal',
    number: 1,
    name: 'Şebeke Giriş Terminali (L - N - PE)',
    xPct: 26,
    yPct: 37,
    meterMode: 'AC Volt (V~)',
    expectedRange: '210 – 245 V AC',
    unit: 'V AC',
    min: 210,
    max: 245,
    powerState: 'Enerji Açık (Dikkat)',
    symptomWhenFaulty: 'Kombi hiç açılmıyor, ekran tamamen kapalı.',
    checkSteps: [
      'Faz (L) ve Nötr (N) arasını ölçün; 210–245 V AC görmelisiniz.',
      'Nötr (N) ve Toprak (PE) arasını ölçün; 2 V AC altında olmalıdır.',
      'Ters faz/nötr bağlantısı bazı kombilerde (ör. Vaillant/Demirdöküm) iyonizasyon hatasına yol açar.',
    ],
    safetyNote: 'Yüksek gerilim (230 V AC) mevcuttur; yalnızca izole problarla ölçün.',
  },
  {
    id: 'varistor',
    number: 2,
    name: 'Varistör (MOV) — Aşırı Gerilim Koruma',
    xPct: 32,
    yPct: 21,
    meterMode: 'Ohm / Kısa Devre',
    expectedRange: 'Açık Devre (OL / > 1 MΩ)',
    unit: 'MΩ',
    min: 1,
    powerState: 'Enerji Kapalı',
    symptomWhenFaulty: 'Sigorta takılır takılmaz atıyor, kart köşesinde yanık/is izi var.',
    checkSteps: [
      'Fişi çekin ve kondansatörlerin boşalmasını bekleyin.',
      'Kırmızı disk varistörde çatlak, şişme veya yanık izi var mı kontrol edin.',
      'İki bacak arası düşük direnç / kısa devre veriyorsa varistör görevini yapıp bozulmuştur; sigortayla birlikte değiştirin.',
    ],
  },
  {
    id: 'glass-fuse',
    number: 3,
    name: 'Cam Sigorta (T2A / T3.15A)',
    xPct: 33.5,
    yPct: 78.5,
    meterMode: 'Buzzer / Ohm (Ω)',
    expectedRange: '0,0 – 1,5 Ω (Sesli İletim)',
    unit: 'Ω',
    min: 0,
    max: 2,
    powerState: 'Enerji Kapalı',
    symptomWhenFaulty: 'Ekran ve tüm ışıklar kapalı; karta elektrik gelmiyor.',
    checkSteps: [
      'Sigortayı yuvadan çıkarıp ölçün (kart üzerinde paralel hat yanıltabilir).',
      'Süreklilik (buzzer) yoksa yalnızca aynı amper/tipte (T2A veya T3.15A gecikmeli) yenisini takın.',
      'Yeni sigorta hemen tekrar atarsa varistör, pompa, fan veya trafo kısa devresini araştırın.',
    ],
  },
  {
    id: 'psu-transformer',
    number: 4,
    name: 'Besleme Trafosu / SMPS (12V / 24V / 5V)',
    xPct: 44,
    yPct: 74,
    meterMode: 'DC Volt (V⎓)',
    expectedRange: '22 – 26 V DC (veya 11 – 13 V)',
    unit: 'V DC',
    min: 11,
    max: 27,
    powerState: 'Enerji Açık (Dikkat)',
    symptomWhenFaulty: 'Ekran gidip geliyor, röleler tıkırdayıp bırakıyor veya işlemci beslenmiyor.',
    checkSteps: [
      'Enerji kapalıyken primer ve sekonder sargı sürekliliğini kontrol edin.',
      'Enerji açıkken doğrultucu sonrası büyük kondansatör bacaklarında stabil DC gerilim (kart tipine göre 12 V / 24 V) arayın.',
      'Regülatör çıkışında (7805/AMS1117) 5,0 V DC veya 3,3 V DC sabit olmalıdır.',
    ],
    safetyNote: 'Primer tarafında 310 V DC bulunabilir; elinizle dokunmayın.',
  },
  {
    id: 'relays',
    number: 5,
    name: 'Röle Grubu (Pompa / Fan / 3 Yollu)',
    xPct: 38.5,
    yPct: 35,
    meterMode: 'Ohm / DC Volt',
    expectedRange: 'Bobin: 1 000 – 2 000 Ω · Çıkış: 230 V',
    unit: 'Ω',
    min: 800,
    max: 2500,
    powerState: 'Enerji Kapalı',
    symptomWhenFaulty: 'Kombi sıcak su / petek talebi veriyor ama pompa veya fan devreye girmiyor.',
    checkSteps: [
      'Enerji kapalıyken röle bobin direncini ölçün (24V röle genellikle 1 100 – 1 800 Ω).',
      'Komut verildiğinde bobinde 24 V DC var ama 230 V AC çıkış yoksa röle kontağı kararmıştır.',
      'Kart arkasındaki lehim ayaklarında soğuk lehim / çatlak halka olup olmadığını büyüteçle kontrol edin.',
    ],
  },
  {
    id: 'capacitors',
    number: 6,
    name: 'Elektrolitik Kondansatörler',
    xPct: 46,
    yPct: 44,
    meterMode: 'Kapasitans (µF) / Görsel',
    expectedRange: 'Üzerindeki değerin ±%15 içi (şişme yok)',
    unit: 'µF',
    powerState: 'Enerji Kapalı',
    symptomWhenFaulty: 'Cihaz rastgele reset atıyor, ekran titriyor veya ateşleme sırasında kapanıyor.',
    checkSteps: [
      'Üst kapağında şişme, bombeleşme veya kahverengi sıvı sızıntısı var mı bakın.',
      'Şüphelendiğiniz kondansatörü devreden sökerek kapasitans/ESR ölçün.',
      'Örnek: 470 µF / 35 V kondansatör 400 µF altına düşmüşse değiştirilmelidir.',
    ],
  },
  {
    id: 'mcu',
    number: 7,
    name: 'Mikroişlemci (MCU) & Kristal',
    xPct: 61,
    yPct: 47,
    meterMode: 'DC Volt (V⎓)',
    expectedRange: '4,8 – 5,2 V DC (veya 3,2 – 3,4 V)',
    unit: 'V DC',
    min: 3.1,
    max: 5.3,
    powerState: 'Enerji Açık (Dikkat)',
    symptomWhenFaulty: 'Hafıza/EEPROM hatası (ör. F61/FD), tuşlar yanıt vermiyor veya ekran donuyor.',
    checkSteps: [
      'İlk olarak işlemcinin VDD–VSS besleme bacaklarında 5 V veya 3,3 V DC olduğunu doğrulayın.',
      'İşlemci üzerinde aşırı ısınma (el değmeyecek kadar) varsa kısa devre şüphesi vardır.',
      'Dış sensör veya fan soketindeki kısa devre işlemciyi çökertebilir; soketleri tek tek sökerek deneyin.',
    ],
  },
  {
    id: 'sensor-connectors',
    number: 8,
    name: 'Sensör (NTC) / İyonizasyon / Arayüz Soketleri',
    xPct: 72,
    yPct: 47,
    meterMode: 'DC Volt / Diyot / Ohm',
    expectedRange: 'NTC referans: ~5,0 V DC (açık uç)',
    unit: 'V DC',
    min: 4.5,
    max: 5.5,
    powerState: 'Enerji Açık (Dikkat)',
    symptomWhenFaulty: 'Sensör sağlam olmasına rağmen NTC arızası veya sahte alev/alev yok hatası.',
    checkSteps: [
      'Soket pinlerinde oksit, nem veya gevşemiş tırnak olup olmadığını kontrol edin.',
      'NTC soketini çıkarıp kart tarafındaki pinlerde 5 V DC referans gerilimi kontrol edin.',
      'İyonizasyon hattında şaseye kaçak veya ıslak konnektör sahte alev (E35 vb.) üretir.',
    ],
  },
];

export const WARRANTY_DURATION_OPTIONS = [
  { value: '', label: 'Belirtilmedi' },
  { value: '6 Ay', label: '6 Ay' },
  { value: '1 Yıl', label: '1 Yıl' },
  { value: '2 Yıl', label: '2 Yıl' },
  { value: '3 Yıl', label: '3 Yıl' },
  { value: 'Garantisiz', label: 'Garantisiz (Sarf / Bakım)' },
];
