package com.tde.gestaoavaliacao.api.controller;

import com.tde.gestaoavaliacao.api.dto.MessageResponseDTO;
import com.tde.gestaoavaliacao.api.dto.PageResponseDTO;
import com.tde.gestaoavaliacao.api.dto.RedefinirSenhaRequestDTO;
import com.tde.gestaoavaliacao.api.dto.UserCreateRequestDTO;
import com.tde.gestaoavaliacao.api.dto.UserResponseDTO;
import com.tde.gestaoavaliacao.api.dto.UserUpdateRequestDTO;
import com.tde.gestaoavaliacao.api.service.UserService;
import io.swagger.v3.oas.annotations.Operation;
import io.swagger.v3.oas.annotations.tags.Tag;
import jakarta.validation.Valid;
import org.springdoc.core.annotations.ParameterObject;
import org.springframework.data.domain.Pageable;
import org.springframework.data.web.PageableDefault;
import org.springframework.http.HttpStatus;
import org.springframework.http.MediaType;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.DeleteMapping;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PatchMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.PutMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

@RestController
@RequestMapping(value = "/usuarios", produces = MediaType.APPLICATION_JSON_VALUE)
@Tag(name = "2. Usuários", description = "Gestão de usuários, senhas e associações com cursos e disciplinas")
public class UserController {

    private final UserService userService;

    public UserController(UserService userService) {
        this.userService = userService;
    }

    @Operation(summary = "Listar todos os usuários paginados em disco (apenas ADMIN)")
    @GetMapping
    public ResponseEntity<PageResponseDTO<UserResponseDTO>> findAll(
            @ParameterObject @PageableDefault(size = 10, sort = "id") Pageable pageable) {
        return ResponseEntity.ok(userService.findAll(pageable));
    }

    @Operation(summary = "Consultar perfil do próprio usuário autenticado")
    @GetMapping("/me")
    public ResponseEntity<UserResponseDTO> getMe() {
        return ResponseEntity.ok(userService.getMe());
    }

    @Operation(summary = "Consultar usuário por ID (ADMIN ou próprio usuário)")
    @GetMapping("/{id}")
    public ResponseEntity<UserResponseDTO> findById(@PathVariable Long id) {
        return ResponseEntity.ok(userService.findById(id));
    }

    @Operation(summary = "Cadastrar novo usuário (apenas ADMIN)")
    @PostMapping(consumes = MediaType.APPLICATION_JSON_VALUE)
    public ResponseEntity<UserResponseDTO> create(@Valid @RequestBody UserCreateRequestDTO dto) {
        return ResponseEntity.status(HttpStatus.CREATED).body(userService.create(dto));
    }

    @Operation(summary = "Alterar informações cadastrais (apenas o próprio usuário)")
    @PutMapping(value = "/{id}", consumes = MediaType.APPLICATION_JSON_VALUE)
    public ResponseEntity<UserResponseDTO> updateOwnInfo(
            @PathVariable Long id,
            @Valid @RequestBody UserUpdateRequestDTO dto) {
        return ResponseEntity.ok(userService.updateOwnInfo(id, dto));
    }

    @Operation(summary = "Redefinir a própria senha informando senha anterior e nova senha")
    @PatchMapping(value = "/{id}/redefinir-senha", consumes = MediaType.APPLICATION_JSON_VALUE)
    public ResponseEntity<MessageResponseDTO> redefinirPropriaSenha(
            @PathVariable Long id,
            @Valid @RequestBody RedefinirSenhaRequestDTO dto) {
        return ResponseEntity.ok(userService.redefinirPropriaSenha(id, dto));
    }

    @Operation(summary = "Resetar senha de outro usuário para a senha padrão (apenas ADMIN)")
    @PatchMapping("/{id}/resetar-senha")
    public ResponseEntity<MessageResponseDTO> resetarSenhaOutroUsuario(@PathVariable Long id) {
        return ResponseEntity.ok(userService.resetarSenhaOutroUsuario(id));
    }

    @Operation(summary = "Remover outro usuário sem questões/avaliações criadas (apenas ADMIN)")
    @DeleteMapping("/{id}")
    public ResponseEntity<MessageResponseDTO> delete(@PathVariable Long id) {
        return ResponseEntity.ok(userService.delete(id));
    }

    @Operation(summary = "Associar usuário a um curso (apenas ADMIN)")
    @PostMapping("/{id}/cursos/{cursoId}")
    public ResponseEntity<UserResponseDTO> associarCurso(@PathVariable Long id, @PathVariable Long cursoId) {
        return ResponseEntity.ok(userService.associarCurso(id, cursoId));
    }

    @Operation(summary = "Desassociar usuário de um curso (apenas ADMIN)")
    @DeleteMapping("/{id}/cursos/{cursoId}")
    public ResponseEntity<UserResponseDTO> desassociarCurso(@PathVariable Long id, @PathVariable Long cursoId) {
        return ResponseEntity.ok(userService.desassociarCurso(id, cursoId));
    }

    @Operation(summary = "Associar usuário a uma disciplina (apenas ADMIN)")
    @PostMapping("/{id}/disciplinas/{disciplinaId}")
    public ResponseEntity<UserResponseDTO> associarDisciplina(@PathVariable Long id, @PathVariable Long disciplinaId) {
        return ResponseEntity.ok(userService.associarDisciplina(id, disciplinaId));
    }

    @Operation(summary = "Desassociar usuário de uma disciplina (apenas ADMIN)")
    @DeleteMapping("/{id}/disciplinas/{disciplinaId}")
    public ResponseEntity<UserResponseDTO> desassociarDisciplina(@PathVariable Long id, @PathVariable Long disciplinaId) {
        return ResponseEntity.ok(userService.desassociarDisciplina(id, disciplinaId));
    }
}
