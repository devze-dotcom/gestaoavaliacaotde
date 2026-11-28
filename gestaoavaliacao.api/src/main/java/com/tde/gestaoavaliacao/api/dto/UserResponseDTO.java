package com.tde.gestaoavaliacao.api.dto;

import com.tde.gestaoavaliacao.api.model.User;
import com.tde.gestaoavaliacao.api.model.UserTipo;

import java.util.Comparator;
import java.util.List;

public record UserResponseDTO(
        Long id,
        String nome,
        String email,
        UserTipo tipo,
        List<ItemResumoDTO> cursos,
        List<ItemResumoDTO> disciplinas
) {
    public record ItemResumoDTO(Long id, String nome) {
    }

    public static UserResponseDTO fromEntity(User user) {
        List<ItemResumoDTO> cursosList = user.getCursos() == null ? List.of() :
                user.getCursos().stream()
                        .sorted(Comparator.comparing(c -> c.getId() != null ? c.getId() : 0L))
                        .map(c -> new ItemResumoDTO(c.getId(), c.getNome()))
                        .toList();

        List<ItemResumoDTO> disciplinasList = user.getDisciplinas() == null ? List.of() :
                user.getDisciplinas().stream()
                        .sorted(Comparator.comparing(d -> d.getId() != null ? d.getId() : 0L))
                        .map(d -> new ItemResumoDTO(d.getId(), d.getNome()))
                        .toList();

        return new UserResponseDTO(
                user.getId(),
                user.getNome(),
                user.getEmail(),
                user.getTipo(),
                cursosList,
                disciplinasList
        );
    }
}
