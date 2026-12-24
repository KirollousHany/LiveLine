import { HttpClient } from '@angular/common/http';
import { Injectable, inject } from '@angular/core';
import { Observable } from 'rxjs';
import {
  CreateOrganizationRequest,
  OrganizationSummary,
  UpdateOrganizationRequest
} from '../../core/auth/auth.models';
import { API_BASE_URL } from '../../core/config/api.config';

@Injectable({ providedIn: 'root' })
export class AdminService {
  private readonly http = inject(HttpClient);
  private readonly baseUrl = `${API_BASE_URL}/api/admin/organizations`;

  getOrganizations(): Observable<OrganizationSummary[]> {
    return this.http.get<OrganizationSummary[]>(this.baseUrl);
  }

  createOrganization(request: CreateOrganizationRequest): Observable<OrganizationSummary> {
    return this.http.post<OrganizationSummary>(this.baseUrl, request);
  }

  updateOrganization(id: number, request: UpdateOrganizationRequest): Observable<OrganizationSummary> {
    return this.http.put<OrganizationSummary>(`${this.baseUrl}/${id}`, request);
  }

  toggleActive(id: number): Observable<OrganizationSummary> {
    return this.http.patch<OrganizationSummary>(`${this.baseUrl}/${id}/toggle-active`, {});
  }

  deleteOrganization(id: number): Observable<void> {
    return this.http.delete<void>(`${this.baseUrl}/${id}`);
  }
}
