package com.tde.gestaoavaliacao.api.model;

import com.fasterxml.jackson.annotation.JsonCreator;

public enum TurnoDisciplina {
    VESPERTINO,
    NOTURNO;

    @JsonCreator
    public static TurnoDisciplina fromValue(String value) {
        if (value == null || value.isBlank()) {
            throw new IllegalArgumentException("O turno da disciplina é obrigatório (VESPERTINO ou NOTURNO).");
        }
        String normalized = value.trim().toUpperCase();
        for (TurnoDisciplina turno : values()) {
            if (turno.name().equals(normalized)) {
                return turno;
            }
        }
        throw new IllegalArgumentException("Turno inválido: '" + value + "'. Valores permitidos: VESPERTINO, NOTURNO.");
    }
}
