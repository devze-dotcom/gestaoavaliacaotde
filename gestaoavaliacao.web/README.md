# UNIFAN — Gestão de Avaliações (Frontend Angular)

Aplicação web **Single Page Application (SPA)** desenvolvida em **Angular 22** (Standalone Components, Signals, TypeScript estrito e SCSS) para consumir todos os recursos da API RESTful **`gestaoavaliacao.api`**.

## Funcionalidades Implementadas

- **Autenticação JWT & Controle de Acesso por Perfil (`ADMIN` / `AUTOR`)**:
  - Tela de login com atalhos de demonstração para as contas pré-carregadas (`DataInitializer`).
  - Interceptor HTTP automático (`Authorization: Bearer <token>`) e Guards de rota (`authGuard`, `guestGuard`, `adminGuard`).
- **Painel Geral (`/dashboard`)**:
  - Indicadores em tempo real, resumo de vínculos acadêmicos do autor e atalhos para avaliações recentes.
- **Gestão de Avaliações (`/avaliacoes` e `/avaliacoes/:id`)**:
  - Suporte aos 4 modos de listagem paginada em disco (Geral Admin, Por Disciplina Admin, Por Autor e Por Disciplina/Autor).
  - Cadastro e edição com todos os 12 tipos regulamentares (`AV1`, `AV2`, `FINAL`, 2ª chamada e adaptadas).
  - Estúdio interativo de montagem da prova: seleção de questões abertas e de múltipla escolha da disciplina, distribuidor automático de pontuação, validação em tempo real da soma de pontos e espelho da prova.
  - Pré-visualização integrada e download de PDF aplicando os templates cadastrados.
- **Banco de Questões (`/questoes`)**:
  - Consulta paginada por disciplina, construtor dinâmico de alternativas (`A` a `F`) com marcação de gabarito e níveis de dificuldade (`FACIL`, `MEDIA`, `DIFICIL`).
- **Catálogo Institucional (`/cursos`, `/disciplinas`, `/templates`)**:
  - Listagens paginadas em disco com tamanho de página configurável e CRUD completo habilitado para `ADMIN`.
- **Administração de Usuários (`/usuarios`) e Meu Perfil (`/perfil`)**:
  - Cadastro de novos usuários (`ADMIN` / `AUTOR`), associação/desassociação interativa `N:N` com cursos e disciplinas, reset de senha por `ADMIN`, edição cadastral própria e redefinição da própria senha.

## Como Executar

1. Certifique-se de que o backend esteja rodando em `http://localhost:8080`:
   ```bash
   cd ../gestaoavaliacao.api
   ./mvnw spring-boot:run
   ```

2. Em outro terminal, inicie o servidor de desenvolvimento Angular:
   ```bash
   cd gestaoavaliacao.web
   npm install
   npm start
   ```

3. Acesse no navegador: **`http://localhost:4200`**
