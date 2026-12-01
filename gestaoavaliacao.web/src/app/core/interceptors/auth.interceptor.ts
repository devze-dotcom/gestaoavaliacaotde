import { HttpErrorResponse, HttpInterceptorFn } from '@angular/common/http';
import { inject } from '@angular/core';
import { catchError, throwError } from 'rxjs';
import { AuthService } from '../services/auth.service';
import { ToastService } from '../services/toast.service';

export const authInterceptor: HttpInterceptorFn = (req, next) => {
  const authService = inject(AuthService);
  const toastService = inject(ToastService);

  const token = authService.token();
  const isLoginCall = req.url.endsWith('/auth/login');

  const authReq =
    token && !isLoginCall
      ? req.clone({
          setHeaders: {
            Authorization: `Bearer ${token}`,
          },
        })
      : req;

  return next(authReq).pipe(
    catchError((err: unknown) => {
      if (err instanceof HttpErrorResponse && err.status === 401 && !isLoginCall) {
        authService.logout(true);
        toastService.warning('Sua sessão expirou ou o token é inválido. Faça login novamente.', 'Sessão expirada');
      }
      return throwError(() => err);
    })
  );
};
