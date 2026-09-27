package com.tde.gestaoavaliacao.api.dto;

import com.tde.gestaoavaliacao.api.model.User;
import io.swagger.v3.oas.annotations.media.Schema;

@Schema(description = "Dados de retorno do utilizador")
public class UserResponseDTO {

    @Schema(description = "Identificador único do utilizador", example = "1")
    private Long id;

    @Schema(description = "Nome do utilizador", example = "Carlos Eduardo Silva")
    private String nome;

    @Schema(description = "E-mail do utilizador", example = "carlos.silva@projeto.com")
    private String email;

    @Schema(description = "Tipo/Perfil do utilizador", example = "PROFESSOR")
    private String tipo;

    @Schema(description = "Estado ativo/inativo do utilizador", example = "true")
    private Boolean ativo;

    public UserResponseDTO() {
    }

    public UserResponseDTO(Long id, String nome, String email, String tipo, Boolean ativo) {
        this.id = id;
        this.nome = nome;
        this.email = email;
        this.tipo = tipo;
        this.ativo = ativo;
    }

    public UserResponseDTO(User user) {
        if (user != null) {
            this.id = user.getId();
            this.nome = user.getNome();
            this.email = user.getEmail();
            this.tipo = user.getTipo();
            this.ativo = user.getAtivo();
        }
    }

    public Long getId() {
        return id;
    }

    public void setId(Long id) {
        this.id = id;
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
