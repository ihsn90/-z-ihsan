export type ActiveView =
  | 'faults'
  | 'models'
  | 'parameters'
  | 'maintenance'
  | 'customers'
  | 'notes';

export type BoilerType = 'Tam Yoğuşmalı' | 'Hermetik' | 'Konvansiyonel' | 'Yarı Yoğuşmalı';

export type FaultSeverity = 'critical' | 'warning' | 'info';

export type FaultCategory =
  | 'ignition'
  | 'pressure'
  | 'sensor'
  | 'fan_flue'
  | 'pcb_power'
  | 'overheat';

export type ParameterCategory =
  | 'heating'
  | 'dhw'
  | 'pump'
  | 'curve'
  | 'system';

export interface BoilerModel {
  id: string;
  name: string;
  type: BoilerType;
  powerKw: string;
  /** Ayrılmış bireysel kW seçenekleri (örn: ['24 kW', '28 kW', '35 kW']) */
  kwOptions: string[];
  seriesNote?: string;
}

export interface BoilerBrand {
  id: string;
  name: string;
  shortName: string;
  country: string;
  summary: string;
  models: BoilerModel[];
}

export interface FaultCode {
  id: string;
  brandId: string;
  /** Boş bırakılırsa markanın tüm modelleri için geçerlidir */
  modelIds: string[];
  code: string;
  title: string;
  summary: string;
  severity: FaultSeverity;
  category: FaultCategory;
  resetRequired: boolean;
  causes: string[];
  steps: string[];
  partsToCheck: string[];
  technicianTip?: string;
}

export interface BoilerParameter {
  id: string;
  brandId: string;
  modelIds: string[];
  code: string;
  name: string;
  category: ParameterCategory;
  unit: string;
  range: string;
  factoryDefault: string;
  recommendedField: string;
  description: string;
}

export interface ModelMenuGuide {
  modelIds: string[];
  label: string;
  keyCombo: string;
  entrySteps: string[];
  accessCode?: string;
  exitSteps?: string;
  note?: string;
}

export interface ServiceMenuGuide {
  brandId: string;
  title: string;
  entrySteps: string[];
  accessCode?: string;
  exitSteps: string;
  caution: string;
  modelGuides?: ModelMenuGuide[];
}

export interface CustomParamOverride {
  appliedValue: string;
  note: string;
  updatedAt: string;
}

export interface FieldNote {
  id: string;
  brandId: string;
  modelId: string;
  powerKw?: string;
  faultCode: string;
  title: string;
  solution: string;
  parameterNote: string;
  customerLocation: string;
  createdAt: string;
  updatedAt: string;
}

export interface MaintenanceCheckItem {
  id: string;
  group: string;
  label: string;
  detail: string;
  critical?: boolean;
}

export interface NtcCurvePoint {
  tempC: number;
  ohm10k: number;
  ohm12k: number;
  ohm20k: number;
}

export type ServiceRecordType = 'maintenance' | 'fault' | 'installation';
export type ServiceRecordStatus = 'completed' | 'pending' | 'followup';

export interface ServicePhoto {
  id: string;
  dataUrl: string;
  caption?: string;
  addedAt: string;
}

export interface CustomerServiceRecord {
  id: string;
  recordType: ServiceRecordType;
  status: ServiceRecordStatus;
  serviceDate: string;
  nextMaintenanceDate?: string;
  customerName: string;
  customerPhone: string;
  address: string;
  brandId: string;
  modelId: string;
  powerKw?: string;
  faultCode?: string;
  description: string;
  partsReplaced?: string;
  priceText?: string;
  laborCost?: number;
  partsCost?: number;
  warrantyDuration?: string;
  warrantyEndDate?: string;
  warrantyNote?: string;
  photos: ServicePhoto[];
  createdAt: string;
  updatedAt: string;
}
