import { Component, inject, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { ActivatedRoute, Router } from '@angular/router';
import { finalize } from 'rxjs';
import { AuthService } from '../../core/services/auth.service';
import { ToastService } from '../../core/services/toast.service';

@Component({
  selector: 'app-login',
  standalone: true,
  imports: [FormsModule],
  template: `
    <div class="login-page">
      <div class="login-container">
        <div class="hero-panel">
          <div class="hero-badge">UNIFAN • Sistema Acadêmico AV2</div>
          <h1>Gestão de Avaliações e Banco de Questões</h1>
          <p>
            Plataforma integrada para administração de cursos, disciplinas, banco de questões
            acadêmicas, elaboração de provas regulamentares e geração automatizada em PDF.
          </p>

          <div class="feature-list">
            <div class="feature-item">
              <span class="check">✓</span>
              <div>
                <strong>12 Tipos Oficiais de Avaliação</strong>
                <span>AV1, AV2 e Final (Regular, 2ª Chamada e Adaptadas)</span>
              </div>
            </div>
            <div class="feature-item">
              <span class="check">✓</span>
              <div>
                <strong>Banco de Questões Estruturado</strong>
                <span>Questões abertas e múltipla escolha por disciplina e dificuldade</span>
              </div>
            </div>
            <div class="feature-item">
              <span class="check">✓</span>
              <div>
                <strong>Exportação Instantânea em PDF</strong>
                <span>Templates institucionais prontos (Padrão, Compacto e Formal)</span>
              </div>
            </div>
          </div>
        </div>

        <div class="form-panel">
          <div class="form-header">
            <div class="logo-mark">U</div>
            <h2>Acesso ao Portal</h2>
            <p>Entre com suas credenciais institucionais para continuar</p>
          </div>

          @if (errorMessage()) {
            <div class="callout callout-danger">
              <span>{{ errorMessage() }}</span>
            </div>
          }

          <form (ngSubmit)="onSubmit()" class="login-form">
            <div class="form-group">
              <label for="email">E-mail institucional <span class="req">*</span></label>
              <input
                id="email"
                name="email"
                type="email"
                class="form-control"
                placeholder="exemplo@unifan.edu.br"
                [(ngModel)]="email"
                required
                autocomplete="username"
              />
            </div>

            <div class="form-group">
              <label for="senha">Senha <span class="req">*</span></label>
              <input
                id="senha"
                name="senha"
                type="password"
                class="form-control"
                placeholder="••••••••"
                [(ngModel)]="senha"
                required
                autocomplete="current-password"
              />
            </div>

            <button
              type="submit"
              class="btn btn-primary btn-block"
              [disabled]="loading() || !email.trim() || !senha.trim()"
            >
              @if (loading()) {
                <span class="spinner spinner-sm"></span>
                <span>Autenticando...</span>
              } @else {
                <span>Entrar no Sistema</span>
              }
            </button>
          </form>

          <div class="demo-box">
            <div class="demo-title">Acesso rápido de demonstração (Seed H2):</div>
            <div class="demo-buttons">
              <button
                type="button"
                class="demo-chip"
                (click)="fillDemo('admin@unifan.edu.br', '123456')"
              >
                <span class="badge badge-purple">ADMIN</span>
                <span>admin&#64;unifan.edu.br</span>
              </button>
              <button
                type="button"
                class="demo-chip"
                (click)="fillDemo('autor@unifan.edu.br', '123456')"
              >
                <span class="badge badge-blue">AUTOR</span>
                <span>Prof. Thiago (Backend + AV2)</span>
              </button>
              <button
                type="button"
                class="demo-chip"
                (click)="fillDemo('mariana@unifan.edu.br', '123456')"
              >
                <span class="badge badge-blue">AUTOR</span>
                <span>Profa. Mariana (Banco de Dados)</span>
              </button>
            </div>
          </div>
        </div>
      </div>
    </div>
  `,
  styles: [
    `
      .login-page {
        min-height: 100vh;
        display: flex;
        align-items: center;
        justify-content: center;
        padding: 24px;
        background: radial-gradient(circle at top left, #dbeafe 0%, #f1f5f9 48%, #e2e8f0 100%);
      }

      .login-container {
        width: 100%;
        max-width: 980px;
        background: #ffffff;
        border-radius: 22px;
        box-shadow: 0 24px 60px rgba(15, 23, 42, 0.14);
        display: grid;
        grid-template-columns: 1.08fr 1fr;
        overflow: hidden;
        border: 1px solid var(--border-color);

        @media (max-width: 840px) {
          grid-template-columns: 1fr;
        }
      }

      .hero-panel {
        background: linear-gradient(155deg, #0f172a 0%, #1e3a8a 100%);
        color: #f8fafc;
        padding: 44px 40px;
        display: flex;
        flex-direction: column;
        justify-content: center;
        gap: 20px;

        @media (max-width: 840px) {
          padding: 30px 26px;
        }

        .hero-badge {
          align-self: flex-start;
          padding: 5px 12px;
          border-radius: 999px;
          background: rgba(255, 255, 255, 0.12);
          border: 1px solid rgba(255, 255, 255, 0.18);
          font-size: 0.75rem;
          font-weight: 600;
          letter-spacing: 0.03em;
          color: #bfdbfe;
        }

        h1 {
          color: #ffffff;
          font-size: 1.85rem;
          line-height: 1.2;
        }

        p {
          color: #cbd5e1;
          font-size: 0.94rem;
          line-height: 1.6;
        }
      }

      .feature-list {
        margin-top: 8px;
        display: flex;
        flex-direction: column;
        gap: 14px;
      }

      .feature-item {
        display: flex;
        align-items: flex-start;
        gap: 12px;

        .check {
          width: 24px;
          height: 24px;
          border-radius: 50%;
          background: rgba(59, 130, 246, 0.28);
          color: #93c5fd;
          font-weight: 800;
          font-size: 0.78rem;
          display: flex;
          align-items: center;
          justify-content: center;
          flex-shrink: 0;
          margin-top: 2px;
        }

        div {
          display: flex;
          flex-direction: column;
          gap: 2px;

          strong {
            color: #f8fafc;
            font-size: 0.88rem;
          }

          span {
            color: #94a3b8;
            font-size: 0.79rem;
          }
        }
      }

      .form-panel {
        padding: 42px 38px;
        display: flex;
        flex-direction: column;
        justify-content: center;
        gap: 20px;

        @media (max-width: 840px) {
          padding: 30px 24px;
        }
      }

      .form-header {
        display: flex;
        flex-direction: column;
        gap: 6px;

        .logo-mark {
          width: 42px;
          height: 42px;
          border-radius: 12px;
          background: linear-gradient(135deg, #2563eb, #0ea5e9);
          color: #ffffff;
          font-weight: 800;
          font-size: 1.25rem;
          display: flex;
          align-items: center;
          justify-content: center;
          margin-bottom: 6px;
        }

        h2 {
          font-size: 1.4rem;
        }

        p {
          color: var(--text-secondary);
          font-size: 0.86rem;
        }
      }

      .login-form {
        display: flex;
        flex-direction: column;
        gap: 15px;
      }

      .btn-block {
        width: 100%;
        padding: 11px 16px;
        margin-top: 4px;
      }

      .demo-box {
        margin-top: 4px;
        padding-top: 16px;
        border-top: 1px solid var(--border-color);
        display: flex;
        flex-direction: column;
        gap: 10px;

        .demo-title {
          font-size: 0.76rem;
          font-weight: 700;
          text-transform: uppercase;
          letter-spacing: 0.04em;
          color: var(--text-muted);
        }

        .demo-buttons {
          display: flex;
          flex-direction: column;
          gap: 7px;
        }

        .demo-chip {
          display: flex;
          align-items: center;
          gap: 10px;
          padding: 8px 11px;
          border-radius: 9px;
          border: 1px solid var(--border-color);
          background: var(--bg-subtle);
          cursor: pointer;
          text-align: left;
          font-size: 0.81rem;
          color: var(--text-primary);
          transition: all 0.14s ease;

          &:hover {
            border-color: var(--primary-soft-border);
            background: var(--primary-soft);
          }
        }
      }
    `,
  ],
})
export class LoginComponent {
  private readonly auth = inject(AuthService);
  private readonly toast = inject(ToastService);
  private readonly router = inject(Router);
  private readonly route = inject(ActivatedRoute);

  protected email = this.route.snapshot.queryParamMap.get('email') || '';
  protected senha = '';
  protected readonly loading = signal(false);
  protected readonly errorMessage = signal<string | null>(null);

  protected fillDemo(email: string, senha: string): void {
    this.email = email;
    this.senha = senha;
    this.errorMessage.set(null);
  }

  protected onSubmit(): void {
    if (!this.email.trim() || !this.senha.trim()) return;
    this.loading.set(true);
    this.errorMessage.set(null);

    this.auth
      .login({ email: this.email.trim(), senha: this.senha })
      .pipe(finalize(() => this.loading.set(false)))
      .subscribe({
        next: (user) => {
          this.toast.success(`Bem-vindo(a), ${user.nome}!`, 'Login efetuado');
          void this.router.navigate(['/dashboard']);
        },
        error: (err: unknown) => {
          const parsed = this.toast.extractErrorMessage(
            err,
            'Credenciais inválidas ou servidor indisponível.'
          );
          this.errorMessage.set(parsed.message);
        },
      });
  }
}
