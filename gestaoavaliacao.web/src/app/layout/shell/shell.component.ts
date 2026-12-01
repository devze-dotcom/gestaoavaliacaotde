import { Component, OnInit, computed, inject, signal } from '@angular/core';
import { RouterLink, RouterLinkActive, RouterOutlet } from '@angular/router';
import { AuthService } from '../../core/services/auth.service';

@Component({
  selector: 'app-shell',
  standalone: true,
  imports: [RouterOutlet, RouterLink, RouterLinkActive],
  template: `
    <div class="shell-layout" [class.sidebar-open]="mobileMenuOpen()">
      @if (mobileMenuOpen()) {
        <div class="mobile-overlay" (click)="closeMobileMenu()"></div>
      }

      <aside class="sidebar">
        <div class="brand">
          <div class="brand-logo">U</div>
          <div class="brand-text">
            <strong>UNIFAN</strong>
            <span>Gestão de Avaliações</span>
          </div>
        </div>

        <nav class="nav-menu">
          <div class="nav-section-label">Acadêmico</div>

          <a
            routerLink="/dashboard"
            routerLinkActive="active"
            class="nav-item"
            (click)="closeMobileMenu()"
          >
            <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
              <rect x="3" y="3" width="7" height="7" rx="1" />
              <rect x="14" y="3" width="7" height="7" rx="1" />
              <rect x="14" y="14" width="7" height="7" rx="1" />
              <rect x="3" y="14" width="7" height="7" rx="1" />
            </svg>
            <span>Painel Geral</span>
          </a>

          <a
            routerLink="/avaliacoes"
            routerLinkActive="active"
            class="nav-item"
            (click)="closeMobileMenu()"
          >
            <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
              <path d="M9 11l3 3L22 4" />
              <path d="M21 12v7a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h11" />
            </svg>
            <span>Avaliações</span>
          </a>

          <a
            routerLink="/questoes"
            routerLinkActive="active"
            class="nav-item"
            (click)="closeMobileMenu()"
          >
            <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
              <circle cx="12" cy="12" r="10" />
              <path d="M9.09 9a3 3 0 0 1 5.83 1c0 2-3 3-3 3" />
              <line x1="12" y1="17" x2="12.01" y2="17" />
            </svg>
            <span>Banco de Questões</span>
          </a>

          <div class="nav-section-label">Catálogo Institucional</div>

          <a
            routerLink="/cursos"
            routerLinkActive="active"
            class="nav-item"
            (click)="closeMobileMenu()"
          >
            <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
              <path d="M22 10v6M2 10l10-5 10 5-10 5z" />
              <path d="M6 12v5c3 3 9 3 12 0v-5" />
            </svg>
            <span>Cursos</span>
          </a>

          <a
            routerLink="/disciplinas"
            routerLinkActive="active"
            class="nav-item"
            (click)="closeMobileMenu()"
          >
            <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
              <path d="M4 19.5A2.5 2.5 0 0 1 6.5 17H20" />
              <path d="M6.5 2H20v20H6.5A2.5 2.5 0 0 1 4 19.5v-15A2.5 2.5 0 0 1 6.5 2z" />
            </svg>
            <span>Disciplinas</span>
          </a>

          <a
            routerLink="/templates"
            routerLinkActive="active"
            class="nav-item"
            (click)="closeMobileMenu()"
          >
            <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
              <path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z" />
              <polyline points="14 2 14 8 20 8" />
              <line x1="16" y1="13" x2="8" y2="13" />
              <line x1="16" y1="17" x2="8" y2="17" />
            </svg>
            <span>Templates de PDF</span>
          </a>

          @if (auth.isAdmin()) {
            <div class="nav-section-label">Administração</div>

            <a
              routerLink="/usuarios"
              routerLinkActive="active"
              class="nav-item"
              (click)="closeMobileMenu()"
            >
              <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
                <path d="M17 21v-2a4 4 0 0 0-4-4H5a4 4 0 0 0-4 4v2" />
                <circle cx="9" cy="7" r="4" />
                <path d="M23 21v-2a4 4 0 0 0-3-3.87" />
                <path d="M16 3.13a4 4 0 0 1 0 7.75" />
              </svg>
              <span>Usuários & Vínculos</span>
            </a>
          }

          <div class="nav-section-label">Conta</div>

          <a
            routerLink="/perfil"
            routerLinkActive="active"
            class="nav-item"
            (click)="closeMobileMenu()"
          >
            <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
              <path d="M20 21v-2a4 4 0 0 0-4-4H8a4 4 0 0 0-4 4v2" />
              <circle cx="12" cy="7" r="4" />
            </svg>
            <span>Meu Perfil & Senha</span>
          </a>
        </nav>

        <div class="sidebar-footer">
          <div class="user-mini">
            <div class="avatar">{{ initials() }}</div>
            <div class="user-details">
              <strong>{{ auth.currentUser()?.nome || 'Usuário' }}</strong>
              <span>{{ auth.currentUser()?.email }}</span>
            </div>
          </div>
          <button type="button" class="logout-btn" (click)="auth.logout()" title="Sair do sistema">
            <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
              <path d="M9 21H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h4" />
              <polyline points="16 17 21 12 16 7" />
              <line x1="21" y1="12" x2="9" y2="12" />
            </svg>
            <span>Sair</span>
          </button>
        </div>
      </aside>

      <div class="main-wrapper">
        <header class="topbar">
          <div class="topbar-left">
            <button
              type="button"
              class="menu-toggle"
              (click)="toggleMobileMenu()"
              aria-label="Abrir menu"
            >
              ☰
            </button>
            <div class="institution-tag">
              <span class="dot"></span>
              <span>Centro Universitário Alfredo Nasser — UNIFAN (AV2)</span>
            </div>
          </div>

          <div class="topbar-right">
            <a
              href="http://localhost:8080/swagger-ui.html"
              target="_blank"
              rel="noopener noreferrer"
              class="swagger-link"
              title="Abrir documentação Swagger da API"
            >
              API Docs ↗
            </a>
            @if (auth.currentUser(); as user) {
              <span
                class="badge"
                [class.badge-purple]="user.tipo === 'ADMIN'"
                [class.badge-blue]="user.tipo === 'AUTOR'"
              >
                {{ user.tipo === 'ADMIN' ? 'Perfil ADMIN' : 'Perfil AUTOR' }}
              </span>
            }
          </div>
        </header>

        <main class="content-area">
          <router-outlet />
        </main>
      </div>
    </div>
  `,
  styles: [
    `
      .shell-layout {
        display: flex;
        min-height: 100vh;
      }

      .sidebar {
        width: 264px;
        background: var(--sidebar-bg);
        color: #e2e8f0;
        display: flex;
        flex-direction: column;
        flex-shrink: 0;
        position: sticky;
        top: 0;
        height: 100vh;
        z-index: 200;
        transition: transform 0.22s ease;
      }

      .brand {
        padding: 20px 20px 18px;
        display: flex;
        align-items: center;
        gap: 12px;
        border-bottom: 1px solid rgba(255, 255, 255, 0.08);

        .brand-logo {
          width: 38px;
          height: 38px;
          border-radius: 10px;
          background: linear-gradient(135deg, #2563eb, #0ea5e9);
          color: #ffffff;
          font-weight: 800;
          font-size: 1.2rem;
          display: flex;
          align-items: center;
          justify-content: center;
          box-shadow: 0 4px 12px rgba(37, 99, 235, 0.4);
        }

        .brand-text {
          display: flex;
          flex-direction: column;

          strong {
            color: #ffffff;
            font-size: 1rem;
            letter-spacing: 0.04em;
          }

          span {
            font-size: 0.75rem;
            color: #94a3b8;
          }
        }
      }

      .nav-menu {
        flex: 1;
        padding: 14px 12px;
        overflow-y: auto;
        display: flex;
        flex-direction: column;
        gap: 3px;
      }

      .nav-section-label {
        font-size: 0.68rem;
        font-weight: 700;
        text-transform: uppercase;
        letter-spacing: 0.08em;
        color: #64748b;
        padding: 12px 12px 6px;
      }

      .nav-item {
        display: flex;
        align-items: center;
        gap: 11px;
        padding: 9px 12px;
        border-radius: 9px;
        color: #cbd5e1;
        font-weight: 500;
        font-size: 0.875rem;
        transition: all 0.14s ease;

        svg {
          width: 18px;
          height: 18px;
          flex-shrink: 0;
          opacity: 0.85;
        }

        &:hover {
          background: var(--sidebar-hover);
          color: #ffffff;
        }

        &.active {
          background: var(--sidebar-active);
          color: #ffffff;
          font-weight: 600;
          box-shadow: 0 4px 12px rgba(37, 99, 235, 0.35);

          svg {
            opacity: 1;
          }
        }
      }

      .sidebar-footer {
        padding: 14px 14px 16px;
        border-top: 1px solid rgba(255, 255, 255, 0.08);
        display: flex;
        flex-direction: column;
        gap: 10px;
      }

      .user-mini {
        display: flex;
        align-items: center;
        gap: 10px;
        min-width: 0;

        .avatar {
          width: 34px;
          height: 34px;
          border-radius: 50%;
          background: #1e293b;
          border: 1px solid #334155;
          color: #93c5fd;
          font-weight: 700;
          font-size: 0.8rem;
          display: flex;
          align-items: center;
          justify-content: center;
          flex-shrink: 0;
        }

        .user-details {
          min-width: 0;
          display: flex;
          flex-direction: column;

          strong {
            color: #f8fafc;
            font-size: 0.82rem;
            white-space: nowrap;
            overflow: hidden;
            text-overflow: ellipsis;
          }

          span {
            color: #94a3b8;
            font-size: 0.73rem;
            white-space: nowrap;
            overflow: hidden;
            text-overflow: ellipsis;
          }
        }
      }

      .logout-btn {
        width: 100%;
        padding: 8px 12px;
        border-radius: 8px;
        border: 1px solid rgba(255, 255, 255, 0.1);
        background: rgba(255, 255, 255, 0.04);
        color: #cbd5e1;
        font-size: 0.82rem;
        font-weight: 600;
        cursor: pointer;
        display: flex;
        align-items: center;
        justify-content: center;
        gap: 8px;
        transition: all 0.15s ease;

        svg {
          width: 15px;
          height: 15px;
        }

        &:hover {
          background: rgba(239, 68, 68, 0.18);
          border-color: rgba(239, 68, 68, 0.4);
          color: #fecaca;
        }
      }

      .main-wrapper {
        flex: 1;
        min-width: 0;
        display: flex;
        flex-direction: column;
      }

      .topbar {
        height: 60px;
        background: var(--bg-surface);
        border-bottom: 1px solid var(--border-color);
        padding: 0 24px;
        display: flex;
        align-items: center;
        justify-content: space-between;
        gap: 12px;
        position: sticky;
        top: 0;
        z-index: 100;
      }

      .topbar-left,
      .topbar-right {
        display: flex;
        align-items: center;
        gap: 12px;
      }

      .institution-tag {
        display: flex;
        align-items: center;
        gap: 8px;
        font-size: 0.82rem;
        font-weight: 500;
        color: var(--text-secondary);

        .dot {
          width: 8px;
          height: 8px;
          border-radius: 50%;
          background: #10b981;
        }
      }

      .swagger-link {
        font-size: 0.78rem;
        font-weight: 600;
        color: var(--text-secondary);
        padding: 5px 10px;
        border-radius: 6px;
        border: 1px solid var(--border-color);
        background: var(--bg-subtle);

        &:hover {
          color: var(--primary);
          border-color: var(--primary-soft-border);
        }
      }

      .menu-toggle {
        display: none;
        background: var(--bg-subtle);
        border: 1px solid var(--border-color);
        border-radius: 8px;
        padding: 6px 10px;
        font-size: 1rem;
        cursor: pointer;
      }

      .content-area {
        padding: 26px 28px 44px;
        flex: 1;
      }

      .mobile-overlay {
        display: none;
      }

      @media (max-width: 920px) {
        .sidebar {
          position: fixed;
          left: 0;
          top: 0;
          bottom: 0;
          transform: translateX(-100%);
        }

        .shell-layout.sidebar-open .sidebar {
          transform: translateX(0);
        }

        .mobile-overlay {
          display: block;
          position: fixed;
          inset: 0;
          background: rgba(15, 23, 42, 0.5);
          z-index: 150;
        }

        .menu-toggle {
          display: inline-flex;
        }

        .institution-tag span:last-child {
          display: none;
        }

        .content-area {
          padding: 18px 16px 36px;
        }
      }
    `,
  ],
})
export class ShellComponent implements OnInit {
  protected readonly auth = inject(AuthService);
  protected readonly mobileMenuOpen = signal(false);

  protected readonly initials = computed(() => {
    const name = this.auth.currentUser()?.nome || 'U';
    const parts = name.trim().split(/\s+/);
    if (parts.length >= 2) {
      return (parts[0][0] + parts[parts.length - 1][0]).toUpperCase();
    }
    return name.slice(0, 2).toUpperCase();
  });

  ngOnInit(): void {
    this.auth.ensureProfileLoaded();
  }

  protected toggleMobileMenu(): void {
    this.mobileMenuOpen.update((v) => !v);
  }

  protected closeMobileMenu(): void {
    this.mobileMenuOpen.set(false);
  }
}
