import { HttpClient, HttpParams } from '@angular/common/http';
import { Injectable, inject } from '@angular/core';
import { Observable } from 'rxjs';
import { environment } from '../../../environments/environment';
import {
  AssociarQuestoesRequest,
  AvaliacaoRequest,
  AvaliacaoResponse,
  MessageResponse,
  PageQuery,
  PageResponse,
} from '../models/api.models';
import { buildPageParams } from './http.utils';

@Injectable({ providedIn: 'root' })
export class AvaliacaoService {
  private readonly http = inject(HttpClient);
  private readonly baseUrl = `${environment.apiUrl}/avaliacoes`;

  listarGeralAdmin(query?: PageQuery): Observable<PageResponse<AvaliacaoResponse>> {
    return this.http.get<PageResponse<AvaliacaoResponse>>(this.baseUrl, {
      params: buildPageParams(query),
    });
  }

  listarPorDisciplinaAdmin(
    disciplinaId: number,
    query?: PageQuery
  ): Observable<PageResponse<AvaliacaoResponse>> {
    return this.http.get<PageResponse<AvaliacaoResponse>>(
      `${this.baseUrl}/disciplina/${disciplinaId}`,
      {
        params: buildPageParams(query),
      }
    );
  }

  listarDoProprioAutor(query?: PageQuery): Observable<PageResponse<AvaliacaoResponse>> {
    return this.http.get<PageResponse<AvaliacaoResponse>>(`${this.baseUrl}/autor`, {
      params: buildPageParams(query),
    });
  }

  listarPorDisciplinaDoAutor(
    disciplinaId: number,
    query?: PageQuery
  ): Observable<PageResponse<AvaliacaoResponse>> {
    return this.http.get<PageResponse<AvaliacaoResponse>>(
      `${this.baseUrl}/autor/disciplina/${disciplinaId}`,
      {
        params: buildPageParams(query),
      }
    );
  }

  findById(id: number): Observable<AvaliacaoResponse> {
    return this.http.get<AvaliacaoResponse>(`${this.baseUrl}/${id}`);
  }

  create(dto: AvaliacaoRequest): Observable<AvaliacaoResponse> {
    return this.http.post<AvaliacaoResponse>(this.baseUrl, dto);
  }

  update(id: number, dto: AvaliacaoRequest): Observable<AvaliacaoResponse> {
    return this.http.put<AvaliacaoResponse>(`${this.baseUrl}/${id}`, dto);
  }

  delete(id: number): Observable<MessageResponse> {
    return this.http.delete<MessageResponse>(`${this.baseUrl}/${id}`);
  }

  associarTodasQuestoes(
    id: number,
    dto: AssociarQuestoesRequest
  ): Observable<AvaliacaoResponse> {
    return this.http.put<AvaliacaoResponse>(`${this.baseUrl}/${id}/questoes`, dto);
  }

  associarMultiplaEscolha(
    id: number,
    dto: AssociarQuestoesRequest
  ): Observable<AvaliacaoResponse> {
    return this.http.post<AvaliacaoResponse>(
      `${this.baseUrl}/${id}/questoes/multipla-escolha`,
      dto
    );
  }

  associarAbertas(id: number, dto: AssociarQuestoesRequest): Observable<AvaliacaoResponse> {
    return this.http.post<AvaliacaoResponse>(`${this.baseUrl}/${id}/questoes/abertas`, dto);
  }

  gerarPdf(id: number, templateId: number): Observable<Blob> {
    const params = new HttpParams().set('templateId', String(templateId));
    return this.http.get(`${this.baseUrl}/${id}/pdf`, {
      params,
      responseType: 'blob',
    });
  }
}
