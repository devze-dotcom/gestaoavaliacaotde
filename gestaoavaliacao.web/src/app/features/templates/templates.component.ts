import { Component, OnInit, inject, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { finalize } from 'rxjs';
import { TemplateRequest, TemplateResponse } from '../../core/models/api.models';
import { AuthService } from '../../core/services/auth.service';
import { TemplateService } from '../../core/services/template.service';
import { ToastService } from '../../core/services/toast.service';
import { PaginationComponent } from '../../shared/components/pagination/pagination.component';

@Component({
  selector: 'app-templates',
  standalone: true,
  imports: [FormsModule, PaginationComponent],
  template: `
    <div class="page-container">
      <div class="page-header">
        <div class="page-title-group">
          <h1>Templates de Avaliação (PDF)</h1>
          <p>Modelos HTML/Thymeleaf utilizados na renderização em PDF das provas acadêmicas</p>
        </div>
        @if (auth.isAdmin()) {
          <div class="page-actions">
            <button type="button" class="btn btn-primary" (click)="openCreateModal()">
              + Novo Template
            </button>
          </div>
        }
      </div>

      <div class="callout callout-info">
        <span>
          A API inclui nativamente 3 layouts prontos no classpath:
          <code class="mono">template-padrao.html</code>,
          <code class="mono">template-compacto.html</code> e
          <code class="mono">template-formal.html</code> (além de suportar arquivos externos na pasta
          <code class="mono">./templates/</code>).
        </span>
      </div>

      <div class="card">
        <div class="toolbar">
          <div class="toolbar-left">
            <strong style="font-size: 0.88rem">Modelos disponíveis para os autores</strong>
          </div>
          <div class="toolbar-right">
            <button type="button" class="btn btn-secondary btn-sm" (click)="loadTemplates()">
              Atualizar
            </button>
          </div>
        </div>

        @if (loading()) {
          <div class="loading-box">
            <div class="spinner"></div>
            <span>Carregando templates...</span>
          </div>
        } @else if (templates().length === 0) {
          <div class="empty-state">
            <h3>Nenhum template cadastrado</h3>
            <p>Cadastre templates para permitir a geração de PDF das avaliações.</p>
          </div>
        } @else {
          <div class="table-wrapper">
            <table class="data-table">
              <thead>
                <tr>
                  <th>ID</th>
                  <th>Nome do Template</th>
                  <th>Arquivo HTML / Thymeleaf</th>
                  @if (auth.isAdmin()) {
                    <th style="text-align: right">Ações</th>
                  }
                </tr>
              </thead>
              <tbody>
                @for (t of templates(); track t.id) {
                  <tr>
                    <td class="mono">#{{ t.id }}</td>
                    <td><strong>{{ t.nome }}</strong></td>
                    <td>
                      <span class="badge badge-neutral mono">{{ t.nomeArquivo }}</span>
                    </td>
                    @if (auth.isAdmin()) {
                      <td class="actions-cell">
                        <button
                          type="button"
                          class="btn btn-secondary btn-sm"
                          (click)="openEditModal(t)"
                        >
                          Editar
                        </button>
                        <button
                          type="button"
                          class="btn btn-danger-soft btn-sm"
                          (click)="deleteTarget.set(t)"
                        >
                          Remover
                        </button>
                      </td>
                    }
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
              <h2>{{ editingId() ? 'Editar Template #' + editingId() : 'Incluir Template' }}</h2>
              <button type="button" class="close-btn" (click)="modalOpen.set(false)">✕</button>
            </div>
            <form (ngSubmit)="saveTemplate()">
              <div class="modal-body">
                <div class="form-group">
                  <label>Nome de Exibição <span class="req">*</span></label>
                  <input
                    type="text"
                    name="nome"
                    class="form-control"
                    placeholder="Ex: Template Padrão Institucional UNIFAN"
                    [(ngModel)]="form.nome"
                    required
                  />
                </div>

                <div class="form-group">
                  <label>Nome do Arquivo <span class="req">*</span></label>
                  <input
                    type="text"
                    name="nomeArquivo"
                    class="form-control mono"
                    placeholder="Ex: template-padrao.html"
                    [(ngModel)]="form.nomeArquivo"
                    required
                  />
                  <span class="hint">
                    Sugestões prontas:
                    <button type="button" class="btn btn-xs btn-soft" (click)="form.nomeArquivo = 'template-padrao.html'">
                      template-padrao.html
                    </button>
                    <button type="button" class="btn btn-xs btn-soft" (click)="form.nomeArquivo = 'template-compacto.html'">
                      template-compacto.html
                    </button>
                    <button type="button" class="btn btn-xs btn-soft" (click)="form.nomeArquivo = 'template-formal.html'">
                      template-formal.html
                    </button>
                  </span>
                </div>
              </div>
              <div class="modal-footer">
                <button type="button" class="btn btn-secondary" (click)="modalOpen.set(false)">
                  Cancelar
                </button>
                <button
                  type="submit"
                  class="btn btn-primary"
                  [disabled]="saving() || form.nome.trim().length < 2 || form.nomeArquivo.trim().length < 3"
                >
                  {{ saving() ? 'Salvando...' : 'Salvar Template' }}
                </button>
              </div>
            </form>
          </div>
        </div>
      }

      @if (deleteTarget(); as target) {
        <div class="modal-backdrop" (click)="deleteTarget.set(null)">
          <div class="modal-panel" style="max-width: 440px" (click)="$event.stopPropagation()">
            <div class="modal-header">
              <h2>Remover Template</h2>
              <button type="button" class="close-btn" (click)="deleteTarget.set(null)">✕</button>
            </div>
            <div class="modal-body">
              <p>
                Confirma a remoção do template <strong>{{ target.nome }}</strong> (<code class="mono">{{ target.nomeArquivo }}</code>)?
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
                {{ saving() ? 'Removendo...' : 'Remover' }}
              </button>
            </div>
          </div>
        </div>
      }
    </div>
  `,
})
export class TemplatesComponent implements OnInit {
  protected readonly auth = inject(AuthService);
  private readonly templateService = inject(TemplateService);
  private readonly toast = inject(ToastService);

  protected readonly templates = signal<TemplateResponse[]>([]);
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
  protected readonly deleteTarget = signal<TemplateResponse | null>(null);

  protected form: TemplateRequest = {
    nome: '',
    nomeArquivo: 'template-padrao.html',
  };

  ngOnInit(): void {
    this.loadTemplates();
  }

  protected loadTemplates(): void {
    this.loading.set(true);
    this.templateService
      .findAll({ page: this.page(), size: this.size(), sort: 'id,asc' })
      .pipe(finalize(() => this.loading.set(false)))
      .subscribe({
        next: (res) => {
          this.templates.set(res.content);
          this.page.set(res.page);
          this.size.set(res.size);
          this.totalElements.set(res.totalElements);
          this.totalPages.set(res.totalPages);
          this.first.set(res.first);
          this.last.set(res.last);
        },
        error: (err) => this.toast.apiError(err, 'Erro ao carregar templates.'),
      });
  }

  protected onPageChange(p: number): void {
    this.page.set(p);
    this.loadTemplates();
  }

  protected onSizeChange(s: number): void {
    this.size.set(s);
    this.page.set(0);
    this.loadTemplates();
  }

  protected openCreateModal(): void {
    this.editingId.set(null);
    this.form = { nome: '', nomeArquivo: 'template-padrao.html' };
    this.modalOpen.set(true);
  }

  protected openEditModal(t: TemplateResponse): void {
    this.editingId.set(t.id);
    this.form = { nome: t.nome, nomeArquivo: t.nomeArquivo };
    this.modalOpen.set(true);
  }

  protected saveTemplate(): void {
    if (this.form.nome.trim().length < 2 || this.form.nomeArquivo.trim().length < 3) return;
    this.saving.set(true);
    const payload: TemplateRequest = {
      nome: this.form.nome.trim(),
      nomeArquivo: this.form.nomeArquivo.trim(),
    };

    const id = this.editingId();
    const obs = id
      ? this.templateService.update(id, payload)
      : this.templateService.create(payload);

    obs.pipe(finalize(() => this.saving.set(false))).subscribe({
      next: () => {
        this.toast.success(
          id ? 'Template atualizado com sucesso!' : 'Template incluído com sucesso!'
        );
        this.modalOpen.set(false);
        this.loadTemplates();
      },
      error: (err) => this.toast.apiError(err, 'Não foi possível salvar o template.'),
    });
  }

  protected executeDelete(t: TemplateResponse): void {
    this.saving.set(true);
    this.templateService
      .delete(t.id)
      .pipe(finalize(() => this.saving.set(false)))
      .subscribe({
        next: (res) => {
          this.toast.success(res.mensagem || 'Template removido com sucesso!');
          this.deleteTarget.set(null);
          this.loadTemplates();
        },
        error: (err) => this.toast.apiError(err, 'Não foi possível remover o template.'),
      });
  }
}
