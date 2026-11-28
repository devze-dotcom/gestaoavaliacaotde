package com.tde.gestaoavaliacao.api.model;

import com.fasterxml.jackson.annotation.JsonCreator;

public enum UserTipo {
    ADMIN,
    AUTOR;

    @JsonCreator
    public static UserTipo fromValue(String value) {
        if (value == null || value.isBlank()) {
            throw new IllegalArgumentException("O tipo de usuário é obrigatório (ADMIN ou AUTOR).");
        }
        String normalized = value.trim().toUpperCase();
        for (UserTipo tipo : values()) {
            if (tipo.name().equals(normalized)) {
                return tipo;
            }
        }
        throw new IllegalArgumentException("Tipo de usuário inválido: '" + value + "'. Valores permitidos: ADMIN, AUTOR.");
    }
}
