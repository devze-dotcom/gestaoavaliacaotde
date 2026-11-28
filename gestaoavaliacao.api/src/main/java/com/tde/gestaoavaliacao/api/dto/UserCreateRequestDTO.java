package com.tde.gestaoavaliacao.api.dto;

import com.tde.gestaoavaliacao.api.model.UserTipo;
import jakarta.validation.constraints.Email;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.Size;

import java.util.List;

public record UserCreateRequestDTO(
        @NotBlank(message = "O nome é obrigatório.")
        @Size(min = 2, max = 255, message = "O nome deve ter entre 2 e 255 caracteres.")
        String nome,

        @NotBlank(message = "O e-mail é obrigatório.")
        @Email(message = "O e-mail deve possuir formato válido.")
        String email,

        @NotBlank(message = "A senha é obrigatória.")
        @Size(min = 6, max = 100, message = "A senha deve possuir pelo menos 6 caracteres.")
        String senha,

        @NotNull(message = "O tipo de usuário é obrigatório (ADMIN ou AUTOR).")
        UserTipo tipo,

        List<Long> cursoIds,
        List<Long> disciplinaIds
) {
}
