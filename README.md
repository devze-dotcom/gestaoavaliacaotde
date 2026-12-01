# Sistema de Gestão de Avaliações — UNIFAN (AV2)

API RESTful completa para **Gestão de Avaliações Acadêmicas**, desenvolvida com **Java 21**, **Spring Boot 3.4**, **Spring Security + JWT**, **Spring Data JPA**, **Banco Relacional H2 em Memória** e **Geração de PDF baseada em Templates (Thymeleaf + Flying Saucer / OpenPDF)**.

---

## Sumário do Que Foi Desenvolvido e Alterado

1. **Migração para Java 21 e Banco H2 em Memória (Remoção total do PostgreSQL)**
   - Removidos o driver do PostgreSQL, o `docker-compose.yml` e o script SQL legado do PostgreSQL.
   - Configurado o banco relacional **H2 Database 100% em memória** (`jdbc:h2:mem:gestaoavaliacao`), dispensando instalação de SGBD externo ou containers Docker.
   - Habilitado o **H2 Console** em `/h2-console` para inspeção visual das tabelas em tempo de execução.

2. **Parametrização por Variáveis de Ambiente (Zero Hardcode)**
   - Conforme exigido na especificação da atividade, **nenhum parâmetro de acesso ao banco ou segredo está fixo (hardcoded)** no código-fonte ou no `application.yml`.
   - Os parâmetros `DB_URL`, `DB_NAME`, `DB_USER`, `DB_PASSWORD`, `JWT_SECRET`, `JWT_EXPIRATION` e `DEFAULT_RESET_PASSWORD` são lidos de variáveis de ambiente do sistema operacional ou automaticamente do arquivo `.env` na raiz do repositório (`spring.config.import`).

3. **Arquitetura Orientada a Objetos e Padrão MVC (API REST / JSON)**
   - **`model`**: Entidades JPA (`User`, `Curso`, `Disciplina`, `Questao`, `Avaliacao`, `AvaliacaoQuestao`, `Template`) e Enums tipados (`UserTipo`, `FormatoAula`, `TurnoDisciplina`, `TipoQuestao`, `NivelDificuldade`, `TipoAvaliacao` com todos os 12 tipos oficiais).
   - **`repository`**: Camada de persistência com Spring Data JPA e consultas paginadas diretamente no banco.
   - **`service`**: Regras de negócio, validações de integridade referencial, controle de autoria e geração de PDF.
   - **`controller`**: Camada de exposição dos endpoints REST trafegando exclusivamente **JSON** (e `application/pdf` no download da prova).
   - **`dto`**: Records imutáveis do Java 21 com Bean Validation (`@Valid`) e resposta padronizada de paginação (`PageResponseDTO`).
   - **`security` & `exception`**: Filtro stateless JWT (`Bearer`), handlers customizados para respostas `401`/`403` em JSON e tratamento global de exceções (`GlobalExceptionHandler`).

4. **Paginação em Disco em Todas as Listagens**
   - Todos os endpoints que retornam coleções utilizam `Pageable` (`page`, `size`, `sort`) do Spring Data JPA, executando paginação real via SQL (`LIMIT` / `OFFSET`) no banco de dados relacional.

