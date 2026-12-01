import { HttpErrorResponse } from '@angular/common/http';
import { Injectable, signal } from '@angular/core';
import { StandardError } from '../models/api.models';

export interface ToastItem {
  id: number;
  type: 'success' | 'error' | 'warning' | 'info';
  title: string;
  message: string;
}

@Injectable({ providedIn: 'root' })
export class ToastService {
  private nextId = 1;
  readonly toasts = signal<ToastItem[]>([]);

  success(message: string, title = 'Sucesso'): void {
    this.push('success', title, message, 4200);
  }

  info(message: string, title = 'Informação'): void {
    this.push('info', title, message, 4500);
  }

  warning(message: string, title = 'Atenção'): void {
    this.push('warning', title, message, 5200);
  }

  error(message: string, title = 'Erro'): void {
    this.push('error', title, message, 6500);
  }

  apiError(err: unknown, fallbackMessage = 'Não foi possível concluir a operação.'): string {
    if (err instanceof HttpErrorResponse && err.error instanceof Blob) {
      void err.error.text().then((raw) => {
        try {
          const parsedJson = JSON.parse(raw) as StandardError;
          this.error(parsedJson.message || fallbackMessage, parsedJson.error || 'Erro');
        } catch {
          this.error(raw || fallbackMessage, `Erro (${err.status})`);
        }
      });
      return fallbackMessage;
    }
    const parsed = this.extractErrorMessage(err, fallbackMessage);
    this.error(parsed.message, parsed.title);
    return parsed.message;
  }

  extractErrorMessage(
    err: unknown,
    fallback = 'Não foi possível concluir a operação.'
  ): { title: string; message: string } {
    if (err instanceof HttpErrorResponse) {
      if (err.status === 0) {
        return {
          title: 'API Indisponível',
          message:
            'Não foi possível conectar à API em http://localhost:8080. Verifique se o backend Spring Boot está em execução.',
        };
      }

      const body = err.error as StandardError | string | null;
      if (body && typeof body === 'object') {
        const title = body.error || `Erro (${err.status})`;
        if (body.errors && Object.keys(body.errors).length > 0) {
          const details = Object.entries(body.errors)
            .map(([field, msg]) => `${field}: ${msg}`)
            .join(' • ');
          return { title, message: details };
        }
        if (body.message) {
          return { title, message: body.message };
        }
      }

      if (typeof body === 'string' && body.trim().length > 0) {
        return { title: `Erro (${err.status})`, message: body };
      }
    }

    return { title: 'Erro', message: fallback };
  }

  dismiss(id: number): void {
    this.toasts.update((list) => list.filter((t) => t.id !== id));
  }

  private push(
    type: ToastItem['type'],
    title: string,
    message: string,
    durationMs: number
  ): void {
    const id = this.nextId++;
    this.toasts.update((list) => [...list, { id, type, title, message }]);
    setTimeout(() => this.dismiss(id), durationMs);
  }
}
