import { Component, OnInit, inject, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { ActivatedRoute, RouterLink } from '@angular/router';
import { finalize } from 'rxjs';
import {
  CursoResponse,
  DisciplinaRequest,
  DisciplinaResponse,
  TURNOS_DISCIPLINA,
} from '../../core/models/api.models';
import { AuthService } from '../../core/services/auth.service';
import { CursoService } from '../../core/services/curso.service';
import { DisciplinaService } from '../../core/services/disciplina.service';
import { ToastService } from '../../core/services/toast.service';
import { PaginationComponent } from '../../shared/components/pagination/pagination.component';

@Component({
  selector: 'app-disciplinas',
  standalone: true,
  imports: [FormsModule, RouterLink, PaginationComponent],
  template: `
    <div class="page-container">
      <div class="page-header">
        <div class="page-title-group">
          <h1>Gestão de Disciplinas</h1>
          <p>Grade curricular de disciplinas vinculadas aos cursos da instituição</p>
        </div>
        @if (auth.isAdmin()) {
          <div class="page-actions">
            <button type="button" class="btn btn-primary" (click)="openCreateModal()">
              + Nova Disciplina
            </button>
          </div>
        }
      </div>

      <div class="card">
        <div class="toolbar">
          <div class="toolbar-left">
            <label style="font-size: 0.82rem; font-weight: 600; color: var(--text-secondary)">
              Filtrar por Curso:
            </label>
            <select
              class="form-control"
              style="width: auto; min-width: 240px; padding: 6px 10px"
              [ngModel]="selectedCursoId()"
              (ngModelChange)="onCursoFilterChange($event)"
            >
              <option [ngValue]="0">Todos os cursos</option>
              @for (c of cursos(); track c.id) {
                <option [ngValue]="c.id">{{ c.nome }}</option>
              }
            </select>

            <select
              class="form-control"
              style="width: auto; padding: 6px 10px"
              [ngModel]="sort()"
              (ngModelChange)="onSortChange($event)"
            >
              <option value="id,asc">ID (Crescente)</option>
              <option value="nome,asc">Nome (A–Z)</option>
              <option value="cargaHoraria,desc">Maior Carga Horária</option>
            </select>
          </div>

          <div class="toolbar-right">
            <button type="button" class="btn btn-secondary btn-sm" (click)="loadDisciplinas()">
              Atualizar
            </button>
          </div>
        </div>

        @if (loading()) {
          <div class="loading-box">
            <div class="spinner"></div>
            <span>Carregando disciplinas...</span>
          </div>
        } @else if (disciplinas().length === 0) {
          <div class="empty-state">
            <h3>Nenhuma disciplina encontrada</h3>
            <p>Não há disciplinas cadastradas para o filtro selecionado.</p>
          </div>
        } @else {
          <div class="table-wrapper">
            <table class="data-table">
              <thead>
                <tr>
                  <th>ID</th>
                  <th>Disciplina</th>
                  <th>Curso Vinculado</th>
                  <th>Carga Horária</th>
                  <th>Turno</th>
                  <th style="text-align: right">Ações</th>
                </tr>
              </thead>
              <tbody>
                @for (d of disciplinas(); track d.id) {
                  <tr>
                    <td class="mono">#{{ d.id }}</td>
                    <td>
                      <strong>{{ d.nome }}</strong>
                      @if (d.descricao) {
                        <div style="font-size: 0.78rem; color: var(--text-muted); max-width: 340px">
                          {{ d.descricao }}
                        </div>
                      }
                    </td>
                    <td><span class="badge badge-neutral">{{ d.cursoNome }}</span></td>
                    <td><strong>{{ d.cargaHoraria }}h</strong></td>
                    <td>
                      <span
                        class="badge"
                        [class.badge-amber]="d.turno === 'VESPERTINO'"
                        [class.badge-purple]="d.turno === 'NOTURNO'"
                      >
                        {{ d.turno }}
                      </span>
                    </td>
                    <td class="actions-cell">
                      @if (auth.isLinkedToDisciplina(d.id)) {
                        <a
                          [routerLink]="['/questoes']"
                          [queryParams]="{ disciplinaId: d.id }"
                          class="btn btn-soft btn-sm"
                        >
                          Questões
                        </a>
                      }
                      @if (auth.isAdmin()) {
                        <button
                          type="button"
                          class="btn btn-secondary btn-sm"
                          (click)="openEditModal(d)"
                        >
                          Editar
                        </button>
                        <button
                          type="button"
                          class="btn btn-danger-soft btn-sm"
                          (click)="deleteTarget.set(d)"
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
        <div class="modal-backdrop" (click)="modalOpen.set(false)">
          <div class="modal-panel" (click)="$event.stopPropagation()">
            <div class="modal-header">
              <h2>
                {{ editingId() ? 'Editar Disciplina #' + editingId() : 'Nova Disciplina' }}
              </h2>
              <button type="button" class="close-btn" (click)="modalOpen.set(false)">✕</button>
            </div>
            <form (ngSubmit)="saveDisciplina()">
              <div class="modal-body">
                <div class="form-grid">
                  <div class="form-group col-span-2">
                    <label>Curso <span class="req">*</span></label>
                    <select
                      name="cursoId"
                      class="form-control"
                      [(ngModel)]="form.cursoId"
                      required
                    >
                      <option [ngValue]="0" disabled>Selecione o curso...</option>
                      @for (c of cursos(); track c.id) {
                        <option [ngValue]="c.id">{{ c.nome }} ({{ c.formatoAula }})</option>
                      }
                    </select>
                  </div>

                  <div class="form-group col-span-2">
                    <label>Nome da Disciplina <span class="req">*</span></label>
                    <input
                      type="text"
                      name="nome"
                      class="form-control"
                      placeholder="Ex: Programação Backend"
                      [(ngModel)]="form.nome"
                      required
                    />
                  </div>

                  <div class="form-group">
                    <label>Carga Horária (horas) <span class="req">*</span></label>
                    <input
                      type="number"
                      name="cargaHoraria"
                      class="form-control"
                      min="1"
                      [(ngModel)]="form.cargaHoraria"
                      required
                    />
                  </div>

                  <div class="form-group">
                    <label>Turno <span class="req">*</span></label>
                    <select name="turno" class="form-control" [(ngModel)]="form.turno" required>
                      @for (t of turnos; track t.value) {
                        <option [ngValue]="t.value">{{ t.label }}</option>
                      }
                    </select>
                  </div>

                  <div class="form-group col-span-2">
                    <label>Ementa / Descrição</label>
                    <textarea
                      name="descricao"
                      class="form-control"
                      placeholder="Resumo da ementa da disciplina"
                      [(ngModel)]="form.descricao"
                    ></textarea>
                  </div>
                </div>
              </div>
              <div class="modal-footer">
                <button type="button" class="btn btn-secondary" (click)="modalOpen.set(false)">
                  Cancelar
                </button>
                <button
                  type="submit"
                  class="btn btn-primary"
                  [disabled]="
                    saving() ||
                    form.nome.trim().length < 2 ||
                    !form.cursoId ||
                    form.cargaHoraria <= 0
                  "
                >
                  {{ saving() ? 'Salvando...' : 'Salvar Disciplina' }}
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
                Deseja remover a disciplina <strong>{{ target.nome }}</strong>?
              </p>
              <div class="callout callout-warning">
                <span>
                  Disciplinas com questões, avaliações ou docentes associados não podem ser excluídas.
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
export class DisciplinasComponent implements OnInit {
  protected readonly auth = inject(AuthService);
  private readonly disciplinaService = inject(DisciplinaService);
  private readonly cursoService = inject(CursoService);
  private readonly toast = inject(ToastService);
  private readonly route = inject(ActivatedRoute);

  protected readonly turnos = TURNOS_DISCIPLINA;

  protected readonly cursos = signal<CursoResponse[]>([]);
  protected readonly disciplinas = signal<DisciplinaResponse[]>([]);
  protected readonly selectedCursoId = signal<number>(0);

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
  protected readonly deleteTarget = signal<DisciplinaResponse | null>(null);

  protected form: DisciplinaRequest = {
    nome: '',
    descricao: '',
    cargaHoraria: 60,
    turno: 'NOTURNO',
    cursoId: 0,
  };

  ngOnInit(): void {
    const qCurso = Number(this.route.snapshot.queryParamMap.get('cursoId') || 0);
    if (qCurso > 0) {
      this.selectedCursoId.set(qCurso);
    }

    this.cursoService.findAll({ page: 0, size: 100, sort: 'nome,asc' }).subscribe({
      next: (res) => this.cursos.set(res.content),
    });

    this.loadDisciplinas();
  }

  protected loadDisciplinas(): void {
    this.loading.set(true);
    const query = { page: this.page(), size: this.size(), sort: this.sort() };
    const cursoId = this.selectedCursoId();

    const obs =
      cursoId > 0
        ? this.disciplinaService.findByCurso(cursoId, query)
        : this.disciplinaService.findAll(query);

    obs.pipe(finalize(() => this.loading.set(false))).subscribe({
      next: (res) => {
        this.disciplinas.set(res.content);
        this.page.set(res.page);
        this.size.set(res.size);
        this.totalElements.set(res.totalElements);
        this.totalPages.set(res.totalPages);
        this.first.set(res.first);
        this.last.set(res.last);
      },
      error: (err) => this.toast.apiError(err, 'Erro ao carregar disciplinas.'),
    });
  }

  protected onCursoFilterChange(cursoId: number): void {
    this.selectedCursoId.set(Number(cursoId));
    this.page.set(0);
    this.loadDisciplinas();
  }

  protected onPageChange(p: number): void {
    this.page.set(p);
    this.loadDisciplinas();
  }

  protected onSizeChange(s: number): void {
    this.size.set(s);
    this.page.set(0);
    this.loadDisciplinas();
  }

  protected onSortChange(s: string): void {
    this.sort.set(s);
    this.page.set(0);
    this.loadDisciplinas();
  }

  protected openCreateModal(): void {
    this.editingId.set(null);
    const defaultCurso = this.selectedCursoId() || this.cursos()[0]?.id || 0;
    this.form = {
      nome: '',
      descricao: '',
      cargaHoraria: 60,
      turno: 'NOTURNO',
      cursoId: defaultCurso,
    };
    this.modalOpen.set(true);
  }

  protected openEditModal(d: DisciplinaResponse): void {
    this.editingId.set(d.id);
    this.form = {
      nome: d.nome,
      descricao: d.descricao || '',
      cargaHoraria: d.cargaHoraria,
      turno: d.turno,
      cursoId: d.cursoId,
    };
    this.modalOpen.set(true);
  }

  protected saveDisciplina(): void {
    if (this.form.nome.trim().length < 2 || !this.form.cursoId) return;
    this.saving.set(true);
    const payload: DisciplinaRequest = {
      nome: this.form.nome.trim(),
      descricao: this.form.descricao?.trim() || '',
      cargaHoraria: Number(this.form.cargaHoraria),
      turno: this.form.turno,
      cursoId: Number(this.form.cursoId),
    };

    const id = this.editingId();
    const obs = id
      ? this.disciplinaService.update(id, payload)
      : this.disciplinaService.create(payload);

    obs.pipe(finalize(() => this.saving.set(false))).subscribe({
      next: () => {
        this.toast.success(
          id ? 'Disciplina atualizada com sucesso!' : 'Disciplina cadastrada com sucesso!'
        );
        this.modalOpen.set(false);
        this.loadDisciplinas();
      },
      error: (err) => this.toast.apiError(err, 'Não foi possível salvar a disciplina.'),
    });
  }

  protected executeDelete(d: DisciplinaResponse): void {
    this.saving.set(true);
    this.disciplinaService
      .delete(d.id)
      .pipe(finalize(() => this.saving.set(false)))
      .subscribe({
        next: (res) => {
          this.toast.success(res.mensagem || 'Disciplina removida com sucesso!');
          this.deleteTarget.set(null);
          this.loadDisciplinas();
        },
        error: (err) => this.toast.apiError(err, 'Não foi possível remover a disciplina.'),
      });
  }
}