5. **Implementação Completa dos Módulos e Regras de Negócio**
   - **Gestão de Usuários**: Perfis `ADMIN` e `AUTOR`, e-mail único, cadastro exclusivo por `ADMIN`, reset de senha de outro usuário para senha padrão por `ADMIN`, exclusão por `ADMIN` bloqueada caso o usuário possua questões/avaliações criadas, edição cadastral exclusiva pelo próprio usuário, redefinição da própria senha mediante confirmação da `senhaAnterior`, associação `N:N` com cursos e disciplinas e listagem paginada exclusiva para `ADMIN`.
   - **Gestão de Cursos**: Formatos `PRESENCIAL`, `EAD` e `SEMI-PRESENCIAL`; criação/edição/remoção exclusivas para `ADMIN`; bloqueio de exclusão caso haja disciplinas, avaliações ou usuários vinculados; listagem paginada para qualquer usuário autenticado.
   - **Gestão de Disciplinas**: Com carga horária, turno (`VESPERTINO` / `NOTURNO`) e vínculo ao curso; criação/edição/remoção exclusivas para `ADMIN`; bloqueio de exclusão caso haja questões, avaliações ou usuários vinculados; listagens paginadas geral e por curso.
   - **Gestão de Questões**: Tipos `ABERTA` e `MULTIPLA_ESCOLHA` (com quantidade de opções, lista de alternativas e resposta correta) e níveis `FACIL`, `MEDIA` e `DIFICIL`; criação exclusiva por `AUTOR` associado à disciplina; alteração por `ADMIN` ou próprio autor; exclusão por `ADMIN` ou próprio autor apenas se não utilizada em nenhuma avaliação; listagem paginada por disciplina restrita a usuários associados à disciplina (ou `ADMIN`).
   - **Gestão de Avaliações (Foco Principal da AV2)**:
     - Criação de avaliações por `AUTOR` associado à disciplina com os 12 tipos regulamentares (`AV1`, `AV1-SEGUNDA-CHAMADA`, `AV1-ADAPTADA`, `AV1-ADAPTADA-SEGUNDA-CHAMADA`, `AV2`, `AV2-SEGUNDA-CHAMADA`, `AV2-ADAPTADA`, `AV2-ADAPTADA-SEGUNDA-CHAMADA`, `FINAL`, `FINAL-SEGUNDA-CHAMADA`, `FINAL-ADAPTADA`, `FINAL-ADAPTADA-SEGUNDA-CHAMADA`).
     - Atualização e remoção de avaliações por `ADMIN` ou pelo próprio autor.
     - Associação de questões de múltipla escolha e questões abertas informando o `valorQuestao` individual, validando exatamente a quantidade configurada de cada tipo, o pertencimento à mesma disciplina e a soma dos valores igual ao `valorAvaliacao`.
     - Quatro modos de listagem paginada em disco:
       1. Listagem geral de avaliações (`GET /avaliacoes` — exclusivo `ADMIN`).
       2. Listagem de avaliações por disciplina (`GET /avaliacoes/disciplina/{disciplinaId}` — exclusivo `ADMIN`).
       3. Listagem de avaliações por autor (`GET /avaliacoes/autor` — retorna apenas avaliações das quais o usuário logado é autor).
       4. Listagem de avaliações por disciplina/autor (`GET /avaliacoes/autor/disciplina/{disciplinaId}` — retorna apenas avaliações da disciplina das quais o usuário logado é autor).
   - **Gestão de Templates e Geração de PDF**:
     - Inclusão, alteração e remoção de templates de avaliação (`POST`, `PUT`, `DELETE /templates`) exclusivas para `ADMIN`, e listagem paginada (`GET /templates`) para escolha do autor.
     - Três templates HTML/XHTML prontos em `src/main/resources/templates/`: `template-padrao.html`, `template-compacto.html` e `template-formal.html` (além de suporte a templates externos na pasta `./templates/`).
     - Geração do arquivo PDF (`GET /avaliacoes/{id}/pdf?templateId={templateId}` ou `POST /avaliacoes/{id}/pdf`) permitida **exclusivamente ao próprio autor da avaliação**.

---

## Pré-requisitos

| Ferramenta | Versão | Observação |
| :--- | :--- | :--- |
| **Java JDK** | **21** | Obrigatório Java 21 (`java -version`) |
| **Maven** | **3.9+** *(Opcional)* | O projeto já inclui o Maven Wrapper (`./mvnw` e `mvnw.cmd`) |

> Não é necessário instalar PostgreSQL nem Docker: o banco **H2** roda automaticamente em memória junto com a aplicação.

---

## Variáveis de Ambiente

Na raiz do repositório já existe o arquivo `.env` (e `.env.example`) carregado automaticamente pelo Spring Boot:

```properties
DB_URL=jdbc:h2:mem:
DB_NAME=gestaoavaliacao
DB_USER=sa
DB_PASSWORD=

JWT_SECRET=404E635266556A586E3272357538782F413F4428472B4B6250645367566B5970
JWT_EXPIRATION=86400000
DEFAULT_RESET_PASSWORD=123456
```

Caso deseje sobrescrever via variáveis de ambiente do sistema operacional antes de rodar:

