import { FAULT_CODES_PART_1 } from './faultCodesPart1';
import { FAULT_CODES_PART_2 } from './faultCodesPart2';
import { FaultCode } from '../types/boiler';

export const FAULT_CODES: FaultCode[] = [...FAULT_CODES_PART_1, ...FAULT_CODES_PART_2];
