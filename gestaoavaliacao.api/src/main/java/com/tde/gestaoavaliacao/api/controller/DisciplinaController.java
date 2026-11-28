package com.tde.gestaoavaliacao.api.controller;

import com.tde.gestaoavaliacao.api.dto.DisciplinaRequestDTO;
import com.tde.gestaoavaliacao.api.dto.DisciplinaResponseDTO;
import com.tde.gestaoavaliacao.api.dto.MessageResponseDTO;
import com.tde.gestaoavaliacao.api.dto.PageResponseDTO;
import com.tde.gestaoavaliacao.api.service.DisciplinaService;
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
@RequestMapping(value = "/disciplinas", produces = MediaType.APPLICATION_JSON_VALUE)
@Tag(name = "4. Disciplinas", description = "Gestão de disciplinas com paginação em disco")
public class DisciplinaController {

    private final DisciplinaService disciplinaService;

    public DisciplinaController(DisciplinaService disciplinaService) {
        this.disciplinaService = disciplinaService;
    }

    @Operation(summary = "Listar todas as disciplinas paginadas em disco (qualquer usuário autenticado)")
    @GetMapping
    public ResponseEntity<PageResponseDTO<DisciplinaResponseDTO>> findAll(
            @ParameterObject @PageableDefault(size = 10, sort = "id") Pageable pageable) {
        return ResponseEntity.ok(disciplinaService.findAll(pageable));
    }

    @Operation(summary = "Listar disciplinas de um curso específico paginadas em disco (qualquer usuário autenticado)")
    @GetMapping("/curso/{cursoId}")
    public ResponseEntity<PageResponseDTO<DisciplinaResponseDTO>> findByCurso(
            @PathVariable Long cursoId,
            @ParameterObject @PageableDefault(size = 10, sort = "id") Pageable pageable) {
        return ResponseEntity.ok(disciplinaService.findByCurso(cursoId, pageable));
    }

    @Operation(summary = "Consultar disciplina por ID")
    @GetMapping("/{id}")
    public ResponseEntity<DisciplinaResponseDTO> findById(@PathVariable Long id) {
        return ResponseEntity.ok(disciplinaService.findById(id));
    }

    @Operation(summary = "Criar disciplina (apenas ADMIN)")
    @PostMapping(consumes = MediaType.APPLICATION_JSON_VALUE)
    public ResponseEntity<DisciplinaResponseDTO> create(@Valid @RequestBody DisciplinaRequestDTO dto) {
        return ResponseEntity.status(HttpStatus.CREATED).body(disciplinaService.create(dto));
    }

    @Operation(summary = "Editar disciplina (apenas ADMIN)")
    @PutMapping(value = "/{id}", consumes = MediaType.APPLICATION_JSON_VALUE)
    public ResponseEntity<DisciplinaResponseDTO> update(
            @PathVariable Long id,
            @Valid @RequestBody DisciplinaRequestDTO dto) {
        return ResponseEntity.ok(disciplinaService.update(id, dto));
    }

    @Operation(summary = "Remover disciplina sem vínculos (apenas ADMIN)")
    @DeleteMapping("/{id}")
    public ResponseEntity<MessageResponseDTO> delete(@PathVariable Long id) {
        return ResponseEntity.ok(disciplinaService.delete(id));
    }
}