```bash
export DB_URL="jdbc:h2:mem:"
export DB_NAME="gestaoavaliacao"
export DB_USER="sa"
export DB_PASSWORD=""
export JWT_SECRET="404E635266556A586E3272357538782F413F4428472B4B6250645367566B5970"
export JWT_EXPIRATION=86400000
export DEFAULT_RESET_PASSWORD="123456"
```

---

## Como Rodar o Sistema e os Testes

### 1. Acessar o diretório da API

```bash
cd gestaoavaliacao.api
```

### 2. Executar os Testes Automatizados

```bash
# Linux / macOS
./mvnw clean test

# Windows (CMD / PowerShell)
mvnw.cmd clean test
```

### 3. Iniciar a Aplicação Spring Boot

```bash
# Linux / macOS
./mvnw spring-boot:run

# Windows (CMD / PowerShell)
mvnw.cmd spring-boot:run
```

A aplicação subirá em **`http://localhost:8080`**.

### 4. Iniciar o Frontend em Angular (`gestaoavaliacao.web`)

Em um segundo terminal, na raiz do projeto:

```bash
cd gestaoavaliacao.web
npm install
npm start
```

O portal web ficará disponível em **`http://localhost:4200`**, já integrado à API em `http://localhost:8080`.

---

## Acessos Rápidos (Swagger UI, H2 Console e Seed Inicial)

- **Swagger UI (Documentação interativa para testar todos os endpoints)**:
  `http://localhost:8080/swagger-ui.html`
- **H2 Database Console**:
  `http://localhost:8080/h2-console`
  - **JDBC URL**: `jdbc:h2:mem:gestaoavaliacao`
  - **User Name**: `sa`
  - **Password**: *(em branco)*

### Usuários e Dados Carregados Automaticamente (`DataInitializer`)

Ao subir a aplicação, o `DataInitializer` popula automaticamente o banco H2 em memória com dados prontos para demonstração:

| Perfil | E-mail | Senha | Vínculos Iniciais |
| :--- | :--- | :--- | :--- |
| **ADMIN** | `admin@unifan.edu.br` | `123456` | Acesso administrativo total |
| **AUTOR** | `autor@unifan.edu.br` | `123456` | Curso *Engenharia de Software* / Disciplina *Programação Backend* (ID `1`) + Avaliação AV2 (ID `1`) já com 3 questões associadas |
| **AUTOR** | `mariana@unifan.edu.br` | `123456` | Curso *ADS* / Disciplina *Banco de Dados Relacional* (ID `2`) |

Templates pré-cadastrados para geração imediata de PDF:
- **ID `1`**: `Template Padrão Institucional UNIFAN` (`template-padrao.html`)
- **ID `2`**: `Template Compacto Econômico` (`template-compacto.html`)
- **ID `3`**: `Template Formal Acadêmico` (`template-formal.html`)

---

## Guia de Endpoints da API

> Todos os endpoints de listagem aceitam os parâmetros de paginação em disco: `?page=0&size=10&sort=id,asc`.
> Todos os endpoints (exceto `POST /auth/login`) exigem o header `Authorization: Bearer <TOKEN_JWT>`.

### 1. Autenticação (`/auth`)

| Método | Rota | Perfil | Descrição |
| :--- | :--- | :--- | :--- |
| `POST` | `/auth/login` | Público | Autentica com `email` e `senha` e retorna o token JWT em JSON |

Exemplo:
```bash
curl -X POST http://localhost:8080/auth/login \
  -H "Content-Type: application/json" \
  -d '{"email": "autor@unifan.edu.br", "senha": "123456"}'
```

### 2. Usuários (`/usuarios`)

