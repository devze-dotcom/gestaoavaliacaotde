package com.tde.gestaoavaliacao.api.dto;

import jakarta.validation.constraints.NotNull;

public record GerarPdfRequestDTO(
        @NotNull(message = "O ID do template (templateId) é obrigatório.")
        Long templateId
) {
}
