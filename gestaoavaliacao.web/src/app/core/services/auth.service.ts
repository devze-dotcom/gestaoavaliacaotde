import { HttpClient } from '@angular/common/http';
import { Injectable, computed, inject, signal } from '@angular/core';
import { Router } from '@angular/router';
import { Observable, catchError, of, switchMap, tap } from 'rxjs';
import { environment } from '../../../environments/environment';
import { LoginRequest, LoginResponse, UserResponse } from '../models/api.models';

const TOKEN_STORAGE_KEY = 'unifan_av2_jwt';
const USER_STORAGE_KEY = 'unifan_av2_user';

@Injectable({ providedIn: 'root' })
export class AuthService {
  private readonly http = inject(HttpClient);
  private readonly router = inject(Router);
  private readonly apiUrl = environment.apiUrl;

  readonly token = signal<string | null>(this.readStoredToken());
  readonly currentUser = signal<UserResponse | null>(this.readStoredUser());

  readonly isAuthenticated = computed(() => !!this.token());
  readonly isAdmin = computed(() => this.currentUser()?.tipo === 'ADMIN');
  readonly isAutor = computed(() => this.currentUser()?.tipo === 'AUTOR');

  login(credentials: LoginRequest): Observable<UserResponse> {
    return this.http.post<LoginResponse>(`${this.apiUrl}/auth/login`, credentials).pipe(
      tap((res) => {
        localStorage.setItem(TOKEN_STORAGE_KEY, res.token);
        this.token.set(res.token);
        const initialUser: UserResponse = {
          id: res.id,
          nome: res.nome,
          email: res.email,
          tipo: res.tipo,
          cursos: [],
          disciplinas: [],
        };
        this.saveUser(initialUser);
      }),
      switchMap(() => this.refreshMe())
    );
  }

  refreshMe(): Observable<UserResponse> {
    return this.http.get<UserResponse>(`${this.apiUrl}/usuarios/me`).pipe(
      tap((user) => this.saveUser(user))
    );
  }

  ensureProfileLoaded(): void {
    if (this.token()) {
      this.refreshMe()
        .pipe(catchError(() => of(null)))
        .subscribe();
    }
  }

  saveUser(user: UserResponse): void {
    localStorage.setItem(USER_STORAGE_KEY, JSON.stringify(user));
    this.currentUser.set(user);
  }

  logout(redirectToLogin = true): void {
    localStorage.removeItem(TOKEN_STORAGE_KEY);
    localStorage.removeItem(USER_STORAGE_KEY);
    this.token.set(null);
    this.currentUser.set(null);
    if (redirectToLogin) {
      void this.router.navigate(['/login']);
    }
  }

  isLinkedToDisciplina(disciplinaId: number): boolean {
    const user = this.currentUser();
    if (!user) return false;
    if (user.tipo === 'ADMIN') return true;
    return user.disciplinas.some((d) => d.id === disciplinaId);
  }

  private readStoredToken(): string | null {
    try {
      return localStorage.getItem(TOKEN_STORAGE_KEY);
    } catch {
      return null;
    }
  }

  private readStoredUser(): UserResponse | null {
    try {
      const raw = localStorage.getItem(USER_STORAGE_KEY);
      return raw ? (JSON.parse(raw) as UserResponse) : null;
    } catch {
      return null;
    }
  }
}