| Método | Rota | Permissão | Descrição |
| :--- | :--- | :--- | :--- |
| `GET` | `/usuarios` | `ADMIN` | Lista todos os usuários com paginação em disco |
| `GET` | `/usuarios/me` | Autenticado | Retorna os dados do usuário logado |
| `GET` | `/usuarios/{id}` | `ADMIN` ou Próprio | Consulta usuário por ID |
| `POST` | `/usuarios` | `ADMIN` | Cadastra novo usuário (`ADMIN` ou `AUTOR`) |
| `PUT` | `/usuarios/{id}` | Próprio Usuário | Atualiza `nome` e `email` das próprias informações |
| `PATCH` | `/usuarios/{id}/redefinir-senha` | Próprio Usuário | Redefine a própria senha informando `senhaAnterior` e `novaSenha` |
| `PATCH` | `/usuarios/{id}/resetar-senha` | `ADMIN` | Reseta a senha de outro usuário para a senha padrão |
| `DELETE` | `/usuarios/{id}` | `ADMIN` | Remove outro usuário (desde que não possua questões/avaliações) |
| `POST` | `/usuarios/{id}/cursos/{cursoId}` | `ADMIN` | Associa usuário a um curso |
| `DELETE` | `/usuarios/{id}/cursos/{cursoId}` | `ADMIN` | Remove associação de usuário com curso |
| `POST` | `/usuarios/{id}/disciplinas/{disciplinaId}` | `ADMIN` | Associa usuário a uma disciplina |
| `DELETE` | `/usuarios/{id}/disciplinas/{disciplinaId}` | `ADMIN` | Remove associação de usuário com disciplina |

### 3. Cursos (`/cursos`)

| Método | Rota | Permissão | Descrição |
| :--- | :--- | :--- | :--- |
| `GET` | `/cursos` | Autenticado | Lista cursos com paginação em disco |
| `GET` | `/cursos/{id}` | Autenticado | Consulta curso por ID |
| `POST` | `/cursos` | `ADMIN` | Cria curso (`PRESENCIAL`, `EAD` ou `SEMI-PRESENCIAL`) |
| `PUT` | `/cursos/{id}` | `ADMIN` | Atualiza curso |
| `DELETE` | `/cursos/{id}` | `ADMIN` | Remove curso (se não houver disciplinas, avaliações ou usuários associados) |

### 4. Disciplinas (`/disciplinas`)

| Método | Rota | Permissão | Descrição |
| :--- | :--- | :--- | :--- |
| `GET` | `/disciplinas` | Autenticado | Lista todas as disciplinas com paginação em disco |
| `GET` | `/disciplinas/curso/{cursoId}` | Autenticado | Lista disciplinas de um curso com paginação em disco |
| `GET` | `/disciplinas/{id}` | Autenticado | Consulta disciplina por ID |
| `POST` | `/disciplinas` | `ADMIN` | Cria disciplina (`VESPERTINO` ou `NOTURNO`) |
| `PUT` | `/disciplinas/{id}` | `ADMIN` | Atualiza disciplina |
| `DELETE` | `/disciplinas/{id}` | `ADMIN` | Remove disciplina (se não houver questões, avaliações ou usuários associados) |

### 5. Questões (`/questoes`)

| Método | Rota | Permissão | Descrição |
| :--- | :--- | :--- | :--- |
| `GET` | `/questoes/disciplina/{disciplinaId}` | Associado à disciplina (ou `ADMIN`) | Lista questões da disciplina com paginação em disco |
| `GET` | `/questoes/{id}` | Associado à disciplina (ou `ADMIN`) | Consulta questão por ID |
| `POST` | `/questoes` | `AUTOR` associado à disciplina | Cadastra questão `ABERTA` ou `MULTIPLA_ESCOLHA` |
| `PUT` | `/questoes/{id}` | Próprio Autor ou `ADMIN` | Atualiza questão |
| `DELETE` | `/questoes/{id}` | Próprio Autor ou `ADMIN` | Remove questão (apenas se ainda não associada a avaliações) |

### 6. Avaliações (`/avaliacoes`)

