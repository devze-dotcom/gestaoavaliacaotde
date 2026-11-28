package com.tde.gestaoavaliacao.api;

import com.fasterxml.jackson.databind.JsonNode;
import com.fasterxml.jackson.databind.ObjectMapper;
import com.tde.gestaoavaliacao.api.model.User;
import com.tde.gestaoavaliacao.api.model.UserTipo;
import com.tde.gestaoavaliacao.api.repository.AvaliacaoRepository;
import com.tde.gestaoavaliacao.api.repository.CursoRepository;
import com.tde.gestaoavaliacao.api.repository.DisciplinaRepository;
import com.tde.gestaoavaliacao.api.repository.QuestaoRepository;
import com.tde.gestaoavaliacao.api.repository.TemplateRepository;
import com.tde.gestaoavaliacao.api.repository.UserRepository;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.DisplayName;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.autoconfigure.web.servlet.AutoConfigureMockMvc;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.http.MediaType;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.test.context.ActiveProfiles;
import org.springframework.test.web.servlet.MockMvc;
import org.springframework.test.web.servlet.MvcResult;

import java.nio.charset.StandardCharsets;

import static org.assertj.core.api.Assertions.assertThat;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.delete;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.get;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.patch;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.post;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.put;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.content;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.jsonPath;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

@SpringBootTest
@AutoConfigureMockMvc
@ActiveProfiles("test")
class SistemaGestaoAvaliacaoIntegrationTest {

    @Autowired
    private MockMvc mockMvc;

    @Autowired
    private ObjectMapper objectMapper;

    @Autowired
    private UserRepository userRepository;

    @Autowired
    private CursoRepository cursoRepository;

    @Autowired
    private DisciplinaRepository disciplinaRepository;

    @Autowired
    private QuestaoRepository questaoRepository;

    @Autowired
    private AvaliacaoRepository avaliacaoRepository;

    @Autowired
    private TemplateRepository templateRepository;

    @Autowired
    private PasswordEncoder passwordEncoder;

    @BeforeEach
    void setUp() {
        avaliacaoRepository.deleteAll();
        questaoRepository.deleteAll();
        templateRepository.deleteAll();
        userRepository.deleteAll();
        disciplinaRepository.deleteAll();
        cursoRepository.deleteAll();

        User admin = new User(null, "Admin Master", "admin@teste.com", passwordEncoder.encode("123456"), UserTipo.ADMIN);
        userRepository.save(admin);
    }

    private String autenticar(String email, String senha) throws Exception {
        String payload = """
                {
                  "email": "%s",
                  "senha": "%s"
                }
                """.formatted(email, senha);

        MvcResult res = mockMvc.perform(post("/auth/login")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(payload))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.token").isNotEmpty())
                .andReturn();

        JsonNode json = objectMapper.readTree(res.getResponse().getContentAsString());
        return json.get("token").asText();
    }

    @Test
    @DisplayName("Deve exigir autenticação JWT em todos os endpoints protegidos")
    void deveExigirAutenticacao() throws Exception {
        mockMvc.perform(get("/cursos"))
                .andExpect(status().isUnauthorized())
                .andExpect(content().contentTypeCompatibleWith(MediaType.APPLICATION_JSON));

        mockMvc.perform(get("/avaliacoes"))
                .andExpect(status().isUnauthorized())
                .andExpect(content().contentTypeCompatibleWith(MediaType.APPLICATION_JSON));
    }

