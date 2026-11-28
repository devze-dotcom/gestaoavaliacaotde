package com.tde.gestaoavaliacao.api.model;

import com.fasterxml.jackson.annotation.JsonCreator;
import com.fasterxml.jackson.annotation.JsonValue;

import java.text.Normalizer;

public enum FormatoAula {
    PRESENCIAL("PRESENCIAL"),
    EAD("EAD"),
    SEMI_PRESENCIAL("SEMI-PRESENCIAL");

    private final String descricao;

    FormatoAula(String descricao) {
        this.descricao = descricao;
    }

    @JsonValue
    public String getDescricao() {
        return descricao;
    }

    @JsonCreator
    public static FormatoAula fromValue(String value) {
        if (value == null || value.isBlank()) {
            throw new IllegalArgumentException("O formato de aula é obrigatório (PRESENCIAL, EAD ou SEMI-PRESENCIAL).");
        }
        String normalized = Normalizer.normalize(value.trim(), Normalizer.Form.NFD)
                .replaceAll("\\p{M}", "")
                .toUpperCase()
                .replace("_", "-")
                .replace(" ", "-");
        return switch (normalized) {
            case "PRESENCIAL" -> PRESENCIAL;
            case "EAD" -> EAD;
            case "SEMI-PRESENCIAL", "SEMIPRESENCIAL" -> SEMI_PRESENCIAL;
            default -> throw new IllegalArgumentException(
                    "Formato de aula inválido: '" + value + "'. Valores permitidos: PRESENCIAL, EAD, SEMI-PRESENCIAL.");
        };
    }
}
