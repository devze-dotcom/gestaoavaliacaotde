import { Component, OnDestroy, OnInit, computed, inject, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { DomSanitizer, SafeResourceUrl } from '@angular/platform-browser';
import { ActivatedRoute, RouterLink } from '@angular/router';
import { finalize, forkJoin, of, catchError } from 'rxjs';
import {
  AvaliacaoResponse,
  QuestaoResponse,
  QuestaoValorRequest,
  TemplateResponse,
} from '../../core/models/api.models';
import { AuthService } from '../../core/services/auth.service';
import { AvaliacaoService } from '../../core/services/avaliacao.service';
import { QuestaoService } from '../../core/services/questao.service';
import { TemplateService } from '../../core/services/template.service';
import { ToastService } from '../../core/services/toast.service';

@Component({
  selector: 'app-avaliacao-detail',
  standalone: true,
  imports: [FormsModule, RouterLink],
  template: `
    <div class="page-container">
      <div class="breadcrumb-row">
        <a routerLink="/avaliacoes" class="btn btn-secondary btn-sm">← Voltar para Avaliações</a>
      </div>

      @if (loading()) {
        <div class="card">
          <div class="loading-box">
            <div class="spinner"></div>
            <span>Carregando detalhes da avaliação...</span>
          </div>
        </div>
      } @else if (avaliacao(); as av) {
        <!-- Exam Header Card -->
        <div class="card exam-hero">
          <div class="exam-hero-top">
            <div>
              <div style="display: flex; align-items: center; gap: 8px; margin-bottom: 6px; flex-wrap: wrap">
                <span class="mono" style="color: var(--text-muted); font-weight: 700">
                  Avaliação #{{ av.id }}
                </span>
                <span class="badge badge-blue">{{ av.tipo }}</span>
                @if (isReadyForPdf()) {
                  <span class="badge badge-green">Pronta para Geração de PDF</span>
                } @else {
                  <span class="badge badge-amber">Associação de Questões Pendente</span>
                }
              </div>
              <h1>{{ av.disciplinaNome }}</h1>
              <p style="color: var(--text-secondary)">
                {{ av.cursoNome }} • Semestre <strong>{{ av.semestre }}</strong>
              </p>
            </div>

            <div class="score-pill">
              <span>Valor Total</span>
              <strong>{{ av.valorAvaliacao.toFixed(2) }} pts</strong>
            </div>
          </div>

          <div class="meta-strip">
            <div class="meta-item">
              <span>Docente Responsável</span>
              <strong>{{ av.docente }}</strong>
            </div>
            <div class="meta-item">
              <span>Autor no Sistema</span>
              <strong>{{ av.autorNome }}</strong>
            </div>
            <div class="meta-item">
              <span>Data da Prova</span>
              <strong>{{ formatDate(av.dataAvaliacao) }}</strong>
            </div>
            <div class="meta-item">
              <span>Múltipla Escolha Exigidas</span>
              <strong>{{ av.quantidadeQuestoesMultiplaEscolha }} questão(ões)</strong>
            </div>
            <div class="meta-item">
              <span>Discursivas/Abertas Exigidas</span>
              <strong>{{ av.quantidadeQuestoesAbertas }} questão(ões)</strong>
            </div>
          </div>
        </div>

        <!-- PDF Generation Panel -->
        <div class="card">
          <div class="card-header">
            <h2>Exportação e Impressão em PDF</h2>
            <span class="badge badge-neutral">Templates HTML/Thymeleaf</span>
          </div>
          <div class="card-body">
            @if (!isOwnAuthor()) {
              <div class="callout callout-info">
                <span>
                  Conforme regra de negócio institucional, a geração do PDF da avaliação é permitida
                  <strong>exclusivamente ao próprio autor</strong> ({{ av.autorNome }}).
                </span>
              </div>
            } @else if (!isReadyForPdf()) {
              <div class="callout callout-warning">
                <span>
                  Associe todas as questões exigidas ({{ av.quantidadeQuestoesMultiplaEscolha }} de múltipla escolha e
                  {{ av.quantidadeQuestoesAbertas }} aberta(s)) na seção abaixo antes de gerar o arquivo PDF.
                </span>
              </div>
            } @else {
              <div class="pdf-bar">
                <div class="form-group" style="flex: 1; min-width: 260px">
                  <label>Escolha o Template Institucional para o PDF:</label>
                  <select
                    class="form-control"
                    [ngModel]="selectedTemplateId()"
                    (ngModelChange)="selectedTemplateId.set(Number($event))"
                  >
                    @for (t of templates(); track t.id) {
                      <option [ngValue]="t.id">{{ t.nome }} ({{ t.nomeArquivo }})</option>
                    }
                  </select>
                </div>

                <div class="pdf-actions">
                  <button
                    type="button"
                    class="btn btn-soft"
                    [disabled]="generatingPdf() || !selectedTemplateId()"
                    (click)="previewPdf()"
                  >
                    {{ generatingPdf() ? 'Gerando...' : 'Visualizar Prova em PDF' }}
                  </button>
                  <button
                    type="button"
                    class="btn btn-success"
                    [disabled]="generatingPdf() || !selectedTemplateId()"
                    (click)="downloadPdf()"
                  >
                    {{ generatingPdf() ? 'Gerando PDF...' : 'Baixar Arquivo PDF' }}
                  </button>
                </div>
              </div>
            }
          </div>
        </div>

        <!-- Tabs: Espelho Atual vs Montador/Associação de Questões -->
        <div class="tabs-bar">
          <button
            type="button"
            class="tab-btn"
            [class.active]="activeTab() === 'associar'"
            (click)="activeTab.set('associar')"
          >
            Montar / Associar Questões do Banco ({{ bancoQuestoes().length }} disponíveis)
          </button>
          <button
            type="button"
            class="tab-btn"
            [class.active]="activeTab() === 'espelho'"
            (click)="activeTab.set('espelho')"
          >
            Espelho da Prova ({{ av.questoes.length }} associadas)
          </button>
        </div>

        @if (activeTab() === 'associar') {
          <div class="card">
            <div class="card-header">
              <div>
                <h2>Seleção e Pontuação de Questões</h2>
                <p style="font-size: 0.82rem; color: var(--text-secondary)">
                  Marque exatamente as quantidades exigidas na avaliação e defina o valor individual de cada questão.
                </p>
              </div>
              <div style="display: flex; gap: 8px; flex-wrap: wrap">
                <a
                  [routerLink]="['/questoes']"
                  [queryParams]="{ disciplinaId: av.disciplinaId }"
                  class="btn btn-secondary btn-sm"
                >
                  + Criar Questão na Disciplina
                </a>
                <button
                  type="button"
                  class="btn btn-soft btn-sm"
                  [disabled]="selectedCount() === 0"
                  (click)="distributePointsEqually()"
                >
                  Distribuir {{ av.valorAvaliacao.toFixed(2) }} pts Igualmente
                </button>
              </div>
            </div>

            <!-- Live Validation Bar -->
            <div class="validation-strip">
              <div
                class="val-pill"
                [class.ok]="selectedMcCount() === av.quantidadeQuestoesMultiplaEscolha"
              >
                <span>Múltipla Escolha:</span>
                <strong>
                  {{ selectedMcCount() }} / {{ av.quantidadeQuestoesMultiplaEscolha }}
                </strong>
              </div>

              <div
                class="val-pill"
                [class.ok]="selectedOpenCount() === av.quantidadeQuestoesAbertas"
              >
                <span>Abertas:</span>
                <strong>{{ selectedOpenCount() }} / {{ av.quantidadeQuestoesAbertas }}</strong>
              </div>

              <div class="val-pill" [class.ok]="pointsMatch()">
                <span>Soma dos Valores:</span>
                <strong>
                  {{ selectedPointsSum().toFixed(2) }} / {{ av.valorAvaliacao.toFixed(2) }} pts
                </strong>
              </div>

              <button
                type="button"
                class="btn btn-primary"
                style="margin-left: auto"
                [disabled]="savingAssociation() || !canSaveAssociation()"
                (click)="saveAllAssociations()"
              >
                {{
                  savingAssociation()
                    ? 'Salvando Associação...'
                    : 'Salvar Questões na Avaliação'
                }}
              </button>
            </div>

            @if (bancoQuestoes().length === 0) {
              <div class="empty-state">
                <h3>Não há questões cadastradas para {{ av.disciplinaNome }}</h3>
                <p>Cadastre questões no Banco de Questões desta disciplina para associá-las à prova.</p>
                <a
                  [routerLink]="['/questoes']"
                  [queryParams]="{ disciplinaId: av.disciplinaId }"
                  class="btn btn-primary btn-sm"
                >
                  Ir para o Banco de Questões
                </a>
              </div>
            } @else {
              <div class="builder-sections">
                <!-- Multiple Choice Section -->
                <div class="builder-group">
                  <div class="group-banner">
                    <strong>
                      Questões de Múltipla Escolha (selecione {{ av.quantidadeQuestoesMultiplaEscolha }})
                    </strong>
                    @if (av.quantidadeQuestoesMultiplaEscolha > 0) {
                      <button
                        type="button"
                        class="btn btn-secondary btn-xs"
                        [disabled]="
                          savingAssociation() ||
                          selectedMcCount() !== av.quantidadeQuestoesMultiplaEscolha
                        "
                        (click)="saveByType('MULTIPLA_ESCOLHA')"
                      >
                        Salvar apenas Múltipla Escolha
                      </button>
                    }
                  </div>

                  @if (mcQuestions().length === 0) {
                    <div class="empty-inline">
                      Nenhuma questão de múltipla escolha disponível nesta disciplina.
                    </div>
                  } @else {
                    @for (q of mcQuestions(); track q.id) {
                      <div class="selectable-q" [class.checked]="isSelected(q.id)">
                        <label class="q-check-area">
                          <input
                            type="checkbox"
                            [checked]="isSelected(q.id)"
                            (change)="toggleQuestion(q.id)"
                          />
                          <div class="q-info">
                            <div class="q-meta">
                              <span class="mono">#{{ q.id }}</span>
                              <span
                                class="badge"
                                [class.badge-green]="q.nivelDificuldade === 'FACIL'"
                                [class.badge-amber]="q.nivelDificuldade === 'MEDIA'"
                                [class.badge-red]="q.nivelDificuldade === 'DIFICIL'"
                              >
                                {{ q.nivelDificuldade }}
                              </span>
                              <span style="font-size: 0.75rem; color: var(--text-muted)">
                                {{ q.opcoes.length }} alternativas • Gabarito: {{ q.opcaoCorreta }}
                              </span>
                            </div>
                            <p>{{ q.descricao }}</p>
                          </div>
                        </label>

                        @if (isSelected(q.id)) {
                          <div class="points-box">
                            <label>Valor (pts)</label>
                            <input
                              type="number"
                              step="0.25"
                              min="0.01"
                              class="form-control"
                              [ngModel]="getPointValue(q.id)"
                              (ngModelChange)="setPointValue(q.id, $event)"
                            />
                          </div>
                        }
                      </div>
                    }
                  }
                </div>

                <!-- Open Questions Section -->
                <div class="builder-group">
                  <div class="group-banner">
                    <strong>
                      Questões Discursivas / Abertas (selecione {{ av.quantidadeQuestoesAbertas }})
                    </strong>
                    @if (av.quantidadeQuestoesAbertas > 0) {
                      <button
                        type="button"
                        class="btn btn-secondary btn-xs"
                        [disabled]="
                          savingAssociation() ||
                          selectedOpenCount() !== av.quantidadeQuestoesAbertas
                        "
                        (click)="saveByType('ABERTA')"
                      >
                        Salvar apenas Abertas
                      </button>
                    }
                  </div>

                  @if (openQuestions().length === 0) {
                    <div class="empty-inline">
                      Nenhuma questão aberta disponível nesta disciplina.
                    </div>
                  } @else {
                    @for (q of openQuestions(); track q.id) {
                      <div class="selectable-q" [class.checked]="isSelected(q.id)">
                        <label class="q-check-area">
                          <input
                            type="checkbox"
                            [checked]="isSelected(q.id)"
                            (change)="toggleQuestion(q.id)"
                          />
                          <div class="q-info">
                            <div class="q-meta">
                              <span class="mono">#{{ q.id }}</span>
                              <span
                                class="badge"
                                [class.badge-green]="q.nivelDificuldade === 'FACIL'"
                                [class.badge-amber]="q.nivelDificuldade === 'MEDIA'"
                                [class.badge-red]="q.nivelDificuldade === 'DIFICIL'"
                              >
                                {{ q.nivelDificuldade }}
                              </span>
                            </div>
                            <p>{{ q.descricao }}</p>
                          </div>
                        </label>

                        @if (isSelected(q.id)) {
                          <div class="points-box">
                            <label>Valor (pts)</label>
                            <input
                              type="number"
                              step="0.25"
                              min="0.01"
                              class="form-control"
                              [ngModel]="getPointValue(q.id)"
                              (ngModelChange)="setPointValue(q.id, $event)"
                            />
                          </div>
                        }
                      </div>
                    }
                  }
                </div>
              </div>
            }
          </div>
        } @else {
          <!-- Espelho da Prova -->
          <div class="card">
            <div class="card-header">
              <h2>Questões Atualmente Associadas à Avaliação</h2>
              <span class="badge badge-blue">{{ av.questoes.length }} questão(ões)</span>
            </div>

            @if (av.questoes.length === 0) {
              <div class="empty-state">
                <h3>Nenhuma questão associada ainda</h3>
                <p>Use a aba "Montar / Associar Questões do Banco" para compor a avaliação.</p>
              </div>
            } @else {
              <div class="espelho-list">
                @for (qa of av.questoes; track qa.associacaoId) {
                  <div class="espelho-item">
                    <div class="espelho-head">
                      <strong>Questão {{ qa.ordem }}</strong>
                      <span
                        class="badge"
                        [class.badge-blue]="qa.tipo === 'MULTIPLA_ESCOLHA'"
                        [class.badge-purple]="qa.tipo === 'ABERTA'"
                      >
                        {{ qa.tipo === 'MULTIPLA_ESCOLHA' ? 'Múltipla Escolha' : 'Aberta' }}
                      </span>
                      <span class="badge badge-neutral">{{ qa.nivelDificuldade }}</span>
                      <span class="badge badge-green" style="margin-left: auto">
                        {{ qa.valorQuestao.toFixed(2) }} pts
                      </span>
                    </div>
                    <p class="espelho-desc">{{ qa.descricao }}</p>
                    @if (qa.opcoes.length > 0) {
                      <div class="espelho-opts">
                        @for (op of qa.opcoes; track $index; let idx = $index) {
                          <div>
                            <strong>{{ letterFor(idx) }})</strong> {{ op }}
                          </div>
                        }
                      </div>
                    }
                  </div>
                }
              </div>
            }
          </div>
        }
      }

      <!-- Inline PDF Preview Modal -->
      @if (pdfSafeUrl(); as safeUrl) {
        <div class="modal-backdrop" (click)="closePdfPreview()">
          <div class="modal-panel modal-xl" style="height: 88vh" (click)="$event.stopPropagation()">
            <div class="modal-header">
              <h2>Pré-visualização do PDF — Avaliação #{{ avaliacao()?.id }}</h2>
              <div style="display: flex; gap: 8px; align-items: center">
                <button type="button" class="btn btn-success btn-sm" (click)="downloadPdf()">
                  Baixar PDF
                </button>
                <button type="button" class="close-btn" (click)="closePdfPreview()">✕</button>
              </div>
            </div>
            <div style="flex: 1; background: #334155">
              <iframe
                [src]="safeUrl"
                title="Visualização de PDF"
                style="width: 100%; height: 100%; border: none"
              ></iframe>
            </div>
          </div>
        </div>
      }
    </div>
  `,
  styles: [
    `
      .breadcrumb-row {
        display: flex;
        align-items: center;
      }

      .exam-hero {
        padding: 22px 24px;
        display: flex;
        flex-direction: column;
        gap: 18px;
      }

      .exam-hero-top {
        display: flex;
        align-items: flex-start;
        justify-content: space-between;
        gap: 16px;
        flex-wrap: wrap;

        h1 {
          font-size: 1.45rem;
          margin-bottom: 3px;
        }
      }

      .score-pill {
        background: var(--primary-soft);
        border: 1px solid var(--primary-soft-border);
        border-radius: 14px;
        padding: 12px 18px;
        display: flex;
        flex-direction: column;
        align-items: flex-end;

        span {
          font-size: 0.74rem;
          font-weight: 600;
          color: var(--primary);
          text-transform: uppercase;
        }

        strong {
          font-size: 1.4rem;
          font-weight: 800;
          color: #1e3a8a;
        }
      }

      .meta-strip {
        display: grid;
        grid-template-columns: repeat(5, minmax(0, 1fr));
        gap: 12px;
        padding-top: 16px;
        border-top: 1px solid var(--border-color);

        @media (max-width: 900px) {
          grid-template-columns: repeat(2, minmax(0, 1fr));
        }

        .meta-item {
          display: flex;
          flex-direction: column;
          gap: 2px;

          span {
            font-size: 0.74rem;
            color: var(--text-muted);
          }

          strong {
            font-size: 0.86rem;
          }
        }
      }

      .pdf-bar {
        display: flex;
        align-items: flex-end;
        justify-content: space-between;
        gap: 16px;
        flex-wrap: wrap;

        .pdf-actions {
          display: flex;
          gap: 10px;
          flex-wrap: wrap;
        }
      }

      .tabs-bar {
        display: flex;
        gap: 8px;
        border-bottom: 1px solid var(--border-color);
        padding-bottom: 2px;
      }

      .tab-btn {
        padding: 10px 16px;
        border: none;
        background: transparent;
        font-weight: 600;
        color: var(--text-secondary);
        border-bottom: 2px solid transparent;
        cursor: pointer;
        transition: all 0.14s ease;

        &.active {
          color: var(--primary);
          border-bottom-color: var(--primary);
        }
      }

      .validation-strip {
        padding: 12px 20px;
        background: var(--bg-subtle);
        border-bottom: 1px solid var(--border-color);
        display: flex;
        align-items: center;
        gap: 10px;
        flex-wrap: wrap;
      }

      .val-pill {
        display: inline-flex;
        align-items: center;
        gap: 6px;
        padding: 6px 12px;
        border-radius: 999px;
        font-size: 0.8rem;
        background: var(--warning-soft);
        border: 1px solid var(--warning-border);
        color: #92400e;

        &.ok {
          background: var(--success-soft);
          border-color: var(--success-border);
          color: #065f46;
        }
      }

      .builder-sections {
        display: flex;
        flex-direction: column;
      }

      .group-banner {
        padding: 11px 20px;
        background: #f1f5f9;
        border-bottom: 1px solid var(--border-color);
        display: flex;
        align-items: center;
        justify-content: space-between;
        gap: 12px;
        font-size: 0.84rem;
      }

      .empty-inline {
        padding: 18px 20px;
        color: var(--text-muted);
        font-size: 0.85rem;
        border-bottom: 1px solid var(--border-color);
      }

      .selectable-q {
        padding: 14px 20px;
        border-bottom: 1px solid var(--border-color);
        display: flex;
        align-items: center;
        justify-content: space-between;
        gap: 16px;
        transition: background-color 0.12s ease;

        &.checked {
          background: #f8fbff;
        }

        .q-check-area {
          display: flex;
          align-items: flex-start;
          gap: 12px;
          flex: 1;
          cursor: pointer;

          input {
            margin-top: 4px;
            width: 16px;
            height: 16px;
          }

          .q-info {
            display: flex;
            flex-direction: column;
            gap: 5px;

            .q-meta {
              display: flex;
              align-items: center;
              gap: 8px;
              flex-wrap: wrap;
            }

            p {
              font-size: 0.89rem;
              color: var(--text-primary);
            }
          }
        }

        .points-box {
          width: 118px;
          flex-shrink: 0;
          display: flex;
          flex-direction: column;
          gap: 3px;

          label {
            font-size: 0.72rem;
            font-weight: 700;
            color: var(--primary);
          }
        }
      }

      .espelho-list {
        display: flex;
        flex-direction: column;
      }

      .espelho-item {
        padding: 18px 22px;
        border-bottom: 1px solid var(--border-color);
        display: flex;
        flex-direction: column;
        gap: 10px;

        &:last-child {
          border-bottom: none;
        }

        .espelho-head {
          display: flex;
          align-items: center;
          gap: 8px;
          flex-wrap: wrap;
        }

        .espelho-desc {
          font-size: 0.92rem;
          line-height: 1.55;
        }

        .espelho-opts {
          display: flex;
          flex-direction: column;
          gap: 4px;
          padding-left: 10px;
          font-size: 0.85rem;
          color: var(--text-secondary);
        }
      }
    `,
  ],
})
export class AvaliacaoDetailComponent implements OnInit, OnDestroy {
  protected readonly auth = inject(AuthService);
  private readonly route = inject(ActivatedRoute);
  private readonly avaliacaoService = inject(AvaliacaoService);
  private readonly questaoService = inject(QuestaoService);
  private readonly templateService = inject(TemplateService);
  private readonly toast = inject(ToastService);
  private readonly sanitizer = inject(DomSanitizer);

  protected readonly Number = Number;

  protected readonly loading = signal(true);
  protected readonly savingAssociation = signal(false);
  protected readonly generatingPdf = signal(false);

  protected readonly avaliacao = signal<AvaliacaoResponse | null>(null);
  protected readonly bancoQuestoes = signal<QuestaoResponse[]>([]);
  protected readonly templates = signal<TemplateResponse[]>([]);
  protected readonly selectedTemplateId = signal<number>(0);

  protected readonly activeTab = signal<'associar' | 'espelho'>('associar');

  /** Map questaoId -> valorQuestao */
  protected readonly selectedMap = signal<Record<number, number>>({});

  private currentBlobUrl: string | null = null;
  protected readonly pdfSafeUrl = signal<SafeResourceUrl | null>(null);

  protected readonly mcQuestions = computed(() =>
    this.bancoQuestoes().filter((q) => q.tipo === 'MULTIPLA_ESCOLHA')
  );

  protected readonly openQuestions = computed(() =>
    this.bancoQuestoes().filter((q) => q.tipo === 'ABERTA')
  );

  protected readonly selectedCount = computed(() => Object.keys(this.selectedMap()).length);

  protected readonly selectedMcCount = computed(() => {
    const map = this.selectedMap();
    return this.mcQuestions().filter((q) => map[q.id] !== undefined).length;
  });

  protected readonly selectedOpenCount = computed(() => {
    const map = this.selectedMap();
    return this.openQuestions().filter((q) => map[q.id] !== undefined).length;
  });

  protected readonly selectedPointsSum = computed(() => {
    const vals = Object.values(this.selectedMap());
    const total = vals.reduce((acc, v) => acc + (Number(v) || 0), 0);
    return Math.round(total * 100) / 100;
  });

  protected readonly pointsMatch = computed(() => {
    const av = this.avaliacao();
    if (!av) return false;
    return Math.abs(this.selectedPointsSum() - av.valorAvaliacao) < 0.001;
  });

  protected readonly canSaveAssociation = computed(() => {
    const av = this.avaliacao();
    if (!av) return false;
    const allPositive = Object.values(this.selectedMap()).every((v) => Number(v) > 0);
    return (
      allPositive &&
      this.selectedMcCount() === av.quantidadeQuestoesMultiplaEscolha &&
      this.selectedOpenCount() === av.quantidadeQuestoesAbertas &&
      this.pointsMatch()
    );
  });

  protected readonly isOwnAuthor = computed(() => {
    const av = this.avaliacao();
    const user = this.auth.currentUser();
    return !!av && !!user && av.autorId === user.id;
  });

  protected readonly isReadyForPdf = computed(() => {
    const av = this.avaliacao();
    if (!av) return false;
    const assocMc = av.questoes.filter((q) => q.tipo === 'MULTIPLA_ESCOLHA').length;
    const assocOpen = av.questoes.filter((q) => q.tipo === 'ABERTA').length;
    return (
      assocMc === av.quantidadeQuestoesMultiplaEscolha &&
      assocOpen === av.quantidadeQuestoesAbertas
    );
  });

  ngOnInit(): void {
    const id = Number(this.route.snapshot.paramMap.get('id'));
    if (id) {
      this.loadAll(id);
    }
  }

  ngOnDestroy(): void {
    this.revokeBlobUrl();
  }

  private loadAll(id: number): void {
    this.loading.set(true);
    forkJoin({
      av: this.avaliacaoService.findById(id),
      templates: this.templateService
        .findAll({ page: 0, size: 50, sort: 'id,asc' })
        .pipe(catchError(() => of(null))),
    }).subscribe({
      next: ({ av, templates }) => {
        this.applyAvaliacao(av);
        if (templates && templates.content.length > 0) {
          this.templates.set(templates.content);
          this.selectedTemplateId.set(templates.content[0].id);
        }
        this.questaoService
          .findByDisciplina(av.disciplinaId, { page: 0, size: 100, sort: 'id,asc' })
          .pipe(finalize(() => this.loading.set(false)))
          .subscribe({
            next: (qPage) => this.bancoQuestoes.set(qPage.content),
            error: () => this.bancoQuestoes.set([]),
          });
      },
      error: (err) => {
        this.loading.set(false);
        this.toast.apiError(err, 'Não foi possível carregar a avaliação.');
      },
    });
  }

  private applyAvaliacao(av: AvaliacaoResponse): void {
    this.avaliacao.set(av);
    const nextMap: Record<number, number> = {};
    for (const qa of av.questoes) {
      nextMap[qa.questaoId] = qa.valorQuestao;
    }
    this.selectedMap.set(nextMap);
    if (av.questoes.length > 0) {
      this.activeTab.set('espelho');
    }
  }

  protected isSelected(questaoId: number): boolean {
    return this.selectedMap()[questaoId] !== undefined;
  }

  protected getPointValue(questaoId: number): number {
    return this.selectedMap()[questaoId] ?? 1;
  }

  protected toggleQuestion(questaoId: number): void {
    const copy = { ...this.selectedMap() };
    if (copy[questaoId] !== undefined) {
      delete copy[questaoId];
    } else {
      const av = this.avaliacao();
      const totalExpected = av
        ? av.quantidadeQuestoesMultiplaEscolha + av.quantidadeQuestoesAbertas
        : 1;
      const defaultVal = av && totalExpected > 0
        ? Math.round((av.valorAvaliacao / totalExpected) * 100) / 100
        : 1;
      copy[questaoId] = defaultVal;
    }
    this.selectedMap.set(copy);
  }

  protected setPointValue(questaoId: number, value: number): void {
    const copy = { ...this.selectedMap() };
    copy[questaoId] = Number(value);
    this.selectedMap.set(copy);
  }

  protected distributePointsEqually(): void {
    const av = this.avaliacao();
    const ids = Object.keys(this.selectedMap()).map(Number);
    if (!av || ids.length === 0) return;

    const totalCents = Math.round(av.valorAvaliacao * 100);
    const baseCents = Math.floor(totalCents / ids.length);
    let remainder = totalCents - baseCents * ids.length;

    const nextMap: Record<number, number> = {};
    for (const id of ids) {
      const extra = remainder > 0 ? 1 : 0;
      if (remainder > 0) remainder--;
      nextMap[id] = (baseCents + extra) / 100;
    }
    this.selectedMap.set(nextMap);
  }

  protected saveAllAssociations(): void {
    const av = this.avaliacao();
    if (!av || !this.canSaveAssociation()) return;

    const map = this.selectedMap();
    const orderedIds = [
      ...this.mcQuestions().filter((q) => map[q.id] !== undefined).map((q) => q.id),
      ...this.openQuestions().filter((q) => map[q.id] !== undefined).map((q) => q.id),
    ];

    const questoes: QuestaoValorRequest[] = orderedIds.map((id) => ({
      questaoId: id,
      valorQuestao: Number(map[id]),
    }));

    this.savingAssociation.set(true);
    this.avaliacaoService
      .associarTodasQuestoes(av.id, { questoes })
      .pipe(finalize(() => this.savingAssociation.set(false)))
      .subscribe({
        next: (updated) => {
          this.applyAvaliacao(updated);
          this.toast.success('Questões associadas à avaliação com sucesso!');
        },
        error: (err) => this.toast.apiError(err, 'Erro ao associar questões.'),
      });
  }

  protected saveByType(tipo: 'MULTIPLA_ESCOLHA' | 'ABERTA'): void {
    const av = this.avaliacao();
    if (!av) return;

    const map = this.selectedMap();
    const pool = tipo === 'MULTIPLA_ESCOLHA' ? this.mcQuestions() : this.openQuestions();
    const questoes: QuestaoValorRequest[] = pool
      .filter((q) => map[q.id] !== undefined)
      .map((q) => ({
        questaoId: q.id,
        valorQuestao: Number(map[q.id]),
      }));

    this.savingAssociation.set(true);
    const obs =
      tipo === 'MULTIPLA_ESCOLHA'
        ? this.avaliacaoService.associarMultiplaEscolha(av.id, { questoes })
        : this.avaliacaoService.associarAbertas(av.id, { questoes });

    obs.pipe(finalize(() => this.savingAssociation.set(false))).subscribe({
      next: (updated) => {
        this.applyAvaliacao(updated);
        this.toast.success(
          tipo === 'MULTIPLA_ESCOLHA'
            ? 'Questões de múltipla escolha associadas!'
            : 'Questões abertas associadas!'
        );
      },
      error: (err) => this.toast.apiError(err, 'Erro ao associar questões por tipo.'),
    });
  }

  protected previewPdf(): void {
    const av = this.avaliacao();
    const tplId = this.selectedTemplateId();
    if (!av || !tplId) return;

    this.generatingPdf.set(true);
    this.avaliacaoService
      .gerarPdf(av.id, tplId)
      .pipe(finalize(() => this.generatingPdf.set(false)))
      .subscribe({
        next: (blob) => {
          this.revokeBlobUrl();
          const pdfBlob = new Blob([blob], { type: 'application/pdf' });
          this.currentBlobUrl = URL.createObjectURL(pdfBlob);
          this.pdfSafeUrl.set(
            this.sanitizer.bypassSecurityTrustResourceUrl(this.currentBlobUrl)
          );
        },
        error: (err) => this.toast.apiError(err, 'Não foi possível gerar o PDF da avaliação.'),
      });
  }

  protected downloadPdf(): void {
    const av = this.avaliacao();
    const tplId = this.selectedTemplateId();
    if (!av || !tplId) return;

    this.generatingPdf.set(true);
    this.avaliacaoService
      .gerarPdf(av.id, tplId)
      .pipe(finalize(() => this.generatingPdf.set(false)))
      .subscribe({
        next: (blob) => {
          const pdfBlob = new Blob([blob], { type: 'application/pdf' });
          const url = URL.createObjectURL(pdfBlob);
          const a = document.createElement('a');
          a.href = url;
          a.download = `avaliacao-${av.id}-${av.tipo.toLowerCase()}.pdf`;
          document.body.appendChild(a);
          a.click();
          document.body.removeChild(a);
          setTimeout(() => URL.revokeObjectURL(url), 5000);
          this.toast.success('Download do PDF iniciado com sucesso!');
        },
        error: (err) => this.toast.apiError(err, 'Não foi possível baixar o PDF da avaliação.'),
      });
  }

  protected closePdfPreview(): void {
    this.pdfSafeUrl.set(null);
    this.revokeBlobUrl();
  }

  private revokeBlobUrl(): void {
    if (this.currentBlobUrl) {
      URL.revokeObjectURL(this.currentBlobUrl);
      this.currentBlobUrl = null;
    }
  }

  protected letterFor(index: number): string {
    return String.fromCharCode(65 + index);
  }

  protected formatDate(isoDate: string): string {
    if (!isoDate) return '—';
    const [y, m, d] = isoDate.split('-');
    return d && m && y ? `${d}/${m}/${y}` : isoDate;
  }
}
