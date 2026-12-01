import { Component, OnInit, inject, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { Router } from '@angular/router';
import { finalize } from 'rxjs';
import { AuthService } from '../../core/services/auth.service';
import { ToastService } from '../../core/services/toast.service';
import { UsuarioService } from '../../core/services/usuario.service';

@Component({
  selector: 'app-perfil',
  standalone: true,
  imports: [FormsModule],
  template: `
    <div class="page-container">
      <div class="page-header">
        <div class="page-title-group">
          <h1>Meu Perfil e Segurança</h1>
          <p>Atualize seus dados cadastrais e redefina sua senha pessoal de acesso</p>
        </div>
      </div>

      <div class="profile-grid">
        <div class="card">
          <div class="card-header">
            <h2>Dados Cadastrais</h2>
            @if (auth.currentUser(); as u) {
              <span
                class="badge"
                [class.badge-purple]="u.tipo === 'ADMIN'"
                [class.badge-blue]="u.tipo === 'AUTOR'"
              >
                {{ u.tipo }}
              </span>
            }
          </div>
          <div class="card-body">
            <form (ngSubmit)="saveProfile()" style="display: flex; flex-direction: column; gap: 16px">
              <div class="form-group">
                <label>Nome Completo <span class="req">*</span></label>
                <input
                  type="text"
                  name="nome"
                  class="form-control"
                  [(ngModel)]="nome"
                  required
                  minlength="2"
                />
              </div>

              <div class="form-group">
                <label>E-mail Institucional <span class="req">*</span></label>
                <input
                  type="email"
                  name="email"
                  class="form-control"
                  [(ngModel)]="email"
                  required
                />
                <span class="hint">
                  Caso altere seu e-mail de login, será solicitado novo login com o endereço atualizado.
                </span>
              </div>

              <div>
                <button
                  type="submit"
                  class="btn btn-primary"
                  [disabled]="savingProfile() || nome.trim().length < 2 || !email.includes('@')"
                >
                  {{ savingProfile() ? 'Salvando...' : 'Atualizar Dados Pessoais' }}
                </button>
              </div>
            </form>
          </div>
        </div>

        <div class="card">
          <div class="card-header">
            <h2>Redefinir Minha Senha</h2>
          </div>
          <div class="card-body">
            <form (ngSubmit)="changePassword()" style="display: flex; flex-direction: column; gap: 16px">
              <div class="form-group">
                <label>Senha Atual <span class="req">*</span></label>
                <input
                  type="password"
                  name="senhaAnterior"
                  class="form-control"
                  placeholder="Informe sua senha atual"
                  [(ngModel)]="senhaAnterior"
                  required
                />
              </div>

              <div class="form-group">
                <label>Nova Senha (mín. 6 caracteres) <span class="req">*</span></label>
                <input
                  type="password"
                  name="novaSenha"
                  class="form-control"
                  placeholder="Mínimo de 6 caracteres"
                  [(ngModel)]="novaSenha"
                  required
                  minlength="6"
                />
              </div>

              <div class="form-group">
                <label>Confirmar Nova Senha <span class="req">*</span></label>
                <input
                  type="password"
                  name="confirmarSenha"
                  class="form-control"
                  placeholder="Repita a nova senha"
                  [(ngModel)]="confirmarSenha"
                  required
                />
                @if (confirmarSenha && novaSenha !== confirmarSenha) {
                  <span class="field-error">A confirmação não coincide com a nova senha.</span>
                }
              </div>

              <div>
                <button
                  type="submit"
                  class="btn btn-primary"
                  [disabled]="
                    savingPassword() ||
                    !senhaAnterior ||
                    novaSenha.length < 6 ||
                    novaSenha !== confirmarSenha
                  "
                >
                  {{ savingPassword() ? 'Alterando...' : 'Alterar Senha' }}
                </button>
              </div>
            </form>
          </div>
        </div>
      </div>

      @if (auth.currentUser(); as user) {
        <div class="card">
          <div class="card-header">
            <h2>Meus Cursos e Disciplinas Vinculados</h2>
          </div>
          <div class="card-body" style="display: flex; flex-direction: column; gap: 14px">
            <div>
              <strong style="font-size: 0.82rem; color: var(--text-secondary)">Cursos:</strong>
              <div style="display: flex; flex-wrap: wrap; gap: 8px; margin-top: 6px">
                @if (user.cursos.length === 0) {
                  <span style="color: var(--text-muted)">Nenhum curso associado diretamente.</span>
                } @else {
                  @for (c of user.cursos; track c.id) {
                    <span class="badge badge-neutral">{{ c.nome }}</span>
                  }
                }
              </div>
            </div>

            <div>
              <strong style="font-size: 0.82rem; color: var(--text-secondary)">Disciplinas:</strong>
              <div style="display: flex; flex-wrap: wrap; gap: 8px; margin-top: 6px">
                @if (user.disciplinas.length === 0) {
                  <span style="color: var(--text-muted)">Nenhuma disciplina associada.</span>
                } @else {
                  @for (d of user.disciplinas; track d.id) {
                    <span class="badge badge-blue">{{ d.nome }}</span>
                  }
                }
              </div>
            </div>
          </div>
        </div>
      }
    </div>
  `,
  styles: [
    `
      .profile-grid {
        display: grid;
        grid-template-columns: repeat(2, minmax(0, 1fr));
        gap: 20px;

        @media (max-width: 860px) {
          grid-template-columns: 1fr;
        }
      }
    `,
  ],
})
export class PerfilComponent implements OnInit {
  protected readonly auth = inject(AuthService);
  private readonly usuarioService = inject(UsuarioService);
  private readonly toast = inject(ToastService);
  private readonly router = inject(Router);

  protected nome = '';
  protected email = '';

  protected senhaAnterior = '';
  protected novaSenha = '';
  protected confirmarSenha = '';

  protected readonly savingProfile = signal(false);
  protected readonly savingPassword = signal(false);

  ngOnInit(): void {
    const u = this.auth.currentUser();
    if (u) {
      this.nome = u.nome;
      this.email = u.email;
    }
    this.auth.refreshMe().subscribe({
      next: (fresh) => {
        this.nome = fresh.nome;
        this.email = fresh.email;
      },
    });
  }

  protected saveProfile(): void {
    const user = this.auth.currentUser();
    if (!user) return;
    const oldEmail = user.email.toLowerCase();
    const nextEmail = this.email.trim().toLowerCase();

    this.savingProfile.set(true);
    this.usuarioService
      .updateOwnInfo(user.id, { nome: this.nome.trim(), email: nextEmail })
      .pipe(finalize(() => this.savingProfile.set(false)))
      .subscribe({
        next: (updated) => {
          if (oldEmail !== updated.email.toLowerCase()) {
            this.toast.info(
              'Dados atualizados! Como seu e-mail mudou, autentique-se novamente.',
              'Reautenticação necessária'
            );
            this.auth.logout(false);
            void this.router.navigate(['/login'], { queryParams: { email: updated.email } });
          } else {
            this.auth.saveUser(updated);
            this.toast.success('Informações cadastrais atualizadas com sucesso!');
          }
        },
        error: (err) => this.toast.apiError(err, 'Não foi possível atualizar o perfil.'),
      });
  }

  protected changePassword(): void {
    const user = this.auth.currentUser();
    if (!user || this.novaSenha !== this.confirmarSenha) return;

    this.savingPassword.set(true);
    this.usuarioService
      .redefinirPropriaSenha(user.id, {
        senhaAnterior: this.senhaAnterior,
        novaSenha: this.novaSenha,
      })
      .pipe(finalize(() => this.savingPassword.set(false)))
      .subscribe({
        next: (res) => {
          this.toast.success(res.mensagem || 'Senha alterada com sucesso!');
          this.senhaAnterior = '';
          this.novaSenha = '';
          this.confirmarSenha = '';
        },
        error: (err) => this.toast.apiError(err, 'Não foi possível redefinir a senha.'),
      });
  }
}
