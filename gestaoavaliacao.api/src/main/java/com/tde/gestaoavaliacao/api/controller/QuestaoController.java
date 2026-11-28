package com.tde.gestaoavaliacao.api.controller;

import com.tde.gestaoavaliacao.api.dto.MessageResponseDTO;
import com.tde.gestaoavaliacao.api.dto.PageResponseDTO;
import com.tde.gestaoavaliacao.api.dto.QuestaoRequestDTO;
import com.tde.gestaoavaliacao.api.dto.QuestaoResponseDTO;
import com.tde.gestaoavaliacao.api.service.QuestaoService;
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
@RequestMapping(value = "/questoes", produces = MediaType.APPLICATION_JSON_VALUE)
@Tag(name = "5. Questões", description = "Gestão do banco de questões abertas e de múltipla escolha")
public class QuestaoController {

    private final QuestaoService questaoService;

    public QuestaoController(QuestaoService questaoService) {
        this.questaoService = questaoService;
    }

    @Operation(summary = "Listar questões de uma disciplina paginadas em disco (usuário associado à disciplina ou ADMIN)")
    @GetMapping("/disciplina/{disciplinaId}")
    public ResponseEntity<PageResponseDTO<QuestaoResponseDTO>> findByDisciplina(
            @PathVariable Long disciplinaId,
            @ParameterObject @PageableDefault(size = 10, sort = "id") Pageable pageable) {
        return ResponseEntity.ok(questaoService.findByDisciplina(disciplinaId, pageable));
    }

    @Operation(summary = "Consultar questão por ID")
    @GetMapping("/{id}")
    public ResponseEntity<QuestaoResponseDTO> findById(@PathVariable Long id) {
        return ResponseEntity.ok(questaoService.findById(id));
    }

    @Operation(summary = "Cadastrar nova questão (apenas AUTOR associado à disciplina)")
    @PostMapping(consumes = MediaType.APPLICATION_JSON_VALUE)
    public ResponseEntity<QuestaoResponseDTO> create(@Valid @RequestBody QuestaoRequestDTO dto) {
        return ResponseEntity.status(HttpStatus.CREATED).body(questaoService.create(dto));
    }

    @Operation(summary = "Alterar questão (apenas próprio autor da questão ou ADMIN)")
    @PutMapping(value = "/{id}", consumes = MediaType.APPLICATION_JSON_VALUE)
    public ResponseEntity<QuestaoResponseDTO> update(
            @PathVariable Long id,
            @Valid @RequestBody QuestaoRequestDTO dto) {
        return ResponseEntity.ok(questaoService.update(id, dto));
    }

    @Operation(summary = "Remover questão ainda não utilizada em avaliações (próprio autor ou ADMIN)")
    @DeleteMapping("/{id}")
    public ResponseEntity<MessageResponseDTO> delete(@PathVariable Long id) {
        return ResponseEntity.ok(questaoService.delete(id));
    }
}
