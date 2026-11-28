package com.tde.gestaoavaliacao.api.dto;

import com.tde.gestaoavaliacao.api.model.Template;

public record TemplateResponseDTO(
        Long id,
        String nome,
        String nomeArquivo
) {
    public static TemplateResponseDTO fromEntity(Template t) {
        return new TemplateResponseDTO(t.getId(), t.getNome(), t.getNomeArquivo());
    }
}
