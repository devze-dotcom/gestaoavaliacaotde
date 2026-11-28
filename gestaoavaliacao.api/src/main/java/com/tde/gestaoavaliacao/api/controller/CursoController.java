package com.tde.gestaoavaliacao.api.controller;

import com.tde.gestaoavaliacao.api.dto.CursoRequestDTO;
import com.tde.gestaoavaliacao.api.dto.CursoResponseDTO;
import com.tde.gestaoavaliacao.api.dto.MessageResponseDTO;
import com.tde.gestaoavaliacao.api.dto.PageResponseDTO;
import com.tde.gestaoavaliacao.api.service.CursoService;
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
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.PutMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

@RestController
@RequestMapping(value = "/cursos", produces = MediaType.APPLICATION_JSON_VALUE)
@Tag(name = "3. Cursos", description = "Gestão de cursos com paginação em disco")
public class CursoController {

    private final CursoService cursoService;

    public CursoController(CursoService cursoService) {
        this.cursoService = cursoService;
    }

    @Operation(summary = "Listar cursos paginados em disco (qualquer usuário autenticado)")
    @GetMapping
    public ResponseEntity<PageResponseDTO<CursoResponseDTO>> findAll(
            @ParameterObject @PageableDefault(size = 10, sort = "id") Pageable pageable) {
        return ResponseEntity.ok(cursoService.findAll(pageable));
    }

    @Operation(summary = "Consultar curso por ID")
    @GetMapping("/{id}")
    public ResponseEntity<CursoResponseDTO> findById(@PathVariable Long id) {
        return ResponseEntity.ok(cursoService.findById(id));
    }

    @Operation(summary = "Criar curso (apenas ADMIN)")
    @PostMapping(consumes = MediaType.APPLICATION_JSON_VALUE)
    public ResponseEntity<CursoResponseDTO> create(@Valid @RequestBody CursoRequestDTO dto) {
        return ResponseEntity.status(HttpStatus.CREATED).body(cursoService.create(dto));
    }

    @Operation(summary = "Editar curso (apenas ADMIN)")
    @PutMapping(value = "/{id}", consumes = MediaType.APPLICATION_JSON_VALUE)
    public ResponseEntity<CursoResponseDTO> update(
            @PathVariable Long id,
            @Valid @RequestBody CursoRequestDTO dto) {
        return ResponseEntity.ok(cursoService.update(id, dto));
    }

    @Operation(summary = "Remover curso sem vínculos (apenas ADMIN)")
    @DeleteMapping("/{id}")
    public ResponseEntity<MessageResponseDTO> delete(@PathVariable Long id) {
        return ResponseEntity.ok(cursoService.delete(id));
    }
}
