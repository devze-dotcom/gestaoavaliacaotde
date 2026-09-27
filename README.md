# Gestão Avaliação TDE

Backend da aplicação **Gestão Avaliação TDE**, desenvolvido com **Java 21** e **Spring Boot**.  
Esta primeira fase (**TDE1**) contempla a autenticação stateless baseada em **JWT (JSON Web Token)**, segurança com filtros Spring Security, documentação interativa com **Swagger / OpenAPI 3**, e o ciclo completo de gestão de utilizadores (CRUD, Soft Delete e Hard Delete) com **100% dos dados transacionados em JSON**.

---

## 📋 Pré-requisitos do Sistema

| Ferramenta | Versão Mínima / Recomendada | Descrição |
| :--- | :--- | :--- |
| **Java JDK** | `21+` | Kit de desenvolvimento Java (OpenJDK ou Oracle JDK) |
| **Maven** | `3.9+` | O projeto já inclui o Maven Wrapper (`./mvnw` e `mvnw.cmd`) |
| **Docker** & **Docker Compose** | Versão recente | Recomendado para inicializar o PostgreSQL rapidamente |
| **Postman** | Versão recente | Para execução e teste das requisições via Collection |
| **Git** | Versão recente | Controle de versão |

---

## 🛠️ Tecnologias Utilizadas

- **Linguagem & Runtime:** Java 21
- **Framework:** Spring Boot 4.1.1 (Spring Framework 7 / Spring Security 7)
- **Persistência:** Spring Data JPA / Hibernate ORM
- **Banco de Dados:** PostgreSQL 16+ (Driver JDBC `org.postgresql:postgresql`)
- **Autenticação & Segurança:** Spring Security + JJWT (`io.jsonwebtoken:jjwt-api:0.12.6`)
- **Validação de Dados:** Jakarta Validation (`spring-boot-starter-validation`)
- **Documentação da API:** SpringDoc OpenAPI 3 (`springdoc-openapi-starter-webmvc-ui:2.8.5`)
- **Testes:** JUnit 5, Mockito, Spring Security Test e Spring Web Test Client

---

## 🗄️ Configuração do Banco de Dados

As configurações padrão de conexão encontram-se em [`gestaoavaliacao.api/src/main/resources/application.yml`](gestaoavaliacao.api/src/main/resources/application.yml):

- **Host:** `localhost`
- **Porta:** `5433` *(evita conflito com instâncias locais na 5432)*
- **Database:** `gestaoavaliacao`
- **Usuário:** `admin`
- **Senha:** `admin`
- **URL JDBC:** `jdbc:postgresql://localhost:5433/gestaoavaliacao`

---

## 🚀 Passo a Passo para Executar o Projeto

### Passo 1: Iniciar o Banco de Dados com Docker

Na raiz do projeto (onde está o arquivo `docker-compose.yml`), execute:

```bash
docker compose up -d
```

*(Opcional)* Para verificar se o container está ativo:
```bash
docker compose ps
```

Se desejar carregar o script de dados iniciais disponibilizado no projeto:
```bash
docker exec -i postgres-api psql -U admin -d gestaoavaliacao < scriptPostgresSql.txt
```

> **Nota:** A aplicação já possui um inicializador (`DataInitializer`) que garante a criação automática do usuário administrador de testes (`admin@projeto.com` / `123456`) caso a tabela esteja vazia.

---

### Passo 2: Executar a Aplicação (API)

Acesse o diretório do backend:

```bash
cd gestaoavaliacao.api
```

#### No Linux / macOS:
```bash
./mvnw spring-boot:run
```

#### No Windows (CMD ou PowerShell):
```cmd
mvnw.cmd spring-boot:run
```

A API estará pronta para receber requisições em:  
👉 **`http://localhost:8080`**

---

### Passo 3: Executar a Suíte de Testes Automatizados

Para rodar os testes unitários e de integração (validação de JWT, permissões e endpoints de utilizadores):

#### No Linux / macOS:
```bash
./mvnw clean test
```

#### No Windows:
```cmd
mvnw.cmd clean test
```

---

## 📖 Como Testar no Swagger UI (OpenAPI)

A documentação interativa com Swagger UI suporta autorização global via **Bearer Token**:

1. Inicie a API e abra no navegador:  
   👉 **`http://localhost:8080/swagger-ui/index.html`**
2. Expanda o endpoint público **`POST /auth/login`**, clique em **Try it out** e execute com as credenciais padrão:
   ```json
   {
     "email": "admin@projeto.com",
     "senha": "123456"
   }
   ```
