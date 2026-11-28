package com.tde.gestaoavaliacao.api.model;

import com.fasterxml.jackson.annotation.JsonCreator;
import com.fasterxml.jackson.annotation.JsonValue;

public enum TipoAvaliacao {
    AV1("AV1"),
    AV1_SEGUNDA_CHAMADA("AV1-SEGUNDA-CHAMADA"),
    AV1_ADAPTADA("AV1-ADAPTADA"),
    AV1_ADAPTADA_SEGUNDA_CHAMADA("AV1-ADAPTADA-SEGUNDA-CHAMADA"),
    AV2("AV2"),
    AV2_SEGUNDA_CHAMADA("AV2-SEGUNDA-CHAMADA"),
    AV2_ADAPTADA("AV2-ADAPTADA"),
    AV2_ADAPTADA_SEGUNDA_CHAMADA("AV2-ADAPTADA-SEGUNDA-CHAMADA"),
    FINAL("FINAL"),
    FINAL_SEGUNDA_CHAMADA("FINAL-SEGUNDA-CHAMADA"),
    FINAL_ADAPTADA("FINAL-ADAPTADA"),
    FINAL_ADAPTADA_SEGUNDA_CHAMADA("FINAL-ADAPTADA-SEGUNDA-CHAMADA");

    private final String codigo;

    TipoAvaliacao(String codigo) {
        this.codigo = codigo;
    }

    @JsonValue
    public String getCodigo() {
        return codigo;
    }

    @JsonCreator
    public static TipoAvaliacao fromValue(String value) {
        if (value == null || value.isBlank()) {
            throw new IllegalArgumentException("O tipo da avaliação é obrigatório.");
        }
        String normalizedHyphen = value.trim().toUpperCase().replace("_", "-").replace(" ", "-");
        for (TipoAvaliacao tipo : values()) {
            if (tipo.codigo.equals(normalizedHyphen) || tipo.name().equals(value.trim().toUpperCase())) {
                return tipo;
            }
        }
        throw new IllegalArgumentException("Tipo de avaliação inválido: '" + value + "'.");
    }
}
