package com.tde.gestaoavaliacao.api.dto;

import io.swagger.v3.oas.annotations.media.Schema;
import jakarta.validation.constraints.Email;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.Size;

@Schema(description = "Dados para atualização de utilizador existente")
public class UserUpdateDTO {

    @NotBlank(message = "O nome é obrigatório")
    @Size(min = 2, max = 255, message = "O nome deve conter entre 2 e 255 caracteres")
    @Schema(description = "Nome completo do utilizador", example = "João da Silva Atualizado")
    private String nome;

    @NotBlank(message = "O e-mail é obrigatório")
    @Email(message = "O e-mail deve ter um formato válido")
    @Schema(description = "E-mail único do utilizador", example = "joao.atualizado@projeto.com")
    private String email;

    @Size(min = 6, message = "Se informada, a senha deve conter no mínimo 6 caracteres")
    @Schema(description = "Nova senha (opcional, informe apenas se desejar alterá-la)", example = "novaSenha123")
    private String senha;

    @NotBlank(message = "O tipo é obrigatório")
    @Schema(description = "Tipo/Perfil do utilizador", example = "PROFESSOR")
    private String tipo;

    @Schema(description = "Status de ativação do utilizador (opcional)", example = "true")
    private Boolean ativo;

    public UserUpdateDTO() {
    }

    public UserUpdateDTO(String nome, String email, String senha, String tipo, Boolean ativo) {
        this.nome = nome;
        this.email = email;
        this.senha = senha;
        this.tipo = tipo;
        this.ativo = ativo;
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

    public Boolean getAtivo() {
        return ativo;
    }

    public void setAtivo(Boolean ativo) {
        this.ativo = ativo;
    }
}
