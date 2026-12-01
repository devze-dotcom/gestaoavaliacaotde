import { Component, OnInit, inject, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { ActivatedRoute } from '@angular/router';
import { finalize } from 'rxjs';
import {
  ItemResumo,
  NIVEIS_DIFICULDADE,
  NivelDificuldade,
  QuestaoRequest,
  QuestaoResponse,
  TIPOS_QUESTAO,
  TipoQuestao,
} from '../../core/models/api.models';
import { AuthService } from '../../core/services/auth.service';
import { DisciplinaService } from '../../core/services/disciplina.service';
import { QuestaoService } from '../../core/services/questao.service';
import { ToastService } from '../../core/services/toast.service';
import { PaginationComponent } from '../../shared/components/pagination/pagination.component';

@Component({
  selector: 'app-questoes',
  standalone: true,
  imports: [FormsModule, PaginationComponent],
  template: `
    <div class="page-container">
      <div class="page-header">
        <div class="page-title-group">
          <h1>Banco de Questões</h1>
          <p>Elabore e organize questões abertas e de múltipla escolha por disciplina</p>
        </div>
        @if (auth.isAutor() && selectedDisciplinaId() > 0) {
          <div class="page-actions">
            <button type="button" class="btn btn-primary" (click)="openCreateModal()">
              + Nova Questão
            </button>
          </div>
        }
      </div>

      @if (auth.isAdmin()) {
        <div class="callout callout-info">
          <span>
            Perfil <strong>ADMIN</strong>: você pode consultar, revisar, editar ou remover questões de qualquer disciplina. A elaboração de novas questões é exclusiva de docentes com perfil <strong>AUTOR</strong> vinculados à disciplina.
          </span>
        </div>
      }

      @if (disciplinasDisponiveis().length === 0 && !loadingDisciplinas()) {
        <div class="card">
          <div class="empty-state">
            <h3>Nenhuma disciplina habilitada</h3>
            <p>
              {{
                auth.isAutor()
                  ? 'Seu perfil AUTOR ainda não está vinculado a nenhuma disciplina. Solicite ao ADMIN a associação em Usuários & Vínculos.'
                  : 'Cadastre ao menos uma disciplina para consultar o banco de questões.'
              }}
            </p>
          </div>
        </div>
      } @else {
        <div class="card">
          <div class="toolbar">
            <div class="toolbar-left">
              <label style="font-size: 0.84rem; font-weight: 700; color: var(--text-primary)">
                Disciplina:
              </label>
              <select
                class="form-control"
                style="width: auto; min-width: 280px; padding: 7px 12px"
                [ngModel]="selectedDisciplinaId()"
                (ngModelChange)="onDisciplinaChange($event)"
              >
                @for (d of disciplinasDisponiveis(); track d.id) {
                  <option [ngValue]="d.id">{{ d.nome }}</option>
                }
              </select>
            </div>

            <div class="toolbar-right">
              <button type="button" class="btn btn-secondary btn-sm" (click)="loadQuestoes()">
                Atualizar
              </button>
            </div>
          </div>

          @if (loading()) {
            <div class="loading-box">
              <div class="spinner"></div>
              <span>Carregando questões da disciplina...</span>
            </div>
          } @else if (questoes().length === 0) {
            <div class="empty-state">
              <h3>Nenhuma questão cadastrada nesta disciplina</h3>
              <p>
                {{
                  auth.isAutor()
                    ? 'Clique em "+ Nova Questão" para adicionar questões abertas ou de múltipla escolha.'
                    : 'Os docentes autores ainda não cadastraram questões para esta disciplina.'
                }}
              </p>
            </div>
          } @else {
            <div class="questions-list">
              @for (q of questoes(); track q.id) {
                <div class="question-card">
                  <div class="q-top">
                    <div class="q-badges">
                      <span class="mono q-id">#{{ q.id }}</span>
                      <span
                        class="badge"
                        [class.badge-blue]="q.tipo === 'MULTIPLA_ESCOLHA'"
                        [class.badge-purple]="q.tipo === 'ABERTA'"
                      >
                        {{ q.tipo === 'MULTIPLA_ESCOLHA' ? 'Múltipla Escolha' : 'Questão Aberta' }}
                      </span>
                      <span
                        class="badge"
                        [class.badge-green]="q.nivelDificuldade === 'FACIL'"
                        [class.badge-amber]="q.nivelDificuldade === 'MEDIA'"
                        [class.badge-red]="q.nivelDificuldade === 'DIFICIL'"
                      >
                        Dificuldade: {{ formatNivel(q.nivelDificuldade) }}
                      </span>
                      <span class="q-author">Autor: {{ q.autorNome }}</span>
                    </div>

                    @if (canModify(q)) {
                      <div class="q-actions">
                        <button
                          type="button"
                          class="btn btn-secondary btn-sm"
                          (click)="openEditModal(q)"
                        >
                          Editar
                        </button>
                        <button
                          type="button"
                          class="btn btn-danger-soft btn-sm"
                          (click)="deleteTarget.set(q)"
                        >
                          Excluir
                        </button>
                      </div>
                    }
                  </div>

                  <p class="q-statement">{{ q.descricao }}</p>

                  @if (q.tipo === 'MULTIPLA_ESCOLHA' && q.opcoes.length > 0) {
                    <div class="options-grid">
                      @for (op of q.opcoes; track $index; let idx = $index) {
                        <div class="option-row" [class.correct]="isOptionCorrect(q, idx, op)">
                          <span class="opt-letter">{{ letterFor(idx) }}</span>
                          <span class="opt-text">{{ op }}</span>
                          @if (isOptionCorrect(q, idx, op)) {
                            <span class="badge badge-green" style="margin-left: auto">Gabarito</span>
                          }
                        </div>
                      }
                    </div>
                  }
                </div>
              }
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
      }

      <!-- Create / Edit Modal -->
      @if (modalOpen()) {
        <div class="modal-backdrop" (click)="modalOpen.set(false)">
          <div class="modal-panel modal-lg" (click)="$event.stopPropagation()">
            <div class="modal-header">
              <h2>{{ editingId() ? 'Editar Questão #' + editingId() : 'Elaborar Nova Questão' }}</h2>
              <button type="button" class="close-btn" (click)="modalOpen.set(false)">✕</button>
            </div>
            <form (ngSubmit)="saveQuestao()">
              <div class="modal-body">
                <div class="form-grid">
                  <div class="form-group col-span-2">
                    <label>Disciplina <span class="req">*</span></label>
                    <select
                      name="disciplinaId"
                      class="form-control"
                      [(ngModel)]="formDisciplinaId"
                      required
                    >
                      @for (d of disciplinasDisponiveis(); track d.id) {
                        <option [ngValue]="d.id">{{ d.nome }}</option>
                      }
                    </select>
                  </div>

                  <div class="form-group">
                    <label>Tipo de Questão <span class="req">*</span></label>
                    <select
                      name="tipo"
                      class="form-control"
                      [(ngModel)]="formTipo"
                      required
                    >
                      @for (t of tipos; track t.value) {
                        <option [ngValue]="t.value">{{ t.label }}</option>
                      }
                    </select>
                  </div>

                  <div class="form-group">
                    <label>Nível de Dificuldade <span class="req">*</span></label>
                    <select
                      name="nivelDificuldade"
                      class="form-control"
                      [(ngModel)]="formNivel"
                      required
                    >
                      @for (n of niveis; track n.value) {
                        <option [ngValue]="n.value">{{ n.label }}</option>
                      }
                    </select>
                  </div>

                  <div class="form-group col-span-2">
                    <label>Enunciado / Descrição da Questão <span class="req">*</span></label>
                    <textarea
                      name="descricao"
                      rows="4"
                      class="form-control"
                      placeholder="Digite o enunciado claro e completo da questão..."
                      [(ngModel)]="formDescricao"
                      required
                    ></textarea>
                  </div>
                </div>

                @if (formTipo === 'MULTIPLA_ESCOLHA') {
                  <div class="mc-builder">
                    <div class="mc-header">
                      <div>
                        <strong>Alternativas de Marcação ({{ formOpcoes.length }} opções)</strong>
                        <p class="hint">
                          Marque o botão radial à esquerda da alternativa que corresponde ao gabarito correto.
                        </p>
                      </div>
                      <button
                        type="button"
                        class="btn btn-soft btn-sm"
                        [disabled]="formOpcoes.length >= 6"
                        (click)="addOption()"
                      >
                        + Adicionar Opção
                      </button>
                    </div>

                    <div class="mc-list">
                      @for (op of formOpcoes; track $index; let i = $index) {
                        <div
                          class="mc-item"
                          [class.selected]="formOpcaoCorretaLetra === letterFor(i)"
                        >
                          <input
                            type="radio"
                            name="gabarito"
                            [value]="letterFor(i)"
                            [(ngModel)]="formOpcaoCorretaLetra"
                            [title]="'Marcar alternativa ' + letterFor(i) + ' como correta'"
                          />
                          <span class="mc-letter">{{ letterFor(i) }})</span>
                          <input
                            type="text"
                            [name]="'opcao_' + i"
                            class="form-control"
                            [placeholder]="'Texto da alternativa ' + letterFor(i)"
                            [ngModel]="formOpcoes[i]"
                            (ngModelChange)="updateOptionText(i, $event)"
                            required
                          />
                          @if (formOpcoes.length > 2) {
                            <button
                              type="button"
                              class="btn btn-danger-soft btn-sm"
                              (click)="removeOption(i)"
                              title="Remover alternativa"
                            >
                              ✕
                            </button>
                          }
                        </div>
                      }
                    </div>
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
                  {{ saving() ? 'Salvando...' : 'Salvar Questão' }}
                </button>
              </div>
            </form>
          </div>
        </div>
      }

      <!-- Delete Confirmation -->
      @if (deleteTarget(); as target) {
        <div class="modal-backdrop" (click)="deleteTarget.set(null)">
          <div class="modal-panel" style="max-width: 460px" (click)="$event.stopPropagation()">
            <div class="modal-header">
              <h2>Remover Questão #{{ target.id }}</h2>
              <button type="button" class="close-btn" (click)="deleteTarget.set(null)">✕</button>
            </div>
            <div class="modal-body">
              <p>Deseja remover esta questão do banco de questões?</p>
              <div class="callout callout-warning">
                <span>
                  Questões que já estejam associadas a alguma avaliação não podem ser removidas.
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
                {{ saving() ? 'Removendo...' : 'Remover Questão' }}
              </button>
            </div>
          </div>
        </div>
      }
    </div>
  `,
  styles: [
    `
      .questions-list {
        display: flex;
        flex-direction: column;
      }

      .question-card {
        padding: 18px 22px;
        border-bottom: 1px solid var(--border-color);
        display: flex;
        flex-direction: column;
        gap: 12px;

        &:last-child {
          border-bottom: none;
        }
      }

      .q-top {
        display: flex;
        align-items: center;
        justify-content: space-between;
        gap: 12px;
        flex-wrap: wrap;
      }

      .q-badges {
        display: flex;
        align-items: center;
        gap: 8px;
        flex-wrap: wrap;

        .q-id {
          font-weight: 700;
          color: var(--text-muted);
        }

        .q-author {
          font-size: 0.78rem;
          color: var(--text-muted);
          margin-left: 4px;
        }
      }

      .q-actions {
        display: flex;
        gap: 6px;
      }

      .q-statement {
        font-size: 0.94rem;
        line-height: 1.55;
        color: var(--text-primary);
        white-space: pre-line;
      }

      .options-grid {
        display: flex;
        flex-direction: column;
        gap: 6px;
        margin-top: 2px;
      }

      .option-row {
        display: flex;
        align-items: center;
        gap: 10px;
        padding: 8px 12px;
        border-radius: 8px;
        background: var(--bg-subtle);
        border: 1px solid var(--border-color);
        font-size: 0.86rem;

        .opt-letter {
          width: 24px;
          height: 24px;
          border-radius: 50%;
          background: #e2e8f0;
          color: #334155;
          font-weight: 700;
          font-size: 0.76rem;
          display: flex;
          align-items: center;
          justify-content: center;
          flex-shrink: 0;
        }

        &.correct {
          background: var(--success-soft);
          border-color: var(--success-border);

          .opt-letter {
            background: var(--success);
            color: #ffffff;
          }
        }
      }

      .mc-builder {
        border: 1px solid var(--border-color);
        border-radius: var(--radius-lg);
        padding: 16px;
        background: var(--bg-subtle);
        display: flex;
        flex-direction: column;
        gap: 12px;
      }

      .mc-header {
        display: flex;
        align-items: flex-start;
        justify-content: space-between;
        gap: 12px;
        flex-wrap: wrap;

        strong {
          font-size: 0.88rem;
        }

        .hint {
          font-size: 0.76rem;
          color: var(--text-muted);
        }
      }

      .mc-list {
        display: flex;
        flex-direction: column;
        gap: 8px;
      }

      .mc-item {
        display: flex;
        align-items: center;
        gap: 8px;
        padding: 8px 10px;
        border-radius: 9px;
        background: #ffffff;
        border: 1px solid var(--border-color);

        &.selected {
          border-color: var(--success);
          background: #f0fdf4;
        }

        .mc-letter {
          font-weight: 700;
          width: 22px;
          color: var(--text-secondary);
        }
      }
    `,
  ],
})
export class QuestoesComponent implements OnInit {
  protected readonly auth = inject(AuthService);
  private readonly questaoService = inject(QuestaoService);
  private readonly disciplinaService = inject(DisciplinaService);
  private readonly toast = inject(ToastService);
  private readonly route = inject(ActivatedRoute);

  protected readonly tipos = TIPOS_QUESTAO;
  protected readonly niveis = NIVEIS_DIFICULDADE;

  protected readonly disciplinasDisponiveis = signal<ItemResumo[]>([]);
  protected readonly selectedDisciplinaId = signal<number>(0);
  protected readonly questoes = signal<QuestaoResponse[]>([]);

  protected readonly loadingDisciplinas = signal(true);
  protected readonly loading = signal(false);
  protected readonly saving = signal(false);

  protected readonly page = signal(0);
  protected readonly size = signal(10);
  protected readonly totalElements = signal(0);
  protected readonly totalPages = signal(0);
  protected readonly first = signal(true);
  protected readonly last = signal(true);

  protected readonly modalOpen = signal(false);
  protected readonly editingId = signal<number | null>(null);
  protected readonly deleteTarget = signal<QuestaoResponse | null>(null);

  protected formDisciplinaId = 0;
  protected formTipo: TipoQuestao = 'MULTIPLA_ESCOLHA';
  protected formNivel: NivelDificuldade = 'MEDIA';
  protected formDescricao = '';
  protected formOpcoes: string[] = ['', '', '', ''];
  protected formOpcaoCorretaLetra = 'A';

  ngOnInit(): void {
    const queryDiscId = Number(this.route.snapshot.queryParamMap.get('disciplinaId') || 0);

    if (this.auth.isAdmin()) {
      this.disciplinaService
        .findAll({ page: 0, size: 100, sort: 'nome,asc' })
        .pipe(finalize(() => this.loadingDisciplinas.set(false)))
        .subscribe({
          next: (res) => {
            const items = res.content.map((d) => ({ id: d.id, nome: `${d.nome} (${d.cursoNome})` }));
            this.disciplinasDisponiveis.set(items);
            this.selectInitialDisciplina(queryDiscId, items);
          },
        });
    } else {
      this.auth
        .refreshMe()
        .pipe(finalize(() => this.loadingDisciplinas.set(false)))
        .subscribe({
          next: (me) => {
            this.disciplinasDisponiveis.set(me.disciplinas);
            this.selectInitialDisciplina(queryDiscId, me.disciplinas);
          },
          error: () => {
            const cached = this.auth.currentUser()?.disciplinas || [];
            this.disciplinasDisponiveis.set(cached);
            this.selectInitialDisciplina(queryDiscId, cached);
          },
        });
    }
  }

  private selectInitialDisciplina(requestedId: number, list: ItemResumo[]): void {
    if (list.length === 0) return;
    const match = list.find((d) => d.id === requestedId);
    const chosen = match ? match.id : list[0].id;
    this.selectedDisciplinaId.set(chosen);
    this.loadQuestoes();
  }

  protected onDisciplinaChange(id: number): void {
    this.selectedDisciplinaId.set(Number(id));
    this.page.set(0);
    this.loadQuestoes();
  }

  protected loadQuestoes(): void {
    const discId = this.selectedDisciplinaId();
    if (!discId) return;
    this.loading.set(true);
    this.questaoService
      .findByDisciplina(discId, { page: this.page(), size: this.size(), sort: 'id,desc' })
      .pipe(finalize(() => this.loading.set(false)))
      .subscribe({
        next: (res) => {
          this.questoes.set(res.content);
          this.page.set(res.page);
          this.size.set(res.size);
          this.totalElements.set(res.totalElements);
          this.totalPages.set(res.totalPages);
          this.first.set(res.first);
          this.last.set(res.last);
        },
        error: (err) => this.toast.apiError(err, 'Erro ao carregar questões da disciplina.'),
      });
  }

  protected onPageChange(p: number): void {
    this.page.set(p);
    this.loadQuestoes();
  }

  protected onSizeChange(s: number): void {
    this.size.set(s);
    this.page.set(0);
    this.loadQuestoes();
  }

  protected canModify(q: QuestaoResponse): boolean {
    return this.auth.isAdmin() || q.autorId === this.auth.currentUser()?.id;
  }

  protected letterFor(index: number): string {
    return String.fromCharCode(65 + index);
  }

  protected formatNivel(n: NivelDificuldade): string {
    if (n === 'FACIL') return 'Fácil';
    if (n === 'MEDIA') return 'Média';
    return 'Difícil';
  }

  protected isOptionCorrect(q: QuestaoResponse, idx: number, optText: string): boolean {
    if (!q.opcaoCorreta) return false;
    const clean = q.opcaoCorreta.trim().toUpperCase();
    return clean === this.letterFor(idx) || q.opcaoCorreta.trim().toLowerCase() === optText.trim().toLowerCase();
  }

  protected openCreateModal(): void {
    this.editingId.set(null);
    this.formDisciplinaId = this.selectedDisciplinaId();
    this.formTipo = 'MULTIPLA_ESCOLHA';
    this.formNivel = 'MEDIA';
    this.formDescricao = '';
    this.formOpcoes = ['', '', '', ''];
    this.formOpcaoCorretaLetra = 'A';
    this.modalOpen.set(true);
  }

  protected openEditModal(q: QuestaoResponse): void {
    this.editingId.set(q.id);
    this.formDisciplinaId = q.disciplinaId;
    this.formTipo = q.tipo;
    this.formNivel = q.nivelDificuldade;
    this.formDescricao = q.descricao;

    if (q.tipo === 'MULTIPLA_ESCOLHA' && q.opcoes.length >= 2) {
      this.formOpcoes = [...q.opcoes];
      const matchedIdx = q.opcoes.findIndex((op, idx) => this.isOptionCorrect(q, idx, op));
      this.formOpcaoCorretaLetra = this.letterFor(matchedIdx >= 0 ? matchedIdx : 0);
    } else {
      this.formOpcoes = ['', '', '', ''];
      this.formOpcaoCorretaLetra = 'A';
    }
    this.modalOpen.set(true);
  }

  protected addOption(): void {
    if (this.formOpcoes.length < 6) {
      this.formOpcoes = [...this.formOpcoes, ''];
    }
  }

  protected removeOption(index: number): void {
    if (this.formOpcoes.length <= 2) return;
    this.formOpcoes = this.formOpcoes.filter((_, i) => i !== index);
    const maxLetter = this.letterFor(this.formOpcoes.length - 1);
    if (this.formOpcaoCorretaLetra > maxLetter) {
      this.formOpcaoCorretaLetra = 'A';
    }
  }

  protected updateOptionText(index: number, value: string): void {
    this.formOpcoes[index] = value;
  }

  protected isFormValid(): boolean {
    if (!this.formDisciplinaId || this.formDescricao.trim().length < 3) return false;
    if (this.formTipo === 'MULTIPLA_ESCOLHA') {
      return (
        this.formOpcoes.length >= 2 &&
        this.formOpcoes.every((op) => op.trim().length > 0) &&
        !!this.formOpcaoCorretaLetra
      );
    }
    return true;
  }

  protected saveQuestao(): void {
    if (!this.isFormValid()) return;
    this.saving.set(true);

    const isMc = this.formTipo === 'MULTIPLA_ESCOLHA';
    const payload: QuestaoRequest = {
      disciplinaId: Number(this.formDisciplinaId),
      tipo: this.formTipo,
      nivelDificuldade: this.formNivel,
      descricao: this.formDescricao.trim(),
      quantidadeOpcoes: isMc ? this.formOpcoes.length : null,
      opcoes: isMc ? this.formOpcoes.map((o) => o.trim()) : [],
      opcaoCorreta: isMc ? this.formOpcaoCorretaLetra : null,
    };

    const id = this.editingId();
    const obs = id
      ? this.questaoService.update(id, payload)
      : this.questaoService.create(payload);

    obs.pipe(finalize(() => this.saving.set(false))).subscribe({
      next: () => {
        this.toast.success(
          id ? 'Questão atualizada com sucesso!' : 'Questão cadastrada no banco com sucesso!'
        );
        this.modalOpen.set(false);
        this.selectedDisciplinaId.set(Number(this.formDisciplinaId));
        this.loadQuestoes();
      },
      error: (err) => this.toast.apiError(err, 'Não foi possível salvar a questão.'),
    });
  }

  protected executeDelete(q: QuestaoResponse): void {
    this.saving.set(true);
    this.questaoService
      .delete(q.id)
      .pipe(finalize(() => this.saving.set(false)))
      .subscribe({
        next: (res) => {
          this.toast.success(res.mensagem || 'Questão removida com sucesso!');
          this.deleteTarget.set(null);
          this.loadQuestoes();
        },
        error: (err) => this.toast.apiError(err, 'Não foi possível remover a questão.'),
      });
  }
}
