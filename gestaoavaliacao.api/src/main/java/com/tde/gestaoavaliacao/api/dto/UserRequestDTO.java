package com.tde.gestaoavaliacao.api.dto;

import io.swagger.v3.oas.annotations.media.Schema;
import jakarta.validation.constraints.Email;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.Size;

@Schema(description = "Dados para registo de um novo utilizador")
public class UserRequestDTO {

    @NotBlank(message = "O nome é obrigatório")
    @Size(min = 2, max = 255, message = "O nome deve conter entre 2 e 255 caracteres")
    @Schema(description = "Nome completo do utilizador", example = "João da Silva")
    private String nome;

    @NotBlank(message = "O e-mail é obrigatório")
    @Email(message = "O e-mail deve ter um formato válido")
    @Schema(description = "E-mail único do utilizador", example = "joao.silva@projeto.com")
    private String email;

    @NotBlank(message = "A senha é obrigatória")
    @Size(min = 6, message = "A senha deve conter no mínimo 6 caracteres")
    @Schema(description = "Senha de acesso do utilizador", example = "senha123")
    private String senha;

    @NotBlank(message = "O tipo é obrigatório")
    @Schema(description = "Tipo/Perfil do utilizador (ex: ADMIN, PROFESSOR, ALUNO)", example = "PROFESSOR")
    private String tipo;

    public UserRequestDTO() {
    }

    public UserRequestDTO(String nome, String email, String senha, String tipo) {
        this.nome = nome;
        this.email = email;
        this.senha = senha;
        this.tipo = tipo;
    }

    public String getNome() {
        return nome;
    }

    public void setNome(String nome) {
        this.nome = nome;
    }

    public String getEmail() {
        return email;
    }

    public void setEmail(String email) {
        this.email = email;
    }

    public String getSenha() {
        return senha;
    }

    public void setSenha(String senha) {
        this.senha = senha;
    }

    public String getTipo() {
        return tipo;
    }

    public void setTipo(String tipo) {
        this.tipo = tipo;
    }
}
