import { HttpClient } from '@angular/common/http';
import { Injectable, inject } from '@angular/core';
import { Observable } from 'rxjs';
import { environment } from '../../../environments/environment';
import {
  DisciplinaRequest,
  DisciplinaResponse,
  MessageResponse,
  PageQuery,
  PageResponse,
} from '../models/api.models';
import { buildPageParams } from './http.utils';

@Injectable({ providedIn: 'root' })
export class DisciplinaService {
  private readonly http = inject(HttpClient);
  private readonly baseUrl = `${environment.apiUrl}/disciplinas`;

  findAll(query?: PageQuery): Observable<PageResponse<DisciplinaResponse>> {
    return this.http.get<PageResponse<DisciplinaResponse>>(this.baseUrl, {
      params: buildPageParams(query),
    });
  }

  findByCurso(cursoId: number, query?: PageQuery): Observable<PageResponse<DisciplinaResponse>> {
    return this.http.get<PageResponse<DisciplinaResponse>>(`${this.baseUrl}/curso/${cursoId}`, {
      params: buildPageParams(query),
    });
  }

  findById(id: number): Observable<DisciplinaResponse> {
    return this.http.get<DisciplinaResponse>(`${this.baseUrl}/${id}`);
  }

  create(dto: DisciplinaRequest): Observable<DisciplinaResponse> {
    return this.http.post<DisciplinaResponse>(this.baseUrl, dto);
  }

  update(id: number, dto: DisciplinaRequest): Observable<DisciplinaResponse> {
    return this.http.put<DisciplinaResponse>(`${this.baseUrl}/${id}`, dto);
  }

  delete(id: number): Observable<MessageResponse> {
    return this.http.delete<MessageResponse>(`${this.baseUrl}/${id}`);
  }
}
