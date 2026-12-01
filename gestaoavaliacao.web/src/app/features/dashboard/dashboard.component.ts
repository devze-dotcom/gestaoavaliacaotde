import { Component, OnInit, inject, signal } from '@angular/core';
import { RouterLink } from '@angular/router';
import { forkJoin, of, catchError } from 'rxjs';
import { AvaliacaoResponse } from '../../core/models/api.models';
import { AuthService } from '../../core/services/auth.service';
import { AvaliacaoService } from '../../core/services/avaliacao.service';
import { CursoService } from '../../core/services/curso.service';
import { DisciplinaService } from '../../core/services/disciplina.service';
import { TemplateService } from '../../core/services/template.service';
import { UsuarioService } from '../../core/services/usuario.service';

@Component({
  selector: 'app-dashboard',
  standalone: true,
  imports: [RouterLink],
  template: `
    <div class="page-container">
      <div class="welcome-banner">
        <div class="welcome-text">
          <div class="role-pill">
            {{ auth.isAdmin() ? 'Administração Acadêmica' : 'Portal do Docente / Autor' }}
          </div>
          <h1>Olá, {{ auth.currentUser()?.nome }}</h1>
          <p>
            @if (auth.isAdmin()) {
              Gerencie usuários, vínculos de cursos e disciplinas, templates de prova e acompanhe todas as avaliações institucionais.
            } @else {
              Elabore questões para suas disciplinas vinculadas, monte avaliações regulamentares e gere arquivos PDF prontos para impressão.
            }
          </p>
        </div>
        <div class="welcome-actions">
          @if (auth.isAutor()) {
            <a routerLink="/avaliacoes" class="btn btn-primary">Gerenciar Minhas Avaliações</a>
            <a routerLink="/questoes" class="btn btn-secondary">Banco de Questões</a>
          } @else {
            <a routerLink="/usuarios" class="btn btn-primary">Gerenciar Usuários</a>
            <a routerLink="/avaliacoes" class="btn btn-secondary">Ver Avaliações</a>
          }
        </div>
      </div>

      <div class="kpi-grid">
        <a routerLink="/avaliacoes" class="kpi-card">
          <span class="kpi-label">
            {{ auth.isAdmin() ? 'Total de Avaliações' : 'Minhas Avaliações' }}
          </span>
          <strong class="kpi-value">{{ totalAvaliacoes() }}</strong>
          <span class="kpi-foot">Provas cadastradas →</span>
        </a>

        <a routerLink="/cursos" class="kpi-card">
          <span class="kpi-label">Cursos Cadastrados</span>
          <strong class="kpi-value">{{ totalCursos() }}</strong>
          <span class="kpi-foot">Catálogo institucional →</span>
        </a>

        <a routerLink="/disciplinas" class="kpi-card">
          <span class="kpi-label">Disciplinas Ativas</span>
          <strong class="kpi-value">{{ totalDisciplinas() }}</strong>
          <span class="kpi-foot">Grade curricular →</span>
        </a>

        @if (auth.isAdmin()) {
          <a routerLink="/usuarios" class="kpi-card">
            <span class="kpi-label">Usuários no Sistema</span>
            <strong class="kpi-value">{{ totalUsuarios() }}</strong>
            <span class="kpi-foot">Admins e Autores →</span>
          </a>
        } @else {
          <a routerLink="/templates" class="kpi-card">
            <span class="kpi-label">Templates de PDF</span>
            <strong class="kpi-value">{{ totalTemplates() }}</strong>
            <span class="kpi-foot">Modelos disponíveis →</span>
          </a>
        }
      </div>

      @if (auth.isAutor()) {
        <div class="card">
          <div class="card-header">
            <h2>Meus Vínculos Acadêmicos</h2>
            <span class="badge badge-blue">
              {{ auth.currentUser()?.disciplinas?.length || 0 }} disciplina(s) vinculada(s)
            </span>
          </div>
          <div class="card-body">
            @if ((auth.currentUser()?.disciplinas?.length || 0) === 0) {
              <div class="callout callout-warning">
                <span>
                  Você ainda não possui disciplinas vinculadas ao seu perfil. Solicite a um
                  <strong>ADMIN</strong> a associação em <em>Usuários & Vínculos</em> para elaborar questões e avaliações.
                </span>
              </div>
            } @else {
              <div class="links-summary">
                <div class="link-group">
                  <span class="group-title">Cursos Associados:</span>
                  <div class="chip-row">
                    @for (c of auth.currentUser()?.cursos || []; track c.id) {
                      <span class="badge badge-neutral">{{ c.nome }}</span>
                    }
                  </div>
                </div>
                <div class="link-group">
                  <span class="group-title">Disciplinas Habilitadas para Autoria:</span>
                  <div class="chip-row">
                    @for (d of auth.currentUser()?.disciplinas || []; track d.id) {
                      <a
                        [routerLink]="['/questoes']"
                        [queryParams]="{ disciplinaId: d.id }"
                        class="badge badge-blue link-badge"
                      >
                        {{ d.nome }} • Ver Questões →
                      </a>
                    }
                  </div>
                </div>
              </div>
            }
          </div>
        </div>
      }

      <div class="card">
        <div class="card-header">
          <h2>
            {{ auth.isAdmin() ? 'Avaliações Recentes no Sistema' : 'Minhas Avaliações Recentes' }}
          </h2>
          <a routerLink="/avaliacoes" class="btn btn-secondary btn-sm">Ver todas</a>
        </div>

        @if (loading()) {
          <div class="loading-box">
            <div class="spinner"></div>
            <span>Carregando indicadores...</span>
          </div>
        } @else if (recentAvaliacoes().length === 0) {
          <div class="empty-state">
            <h3>Nenhuma avaliação encontrada</h3>
            <p>
              {{
                auth.isAutor()
                  ? 'Acesse o módulo de Avaliações para elaborar sua primeira prova acadêmica.'
                  : 'Ainda não há avaliações cadastradas pelos docentes autores.'
              }}
            </p>
          </div>
        } @else {
          <div class="table-wrapper">
            <table class="data-table">
              <thead>
                <tr>
                  <th>ID</th>
                  <th>Tipo</th>
                  <th>Disciplina / Curso</th>
                  <th>Semestre</th>
                  <th>Data</th>
                  <th>Valor</th>
                  <th>Questões</th>
                  <th style="text-align: right">Ação</th>
                </tr>
              </thead>
              <tbody>
                @for (av of recentAvaliacoes(); track av.id) {
                  <tr>
                    <td class="mono">#{{ av.id }}</td>
                    <td><span class="badge badge-blue">{{ av.tipo }}</span></td>
                    <td>
                      <strong>{{ av.disciplinaNome }}</strong>
                      <div style="font-size: 0.76rem; color: var(--text-muted)">
                        {{ av.cursoNome }}
                      </div>
                    </td>
                    <td>{{ av.semestre }}</td>
                    <td>{{ formatDate(av.dataAvaliacao) }}</td>
                    <td><strong>{{ av.valorAvaliacao.toFixed(2) }}</strong> pts</td>
                    <td>
                      @if (isComplete(av)) {
                        <span class="badge badge-green">
                          Completa ({{ av.questoes.length }}/{{ totalExpected(av) }})
                        </span>
                      } @else {
                        <span class="badge badge-amber">
                          Pendente ({{ av.questoes.length }}/{{ totalExpected(av) }})
                        </span>
                      }
                    </td>
                    <td class="actions-cell">
                      <a [routerLink]="['/avaliacoes', av.id]" class="btn btn-soft btn-sm">
                        Abrir / PDF
                      </a>
                    </td>
                  </tr>
                }
              </tbody>
            </table>
          </div>
        }
      </div>
    </div>
  `,
  styles: [
    `
      .welcome-banner {
        background: linear-gradient(135deg, #0f172a 0%, #1e3a8a 100%);
        color: #ffffff;
        border-radius: var(--radius-xl);
        padding: 28px 30px;
        display: flex;
        align-items: center;
        justify-content: space-between;
        gap: 20px;
        flex-wrap: wrap;
        box-shadow: var(--shadow-md);

        .role-pill {
          display: inline-block;
          font-size: 0.73rem;
          font-weight: 700;
          text-transform: uppercase;
          letter-spacing: 0.06em;
          padding: 4px 10px;
          border-radius: 999px;
          background: rgba(255, 255, 255, 0.14);
          color: #bfdbfe;
          margin-bottom: 8px;
        }

        h1 {
          color: #ffffff;
          font-size: 1.55rem;
          margin-bottom: 6px;
        }

        p {
          color: #cbd5e1;
          max-width: 620px;
          font-size: 0.9rem;
        }

        .welcome-actions {
          display: flex;
          gap: 10px;
          flex-wrap: wrap;
        }
      }

      .kpi-grid {
        display: grid;
        grid-template-columns: repeat(4, minmax(0, 1fr));
        gap: 16px;

        @media (max-width: 960px) {
          grid-template-columns: repeat(2, minmax(0, 1fr));
        }

        @media (max-width: 520px) {
          grid-template-columns: 1fr;
        }
      }

      .kpi-card {
        background: var(--bg-surface);
        border: 1px solid var(--border-color);
        border-radius: var(--radius-lg);
        padding: 20px;
        display: flex;
        flex-direction: column;
        gap: 6px;
        transition: all 0.16s ease;
        box-shadow: var(--shadow-xs);

        &:hover {
          border-color: var(--primary-soft-border);
          transform: translateY(-2px);
          box-shadow: var(--shadow-sm);
        }

        .kpi-label {
          font-size: 0.8rem;
          font-weight: 600;
          color: var(--text-muted);
        }

        .kpi-value {
          font-size: 2rem;
          font-weight: 800;
          color: var(--text-primary);
          line-height: 1.1;
          font-variant-numeric: tabular-nums;
        }

        .kpi-foot {
          font-size: 0.78rem;
          font-weight: 600;
          color: var(--primary);
          margin-top: 4px;
        }
      }

      .links-summary {
        display: flex;
        flex-direction: column;
        gap: 14px;

        .link-group {
          display: flex;
          flex-direction: column;
          gap: 6px;
        }

        .group-title {
          font-size: 0.8rem;
          font-weight: 600;
          color: var(--text-secondary);
        }

        .chip-row {
          display: flex;
          flex-wrap: wrap;
          gap: 8px;
        }

        .link-badge:hover {
          background: #dbeafe;
        }
      }
    `,
  ],
})
export class DashboardComponent implements OnInit {
  protected readonly auth = inject(AuthService);
  private readonly cursoService = inject(CursoService);
  private readonly disciplinaService = inject(DisciplinaService);
  private readonly templateService = inject(TemplateService);
  private readonly avaliacaoService = inject(AvaliacaoService);
  private readonly usuarioService = inject(UsuarioService);

