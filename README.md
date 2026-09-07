# Gestão Avaliação TDE

Backend da aplicação **Gestão Avaliação TDE**, desenvolvido com **Java 25** e **Spring Boot**.

---

## 📋 Pré-requisitos do Sistema

Para rodar este projeto localmente, você precisará das seguintes ferramentas instaladas:

| Ferramenta | Versão Mínima / Recomendada | Descrição |
| :--- | :--- | :--- |
| **Java JDK** | `25` | Kit de desenvolvimento Java (OpenJDK ou Oracle JDK) |
| **Maven** | `3.9+` | Gerenciador de dependências e build (o projeto já inclui o Maven Wrapper `./mvnw`) |
| **Docker** & **Docker Compose** | Versão recente | Recomendado para subir o banco de dados PostgreSQL rapidamente |
| **PostgreSQL** | `18+` | Banco de dados relacional (caso prefira instalação nativa em vez de Docker) |
| **Git** | Versão recente | Controle de versão |

---

## 🛠️ Tecnologias e Dependências do Projeto

As dependências são gerenciadas pelo Maven através do arquivo [`gestaoavaliacao.api/pom.xml`](file:///home/josejunior/Documentos/Repositorios/gestaoavaliacaotde/gestaoavaliacao.api/pom.xml):

- **Linguagem & Runtime:**
  - Java 25
- **Framework Principal:**
  - **Spring Boot 4.1.1**
- **Dependências Spring Boot:**
  - `spring-boot-starter-webmvc`: Construção de APIs RESTful e controladores web.
  - `spring-boot-starter-data-jpa`: Persistência de dados com JPA e Hibernate.
  - `spring-boot-starter-security`: Camada de segurança e controle de acessos da aplicação.
- **Banco de Dados & Driver:**
  - `postgresql` (`org.postgresql:postgresql`): Driver JDBC para conexão com o PostgreSQL.
  - HikariCP: Pool de conexões padrão de alta performance do Spring Boot.
- **Dependências de Testes:**
  - `spring-boot-starter-webmvc-test`
  - `spring-boot-starter-data-jpa-test`
  - `spring-boot-starter-security-test`
  - JUnit 5 / Mockito

---

## 🗄️ Configuração do Banco de Dados (PostgreSQL)

A aplicação está configurada no arquivo [`gestaoavaliacao.api/src/main/resources/application.yml`](file:///home/josejunior/Documentos/Repositorios/gestaoavaliacaotde/gestaoavaliacao.api/src/main/resources/application.yml) com os seguintes parâmetros:

- **Host:** `localhost`
- **Porta:** `5433` *(Nota: configurado na porta 5433 para evitar conflitos com instâncias locais na 5432)*
- **Nome do Banco (Database):** `gestaoavaliacao`
- **Usuário:** `admin`
- **Senha:** `admin`
- **URL JDBC:** `jdbc:postgresql://localhost:5433/gestaoavaliacao`

---

## 🚀 Como Executar o Projeto

### 1. Iniciar o Banco de Dados

#### Opção A: Usando Docker Compose (Mais simples)

Na raiz do projeto, execute:

```bash
docker compose up -d
```

#### Opção B: Usando Docker CLI

```bash
docker run -d \
  --name postgres-api \
  -p 5433:5432 \
  -e POSTGRES_DB=gestaoavaliacao \
  -e POSTGRES_USER=admin \
  -e POSTGRES_PASSWORD=admin \
  postgres:18
```

#### Opção C: PostgreSQL Local (Instalado no Sistema Operacional)

Certifique-se de que o serviço do PostgreSQL esteja rodando na porta `5433` (ou altere para `5432` no `application.yml`) e execute no `psql`:

```sql
CREATE DATABASE gestaoavaliacao;
CREATE USER admin WITH ENCRYPTED PASSWORD 'admin';
GRANT ALL PRIVILEGES ON DATABASE gestaoavaliacao TO admin;
```

---

### 2. Criar as Tabelas e Carga Inicial (Opcional)

O projeto disponibiliza um script SQL inicial em [`script.txt`](file:///home/josejunior/Documentos/Repositorios/gestaoavaliacaotde/script.txt) com as definições de tabelas (`users`, `curso`, `disciplinas`, `questoes`, `avaliacao`, etc.) e inserts iniciais de usuários.

Para executar o script diretamente no container Docker:

```bash
docker exec -i postgres-api psql -U admin -d gestaoavaliacao < script.txt
```

Ou execute o conteúdo de `script.txt` via seu cliente de banco de dados favorito (DBeaver, pgAdmin, VS Code, etc.) conectando em `localhost:5433`.

---

### 3. Executar a Aplicação (API)

Entre na pasta do projeto backend:

```bash
cd gestaoavaliacao.api
```

#### Compilar e Rodar os Testes:

```bash
# Linux / macOS:
./mvnw clean test

# Windows (PowerShell ou CMD):
./mvnw.cmd clean test
```

#### Iniciar a Aplicação:

```bash
# Linux / macOS:
./mvnw spring-boot:run

# Windows (PowerShell ou CMD):
./mvnw.cmd spring-boot:run
```

A API estará disponível por padrão em:
👉 **`http://localhost:8080`**

---

## 📁 Estrutura do Projeto

```
gestaoavaliacaotde/
├── README.md                           # Documentação e guia do projeto
├── docker-compose.yml                  # Configuração do PostgreSQL para Docker Compose
├── script.txt                          # Script SQL com DDL (tabelas) e inserts iniciais
└── gestaoavaliacao.api/                # Módulo da API Spring Boot
    ├── mvnw / mvnw.cmd                 # Maven Wrapper para execução independente
    ├── pom.xml                         # Gerenciamento de dependências e plugins Maven
    └── src/
        ├── main/
        │   ├── java/com/tde/gestaoavaliacao/api/
        │   │   └── Application.java    # Ponto de entrada da aplicação Spring Boot
        │   └── resources/
        │       └── application.yml     # Configurações de datasource e ambiente
        └── test/
            └── java/com/tde/gestaoavaliacao/api/
                └── ApplicationTests.java
```