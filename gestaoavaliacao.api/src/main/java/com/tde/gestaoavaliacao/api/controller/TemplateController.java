package com.tde.gestaoavaliacao.api.controller;

import com.tde.gestaoavaliacao.api.dto.MessageResponseDTO;
import com.tde.gestaoavaliacao.api.dto.PageResponseDTO;
import com.tde.gestaoavaliacao.api.dto.TemplateRequestDTO;
import com.tde.gestaoavaliacao.api.dto.TemplateResponseDTO;
import com.tde.gestaoavaliacao.api.service.TemplateService;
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
@RequestMapping(value = "/templates", produces = MediaType.APPLICATION_JSON_VALUE)
@Tag(name = "7. Templates de PDF", description = "Gestão de templates previamente cadastrados para geração do PDF das avaliações")
public class TemplateController {

    private final TemplateService templateService;

    public TemplateController(TemplateService templateService) {
        this.templateService = templateService;
    }

    @Operation(summary = "Listar templates cadastrados com paginação em disco (qualquer usuário autenticado)")
    @GetMapping
    public ResponseEntity<PageResponseDTO<TemplateResponseDTO>> findAll(
            @ParameterObject @PageableDefault(size = 10, sort = "id") Pageable pageable) {
        return ResponseEntity.ok(templateService.findAll(pageable));
    }

    @Operation(summary = "Consultar template por ID")
    @GetMapping("/{id}")
    public ResponseEntity<TemplateResponseDTO> findById(@PathVariable Long id) {
        return ResponseEntity.ok(templateService.findById(id));
    }

    @Operation(summary = "Incluir template para geração de PDF (apenas ADMIN)")
    @PostMapping(consumes = MediaType.APPLICATION_JSON_VALUE)
    public ResponseEntity<TemplateResponseDTO> create(@Valid @RequestBody TemplateRequestDTO dto) {
        return ResponseEntity.status(HttpStatus.CREATED).body(templateService.create(dto));
    }

    @Operation(summary = "Alterar template para geração de PDF (apenas ADMIN)")
    @PutMapping(value = "/{id}", consumes = MediaType.APPLICATION_JSON_VALUE)
    public ResponseEntity<TemplateResponseDTO> update(
            @PathVariable Long id,
            @Valid @RequestBody TemplateRequestDTO dto) {
        return ResponseEntity.ok(templateService.update(id, dto));
    }

    @Operation(summary = "Remover template para geração de PDF (apenas ADMIN)")
    @DeleteMapping("/{id}")
    public ResponseEntity<MessageResponseDTO> delete(@PathVariable Long id) {
        return ResponseEntity.ok(templateService.delete(id));
    }
}
