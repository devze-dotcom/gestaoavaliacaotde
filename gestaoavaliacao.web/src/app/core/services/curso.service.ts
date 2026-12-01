import { HttpClient } from '@angular/common/http';
import { Injectable, inject } from '@angular/core';
import { Observable } from 'rxjs';
import { environment } from '../../../environments/environment';
import {
  CursoRequest,
  CursoResponse,
  MessageResponse,
  PageQuery,
  PageResponse,
} from '../models/api.models';
import { buildPageParams } from './http.utils';

@Injectable({ providedIn: 'root' })
export class CursoService {
  private readonly http = inject(HttpClient);
  private readonly baseUrl = `${environment.apiUrl}/cursos`;

  findAll(query?: PageQuery): Observable<PageResponse<CursoResponse>> {
    return this.http.get<PageResponse<CursoResponse>>(this.baseUrl, {
      params: buildPageParams(query),
    });
  }

  findById(id: number): Observable<CursoResponse> {
    return this.http.get<CursoResponse>(`${this.baseUrl}/${id}`);
  }

  create(dto: CursoRequest): Observable<CursoResponse> {
    return this.http.post<CursoResponse>(this.baseUrl, dto);
  }

  update(id: number, dto: CursoRequest): Observable<CursoResponse> {
    return this.http.put<CursoResponse>(`${this.baseUrl}/${id}`, dto);
  }

  delete(id: number): Observable<MessageResponse> {
    return this.http.delete<MessageResponse>(`${this.baseUrl}/${id}`);
  }
}
