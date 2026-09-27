package com.tde.gestaoavaliacao.api.dto;

import io.swagger.v3.oas.annotations.media.Schema;

@Schema(description = "Resposta de autenticação com token JWT")
public class LoginResponseDTO {

    @Schema(description = "Token de autenticação JWT", example = "eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9...")
    private String token;

    @Schema(description = "Tipo do token", example = "Bearer")
    private String tipoToken = "Bearer";

    @Schema(description = "Identificador do utilizador", example = "1")
    private Long id;

    @Schema(description = "Nome do utilizador", example = "Administrador")
    private String nome;

    @Schema(description = "E-mail do utilizador", example = "admin@projeto.com")
    private String email;

    @Schema(description = "Perfil/Tipo do utilizador", example = "ADMIN")
    private String tipo;

    public LoginResponseDTO() {
    }

    public LoginResponseDTO(String token, Long id, String nome, String email, String tipo) {
        this.token = token;
        this.tipoToken = "Bearer";
        this.id = id;
        this.nome = nome;
        this.email = email;
        this.tipo = tipo;
    }

    public String getToken() {
        return token;
    }

    public void setToken(String token) {
        this.token = token;
    }

    public String getTipoToken() {
        return tipoToken;
    }

    public void setTipoToken(String tipoToken) {
        this.tipoToken = tipoToken;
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
}
