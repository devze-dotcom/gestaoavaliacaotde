import { HttpClient } from '@angular/common/http';
import { Injectable, inject } from '@angular/core';
import { Observable } from 'rxjs';
import { environment } from '../../../environments/environment';
import {
  MessageResponse,
  PageQuery,
  PageResponse,
  TemplateRequest,
  TemplateResponse,
} from '../models/api.models';
import { buildPageParams } from './http.utils';

@Injectable({ providedIn: 'root' })
export class TemplateService {
  private readonly http = inject(HttpClient);
  private readonly baseUrl = `${environment.apiUrl}/templates`;

  findAll(query?: PageQuery): Observable<PageResponse<TemplateResponse>> {
    return this.http.get<PageResponse<TemplateResponse>>(this.baseUrl, {
      params: buildPageParams(query),
    });
  }

  findById(id: number): Observable<TemplateResponse> {
    return this.http.get<TemplateResponse>(`${this.baseUrl}/${id}`);
  }

  create(dto: TemplateRequest): Observable<TemplateResponse> {
    return this.http.post<TemplateResponse>(this.baseUrl, dto);
  }

  update(id: number, dto: TemplateRequest): Observable<TemplateResponse> {
    return this.http.put<TemplateResponse>(`${this.baseUrl}/${id}`, dto);
  }

  delete(id: number): Observable<MessageResponse> {
    return this.http.delete<MessageResponse>(`${this.baseUrl}/${id}`);
  }
}
