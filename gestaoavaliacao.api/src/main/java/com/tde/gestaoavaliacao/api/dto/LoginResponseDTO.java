package com.tde.gestaoavaliacao.api.dto;

import com.tde.gestaoavaliacao.api.model.UserTipo;

public record LoginResponseDTO(
        String token,
        String tipoToken,
        Long id,
        String nome,
        String email,
        UserTipo tipo
) {
    public LoginResponseDTO(String token, Long id, String nome, String email, UserTipo tipo) {
        this(token, "Bearer", id, nome, email, tipo);
    }
}
