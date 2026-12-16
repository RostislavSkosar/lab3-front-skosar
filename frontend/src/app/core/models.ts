export enum CabinetStatus {
  InAssembly,
  ReadyForInspection,
  Accepted,
  RequiresCorrection,
}

export enum CableConnectionStatus {
  NotChecked,
  Connected,
  IncorrectTerminal,
  LooseConnection,
  Missing,
}

export interface Cabinet {
  id: number;
  name: string;
  installationSite: string;
  projectNumber: string;
  responsibleEngineer: string;
  status: CabinetStatus;
}

export interface CableElement {
  id: number;
  cabinetId: number;
  cableMark: string;
  sourceTerminal: string;
  targetTerminal: string;
  cableType: string;
  lengthMeters: number;
  connectionStatus: CableConnectionStatus;
}

export interface InspectionResult {
  id: number;
  cabinetId: number;
  inspectionDate: string;
  imageName: string;
  recognitionStatus: string;
  qualityScore: number;
  defectsCount: number;
  comments: string;
}

export interface CabinetSummary {
  id: number;
  name: string;
  installationSite: string;
  status: CabinetStatus;
  cableCount: number;
  averageQuality: number;
}

export interface DefectiveCable {
  id: number;
  cableMark: string;
  sourceTerminal: string;
  targetTerminal: string;
  connectionStatus: CableConnectionStatus;
  cabinetName: string | null;
}

export interface InspectionRanking {
  id: number;
  cabinetName: string;
  qualityScore: number;
  defectsCount: number;
  qualityCategory: string;
}

export interface UnreadyCabinet {
  id: number;
  name: string;
  status: CabinetStatus;
  lastQualityScore: number | null;
}

export interface CableTypeSummary {
  cableType: string;
  cableCount: number;
  totalLengthMeters: number;
}

export type ResourceType = 'cabinets' | 'cables' | 'inspections';
