import { HttpClient } from '@angular/common/http';
import { inject, Injectable } from '@angular/core';
import { Observable } from 'rxjs';
import {
  CableElement,
  CableTypeSummary,
  Cabinet,
  CabinetSummary,
  DefectiveCable,
  InspectionRanking,
  InspectionResult,
  UnreadyCabinet,
} from './models';

@Injectable({ providedIn: 'root' })
export class ApiService {
  private readonly http = inject(HttpClient);
  private readonly baseUrl = '/api';

  getCabinets(): Observable<Cabinet[]> {
    return this.http.get<Cabinet[]>(`${this.baseUrl}/cabinets`);
  }

  getCabinet(id: number): Observable<Cabinet> {
    return this.http.get<Cabinet>(`${this.baseUrl}/cabinets/${id}`);
  }

  createCabinet(item: Omit<Cabinet, 'id'>): Observable<Cabinet> {
    return this.http.post<Cabinet>(`${this.baseUrl}/cabinets`, item);
  }

  updateCabinet(id: number, item: Omit<Cabinet, 'id'>): Observable<void> {
    return this.http.put<void>(`${this.baseUrl}/cabinets/${id}`, item);
  }

  deleteCabinet(id: number): Observable<void> {
    return this.http.delete<void>(`${this.baseUrl}/cabinets/${id}`);
  }

  getCables(cabinetId?: number): Observable<CableElement[]> {
    return this.http.get<CableElement[]>(`${this.baseUrl}/cables`, {
      params: cabinetId === undefined ? {} : { cabinetId },
    });
  }

  getCable(id: number): Observable<CableElement> {
    return this.http.get<CableElement>(`${this.baseUrl}/cables/${id}`);
  }

  createCable(item: Omit<CableElement, 'id'>): Observable<CableElement> {
    return this.http.post<CableElement>(`${this.baseUrl}/cables`, item);
  }

  updateCable(id: number, item: Omit<CableElement, 'id'>): Observable<void> {
    return this.http.put<void>(`${this.baseUrl}/cables/${id}`, item);
  }

  deleteCable(id: number): Observable<void> {
    return this.http.delete<void>(`${this.baseUrl}/cables/${id}`);
  }

  getInspections(): Observable<InspectionResult[]> {
    return this.http.get<InspectionResult[]>(`${this.baseUrl}/inspections`);
  }

  getInspection(id: number): Observable<InspectionResult> {
    return this.http.get<InspectionResult>(`${this.baseUrl}/inspections/${id}`);
  }

  createInspection(item: Omit<InspectionResult, 'id' | 'inspectionDate'>): Observable<InspectionResult> {
    return this.http.post<InspectionResult>(`${this.baseUrl}/inspections`, item);
  }

  updateInspection(
    id: number,
    item: Omit<InspectionResult, 'id' | 'inspectionDate'>,
  ): Observable<void> {
    return this.http.put<void>(`${this.baseUrl}/inspections/${id}`, item);
  }

  deleteInspection(id: number): Observable<void> {
    return this.http.delete<void>(`${this.baseUrl}/inspections/${id}`);
  }

  uploadInspection(cabinetId: number, image: File): Observable<InspectionResult> {
    const formData = new FormData();
    formData.set('cabinetId', String(cabinetId));
    formData.set('image', image, image.name);
    return this.http.post<InspectionResult>(`${this.baseUrl}/inspections/upload`, formData);
  }

  getCabinetSummary(): Observable<CabinetSummary[]> {
    return this.http.get<CabinetSummary[]>(`${this.baseUrl}/reports/cabinet-summary`);
  }

  getDefectiveCables(): Observable<DefectiveCable[]> {
    return this.http.get<DefectiveCable[]>(`${this.baseUrl}/reports/defective-cables`);
  }

  getInspectionRanking(): Observable<InspectionRanking[]> {
    return this.http.get<InspectionRanking[]>(`${this.baseUrl}/reports/inspection-ranking`);
  }

  getUnreadyCabinets(): Observable<UnreadyCabinet[]> {
    return this.http.get<UnreadyCabinet[]>(`${this.baseUrl}/reports/unready-cabinets`);
  }

  getCablesByType(): Observable<CableTypeSummary[]> {
    return this.http.get<CableTypeSummary[]>(`${this.baseUrl}/reports/cables-by-type`);
  }
}
