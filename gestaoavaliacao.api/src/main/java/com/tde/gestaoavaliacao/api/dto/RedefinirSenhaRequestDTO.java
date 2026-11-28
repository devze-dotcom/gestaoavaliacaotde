package com.tde.gestaoavaliacao.api.dto;

import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.Size;

public record RedefinirSenhaRequestDTO(
        @NotBlank(message = "A senha anterior é obrigatória.")
        String senhaAnterior,

        @NotBlank(message = "A nova senha é obrigatória.")
        @Size(min = 6, max = 100, message = "A nova senha deve possuir pelo menos 6 caracteres.")
        String novaSenha
) {
}
