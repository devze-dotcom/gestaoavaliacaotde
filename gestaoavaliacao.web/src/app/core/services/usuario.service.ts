import { HttpClient } from '@angular/common/http';
import { Injectable, inject } from '@angular/core';
import { Observable } from 'rxjs';
import { environment } from '../../../environments/environment';
import {
  MessageResponse,
  PageQuery,
  PageResponse,
  RedefinirSenhaRequest,
  UserCreateRequest,
  UserResponse,
  UserUpdateRequest,
} from '../models/api.models';
import { buildPageParams } from './http.utils';

@Injectable({ providedIn: 'root' })
export class UsuarioService {
  private readonly http = inject(HttpClient);
  private readonly baseUrl = `${environment.apiUrl}/usuarios`;

  findAll(query?: PageQuery): Observable<PageResponse<UserResponse>> {
    return this.http.get<PageResponse<UserResponse>>(this.baseUrl, {
      params: buildPageParams(query),
    });
  }

  getMe(): Observable<UserResponse> {
    return this.http.get<UserResponse>(`${this.baseUrl}/me`);
  }

  findById(id: number): Observable<UserResponse> {
    return this.http.get<UserResponse>(`${this.baseUrl}/${id}`);
  }

  create(dto: UserCreateRequest): Observable<UserResponse> {
    return this.http.post<UserResponse>(this.baseUrl, dto);
  }

  updateOwnInfo(id: number, dto: UserUpdateRequest): Observable<UserResponse> {
    return this.http.put<UserResponse>(`${this.baseUrl}/${id}`, dto);
  }

  redefinirPropriaSenha(id: number, dto: RedefinirSenhaRequest): Observable<MessageResponse> {
    return this.http.patch<MessageResponse>(`${this.baseUrl}/${id}/redefinir-senha`, dto);
  }

  resetarSenhaOutroUsuario(id: number): Observable<MessageResponse> {
    return this.http.patch<MessageResponse>(`${this.baseUrl}/${id}/resetar-senha`, {});
  }

  delete(id: number): Observable<MessageResponse> {
    return this.http.delete<MessageResponse>(`${this.baseUrl}/${id}`);
  }

  associarCurso(userId: number, cursoId: number): Observable<UserResponse> {
    return this.http.post<UserResponse>(`${this.baseUrl}/${userId}/cursos/${cursoId}`, {});
  }

  desassociarCurso(userId: number, cursoId: number): Observable<UserResponse> {
    return this.http.delete<UserResponse>(`${this.baseUrl}/${userId}/cursos/${cursoId}`);
  }

  associarDisciplina(userId: number, disciplinaId: number): Observable<UserResponse> {
    return this.http.post<UserResponse>(`${this.baseUrl}/${userId}/disciplinas/${disciplinaId}`, {});
  }

  desassociarDisciplina(userId: number, disciplinaId: number): Observable<UserResponse> {
    return this.http.delete<UserResponse>(`${this.baseUrl}/${userId}/disciplinas/${disciplinaId}`);
  }
}