3. Copie o valor do atributo `"token"` da resposta JSON.
4. No topo da página do Swagger, clique no botão verde **Authorize**.
5. Cole o token no campo de texto e clique em **Authorize** -> **Close**.
6. Agora todos os endpoints protegidos (`/usuarios`) podem ser testados diretamente pela interface!

---

## 📮 Como Testar no Postman

O repositório já inclui uma collection completa e pronta para uso:  
👉 **[`GestaoAvaliacao_TDE1.postman_collection.json`](GestaoAvaliacao_TDE1.postman_collection.json)**

### Opção A: Importar a Collection Pronta (Recomendado)
1. Abra o **Postman** e clique em **Import** (canto superior esquerdo).
2. Selecione o arquivo `GestaoAvaliacao_TDE1.postman_collection.json` localizado na raiz do projeto.
3. A coleção **"Gestão Avaliação TDE1 - API"** será importada.
4. Execute a requisição **`1. Autenticação (Público) -> Login (Gerar JWT)`**:
   - Um script de teste embutido **captura automaticamente o token JWT** e o armazena na variável `{{token}}`.
5. Execute as requisições da pasta **`2. Gestão de Utilizadores (Protegido)`** sem precisar colar o token manualmente.

### Opção B: Importar via URL OpenAPI
1. No Postman, clique em **Import**.
2. Cole a URL da especificação: `http://localhost:8080/v3/api-docs`.
3. O Postman gerará todos os endpoints e modelos da API automaticamente.

---

## 🛣️ Endpoints da API (Fase 1 - TDE1)

Todos os endpoints utilizam e respondem estritamente no formato `application/json`.

| Método | Endpoint | Protegido? | Descrição |
| :--- | :--- | :---: | :--- |
| `POST` | `/auth/login` | ❌ Não | Autentica o utilizador e retorna o token JWT |
| `GET` | `/usuarios` | 🔒 Sim | Lista todos os utilizadores cadastrados |
| `GET` | `/usuarios/{id}` | 🔒 Sim | Busca os dados de um utilizador por ID |
| `POST` | `/usuarios` | 🔒 Sim | Cadastra um novo utilizador (senha criptografada com BCrypt) |
| `PUT` | `/usuarios/{id}` | 🔒 Sim | Atualiza dados cadastrais de um utilizador |
| `PATCH`| `/usuarios/{id}/inativar` | 🔒 Sim | **Soft Delete:** Inativa o utilizador (`ativo = false`) |
| `DELETE`| `/usuarios/{id}` | 🔒 Sim | **Hard Delete:** Remove o utilizador fisicamente da base |

### Exemplos de Cargas Úteis (JSON)

#### Autenticação (`POST /auth/login`):
```json
{
  "email": "admin@projeto.com",
  "senha": "123456"
}
```

#### Criação de Utilizador (`POST /usuarios`):
```json
{
  "nome": "Professor Carlos Silva",
  "email": "carlos.silva@projeto.com",
  "senha": "senhaSegura123",
  "tipo": "PROFESSOR"
}
```

#### Atualização de Utilizador (`PUT /usuarios/{id}`):
```json
{
  "nome": "Professor Carlos Silva Atualizado",
  "email": "carlos.silva@projeto.com",
  "senha": "novaSenha123",
  "tipo": "PROFESSOR",
  "ativo": true
}
```

---

## 📁 Estrutura de Camadas do Projeto (MVC)

```
gestaoavaliacaotde/
├── docker-compose.yml                          # Configuração do PostgreSQL
├── scriptPostgresSql.txt                       # Script SQL com schema e inserts iniciais
├── GestaoAvaliacao_TDE1.postman_collection.json # Collection do Postman pré-configurada
└── gestaoavaliacao.api/
    ├── pom.xml                                 # Dependências (Spring Boot, JJWT, OpenAPI)
    └── src/
        ├── main/
        │   ├── java/com/tde/gestaoavaliacao/api/
        │   │   ├── Application.java            # Classe principal de inicialização
        │   │   ├── config/                     # Configurações (OpenAPI/Swagger, Seeder)
        │   │   ├── controller/                 # Controladores REST (Auth e User)
        │   │   ├── dto/                        # Objetos de transferência de dados (JSON)
        │   │   ├── exception/                  # Tratamento global de exceções em JSON
        │   │   ├── model/                      # Entidades JPA (User, Curso, Avaliacao, etc.)
        │   │   ├── repository/                 # Interfaces Spring Data JPA
        │   │   ├── security/                   # Filtros, Serviços e Configuração JWT
        │   │   └── service/                    # Regras de negócio (AuthService e UserService)
        │   └── resources/
        │       └── application.yml             # Configurações de banco e segredos JWT
        └── test/                               # Testes de integração automatizados
```