import { HttpClient } from '@angular/common/http';
import { Injectable, inject } from '@angular/core';
import { Observable } from 'rxjs';
import { environment } from '../../../environments/environment';
import {
  MessageResponse,
  PageQuery,
  PageResponse,
  QuestaoRequest,
  QuestaoResponse,
} from '../models/api.models';
import { buildPageParams } from './http.utils';

@Injectable({ providedIn: 'root' })
export class QuestaoService {
  private readonly http = inject(HttpClient);
  private readonly baseUrl = `${environment.apiUrl}/questoes`;

  findByDisciplina(disciplinaId: number, query?: PageQuery): Observable<PageResponse<QuestaoResponse>> {
    return this.http.get<PageResponse<QuestaoResponse>>(`${this.baseUrl}/disciplina/${disciplinaId}`, {
      params: buildPageParams(query),
    });
  }

  findById(id: number): Observable<QuestaoResponse> {
    return this.http.get<QuestaoResponse>(`${this.baseUrl}/${id}`);
  }

  create(dto: QuestaoRequest): Observable<QuestaoResponse> {
    return this.http.post<QuestaoResponse>(this.baseUrl, dto);
  }

  update(id: number, dto: QuestaoRequest): Observable<QuestaoResponse> {
    return this.http.put<QuestaoResponse>(`${this.baseUrl}/${id}`, dto);
  }

  delete(id: number): Observable<MessageResponse> {
    return this.http.delete<MessageResponse>(`${this.baseUrl}/${id}`);
  }
}