  protected readonly loading = signal(true);
  protected readonly totalCursos = signal(0);
  protected readonly totalDisciplinas = signal(0);
  protected readonly totalTemplates = signal(0);
  protected readonly totalAvaliacoes = signal(0);
  protected readonly totalUsuarios = signal(0);
  protected readonly recentAvaliacoes = signal<AvaliacaoResponse[]>([]);

  ngOnInit(): void {
    this.loadDashboard();
  }

  private loadDashboard(): void {
    this.loading.set(true);
    const isAdmin = this.auth.isAdmin();

    const avaliacoesObs = isAdmin
      ? this.avaliacaoService.listarGeralAdmin({ page: 0, size: 5, sort: 'id,desc' })
      : this.avaliacaoService.listarDoProprioAutor({ page: 0, size: 5, sort: 'id,desc' });

    const usuariosObs = isAdmin
      ? this.usuarioService.findAll({ page: 0, size: 1 }).pipe(catchError(() => of(null)))
      : of(null);

    forkJoin({
      cursos: this.cursoService.findAll({ page: 0, size: 1 }).pipe(catchError(() => of(null))),
      disciplinas: this.disciplinaService.findAll({ page: 0, size: 1 }).pipe(catchError(() => of(null))),
      templates: this.templateService.findAll({ page: 0, size: 1 }).pipe(catchError(() => of(null))),
      avaliacoes: avaliacoesObs.pipe(catchError(() => of(null))),
      usuarios: usuariosObs,
    }).subscribe((res) => {
      if (res.cursos) this.totalCursos.set(res.cursos.totalElements);
      if (res.disciplinas) this.totalDisciplinas.set(res.disciplinas.totalElements);
      if (res.templates) this.totalTemplates.set(res.templates.totalElements);
      if (res.avaliacoes) {
        this.totalAvaliacoes.set(res.avaliacoes.totalElements);
        this.recentAvaliacoes.set(res.avaliacoes.content);
      }
      if (res.usuarios) this.totalUsuarios.set(res.usuarios.totalElements);
      this.loading.set(false);
    });
  }

  protected totalExpected(av: AvaliacaoResponse): number {
    return av.quantidadeQuestoesMultiplaEscolha + av.quantidadeQuestoesAbertas;
  }

  protected isComplete(av: AvaliacaoResponse): boolean {
    return av.questoes.length === this.totalExpected(av) && this.totalExpected(av) > 0;
  }

  protected formatDate(isoDate: string): string {
    if (!isoDate) return '—';
    const [y, m, d] = isoDate.split('-');
    return d && m && y ? `${d}/${m}/${y}` : isoDate;
  }
}
