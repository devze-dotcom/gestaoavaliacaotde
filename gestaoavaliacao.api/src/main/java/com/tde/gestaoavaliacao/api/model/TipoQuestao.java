package com.tde.gestaoavaliacao.api.model;

import com.fasterxml.jackson.annotation.JsonCreator;
import com.fasterxml.jackson.annotation.JsonValue;

import java.text.Normalizer;

public enum TipoQuestao {
    ABERTA("ABERTA"),
    MULTIPLA_ESCOLHA("MULTIPLA_ESCOLHA");

    private final String valor;

    TipoQuestao(String valor) {
        this.valor = valor;
    }

    @JsonValue
    public String getValor() {
        return valor;
    }

    @JsonCreator
    public static TipoQuestao fromValue(String value) {
        if (value == null || value.isBlank()) {
            throw new IllegalArgumentException("O tipo da questão é obrigatório (ABERTA ou MULTIPLA_ESCOLHA).");
        }
        String normalized = Normalizer.normalize(value.trim(), Normalizer.Form.NFD)
                .replaceAll("\\p{M}", "")
                .toUpperCase()
                .replace("-", "_")
                .replace(" ", "_");
        return switch (normalized) {
            case "ABERTA" -> ABERTA;
            case "MULTIPLA_ESCOLHA" -> MULTIPLA_ESCOLHA;
            default -> throw new IllegalArgumentException(
                    "Tipo de questão inválido: '" + value + "'. Valores permitidos: ABERTA, MULTIPLA_ESCOLHA.");
        };
    }
}
