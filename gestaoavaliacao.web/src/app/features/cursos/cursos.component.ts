import { Component, OnInit, inject, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { RouterLink } from '@angular/router';
import { finalize } from 'rxjs';
import {
  CursoRequest,
  CursoResponse,
  FORMATOS_AULA,
  FormatoAula,
} from '../../core/models/api.models';
import { AuthService } from '../../core/services/auth.service';
import { CursoService } from '../../core/services/curso.service';
import { ToastService } from '../../core/services/toast.service';
import { PaginationComponent } from '../../shared/components/pagination/pagination.component';

@Component({
  selector: 'app-cursos',
  standalone: true,
  imports: [FormsModule, RouterLink, PaginationComponent],
  template: `
    <div class="page-container">
      <div class="page-header">
        <div class="page-title-group">
          <h1>Gestão de Cursos</h1>
          <p>Catálogo de cursos de graduação e tecnologia da instituição</p>
        </div>
        @if (auth.isAdmin()) {
          <div class="page-actions">
            <button type="button" class="btn btn-primary" (click)="openCreateModal()">
              + Novo Curso
            </button>
          </div>
        }
      </div>

      <div class="card">
        <div class="toolbar">
          <div class="toolbar-left">
            <label style="font-size: 0.82rem; font-weight: 600; color: var(--text-secondary)">
              Ordenar por:
            </label>
            <select
              class="form-control"
              style="width: auto; padding: 6px 10px"
              [ngModel]="sort()"
              (ngModelChange)="onSortChange($event)"
            >
              <option value="id,asc">ID (Crescente)</option>
              <option value="id,desc">ID (Decrescente)</option>
              <option value="nome,asc">Nome (A–Z)</option>
              <option value="nome,desc">Nome (Z–A)</option>
            </select>
          </div>
          <div class="toolbar-right">
            <button type="button" class="btn btn-secondary btn-sm" (click)="loadCursos()">
              Atualizar
            </button>
          </div>
        </div>

        @if (loading()) {
          <div class="loading-box">
            <div class="spinner"></div>
            <span>Carregando cursos...</span>
          </div>
        } @else if (cursos().length === 0) {
          <div class="empty-state">
            <h3>Nenhum curso cadastrado</h3>
            <p>Cadastre cursos para vincular disciplinas, docentes autores e avaliações.</p>
          </div>
        } @else {
          <div class="table-wrapper">
            <table class="data-table">
              <thead>
                <tr>
                  <th>ID</th>
                  <th>Nome do Curso</th>
                  <th>Descrição</th>
                  <th>Formato de Aula</th>
                  <th style="text-align: right">Ações</th>
                </tr>
              </thead>
              <tbody>
                @for (c of cursos(); track c.id) {
                  <tr>
                    <td class="mono">#{{ c.id }}</td>
                    <td><strong>{{ c.nome }}</strong></td>
                    <td style="color: var(--text-secondary); max-width: 400px">
                      {{ c.descricao || '—' }}
                    </td>
                    <td>
                      <span
                        class="badge"
                        [class.badge-blue]="c.formatoAula === 'PRESENCIAL'"
                        [class.badge-green]="c.formatoAula === 'EAD'"
                        [class.badge-amber]="c.formatoAula === 'SEMI-PRESENCIAL'"
                      >
                        {{ c.formatoAula }}
                      </span>
                    </td>
                    <td class="actions-cell">
                      <a
                        [routerLink]="['/disciplinas']"
                        [queryParams]="{ cursoId: c.id }"
                        class="btn btn-soft btn-sm"
                      >
                        Disciplinas
                      </a>
                      @if (auth.isAdmin()) {
                        <button
                          type="button"
                          class="btn btn-secondary btn-sm"
                          (click)="openEditModal(c)"
                        >
                          Editar
                        </button>
                        <button
                          type="button"
                          class="btn btn-danger-soft btn-sm"
                          (click)="confirmDelete(c)"
                        >
                          Excluir
                        </button>
                      }
                    </td>
                  </tr>
                }
              </tbody>
            </table>
          </div>

          <app-pagination
            [page]="page()"
            [size]="size()"
            [totalElements]="totalElements()"
            [totalPages]="totalPages()"
            [first]="first()"
            [last]="last()"
            (pageChange)="onPageChange($event)"
            (sizeChange)="onSizeChange($event)"
          />
        }
      </div>

      @if (modalOpen()) {
        <div class="modal-backdrop" (click)="closeModal()">
          <div class="modal-panel" (click)="$event.stopPropagation()">
            <div class="modal-header">
              <h2>{{ editingId() ? 'Editar Curso #' + editingId() : 'Cadastrar Novo Curso' }}</h2>
              <button type="button" class="close-btn" (click)="closeModal()">✕</button>
            </div>
            <form (ngSubmit)="saveCurso()">
              <div class="modal-body">
                <div class="form-group">
                  <label>Nome do Curso <span class="req">*</span></label>
                  <input
                    type="text"
                    name="nome"
                    class="form-control"
                    placeholder="Ex: Engenharia de Software"
                    [(ngModel)]="form.nome"
                    required
                    minlength="2"
                  />
                </div>

                <div class="form-group">
                  <label>Formato de Aula <span class="req">*</span></label>
                  <select
                    name="formatoAula"
                    class="form-control"
                    [(ngModel)]="form.formatoAula"
                    required
                  >
                    @for (f of formatos; track f.value) {
                      <option [ngValue]="f.value">{{ f.label }}</option>
                    }
                  </select>
                </div>

                <div class="form-group">
                  <label>Descrição</label>
                  <textarea
                    name="descricao"
                    class="form-control"
                    placeholder="Descrição institucional do curso"
                    [(ngModel)]="form.descricao"
                  ></textarea>
                </div>
              </div>
              <div class="modal-footer">
                <button type="button" class="btn btn-secondary" (click)="closeModal()">
                  Cancelar
                </button>
                <button
                  type="submit"
                  class="btn btn-primary"
                  [disabled]="saving() || form.nome.trim().length < 2"
                >
                  {{ saving() ? 'Salvando...' : 'Salvar Curso' }}
                </button>
              </div>
            </form>
          </div>
        </div>
      }

      @if (deleteTarget(); as target) {
        <div class="modal-backdrop" (click)="deleteTarget.set(null)">
          <div class="modal-panel" style="max-width: 460px" (click)="$event.stopPropagation()">
            <div class="modal-header">
              <h2>Confirmar Exclusão</h2>
              <button type="button" class="close-btn" (click)="deleteTarget.set(null)">✕</button>
            </div>
            <div class="modal-body">
              <p>
                Deseja remover o curso <strong>{{ target.nome }}</strong>?
              </p>
              <div class="callout callout-warning">
                <span>
                  Cursos que possuam disciplinas, avaliações ou usuários vinculados têm sua exclusão bloqueada pela API para preservar a integridade referencial.
                </span>
              </div>
            </div>
            <div class="modal-footer">
              <button type="button" class="btn btn-secondary" (click)="deleteTarget.set(null)">
                Cancelar
              </button>
              <button
                type="button"
                class="btn btn-danger"
                [disabled]="saving()"
                (click)="executeDelete(target)"
              >
                {{ saving() ? 'Removendo...' : 'Confirmar Exclusão' }}
              </button>
            </div>
          </div>
        </div>
      }
    </div>
  `,
})
export class CursosComponent implements OnInit {
  protected readonly auth = inject(AuthService);
  private readonly cursoService = inject(CursoService);
  private readonly toast = inject(ToastService);

  protected readonly formatos = FORMATOS_AULA;

  protected readonly cursos = signal<CursoResponse[]>([]);
  protected readonly loading = signal(true);
  protected readonly saving = signal(false);

  protected readonly page = signal(0);
  protected readonly size = signal(10);
  protected readonly sort = signal('id,asc');
  protected readonly totalElements = signal(0);
  protected readonly totalPages = signal(0);
  protected readonly first = signal(true);
  protected readonly last = signal(true);

  protected readonly modalOpen = signal(false);
  protected readonly editingId = signal<number | null>(null);
  protected readonly deleteTarget = signal<CursoResponse | null>(null);

  protected form: CursoRequest = {
    nome: '',
    descricao: '',
    formatoAula: 'PRESENCIAL',
  };

  ngOnInit(): void {
    this.loadCursos();
  }

  protected loadCursos(): void {
    this.loading.set(true);
    this.cursoService
      .findAll({ page: this.page(), size: this.size(), sort: this.sort() })
      .pipe(finalize(() => this.loading.set(false)))
      .subscribe({
        next: (res) => {
          this.cursos.set(res.content);
          this.page.set(res.page);
          this.size.set(res.size);
          this.totalElements.set(res.totalElements);
          this.totalPages.set(res.totalPages);
          this.first.set(res.first);
          this.last.set(res.last);
        },
        error: (err) => this.toast.apiError(err, 'Erro ao carregar cursos.'),
      });
  }

  protected onPageChange(p: number): void {
    this.page.set(p);
    this.loadCursos();
  }

  protected onSizeChange(s: number): void {
    this.size.set(s);
    this.page.set(0);
    this.loadCursos();
  }

  protected onSortChange(s: string): void {
    this.sort.set(s);
    this.page.set(0);
    this.loadCursos();
  }

  protected openCreateModal(): void {
    this.editingId.set(null);
    this.form = { nome: '', descricao: '', formatoAula: 'PRESENCIAL' as FormatoAula };
    this.modalOpen.set(true);
  }

  protected openEditModal(c: CursoResponse): void {
    this.editingId.set(c.id);
    this.form = {
      nome: c.nome,
      descricao: c.descricao || '',
      formatoAula: c.formatoAula,
    };
    this.modalOpen.set(true);
  }

  protected closeModal(): void {
    this.modalOpen.set(false);
  }

  protected saveCurso(): void {
    if (this.form.nome.trim().length < 2) return;
    this.saving.set(true);
    const payload: CursoRequest = {
      nome: this.form.nome.trim(),
      descricao: this.form.descricao?.trim() || '',
      formatoAula: this.form.formatoAula,
    };

    const id = this.editingId();
    const obs = id ? this.cursoService.update(id, payload) : this.cursoService.create(payload);

    obs.pipe(finalize(() => this.saving.set(false))).subscribe({
      next: () => {
        this.toast.success(id ? 'Curso atualizado com sucesso!' : 'Curso criado com sucesso!');
        this.modalOpen.set(false);
        this.loadCursos();
      },
      error: (err) => this.toast.apiError(err, 'Não foi possível salvar o curso.'),
    });
  }

  protected confirmDelete(c: CursoResponse): void {
    this.deleteTarget.set(c);
  }

  protected executeDelete(c: CursoResponse): void {
    this.saving.set(true);
    this.cursoService
      .delete(c.id)
      .pipe(finalize(() => this.saving.set(false)))
      .subscribe({
        next: (res) => {
          this.toast.success(res.mensagem || 'Curso removido com sucesso!');
          this.deleteTarget.set(null);
          this.loadCursos();
        },
        error: (err) => this.toast.apiError(err, 'Não foi possível remover o curso.'),
      });
  }
}