    @Test
    @DisplayName("Fluxo completo ponta a ponta: Usuários, Cursos, Disciplinas, Questões, Avaliações, Templates, Paginação e PDF")
    void fluxoCompletoSistemaGestaoAvaliacoes() throws Exception {
        String adminToken = autenticar("admin@teste.com", "123456");

        // 1. ADMIN cria Curso
        MvcResult cursoRes = mockMvc.perform(post("/cursos")
                        .header("Authorization", "Bearer " + adminToken)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("""
                                {
                                  "nome": "Engenharia da Computação",
                                  "descricao": "Curso de Engenharia",
                                  "formatoAula": "PRESENCIAL"
                                }
                                """))
                .andExpect(status().isCreated())
                .andExpect(jsonPath("$.formatoAula").value("PRESENCIAL"))
                .andReturn();
        Long cursoId = objectMapper.readTree(cursoRes.getResponse().getContentAsString()).get("id").asLong();

        // 2. ADMIN cria Disciplina
        MvcResult discRes = mockMvc.perform(post("/disciplinas")
                        .header("Authorization", "Bearer " + adminToken)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("""
                                {
                                  "nome": "Programação Backend",
                                  "descricao": "APIs REST com Spring Boot",
                                  "cargaHoraria": 80,
                                  "turno": "NOTURNO",
                                  "cursoId": %d
                                }
                                """.formatted(cursoId)))
                .andExpect(status().isCreated())
                .andExpect(jsonPath("$.turno").value("NOTURNO"))
                .andReturn();
        Long disciplinaId = objectMapper.readTree(discRes.getResponse().getContentAsString()).get("id").asLong();

        // 3. ADMIN cadastra dois usuários AUTOR (autor1 associado à disciplina, autor2 sem associação)
        MvcResult autor1Res = mockMvc.perform(post("/usuarios")
                        .header("Authorization", "Bearer " + adminToken)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("""
                                {
                                  "nome": "Prof. Autor Um",
                                  "email": "autor1@teste.com",
                                  "senha": "senhaInicial",
                                  "tipo": "AUTOR",
                                  "disciplinaIds": [%d]
                                }
                                """.formatted(disciplinaId)))
                .andExpect(status().isCreated())
                .andReturn();
        Long autor1Id = objectMapper.readTree(autor1Res.getResponse().getContentAsString()).get("id").asLong();

        MvcResult autor2Res = mockMvc.perform(post("/usuarios")
                        .header("Authorization", "Bearer " + adminToken)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("""
                                {
                                  "nome": "Prof. Autor Dois",
                                  "email": "autor2@teste.com",
                                  "senha": "senhaInicial",
                                  "tipo": "AUTOR"
                                }
                                """))
                .andExpect(status().isCreated())
                .andReturn();
        Long autor2Id = objectMapper.readTree(autor2Res.getResponse().getContentAsString()).get("id").asLong();

        String autor1Token = autenticar("autor1@teste.com", "senhaInicial");
        String autor2Token = autenticar("autor2@teste.com", "senhaInicial");

        // 4. Regras de Usuário: apenas o próprio usuário altera suas informações e redefine própria senha
        mockMvc.perform(put("/usuarios/" + autor1Id)
                        .header("Authorization", "Bearer " + adminToken)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("""
                                {
                                  "nome": "Tentativa Admin",
                                  "email": "autor1@teste.com"
                                }
                                """))
                .andExpect(status().isForbidden());

        mockMvc.perform(put("/usuarios/" + autor1Id)
                        .header("Authorization", "Bearer " + autor1Token)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("""
                                {
                                  "nome": "Prof. Autor Um Editado",
                                  "email": "autor1@teste.com"
                                }
                                """))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.nome").value("Prof. Autor Um Editado"));

        mockMvc.perform(patch("/usuarios/" + autor1Id + "/redefinir-senha")
                        .header("Authorization", "Bearer " + autor1Token)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("""
                                {
                                  "senhaAnterior": "senhaInicial",
                                  "novaSenha": "novaSenha123"
                                }
                                """))
                .andExpect(status().isOk());

        autor1Token = autenticar("autor1@teste.com", "novaSenha123");

        // ADMIN reseta senha de autor2 para senha padrão (123456)
        mockMvc.perform(patch("/usuarios/" + autor2Id + "/resetar-senha")
                        .header("Authorization", "Bearer " + adminToken))
                .andExpect(status().isOk());
        autor2Token = autenticar("autor2@teste.com", "123456");

        // Listagem paginada de usuários apenas para ADMIN
        mockMvc.perform(get("/usuarios?page=0&size=2")
                        .header("Authorization", "Bearer " + adminToken))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.content.length()").value(2))
                .andExpect(jsonPath("$.totalElements").value(3))
                .andExpect(jsonPath("$.totalPages").value(2));

        mockMvc.perform(get("/usuarios")
                        .header("Authorization", "Bearer " + autor1Token))
                .andExpect(status().isForbidden());

        // 5. Gestão de Questões: ADMIN e AUTOR não associado não podem criar
        mockMvc.perform(post("/questoes")
                        .header("Authorization", "Bearer " + adminToken)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("""
                                {
                                  "tipo": "ABERTA",
                                  "nivelDificuldade": "FACIL",
                                  "descricao": "Questão inválida admin",
                                  "disciplinaId": %d
                                }
                                """.formatted(disciplinaId)))
                .andExpect(status().isForbidden());

        mockMvc.perform(post("/questoes")
                        .header("Authorization", "Bearer " + autor2Token)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("""
                                {
                                  "tipo": "ABERTA",
                                  "nivelDificuldade": "FACIL",
                                  "descricao": "Questão inválida autor não associado",
                                  "disciplinaId": %d
                                }
                                """.formatted(disciplinaId)))
                .andExpect(status().isForbidden());

        // Autor 1 (associado) cria 2 questões de múltipla escolha e 1 questão aberta
        MvcResult q1Res = mockMvc.perform(post("/questoes")
                        .header("Authorization", "Bearer " + autor1Token)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("""
                                {
                                  "tipo": "MULTIPLA_ESCOLHA",
                                  "nivelDificuldade": "FACIL",
                                  "descricao": "O que significa REST?",
                                  "disciplinaId": %d,
                                  "quantidadeOpcoes": 4,
                                  "opcoes": [
                                    "Representational State Transfer",
                                    "Remote Execution Standard Protocol",
                                    "Relational Storage Table",
                                    "Runtime Environment System Tool"
                                  ],
                                  "opcaoCorreta": "A"
                                }
                                """.formatted(disciplinaId)))
                .andExpect(status().isCreated())
                .andReturn();
        Long q1Id = objectMapper.readTree(q1Res.getResponse().getContentAsString()).get("id").asLong();

        MvcResult q2Res = mockMvc.perform(post("/questoes")
                        .header("Authorization", "Bearer " + autor1Token)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("""
                                {
                                  "tipo": "MULTIPLA_ESCOLHA",
                                  "nivelDificuldade": "MEDIA",
                                  "descricao": "Qual status HTTP representa recurso criado?",
                                  "disciplinaId": %d,
                                  "quantidadeOpcoes": 4,
                                  "opcoes": ["200", "201", "204", "400"],
                                  "opcaoCorreta": "201"
                                }
                                """.formatted(disciplinaId)))
                .andExpect(status().isCreated())
                .andReturn();
        Long q2Id = objectMapper.readTree(q2Res.getResponse().getContentAsString()).get("id").asLong();

        MvcResult q3Res = mockMvc.perform(post("/questoes")
                        .header("Authorization", "Bearer " + autor1Token)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("""
                                {
                                  "tipo": "ABERTA",
                                  "nivelDificuldade": "DIFICIL",
                                  "descricao": "Discorra sobre o padrão MVC aplicado a APIs RESTful.",
                                  "disciplinaId": %d
                                }
                                """.formatted(disciplinaId)))
                .andExpect(status().isCreated())
                .andReturn();
        Long q3Id = objectMapper.readTree(q3Res.getResponse().getContentAsString()).get("id").asLong();

        // Listagem paginada de questões por disciplina (autor1 consegue, autor2 não associado recebe 403)
        mockMvc.perform(get("/questoes/disciplina/" + disciplinaId + "?page=0&size=2")
                        .header("Authorization", "Bearer " + autor1Token))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.content.length()").value(2))
                .andExpect(jsonPath("$.totalElements").value(3));

        mockMvc.perform(get("/questoes/disciplina/" + disciplinaId)
                        .header("Authorization", "Bearer " + autor2Token))
                .andExpect(status().isForbidden());

        // 6. Gestão de Templates para PDF (apenas ADMIN inclui, altera e remove)
        mockMvc.perform(post("/templates")
                        .header("Authorization", "Bearer " + autor1Token)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("""
                                {
                                  "nome": "Template Proibido",
                                  "nomeArquivo": "template-padrao.html"
                                }
                                """))
                .andExpect(status().isForbidden());

        MvcResult tpl1Res = mockMvc.perform(post("/templates")
                        .header("Authorization", "Bearer " + adminToken)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("""
                                {
                                  "nome": "Template Oficial AV2",
                                  "nomeArquivo": "template-padrao.html"
                                }
                                """))
                .andExpect(status().isCreated())
                .andReturn();
        Long tpl1Id = objectMapper.readTree(tpl1Res.getResponse().getContentAsString()).get("id").asLong();

        MvcResult tpl2Res = mockMvc.perform(post("/templates")
                        .header("Authorization", "Bearer " + adminToken)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("""
                                {
                                  "nome": "Template Temporário",
                                  "nomeArquivo": "template-compacto.html"
                                }
                                """))
                .andExpect(status().isCreated())
                .andReturn();
        Long tpl2Id = objectMapper.readTree(tpl2Res.getResponse().getContentAsString()).get("id").asLong();

        mockMvc.perform(put("/templates/" + tpl2Id)
                        .header("Authorization", "Bearer " + adminToken)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("""
                                {
                                  "nome": "Template Compacto Atualizado",
                                  "nomeArquivo": "template-compacto.html"
                                }
                                """))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.nome").value("Template Compacto Atualizado"));

        mockMvc.perform(delete("/templates/" + tpl2Id)
                        .header("Authorization", "Bearer " + adminToken))
                .andExpect(status().isOk());

        // 7. Gestão de Avaliações (criar, associar questões com valor, listar nos 4 modos, gerar PDF, atualizar e remover)
        MvcResult avRes = mockMvc.perform(post("/avaliacoes")
                        .header("Authorization", "Bearer " + autor1Token)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("""
                                {
                                  "cursoId": %d,
                                  "disciplinaId": %d,
                                  "semestre": "2026.2",
                                  "docente": "Prof. Autor Um Editado",
                                  "dataAvaliacao": "2026-12-01",
                                  "tipo": "AV2-SEGUNDA-CHAMADA",
                                  "valorAvaliacao": 10.00,
                                  "quantidadeQuestoesMultiplaEscolha": 2,
                                  "quantidadeQuestoesAbertas": 1
                                }
                                """.formatted(cursoId, disciplinaId)))
                .andExpect(status().isCreated())
                .andExpect(jsonPath("$.tipo").value("AV2-SEGUNDA-CHAMADA"))
                .andReturn();
        Long avaliacaoId = objectMapper.readTree(avRes.getResponse().getContentAsString()).get("id").asLong();

        // Tentativa de associar quantidade incorreta de questões deve falhar com 400
        mockMvc.perform(post("/avaliacoes/" + avaliacaoId + "/questoes")
                        .header("Authorization", "Bearer " + autor1Token)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("""
                                {
                                  "questoes": [
                                    { "questaoId": %d, "valorQuestao": 10.00 }
                                  ]
                                }
                                """.formatted(q1Id)))
                .andExpect(status().isBadRequest());

        // Associação correta das 2 questões de múltipla escolha + 1 aberta somando 10.00
        mockMvc.perform(post("/avaliacoes/" + avaliacaoId + "/questoes")
                        .header("Authorization", "Bearer " + autor1Token)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("""
                                {
                                  "questoes": [
                                    { "questaoId": %d, "valorQuestao": 3.00 },
                                    { "questaoId": %d, "valorQuestao": 3.00 },
                                    { "questaoId": %d, "valorQuestao": 4.00 }
                                  ]
                                }
                                """.formatted(q1Id, q2Id, q3Id)))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.questoes.length()").value(3));

        // Questão associada a uma avaliação não pode ser apagada
        mockMvc.perform(delete("/questoes/" + q1Id)
                        .header("Authorization", "Bearer " + autor1Token))
                .andExpect(status().isBadRequest());

        // Usuário com questões/avaliações criadas não pode ser removido pelo ADMIN
        mockMvc.perform(delete("/usuarios/" + autor1Id)
                        .header("Authorization", "Bearer " + adminToken))
                .andExpect(status().isBadRequest());

        // Usuário sem questões/avaliações (autor2) PODE ser removido pelo ADMIN (vamos testar listagens antes!)
        // As 4 listagens paginadas de avaliações:
        // (a) Geral -> apenas ADMIN
        mockMvc.perform(get("/avaliacoes?page=0&size=10")
                        .header("Authorization", "Bearer " + adminToken))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.totalElements").value(1));

        mockMvc.perform(get("/avaliacoes")
                        .header("Authorization", "Bearer " + autor1Token))
                .andExpect(status().isForbidden());

        // (b) Por disciplina -> apenas ADMIN
        mockMvc.perform(get("/avaliacoes/disciplina/" + disciplinaId)
                        .header("Authorization", "Bearer " + adminToken))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.totalElements").value(1));

        mockMvc.perform(get("/avaliacoes/disciplina/" + disciplinaId)
                        .header("Authorization", "Bearer " + autor1Token))
                .andExpect(status().isForbidden());

        // (c) Por autor -> retorna apenas avaliações cujo autor é o usuário logado
        mockMvc.perform(get("/avaliacoes/autor")
                        .header("Authorization", "Bearer " + autor1Token))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.totalElements").value(1));

        mockMvc.perform(get("/avaliacoes/autor")
                        .header("Authorization", "Bearer " + autor2Token))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.totalElements").value(0));

        // (d) Por disciplina / autor -> retorna apenas avaliações da disciplina cujo autor é o usuário logado
        mockMvc.perform(get("/avaliacoes/autor/disciplina/" + disciplinaId)
                        .header("Authorization", "Bearer " + autor1Token))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.totalElements").value(1));

        mockMvc.perform(get("/avaliacoes/autor/disciplina/" + disciplinaId)
                        .header("Authorization", "Bearer " + autor2Token))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.totalElements").value(0));

        // 8. Geração de PDF a partir do template escolhido (apenas pelo próprio autor da avaliação!)
        mockMvc.perform(get("/avaliacoes/" + avaliacaoId + "/pdf")
                        .param("templateId", tpl1Id.toString())
                        .header("Authorization", "Bearer " + adminToken))
                .andExpect(status().isForbidden());

        mockMvc.perform(get("/avaliacoes/" + avaliacaoId + "/pdf")
                        .param("templateId", tpl1Id.toString())
                        .header("Authorization", "Bearer " + autor2Token))
                .andExpect(status().isForbidden());

        MvcResult pdfRes = mockMvc.perform(get("/avaliacoes/" + avaliacaoId + "/pdf")
                        .param("templateId", tpl1Id.toString())
                        .header("Authorization", "Bearer " + autor1Token))
                .andExpect(status().isOk())
                .andExpect(content().contentType(MediaType.APPLICATION_PDF))
                .andReturn();

        byte[] pdfBytes = pdfRes.getResponse().getContentAsByteArray();
        assertThat(pdfBytes).hasSizeGreaterThan(500);
        String pdfHeader = new String(pdfBytes, 0, 5, StandardCharsets.US_ASCII);
        assertThat(pdfHeader).isEqualTo("%PDF-");

        // 9. Atualizar avaliação e remover avaliação + remover usuário sem questões/avaliações
        mockMvc.perform(put("/avaliacoes/" + avaliacaoId)
                        .header("Authorization", "Bearer " + autor1Token)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("""
                                {
                                  "cursoId": %d,
                                  "disciplinaId": %d,
                                  "semestre": "2026.2",
                                  "docente": "Prof. Autor Um Editado",
                                  "dataAvaliacao": "2026-12-05",
                                  "tipo": "FINAL-ADAPTADA",
                                  "valorAvaliacao": 10.00,
                                  "quantidadeQuestoesMultiplaEscolha": 2,
                                  "quantidadeQuestoesAbertas": 1
                                }
                                """.formatted(cursoId, disciplinaId)))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.tipo").value("FINAL-ADAPTADA"));

        mockMvc.perform(delete("/avaliacoes/" + avaliacaoId)
                        .header("Authorization", "Bearer " + autor1Token))
                .andExpect(status().isOk());

        // Agora que a avaliação foi removida, a questão q1 pode ser removida!
        mockMvc.perform(delete("/questoes/" + q1Id)
                        .header("Authorization", "Bearer " + autor1Token))
                .andExpect(status().isOk());

        // E autor2 (que nunca criou questões nem avaliações) pode ser removido pelo ADMIN!
        mockMvc.perform(delete("/usuarios/" + autor2Id)
                        .header("Authorization", "Bearer " + adminToken))
                .andExpect(status().isOk());
    }
}
