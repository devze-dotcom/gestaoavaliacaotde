import { Component, OnInit, computed, inject, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { Router, RouterLink } from '@angular/router';
import { finalize } from 'rxjs';
import {
  AvaliacaoRequest,
  AvaliacaoResponse,
  DisciplinaResponse,
  TIPOS_AVALIACAO,
  TipoAvaliacao,
} from '../../core/models/api.models';
import { AuthService } from '../../core/services/auth.service';
import { AvaliacaoService } from '../../core/services/avaliacao.service';
import { DisciplinaService } from '../../core/services/disciplina.service';
import { ToastService } from '../../core/services/toast.service';
import { PaginationComponent } from '../../shared/components/pagination/pagination.component';

@Component({
  selector: 'app-avaliacoes-list',
  standalone: true,
  imports: [FormsModule, RouterLink, PaginationComponent],
  template: `
    <div class="page-container">
      <div class="page-header">
        <div class="page-title-group">
          <h1>
            {{ auth.isAdmin() ? 'Gestão Geral de Avaliações' : 'Minhas Avaliações Elaboradas' }}
          </h1>
          <p>
            {{
              auth.isAdmin()
                ? 'Acompanhe, revise ou filtre por disciplina todas as avaliações do sistema'
                : 'Crie provas regulamentares, associe questões pontuadas e gere o PDF institucional'
            }}
          </p>
        </div>
        @if (auth.isAutor()) {
          <div class="page-actions">
            <button type="button" class="btn btn-primary" (click)="openCreateModal()">
              + Elaborar Nova Avaliação
            </button>
          </div>
        }
      </div>

      <div class="card">
        <div class="toolbar">
          <div class="toolbar-left">
            <label style="font-size: 0.84rem; font-weight: 600; color: var(--text-secondary)">
              Filtrar por Disciplina:
            </label>
            <select
              class="form-control"
              style="width: auto; min-width: 260px; padding: 6px 10px"
              [ngModel]="filterDisciplinaId()"
              (ngModelChange)="onFilterDisciplinaChange($event)"
            >
              <option [ngValue]="0">
                {{ auth.isAdmin() ? 'Todas as disciplinas (Listagem Geral)' : 'Todas as minhas avaliações' }}
              </option>
              @for (d of disciplinasFiltro(); track d.id) {
                <option [ngValue]="d.id">{{ d.nome }} ({{ d.cursoNome }})</option>
              }
            </select>
          </div>

          <div class="toolbar-right">
            <span class="badge badge-neutral">{{ activeModeLabel() }}</span>
            <button type="button" class="btn btn-secondary btn-sm" (click)="loadAvaliacoes()">
              Atualizar
            </button>
          </div>
        </div>

        @if (loading()) {
          <div class="loading-box">
            <div class="spinner"></div>
            <span>Carregando avaliações...</span>
          </div>
        } @else if (avaliacoes().length === 0) {
          <div class="empty-state">
            <h3>Nenhuma avaliação encontrada</h3>
            <p>
              {{
                auth.isAutor()
                  ? 'Clique em "+ Elaborar Nova Avaliação" para iniciar a montagem de uma prova.'
                  : 'Não há avaliações registradas para o filtro selecionado.'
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
                  <th>Semestre & Data</th>
                  <th>Autor / Docente</th>
                  <th>Valor</th>
                  <th>Status das Questões</th>
                  <th style="text-align: right">Ações</th>
                </tr>
              </thead>
              <tbody>
                @for (av of avaliacoes(); track av.id) {
                  <tr>
                    <td class="mono">#{{ av.id }}</td>
                    <td>
                      <span class="badge badge-blue">{{ av.tipo }}</span>
                    </td>
                    <td>
                      <strong>{{ av.disciplinaNome }}</strong>
                      <div style="font-size: 0.76rem; color: var(--text-muted)">
                        {{ av.cursoNome }}
                      </div>
                    </td>
                    <td>
                      <strong>{{ av.semestre }}</strong>
                      <div style="font-size: 0.76rem; color: var(--text-muted)">
                        Prova: {{ formatDate(av.dataAvaliacao) }}
                      </div>
                    </td>
                    <td>
                      <div>{{ av.docente }}</div>
                      <div style="font-size: 0.74rem; color: var(--text-muted)">
                        Autor: {{ av.autorNome }}
                      </div>
                    </td>
                    <td>
                      <strong>{{ av.valorAvaliacao.toFixed(2) }}</strong> pts
                    </td>
                    <td>
                      @if (isComplete(av)) {
                        <span class="badge badge-green">
                          Pronta ({{ av.questoes.length }}/{{ totalExpected(av) }} questões)
                        </span>
                      } @else {
                        <span class="badge badge-amber">
                          Pendente ({{ av.questoes.length }}/{{ totalExpected(av) }} questões)
                        </span>
                      }
                      <div style="font-size: 0.73rem; color: var(--text-muted); margin-top: 3px">
                        {{ av.quantidadeQuestoesMultiplaEscolha }} ME •
                        {{ av.quantidadeQuestoesAbertas }} Aberta(s)
                      </div>
                    </td>
                    <td class="actions-cell">
                      <a [routerLink]="['/avaliacoes', av.id]" class="btn btn-primary btn-sm">
                        Questões & PDF
                      </a>
                      @if (canModify(av)) {
                        <button
                          type="button"
                          class="btn btn-secondary btn-sm"
                          (click)="openEditModal(av)"
                        >
                          Editar
                        </button>
                        <button
                          type="button"
                          class="btn btn-danger-soft btn-sm"
                          (click)="deleteTarget.set(av)"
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

      <!-- Create / Edit Modal -->
      @if (modalOpen()) {
        <div class="modal-backdrop" (click)="modalOpen.set(false)">
          <div class="modal-panel modal-lg" (click)="$event.stopPropagation()">
            <div class="modal-header">
              <h2>
                {{
                  editingId()
                    ? 'Editar Cabeçalho da Avaliação #' + editingId()
                    : 'Elaborar Nova Avaliação Acadêmica'
                }}
              </h2>
              <button type="button" class="close-btn" (click)="modalOpen.set(false)">✕</button>
            </div>

            @if (disciplinasParaFormulario().length === 0) {
              <div class="modal-body">
                <div class="callout callout-warning">
                  <span>
                    Você ainda não possui disciplinas vinculadas ao seu perfil <strong>AUTOR</strong>. Solicite ao administrador o vínculo antes de criar avaliações.
                  </span>
                </div>
              </div>
              <div class="modal-footer">
                <button type="button" class="btn btn-secondary" (click)="modalOpen.set(false)">
                  Fechar
                </button>
              </div>
            } @else {
              <form (ngSubmit)="saveAvaliacao()">
                <div class="modal-body">
                  <div class="form-grid">
                    <div class="form-group col-span-2">
                      <label>Disciplina (Curso vinculado automático) <span class="req">*</span></label>
                      <select
                        name="disciplinaId"
                        class="form-control"
                        [ngModel]="form.disciplinaId"
                        (ngModelChange)="onFormDisciplinaChange($event)"
                        required
                      >
                        @for (d of disciplinasParaFormulario(); track d.id) {
                          <option [ngValue]="d.id">
                            {{ d.nome }} — Curso: {{ d.cursoNome }}
                          </option>
                        }
                      </select>
                    </div>

                    <div class="form-group col-span-2">
                      <label>Tipo Regulamentar da Avaliação <span class="req">*</span></label>
                      <select name="tipo" class="form-control" [(ngModel)]="form.tipo" required>
                        @for (t of tiposAvaliacao; track t.value) {
                          <option [ngValue]="t.value">{{ t.label }} ({{ t.value }})</option>
                        }
                      </select>
                    </div>

                    <div class="form-group">
                      <label>Semestre Letivo <span class="req">*</span></label>
                      <input
                        type="text"
                        name="semestre"
                        class="form-control"
                        placeholder="Ex: 2026.2"
                        [(ngModel)]="form.semestre"
                        required
                      />
                    </div>

                    <div class="form-group">
                      <label>Data da Avaliação <span class="req">*</span></label>
                      <input
                        type="date"
                        name="dataAvaliacao"
                        class="form-control"
                        [(ngModel)]="form.dataAvaliacao"
                        required
                      />
                    </div>

                    <div class="form-group col-span-2">
                      <label>Nome do Docente no Cabeçalho <span class="req">*</span></label>
                      <input
                        type="text"
                        name="docente"
                        class="form-control"
                        placeholder="Ex: Prof. Thiago de Lima Mariano"
                        [(ngModel)]="form.docente"
                        required
                      />
                    </div>

                    <div class="form-group">
                      <label>Valor Total da Avaliação (pts) <span class="req">*</span></label>
                      <input
                        type="number"
                        step="0.5"
                        min="0.5"
                        name="valorAvaliacao"
                        class="form-control"
                        [(ngModel)]="form.valorAvaliacao"
                        required
                      />
                    </div>

                    <div class="form-group">
                      <label>Total de Questões Configuradas</label>
                      <input
                        type="text"
                        class="form-control"
                        [value]="
                          (form.quantidadeQuestoesMultiplaEscolha || 0) +
                          (form.quantidadeQuestoesAbertas || 0) +
                          ' questão(ões)'
                        "
                        disabled
                      />
                    </div>

                    <div class="form-group">
                      <label>Qtd. Questões Múltipla Escolha <span class="req">*</span></label>
                      <input
                        type="number"
                        min="0"
                        name="qtdMultipla"
                        class="form-control"
                        [(ngModel)]="form.quantidadeQuestoesMultiplaEscolha"
                        required
                      />
                    </div>

                    <div class="form-group">
                      <label>Qtd. Questões Abertas <span class="req">*</span></label>
                      <input
                        type="number"
                        min="0"
                        name="qtdAbertas"
                        class="form-control"
                        [(ngModel)]="form.quantidadeQuestoesAbertas"
                        required
                      />
                    </div>
                  </div>

                  @if (
                    (form.quantidadeQuestoesMultiplaEscolha || 0) +
                      (form.quantidadeQuestoesAbertas || 0) <=
                    0
                  ) {
                    <div class="callout callout-danger">
                      <span>A avaliação deve possuir ao menos 1 questão (múltipla escolha ou aberta).</span>
                    </div>
                  }
                </div>

                <div class="modal-footer">
                  <button type="button" class="btn btn-secondary" (click)="modalOpen.set(false)">
                    Cancelar
                  </button>
                  <button
                    type="submit"
                    class="btn btn-primary"
                    [disabled]="saving() || !isFormValid()"
                  >
                    {{
                      saving()
                        ? 'Salvando...'
                        : editingId()
                          ? 'Salvar Alterações'
                          : 'Criar e Selecionar Questões →'
                    }}
                  </button>
                </div>
              </form>
            }
          </div>
        </div>
      }

      <!-- Delete Confirmation -->
      @if (deleteTarget(); as target) {
        <div class="modal-backdrop" (click)="deleteTarget.set(null)">
          <div class="modal-panel" style="max-width: 460px" (click)="$event.stopPropagation()">
            <div class="modal-header">
              <h2>Remover Avaliação #{{ target.id }}</h2>
              <button type="button" class="close-btn" (click)="deleteTarget.set(null)">✕</button>
            </div>
            <div class="modal-body">
              <p>
                Deseja excluir a avaliação <strong>{{ target.tipo }}</strong> da disciplina
                <strong>{{ target.disciplinaNome }}</strong> ({{ target.semestre }})?
              </p>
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
export class AvaliacoesListComponent implements OnInit {
  protected readonly auth = inject(AuthService);
  private readonly avaliacaoService = inject(AvaliacaoService);
  private readonly disciplinaService = inject(DisciplinaService);
  private readonly toast = inject(ToastService);
  private readonly router = inject(Router);

  protected readonly tiposAvaliacao = TIPOS_AVALIACAO;

  protected readonly todasDisciplinas = signal<DisciplinaResponse[]>([]);
  protected readonly avaliacoes = signal<AvaliacaoResponse[]>([]);
  protected readonly filterDisciplinaId = signal<number>(0);

  protected readonly loading = signal(true);
  protected readonly saving = signal(false);

  protected readonly page = signal(0);
  protected readonly size = signal(10);
  protected readonly totalElements = signal(0);
  protected readonly totalPages = signal(0);
  protected readonly first = signal(true);
  protected readonly last = signal(true);

  protected readonly modalOpen = signal(false);
  protected readonly editingId = signal<number | null>(null);
  protected readonly deleteTarget = signal<AvaliacaoResponse | null>(null);

  protected readonly disciplinasFiltro = computed(() => {
    const all = this.todasDisciplinas();
    if (this.auth.isAdmin()) return all;
    const myIds = new Set((this.auth.currentUser()?.disciplinas || []).map((d) => d.id));
    return all.filter((d) => myIds.has(d.id));
  });

  protected readonly disciplinasParaFormulario = computed(() => {
    if (this.editingId() && this.auth.isAdmin()) {
      return this.todasDisciplinas();
    }
    return this.disciplinasFiltro();
  });

  protected readonly activeModeLabel = computed(() => {
    const hasDisc = this.filterDisciplinaId() > 0;
    if (this.auth.isAdmin()) {
      return hasDisc ? 'Modo: Por Disciplina (ADMIN)' : 'Modo: Geral (ADMIN)';
    }
    return hasDisc ? 'Modo: Disciplina / Autor' : 'Modo: Avaliações do Autor';
  });

  protected form: AvaliacaoRequest = {
    cursoId: 0,
    disciplinaId: 0,
    semestre: '2026.2',
    docente: '',
    dataAvaliacao: this.todayIso(),
    tipo: 'AV2',
    valorAvaliacao: 10,
    quantidadeQuestoesMultiplaEscolha: 2,
    quantidadeQuestoesAbertas: 1,
  };

  ngOnInit(): void {
    this.disciplinaService.findAll({ page: 0, size: 100, sort: 'nome,asc' }).subscribe({
      next: (res) => this.todasDisciplinas.set(res.content),
    });
    if (this.auth.isAutor()) {
      this.auth.ensureProfileLoaded();
    }
    this.loadAvaliacoes();
  }

  protected loadAvaliacoes(): void {
    this.loading.set(true);
    const query = { page: this.page(), size: this.size(), sort: 'id,desc' };
    const discId = this.filterDisciplinaId();

    const obs = this.auth.isAdmin()
      ? discId > 0
        ? this.avaliacaoService.listarPorDisciplinaAdmin(discId, query)
        : this.avaliacaoService.listarGeralAdmin(query)
      : discId > 0
        ? this.avaliacaoService.listarPorDisciplinaDoAutor(discId, query)
        : this.avaliacaoService.listarDoProprioAutor(query);

    obs.pipe(finalize(() => this.loading.set(false))).subscribe({
      next: (res) => {
        this.avaliacoes.set(res.content);
        this.page.set(res.page);
        this.size.set(res.size);
        this.totalElements.set(res.totalElements);
        this.totalPages.set(res.totalPages);
        this.first.set(res.first);
        this.last.set(res.last);
      },
      error: (err) => this.toast.apiError(err, 'Erro ao carregar avaliações.'),
    });
  }

  protected onFilterDisciplinaChange(id: number): void {
    this.filterDisciplinaId.set(Number(id));
    this.page.set(0);
    this.loadAvaliacoes();
  }

  protected onPageChange(p: number): void {
    this.page.set(p);
    this.loadAvaliacoes();
  }

  protected onSizeChange(s: number): void {
    this.size.set(s);
    this.page.set(0);
    this.loadAvaliacoes();
  }

  protected totalExpected(av: AvaliacaoResponse): number {
    return av.quantidadeQuestoesMultiplaEscolha + av.quantidadeQuestoesAbertas;
  }

  protected isComplete(av: AvaliacaoResponse): boolean {
    return av.questoes.length === this.totalExpected(av) && this.totalExpected(av) > 0;
  }

  protected canModify(av: AvaliacaoResponse): boolean {
    return this.auth.isAdmin() || av.autorId === this.auth.currentUser()?.id;
  }

  protected formatDate(isoDate: string): string {
    if (!isoDate) return '—';
    const [y, m, d] = isoDate.split('-');
    return d && m && y ? `${d}/${m}/${y}` : isoDate;
  }

  protected openCreateModal(): void {
    this.editingId.set(null);
    const list = this.disciplinasParaFormulario();
    const firstDisc = list[0];
    const userName = this.auth.currentUser()?.nome || '';

    this.form = {
      cursoId: firstDisc?.cursoId || 0,
      disciplinaId: firstDisc?.id || 0,
      semestre: '2026.2',
      docente: userName ? `Prof(a). ${userName}` : '',
      dataAvaliacao: this.todayIso(),
      tipo: 'AV2' as TipoAvaliacao,
      valorAvaliacao: 10,
      quantidadeQuestoesMultiplaEscolha: 2,
      quantidadeQuestoesAbertas: 1,
    };
    this.modalOpen.set(true);
  }

  protected openEditModal(av: AvaliacaoResponse): void {
    this.editingId.set(av.id);
    this.form = {
      cursoId: av.cursoId,
      disciplinaId: av.disciplinaId,
      semestre: av.semestre,
      docente: av.docente,
      dataAvaliacao: av.dataAvaliacao,
      tipo: av.tipo,
      valorAvaliacao: av.valorAvaliacao,
      quantidadeQuestoesMultiplaEscolha: av.quantidadeQuestoesMultiplaEscolha,
      quantidadeQuestoesAbertas: av.quantidadeQuestoesAbertas,
    };
    this.modalOpen.set(true);
  }

  protected onFormDisciplinaChange(discId: number): void {
    const numId = Number(discId);
    this.form.disciplinaId = numId;
    const found = this.todasDisciplinas().find((d) => d.id === numId);
    if (found) {
      this.form.cursoId = found.cursoId;
    }
  }

  protected isFormValid(): boolean {
    const totalQ =
      Number(this.form.quantidadeQuestoesMultiplaEscolha || 0) +
      Number(this.form.quantidadeQuestoesAbertas || 0);
    return (
      !!this.form.cursoId &&
      !!this.form.disciplinaId &&
      this.form.semestre.trim().length > 0 &&
      this.form.docente.trim().length > 0 &&
      !!this.form.dataAvaliacao &&
      Number(this.form.valorAvaliacao) > 0 &&
      totalQ >= 1
    );
  }

  protected saveAvaliacao(): void {
    if (!this.isFormValid()) return;
    this.saving.set(true);

    const payload: AvaliacaoRequest = {
      cursoId: Number(this.form.cursoId),
      disciplinaId: Number(this.form.disciplinaId),
      semestre: this.form.semestre.trim(),
      docente: this.form.docente.trim(),
      dataAvaliacao: this.form.dataAvaliacao,
      tipo: this.form.tipo,
      valorAvaliacao: Number(this.form.valorAvaliacao),
      quantidadeQuestoesMultiplaEscolha: Number(this.form.quantidadeQuestoesMultiplaEscolha),
      quantidadeQuestoesAbertas: Number(this.form.quantidadeQuestoesAbertas),
    };

    const id = this.editingId();
    const obs = id
      ? this.avaliacaoService.update(id, payload)
      : this.avaliacaoService.create(payload);

    obs.pipe(finalize(() => this.saving.set(false))).subscribe({
      next: (saved) => {
        this.modalOpen.set(false);
        if (id) {
          this.toast.success('Avaliação atualizada com sucesso!');
          this.loadAvaliacoes();
        } else {
          this.toast.success('Avaliação criada! Associe agora as questões da prova.');
          void this.router.navigate(['/avaliacoes', saved.id]);
        }
      },
      error: (err) => this.toast.apiError(err, 'Não foi possível salvar a avaliação.'),
    });
  }

  protected executeDelete(av: AvaliacaoResponse): void {
    this.saving.set(true);
    this.avaliacaoService
      .delete(av.id)
      .pipe(finalize(() => this.saving.set(false)))
      .subscribe({
        next: (res) => {
          this.toast.success(res.mensagem || 'Avaliação removida com sucesso!');
          this.deleteTarget.set(null);
          this.loadAvaliacoes();
        },
        error: (err) => this.toast.apiError(err, 'Não foi possível remover a avaliação.'),
      });
  }

  private todayIso(): string {
    return new Date().toISOString().slice(0, 10);
  }
}
