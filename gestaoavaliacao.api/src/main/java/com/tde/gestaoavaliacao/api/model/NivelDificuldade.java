package com.tde.gestaoavaliacao.api.model;

import com.fasterxml.jackson.annotation.JsonCreator;

import java.text.Normalizer;

public enum NivelDificuldade {
    FACIL,
    MEDIA,
    DIFICIL;

    @JsonCreator
    public static NivelDificuldade fromValue(String value) {
        if (value == null || value.isBlank()) {
            throw new IllegalArgumentException("O nível de dificuldade é obrigatório (FACIL, MEDIA ou DIFICIL).");
        }
        String normalized = Normalizer.normalize(value.trim(), Normalizer.Form.NFD)
                .replaceAll("\\p{M}", "")
                .toUpperCase();
        return switch (normalized) {
            case "FACIL" -> FACIL;
            case "MEDIA", "MEDIO" -> MEDIA;
            case "DIFICIL" -> DIFICIL;
            default -> throw new IllegalArgumentException(
                    "Nível de dificuldade inválido: '" + value + "'. Valores permitidos: FACIL, MEDIA, DIFICIL.");
        };
    }
}
