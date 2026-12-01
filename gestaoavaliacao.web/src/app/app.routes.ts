import { Routes } from '@angular/router';
import { adminGuard, authGuard, guestGuard } from './core/guards/auth.guard';
import { ShellComponent } from './layout/shell/shell.component';

export const routes: Routes = [
  {
    path: 'login',
    canActivate: [guestGuard],
    loadComponent: () =>
      import('./features/login/login.component').then((m) => m.LoginComponent),
  },
  {
    path: '',
    component: ShellComponent,
    canActivate: [authGuard],
    children: [
      { path: '', pathMatch: 'full', redirectTo: 'dashboard' },
      {
        path: 'dashboard',
        loadComponent: () =>
          import('./features/dashboard/dashboard.component').then((m) => m.DashboardComponent),
      },
      {
        path: 'cursos',
        loadComponent: () =>
          import('./features/cursos/cursos.component').then((m) => m.CursosComponent),
      },
      {
        path: 'disciplinas',
        loadComponent: () =>
          import('./features/disciplinas/disciplinas.component').then(
            (m) => m.DisciplinasComponent
          ),
      },
      {
        path: 'questoes',
        loadComponent: () =>
          import('./features/questoes/questoes.component').then((m) => m.QuestoesComponent),
      },
      {
        path: 'avaliacoes',
        loadComponent: () =>
          import('./features/avaliacoes/avaliacoes-list.component').then(
            (m) => m.AvaliacoesListComponent
          ),
      },
      {
        path: 'avaliacoes/:id',
        loadComponent: () =>
          import('./features/avaliacoes/avaliacao-detail.component').then(
            (m) => m.AvaliacaoDetailComponent
          ),
      },
      {
        path: 'templates',
        loadComponent: () =>
          import('./features/templates/templates.component').then((m) => m.TemplatesComponent),
      },
      {
        path: 'usuarios',
        canActivate: [adminGuard],
        loadComponent: () =>
          import('./features/usuarios/usuarios.component').then((m) => m.UsuariosComponent),
      },
      {
        path: 'perfil',
        loadComponent: () =>
          import('./features/perfil/perfil.component').then((m) => m.PerfilComponent),
      },
    ],
  },
  { path: '**', redirectTo: 'dashboard' },
];
