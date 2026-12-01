import { Component, OnInit, inject, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { finalize, forkJoin } from 'rxjs';
import {
  CursoResponse,
  DisciplinaResponse,
  UserCreateRequest,
  UserResponse,
  UserTipo,
} from '../../core/models/api.models';
import { AuthService } from '../../core/services/auth.service';
import { CursoService } from '../../core/services/curso.service';
import { DisciplinaService } from '../../core/services/disciplina.service';
import { ToastService } from '../../core/services/toast.service';
import { UsuarioService } from '../../core/services/usuario.service';
import { PaginationComponent } from '../../shared/components/pagination/pagination.component';

@Component({
  selector: 'app-usuarios',
  standalone: true,
  imports: [FormsModule, PaginationComponent],
  template: `
    <div class="page-container">
      <div class="page-header">
        <div class="page-title-group">
          <h1>Gestão de Usuários e Vínculos</h1>
          <p>
            Cadastre administradores e docentes autores, gerencie associações com cursos/disciplinas e resete senhas
          </p>
        </div>
        <div class="page-actions">
          <button type="button" class="btn btn-primary" (click)="openCreateModal()">
            + Novo Usuário
          </button>
        </div>
      </div>

      <div class="card">
        <div class="toolbar">
          <div class="toolbar-left">
            <span style="font-size: 0.84rem; color: var(--text-secondary)">
              Nota: Somente o próprio usuário pode editar seus dados pessoais; o ADMIN gerencia cadastros, vínculos e resets de senha.
            </span>
          </div>
          <div class="toolbar-right">
            <button type="button" class="btn btn-secondary btn-sm" (click)="loadUsers()">
              Atualizar
            </button>
          </div>
        </div>

        @if (loading()) {
          <div class="loading-box">
            <div class="spinner"></div>
            <span>Carregando usuários...</span>
          </div>
        } @else {
          <div class="table-wrapper">
            <table class="data-table">
              <thead>
                <tr>
                  <th>ID</th>
                  <th>Usuário</th>
                  <th>Perfil</th>
                  <th>Cursos Vinculados</th>
                  <th>Disciplinas Vinculadas</th>
                  <th style="text-align: right">Ações Administrativas</th>
                </tr>
              </thead>
              <tbody>
                @for (u of usuarios(); track u.id) {
                  <tr>
                    <td class="mono">#{{ u.id }}</td>
                    <td>
                      <strong>{{ u.nome }}</strong>
                      @if (u.id === auth.currentUser()?.id) {
                        <span class="badge badge-green" style="margin-left: 6px">Você</span>
                      }
                      <div style="font-size: 0.78rem; color: var(--text-muted)">{{ u.email }}</div>
                    </td>
                    <td>
                      <span
                        class="badge"
                        [class.badge-purple]="u.tipo === 'ADMIN'"
                        [class.badge-blue]="u.tipo === 'AUTOR'"
                      >
                        {{ u.tipo }}
                      </span>
                    </td>
                    <td>
                      <div class="chips-cell">
                        @if (u.cursos.length === 0) {
                          <span style="color: var(--text-muted); font-size: 0.78rem">Nenhum</span>
                        } @else {
                          @for (c of u.cursos; track c.id) {
                            <span class="badge badge-neutral">{{ c.nome }}</span>
                          }
                        }
                      </div>
                    </td>
                    <td>
                      <div class="chips-cell">
                        @if (u.disciplinas.length === 0) {
                          <span style="color: var(--text-muted); font-size: 0.78rem">Nenhuma</span>
                        } @else {
                          @for (d of u.disciplinas; track d.id) {
                            <span class="badge badge-blue">{{ d.nome }}</span>
                          }
                        }
                      </div>
                    </td>
                    <td class="actions-cell">
                      <button
                        type="button"
                        class="btn btn-soft btn-sm"
                        (click)="openLinksModal(u)"
                      >
                        Vínculos
                      </button>

                      @if (u.id !== auth.currentUser()?.id) {
                        <button
                          type="button"
                          class="btn btn-secondary btn-sm"
                          (click)="resetTarget.set(u)"
                          title="Resetar para a senha padrão configurada no servidor"
                        >
                          Resetar Senha
                        </button>
                        <button
                          type="button"
                          class="btn btn-danger-soft btn-sm"
                          (click)="deleteTarget.set(u)"
                        >
                          Remover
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

      <!-- Create User Modal -->
      @if (createModalOpen()) {
        <div class="modal-backdrop" (click)="createModalOpen.set(false)">
          <div class="modal-panel modal-lg" (click)="$event.stopPropagation()">
            <div class="modal-header">
              <h2>Cadastrar Novo Usuário</h2>
              <button type="button" class="close-btn" (click)="createModalOpen.set(false)">✕</button>
            </div>
            <form (ngSubmit)="createUser()">
              <div class="modal-body">
                <div class="form-grid">
                  <div class="form-group">
                    <label>Nome Completo <span class="req">*</span></label>
                    <input
                      type="text"
                      name="nome"
                      class="form-control"
                      placeholder="Ex: Prof. Carlos Eduardo"
                      [(ngModel)]="createForm.nome"
                      required
                    />
                  </div>

                  <div class="form-group">
                    <label>E-mail Institucional <span class="req">*</span></label>
                    <input
                      type="email"
                      name="email"
                      class="form-control"
                      placeholder="carlos@unifan.edu.br"
                      [(ngModel)]="createForm.email"
                      required
                    />
                  </div>

                  <div class="form-group">
                    <label>Senha Inicial (mín. 6 caracteres) <span class="req">*</span></label>
                    <input
                      type="password"
                      name="senha"
                      class="form-control"
                      placeholder="Mínimo 6 caracteres"
                      [(ngModel)]="createForm.senha"
                      required
                      minlength="6"
                    />
                  </div>

                  <div class="form-group">
                    <label>Tipo de Perfil <span class="req">*</span></label>
                    <select name="tipo" class="form-control" [(ngModel)]="createForm.tipo">
                      <option value="AUTOR">AUTOR (Docente elaborador)</option>
                      <option value="ADMIN">ADMIN (Administrador)</option>
                    </select>
                  </div>
                </div>

                <div class="selector-section">
                  <label class="sec-title">Vínculos Iniciais com Disciplinas (opcional):</label>
                  <span class="hint">
                    Ao vincular uma disciplina, o curso correspondente é vinculado automaticamente.
                  </span>
                  <div class="checkbox-grid">
                    @for (d of todasDisciplinas(); track d.id) {
                      <label class="check-tile">
                        <input
                          type="checkbox"
                          [checked]="selectedCreateDisciplinas.has(d.id)"
                          (change)="toggleCreateDisciplina(d.id)"
                        />
                        <div>
                          <strong>{{ d.nome }}</strong>
                          <span>{{ d.cursoNome }} • {{ d.turno }}</span>
                        </div>
                      </label>
                    }
                  </div>
                </div>
              </div>
              <div class="modal-footer">
                <button type="button" class="btn btn-secondary" (click)="createModalOpen.set(false)">
                  Cancelar
                </button>
                <button
                  type="submit"
                  class="btn btn-primary"
                  [disabled]="
                    saving() ||
                    createForm.nome.trim().length < 2 ||
                    !createForm.email.includes('@') ||
                    createForm.senha.length < 6
                  "
                >
                  {{ saving() ? 'Cadastrando...' : 'Cadastrar Usuário' }}
                </button>
              </div>
            </form>
          </div>
        </div>
      }

      <!-- Manage Links Modal -->
      @if (linksUser(); as targetUser) {
        <div class="modal-backdrop" (click)="linksUser.set(null)">
          <div class="modal-panel modal-lg" (click)="$event.stopPropagation()">
            <div class="modal-header">
              <h2>Vínculos de {{ targetUser.nome }}</h2>
              <button type="button" class="close-btn" (click)="linksUser.set(null)">✕</button>
            </div>
            <div class="modal-body">
              <div class="callout callout-info">
                <span>
                  Clique nos itens abaixo para associar ou desassociar cursos e disciplinas em tempo real. Para elaborar questões e avaliações em uma disciplina, o <strong>AUTOR</strong> precisa estar vinculado a ela.
                </span>
              </div>

              <div class="selector-section">
                <label class="sec-title">Cursos Associados</label>
                <div class="checkbox-grid">
                  @for (c of todosCursos(); track c.id) {
                    <button
                      type="button"
                      class="toggle-tile"
                      [class.active]="hasCurso(targetUser, c.id)"
                      [disabled]="linkBusy()"
                      (click)="toggleUserCurso(targetUser, c.id)"
                    >
                      <span class="status-dot"></span>
                      <div>
                        <strong>{{ c.nome }}</strong>
                        <span>{{ c.formatoAula }}</span>
                      </div>
                    </button>
                  }
                </div>
              </div>

              <div class="selector-section">
                <label class="sec-title">Disciplinas Associadas</label>
                <div class="checkbox-grid">
                  @for (d of todasDisciplinas(); track d.id) {
                    <button
                      type="button"
                      class="toggle-tile"
                      [class.active]="hasDisciplina(targetUser, d.id)"
                      [disabled]="linkBusy()"
                      (click)="toggleUserDisciplina(targetUser, d.id)"
                    >
                      <span class="status-dot"></span>
                      <div>
                        <strong>{{ d.nome }}</strong>
                        <span>{{ d.cursoNome }} • {{ d.cargaHoraria }}h</span>
                      </div>
                    </button>
                  }
                </div>
              </div>
            </div>
            <div class="modal-footer">
              <button type="button" class="btn btn-primary" (click)="linksUser.set(null)">
                Concluir
              </button>
            </div>
          </div>
        </div>
      }

      <!-- Reset Password Confirmation -->
      @if (resetTarget(); as target) {
        <div class="modal-backdrop" (click)="resetTarget.set(null)">
          <div class="modal-panel" style="max-width: 460px" (click)="$event.stopPropagation()">
            <div class="modal-header">
              <h2>Resetar Senha de Usuário</h2>
              <button type="button" class="close-btn" (click)="resetTarget.set(null)">✕</button>
            </div>
            <div class="modal-body">
              <p>
                Deseja redefinir a senha de <strong>{{ target.nome }}</strong> ({{ target.email }}) para a
                <strong>senha padrão institucional</strong> configurada no servidor?
              </p>
            </div>
            <div class="modal-footer">
              <button type="button" class="btn btn-secondary" (click)="resetTarget.set(null)">
                Cancelar
              </button>
              <button
                type="button"
                class="btn btn-primary"
                [disabled]="saving()"
                (click)="executeResetPassword(target)"
              >
                {{ saving() ? 'Resetando...' : 'Confirmar Reset' }}
              </button>
            </div>
          </div>
        </div>
      }

      <!-- Delete User Confirmation -->
      @if (deleteTarget(); as target) {
        <div class="modal-backdrop" (click)="deleteTarget.set(null)">
          <div class="modal-panel" style="max-width: 460px" (click)="$event.stopPropagation()">
            <div class="modal-header">
              <h2>Remover Usuário</h2>
              <button type="button" class="close-btn" (click)="deleteTarget.set(null)">✕</button>
            </div>
            <div class="modal-body">
              <p>
                Confirma a exclusão do usuário <strong>{{ target.nome }}</strong>?
              </p>
              <div class="callout callout-warning">
                <span>
                  Usuários que já elaboraram questões ou avaliações não podem ser removidos para manter o histórico de autoria acadêmica.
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
                {{ saving() ? 'Removendo...' : 'Remover Usuário' }}
              </button>
            </div>
          </div>
        </div>
      }
    </div>
  `,
  styles: [
    `
      .chips-cell {
        display: flex;
        flex-wrap: wrap;
        gap: 5px;
        max-width: 260px;
      }

      .selector-section {
        display: flex;
        flex-direction: column;
        gap: 8px;
        padding-top: 8px;

        .sec-title {
          font-size: 0.85rem;
          font-weight: 700;
          color: var(--text-primary);
        }

        .hint {
          font-size: 0.77rem;
          color: var(--text-muted);
        }
      }

      .checkbox-grid {
        display: grid;
        grid-template-columns: repeat(2, minmax(0, 1fr));
        gap: 10px;

        @media (max-width: 640px) {
          grid-template-columns: 1fr;
        }
      }

      .check-tile {
        display: flex;
        align-items: flex-start;
        gap: 10px;
        padding: 10px 12px;
        border: 1px solid var(--border-color);
        border-radius: var(--radius-md);
        background: var(--bg-subtle);
        cursor: pointer;

        input {
          margin-top: 3px;
        }

        div {
          display: flex;
          flex-direction: column;
          gap: 2px;

          strong {
            font-size: 0.83rem;
          }

          span {
            font-size: 0.74rem;
            color: var(--text-muted);
          }
        }
      }

      .toggle-tile {
        display: flex;
        align-items: center;
        gap: 10px;
        padding: 11px 13px;
        border-radius: var(--radius-md);
        border: 1px solid var(--border-color);
        background: #ffffff;
        text-align: left;
        cursor: pointer;
        transition: all 0.14s ease;

        .status-dot {
          width: 10px;
          height: 10px;
          border-radius: 50%;
          background: #cbd5e1;
          flex-shrink: 0;
        }

        div {
          display: flex;
          flex-direction: column;
          gap: 2px;

          strong {
            font-size: 0.84rem;
            color: var(--text-primary);
          }

          span {
            font-size: 0.74rem;
            color: var(--text-muted);
          }
        }

        &.active {
          border-color: var(--primary);
          background: var(--primary-soft);

          .status-dot {
            background: var(--primary);
            box-shadow: 0 0 0 3px rgba(37, 99, 235, 0.2);
          }
        }

        &:hover:not(:disabled) {
          border-color: var(--primary-soft-border);
        }
      }
    `,
  ],
})
export class UsuariosComponent implements OnInit {
  protected readonly auth = inject(AuthService);
  private readonly usuarioService = inject(UsuarioService);
  private readonly cursoService = inject(CursoService);
  private readonly disciplinaService = inject(DisciplinaService);
  private readonly toast = inject(ToastService);

  protected readonly usuarios = signal<UserResponse[]>([]);
  protected readonly todosCursos = signal<CursoResponse[]>([]);
  protected readonly todasDisciplinas = signal<DisciplinaResponse[]>([]);

  protected readonly loading = signal(true);
  protected readonly saving = signal(false);
  protected readonly linkBusy = signal(false);

  protected readonly page = signal(0);
  protected readonly size = signal(10);
  protected readonly totalElements = signal(0);
  protected readonly totalPages = signal(0);
  protected readonly first = signal(true);
  protected readonly last = signal(true);

  protected readonly createModalOpen = signal(false);
  protected readonly linksUser = signal<UserResponse | null>(null);
  protected readonly resetTarget = signal<UserResponse | null>(null);
  protected readonly deleteTarget = signal<UserResponse | null>(null);

  protected createForm: { nome: string; email: string; senha: string; tipo: UserTipo } = {
    nome: '',
    email: '',
    senha: '',
    tipo: 'AUTOR',
  };
  protected selectedCreateDisciplinas = new Set<number>();

  ngOnInit(): void {
    this.loadUsers();
    this.loadCatalog();
  }

  private loadCatalog(): void {
    forkJoin({
      cursos: this.cursoService.findAll({ page: 0, size: 100, sort: 'nome,asc' }),
      disciplinas: this.disciplinaService.findAll({ page: 0, size: 100, sort: 'nome,asc' }),
    }).subscribe({
      next: ({ cursos, disciplinas }) => {
        this.todosCursos.set(cursos.content);
        this.todasDisciplinas.set(disciplinas.content);
      },
    });
  }

  protected loadUsers(): void {
    this.loading.set(true);
    this.usuarioService
      .findAll({ page: this.page(), size: this.size(), sort: 'id,asc' })
      .pipe(finalize(() => this.loading.set(false)))
      .subscribe({
        next: (res) => {
          this.usuarios.set(res.content);
          this.page.set(res.page);
          this.size.set(res.size);
          this.totalElements.set(res.totalElements);
          this.totalPages.set(res.totalPages);
          this.first.set(res.first);
          this.last.set(res.last);
        },
        error: (err) => this.toast.apiError(err, 'Erro ao carregar usuários.'),
      });
  }

  protected onPageChange(p: number): void {
    this.page.set(p);
    this.loadUsers();
  }

  protected onSizeChange(s: number): void {
    this.size.set(s);
    this.page.set(0);
    this.loadUsers();
  }

  protected openCreateModal(): void {
    this.createForm = { nome: '', email: '', senha: '', tipo: 'AUTOR' };
    this.selectedCreateDisciplinas.clear();
    this.createModalOpen.set(true);
  }

  protected toggleCreateDisciplina(id: number): void {
    if (this.selectedCreateDisciplinas.has(id)) {
      this.selectedCreateDisciplinas.delete(id);
    } else {
      this.selectedCreateDisciplinas.add(id);
    }
  }

  protected createUser(): void {
    this.saving.set(true);
    const payload: UserCreateRequest = {
      nome: this.createForm.nome.trim(),
      email: this.createForm.email.trim(),
      senha: this.createForm.senha,
      tipo: this.createForm.tipo,
      disciplinaIds: Array.from(this.selectedCreateDisciplinas),
    };

    this.usuarioService
      .create(payload)
      .pipe(finalize(() => this.saving.set(false)))
      .subscribe({
        next: (created) => {
          this.toast.success(`Usuário ${created.nome} cadastrado com sucesso!`);
          this.createModalOpen.set(false);
          this.loadUsers();
        },
        error: (err) => this.toast.apiError(err, 'Não foi possível cadastrar o usuário.'),
      });
  }

  protected openLinksModal(u: UserResponse): void {
    this.linksUser.set(u);
  }

  protected hasCurso(u: UserResponse, cursoId: number): boolean {
    return u.cursos.some((c) => c.id === cursoId);
  }

  protected hasDisciplina(u: UserResponse, disciplinaId: number): boolean {
    return u.disciplinas.some((d) => d.id === disciplinaId);
  }

  protected toggleUserCurso(u: UserResponse, cursoId: number): void {
    this.linkBusy.set(true);
    const obs = this.hasCurso(u, cursoId)
      ? this.usuarioService.desassociarCurso(u.id, cursoId)
      : this.usuarioService.associarCurso(u.id, cursoId);

    obs.pipe(finalize(() => this.linkBusy.set(false))).subscribe({
      next: (updated) => this.syncUpdatedUser(updated),
      error: (err) => this.toast.apiError(err, 'Erro ao alterar vínculo de curso.'),
    });
  }

  protected toggleUserDisciplina(u: UserResponse, disciplinaId: number): void {
    this.linkBusy.set(true);
    const obs = this.hasDisciplina(u, disciplinaId)
      ? this.usuarioService.desassociarDisciplina(u.id, disciplinaId)
      : this.usuarioService.associarDisciplina(u.id, disciplinaId);

    obs.pipe(finalize(() => this.linkBusy.set(false))).subscribe({
      next: (updated) => this.syncUpdatedUser(updated),
      error: (err) => this.toast.apiError(err, 'Erro ao alterar vínculo de disciplina.'),
    });
  }

  private syncUpdatedUser(updated: UserResponse): void {
    this.linksUser.set(updated);
    this.usuarios.update((list) => list.map((item) => (item.id === updated.id ? updated : item)));
    if (this.auth.currentUser()?.id === updated.id) {
      this.auth.saveUser(updated);
    }
  }

  protected executeResetPassword(u: UserResponse): void {
    this.saving.set(true);
    this.usuarioService
      .resetarSenhaOutroUsuario(u.id)
      .pipe(finalize(() => this.saving.set(false)))
      .subscribe({
        next: (res) => {
          this.toast.success(res.mensagem || 'Senha resetada para a senha padrão!');
          this.resetTarget.set(null);
        },
        error: (err) => this.toast.apiError(err, 'Não foi possível resetar a senha.'),
      });
  }

  protected executeDelete(u: UserResponse): void {
    this.saving.set(true);
    this.usuarioService
      .delete(u.id)
      .pipe(finalize(() => this.saving.set(false)))
      .subscribe({
        next: (res) => {
          this.toast.success(res.mensagem || 'Usuário removido com sucesso!');
          this.deleteTarget.set(null);
          this.loadUsers();
        },
        error: (err) => this.toast.apiError(err, 'Não foi possível remover o usuário.'),
      });
  }
}
