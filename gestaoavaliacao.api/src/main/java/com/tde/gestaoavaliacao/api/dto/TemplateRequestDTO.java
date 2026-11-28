package com.tde.gestaoavaliacao.api.dto;

import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.Size;

public record TemplateRequestDTO(
        @NotBlank(message = "O nome do template é obrigatório.")
        @Size(min = 2, max = 255, message = "O nome do template deve ter entre 2 e 255 caracteres.")
        String nome,

        @NotBlank(message = "O nome do arquivo correspondente ao template é obrigatório.")
        @Size(min = 3, max = 255, message = "O nome do arquivo deve ter entre 3 e 255 caracteres.")
        String nomeArquivo
) {
}
