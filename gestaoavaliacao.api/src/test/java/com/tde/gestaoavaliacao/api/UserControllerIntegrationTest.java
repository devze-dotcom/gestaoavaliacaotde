package com.tde.gestaoavaliacao.api;

import com.fasterxml.jackson.databind.ObjectMapper;
import com.tde.gestaoavaliacao.api.dto.LoginRequestDTO;
import com.tde.gestaoavaliacao.api.dto.UserRequestDTO;
import com.tde.gestaoavaliacao.api.dto.UserUpdateDTO;
import com.tde.gestaoavaliacao.api.model.User;
import com.tde.gestaoavaliacao.api.repository.UserRepository;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.DisplayName;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.http.MediaType;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.test.web.servlet.MockMvc;
import org.springframework.test.web.servlet.MvcResult;
import org.springframework.test.web.servlet.setup.MockMvcBuilders;
import org.springframework.web.context.WebApplicationContext;

import static org.hamcrest.Matchers.*;
import static org.junit.jupiter.api.Assertions.*;
import static org.springframework.security.test.web.servlet.setup.SecurityMockMvcConfigurers.springSecurity;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.*;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.*;

@SpringBootTest
class UserControllerIntegrationTest {

    @Autowired
    private WebApplicationContext context;

    private MockMvc mockMvc;

    @Autowired
    private UserRepository userRepository;

    @Autowired
    private PasswordEncoder passwordEncoder;

    private final ObjectMapper objectMapper = new ObjectMapper().findAndRegisterModules();

    private String adminToken;

    @BeforeEach
    void setUp() throws Exception {
        mockMvc = MockMvcBuilders.webAppContextSetup(context)
                .apply(springSecurity())
                .build();

        userRepository.deleteAll();

        // Cria utilizador ADMIN para testes
        User admin = new User();
        admin.setNome("Administrador de Teste");
        admin.setEmail("admin.test@projeto.com");
        admin.setSenha(passwordEncoder.encode("admin123"));
        admin.setTipo("ADMIN");
        admin.setAtivo(true);
        userRepository.save(admin);

        // Realiza login para obter o token JWT
        LoginRequestDTO loginDTO = new LoginRequestDTO("admin.test@projeto.com", "admin123");
        MvcResult loginResult = mockMvc.perform(post("/auth/login")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(objectMapper.writeValueAsString(loginDTO)))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.token").isNotEmpty())
                .andReturn();

        String responseBody = loginResult.getResponse().getContentAsString();
        this.adminToken = objectMapper.readTree(responseBody).get("token").asText();
    }

    @Test
    @DisplayName("Deverá rejeitar acesso aos endpoints protegidos sem token JWT (401)")
    void shouldRejectAccessWithoutToken() throws Exception {
        mockMvc.perform(get("/usuarios")
                        .accept(MediaType.APPLICATION_JSON))
                .andExpect(status().isUnauthorized())
                .andExpect(jsonPath("$.status").value(401))
                .andExpect(jsonPath("$.error").value("Não Autorizado"));
    }

    @Test
    @DisplayName("Deverá realizar login com sucesso e retornar token JWT em formato JSON")
    void shouldLoginSuccessfully() throws Exception {
        LoginRequestDTO loginDTO = new LoginRequestDTO("admin.test@projeto.com", "admin123");

        mockMvc.perform(post("/auth/login")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(objectMapper.writeValueAsString(loginDTO)))
                .andExpect(status().isOk())
                .andExpect(content().contentTypeCompatibleWith(MediaType.APPLICATION_JSON))
                .andExpect(jsonPath("$.token").isNotEmpty())
                .andExpect(jsonPath("$.tipoToken").value("Bearer"))
                .andExpect(jsonPath("$.email").value("admin.test@projeto.com"))
                .andExpect(jsonPath("$.tipo").value("ADMIN"));
    }

    @Test
    @DisplayName("Deverá falhar login com senha inválida (401)")
    void shouldFailLoginWithInvalidPassword() throws Exception {
        LoginRequestDTO loginDTO = new LoginRequestDTO("admin.test@projeto.com", "senha_errada");

        mockMvc.perform(post("/auth/login")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(objectMapper.writeValueAsString(loginDTO)))
                .andExpect(status().isUnauthorized())
                .andExpect(jsonPath("$.status").value(401));
    }

    @Test
    @DisplayName("Deverá criar um novo utilizador com sucesso (201 Created)")
    void shouldCreateUserSuccessfully() throws Exception {
        UserRequestDTO newDto = new UserRequestDTO(
                "Carlos Silva",
                "carlos.silva@projeto.com",
                "senha123",
                "PROFESSOR"
        );

        mockMvc.perform(post("/usuarios")
                        .header("Authorization", "Bearer " + adminToken)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(objectMapper.writeValueAsString(newDto)))
                .andExpect(status().isCreated())
                .andExpect(content().contentTypeCompatibleWith(MediaType.APPLICATION_JSON))
                .andExpect(jsonPath("$.id").isNotEmpty())
                .andExpect(jsonPath("$.nome").value("Carlos Silva"))
                .andExpect(jsonPath("$.email").value("carlos.silva@projeto.com"))
                .andExpect(jsonPath("$.tipo").value("PROFESSOR"))
                .andExpect(jsonPath("$.ativo").value(true));
    }

    @Test
    @DisplayName("Deverá atualizar dados do utilizador com sucesso (200 OK)")
    void shouldUpdateUserSuccessfully() throws Exception {
        User user = new User(null, "ALUNO", "Aluno Original", passwordEncoder.encode("123456"), "aluno.original@projeto.com", true);
        User saved = userRepository.save(user);

        UserUpdateDTO updateDTO = new UserUpdateDTO(
                "Aluno Atualizado",
                "aluno.atualizado@projeto.com",
                "novaSenha123",
                "ALUNO",
                true
        );

        mockMvc.perform(put("/usuarios/" + saved.getId())
                        .header("Authorization", "Bearer " + adminToken)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(objectMapper.writeValueAsString(updateDTO)))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.nome").value("Aluno Atualizado"))
                .andExpect(jsonPath("$.email").value("aluno.atualizado@projeto.com"));
    }

    @Test
    @DisplayName("Deverá inativar utilizador via soft delete (PATCH /usuarios/{id}/inativar)")
    void shouldInactivateUserSoftDelete() throws Exception {
        User user = new User(null, "ALUNO", "Aluno Ativo", passwordEncoder.encode("123456"), "aluno.ativo@projeto.com", true);
        User saved = userRepository.save(user);

        mockMvc.perform(patch("/usuarios/" + saved.getId() + "/inativar")
                        .header("Authorization", "Bearer " + adminToken)
                        .accept(MediaType.APPLICATION_JSON))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.id").value(saved.getId()))
                .andExpect(jsonPath("$.ativo").value(false));

        User updated = userRepository.findById(saved.getId()).orElseThrow();
        assertFalse(updated.getAtivo());
    }

    @Test
    @DisplayName("Deverá eliminar fisicamente o utilizador da base de dados via hard delete (DELETE /usuarios/{id})")
    void shouldHardDeleteUser() throws Exception {
        User user = new User(null, "ALUNO", "Aluno Para Deletar", passwordEncoder.encode("123456"), "aluno.delete@projeto.com", true);
        User saved = userRepository.save(user);

        mockMvc.perform(delete("/usuarios/" + saved.getId())
                        .header("Authorization", "Bearer " + adminToken)
                        .accept(MediaType.APPLICATION_JSON))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.mensagem", containsString("eliminado fisicamente")));

        assertTrue(userRepository.findById(saved.getId()).isEmpty());
    }
}