| Método | Rota | Permissão | Descrição |
| :--- | :--- | :--- | :--- |
| `POST` | `/avaliacoes` | `AUTOR` associado à disciplina | Cria avaliação |
| `PUT` | `/avaliacoes/{id}` | Próprio Autor ou `ADMIN` | Atualiza avaliação |
| `DELETE` | `/avaliacoes/{id}` | Próprio Autor ou `ADMIN` | Remove avaliação |
| `GET` | `/avaliacoes/{id}` | Próprio Autor ou `ADMIN` | Detalha avaliação e questões associadas |
| `POST` / `PUT` | `/avaliacoes/{id}/questoes` | Próprio Autor ou `ADMIN` | Associa questões abertas e de múltipla escolha informando `valorQuestao` |
| `POST` | `/avaliacoes/{id}/questoes/multipla-escolha` | Próprio Autor ou `ADMIN` | Associa especificamente as questões de múltipla escolha |
| `POST` | `/avaliacoes/{id}/questoes/abertas` | Próprio Autor ou `ADMIN` | Associa especificamente as questões abertas |
| `GET` | `/avaliacoes` | `ADMIN` | Listagem geral de avaliações paginada em disco |
| `GET` | `/avaliacoes/disciplina/{disciplinaId}` | `ADMIN` | Listagem de avaliações por disciplina paginada em disco |
| `GET` | `/avaliacoes/autor` | Autor Autenticado | Listagem paginada das avaliações do próprio autor logado |
| `GET` | `/avaliacoes/autor/disciplina/{disciplinaId}` | Autor Autenticado | Listagem paginada por disciplina das avaliações do próprio autor logado |
| `GET` | `/avaliacoes/{id}/pdf?templateId={templateId}` | **Próprio Autor da Avaliação** | Gera e baixa o PDF da avaliação aplicando o template escolhido |
| `POST` | `/avaliacoes/{id}/pdf` | **Próprio Autor da Avaliação** | Gera e baixa o PDF informando `{"templateId": 1}` no corpo JSON |

Exemplo rápido para gerar o PDF da Avaliação `1` usando o Template `1`:
```bash
# 1. Obter token do autor da avaliação 1
TOKEN=$(curl -s -X POST http://localhost:8080/auth/login \
  -H "Content-Type: application/json" \
  -d '{"email": "autor@unifan.edu.br", "senha": "123456"}' | sed -E 's/.*"token":"([^"]+)".*/\1/')

# 2. Gerar e salvar o PDF no disco local
curl -X GET "http://localhost:8080/avaliacoes/1/pdf?templateId=1" \
  -H "Authorization: Bearer $TOKEN" \
  --output avaliacao-av2.pdf
```

### 7. Templates de PDF (`/templates`)

| Método | Rota | Permissão | Descrição |
| :--- | :--- | :--- | :--- |
| `GET` | `/templates` | Autenticado | Lista templates cadastrados com paginação em disco |
| `GET` | `/templates/{id}` | Autenticado | Consulta template por ID |
| `POST` | `/templates` | `ADMIN` | Inclui novo template (`nome` e `nomeArquivo`) |
| `PUT` | `/templates/{id}` | `ADMIN` | Altera template cadastrado |
| `DELETE` | `/templates/{id}` | `ADMIN` | Remove template cadastrado |

---

## Estrutura de Diretórios

```text
gestaoavaliacaotde/
├── .env                                    # Variáveis de ambiente carregadas automaticamente
├── .env.example                            # Modelo de variáveis de ambiente
├── README.md                               # Documentação completa e instruções de execução
└── gestaoavaliacao.api/                    # Projeto Spring Boot (Java 21)
    ├── mvnw / mvnw.cmd                     # Maven Wrapper
    ├── pom.xml                             # Dependências Maven (H2, JPA, Security, JWT, PDF, OpenAPI)
    └── src/
        ├── main/
        │   ├── java/com/tde/gestaoavaliacao/api/
        │   │   ├── Application.java
        │   │   ├── config/                 # OpenApiConfig e DataInitializer (seed H2)
        │   │   ├── controller/             # Endpoints REST (Auth, User, Curso, Disciplina, Questao, Avaliacao, Template)
        │   │   ├── dto/                    # Records de entrada/saída e PageResponseDTO
        │   │   ├── exception/              # Tratamento centralizado de erros em JSON
        │   │   ├── model/                  # Entidades JPA e Enums de domínio
        │   │   ├── repository/             # Repositórios Spring Data JPA com paginação em disco
        │   │   ├── security/               # Configuração Spring Security e filtro JWT
        │   │   └── service/                # Regras de negócio e PdfGeneratorService
        │   └── resources/
        │       ├── application.yml         # Configuração parametrizada por variáveis de ambiente
        │       └── templates/              # Templates HTML/Thymeleaf para geração de PDF
        │           ├── template-padrao.html
        │           ├── template-compacto.html
        │           └── template-formal.html
        └── test/
            ├── java/com/tde/gestaoavaliacao/api/
            │   ├── ApplicationTests.java
            │   └── SistemaGestaoAvaliacaoIntegrationTest.java
            └── resources/
                └── application-test.yml
```
