package com.tde.gestaoavaliacao.api.controller;

import com.tde.gestaoavaliacao.api.dto.AssociarQuestoesRequestDTO;
import com.tde.gestaoavaliacao.api.dto.AvaliacaoRequestDTO;
import com.tde.gestaoavaliacao.api.dto.AvaliacaoResponseDTO;
import com.tde.gestaoavaliacao.api.dto.GerarPdfRequestDTO;
import com.tde.gestaoavaliacao.api.dto.MessageResponseDTO;
import com.tde.gestaoavaliacao.api.dto.PageResponseDTO;
import com.tde.gestaoavaliacao.api.model.TipoQuestao;
import com.tde.gestaoavaliacao.api.service.AvaliacaoService;
import io.swagger.v3.oas.annotations.Operation;
import io.swagger.v3.oas.annotations.tags.Tag;
import jakarta.validation.Valid;
import org.springdoc.core.annotations.ParameterObject;
import org.springframework.data.domain.Pageable;
import org.springframework.data.web.PageableDefault;
import org.springframework.http.ContentDisposition;
import org.springframework.http.HttpHeaders;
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
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.RestController;

@RestController
@RequestMapping("/avaliacoes")
@Tag(name = "6. Avaliações", description = "CRUD de avaliações, associação com questões, listagens paginadas e geração de PDF")
public class AvaliacaoController {

    private final AvaliacaoService avaliacaoService;

    public AvaliacaoController(AvaliacaoService avaliacaoService) {
        this.avaliacaoService = avaliacaoService;
    }

    @Operation(summary = "Listagem geral de avaliações com paginação em disco (apenas ADMIN)")
    @GetMapping(produces = MediaType.APPLICATION_JSON_VALUE)
    public ResponseEntity<PageResponseDTO<AvaliacaoResponseDTO>> listarGeral(
            @ParameterObject @PageableDefault(size = 10, sort = "id") Pageable pageable) {
        return ResponseEntity.ok(avaliacaoService.listarGeralAdmin(pageable));
    }

    @Operation(summary = "Listagem de avaliações por disciplina com paginação em disco (apenas ADMIN)")
    @GetMapping(value = "/disciplina/{disciplinaId}", produces = MediaType.APPLICATION_JSON_VALUE)
    public ResponseEntity<PageResponseDTO<AvaliacaoResponseDTO>> listarPorDisciplinaAdmin(
            @PathVariable Long disciplinaId,
            @ParameterObject @PageableDefault(size = 10, sort = "id") Pageable pageable) {
        return ResponseEntity.ok(avaliacaoService.listarPorDisciplinaAdmin(disciplinaId, pageable));
    }

    @Operation(summary = "Listagem de avaliações do próprio autor autenticado com paginação em disco")
    @GetMapping(value = "/autor", produces = MediaType.APPLICATION_JSON_VALUE)
    public ResponseEntity<PageResponseDTO<AvaliacaoResponseDTO>> listarDoProprioAutor(
            @ParameterObject @PageableDefault(size = 10, sort = "id") Pageable pageable) {
        return ResponseEntity.ok(avaliacaoService.listarDoProprioAutor(pageable));
    }

    @Operation(summary = "Listagem de avaliações por ID do próprio autor autenticado")
    @GetMapping(value = "/autor/{autorId}", produces = MediaType.APPLICATION_JSON_VALUE)
    public ResponseEntity<PageResponseDTO<AvaliacaoResponseDTO>> listarPorAutorId(
            @PathVariable Long autorId,
            @ParameterObject @PageableDefault(size = 10, sort = "id") Pageable pageable) {
        return ResponseEntity.ok(avaliacaoService.listarPorAutorId(autorId, pageable));
    }

    @Operation(summary = "Listagem de avaliações por disciplina do próprio autor autenticado com paginação em disco")
    @GetMapping(value = {"/autor/disciplina/{disciplinaId}", "/disciplina/{disciplinaId}/autor"}, produces = MediaType.APPLICATION_JSON_VALUE)
    public ResponseEntity<PageResponseDTO<AvaliacaoResponseDTO>> listarPorDisciplinaDoAutor(
            @PathVariable Long disciplinaId,
            @ParameterObject @PageableDefault(size = 10, sort = "id") Pageable pageable) {
        return ResponseEntity.ok(avaliacaoService.listarPorDisciplinaDoProprioAutor(disciplinaId, pageable));
    }

    @Operation(summary = "Consultar avaliação por ID (ADMIN ou próprio autor)")
    @GetMapping(value = "/{id}", produces = MediaType.APPLICATION_JSON_VALUE)
    public ResponseEntity<AvaliacaoResponseDTO> findById(@PathVariable Long id) {
        return ResponseEntity.ok(avaliacaoService.findById(id));
    }

    @Operation(summary = "Criar nova avaliação (apenas AUTOR associado à disciplina)")
    @PostMapping(consumes = MediaType.APPLICATION_JSON_VALUE, produces = MediaType.APPLICATION_JSON_VALUE)
    public ResponseEntity<AvaliacaoResponseDTO> create(@Valid @RequestBody AvaliacaoRequestDTO dto) {
        return ResponseEntity.status(HttpStatus.CREATED).body(avaliacaoService.create(dto));
    }

    @Operation(summary = "Atualizar avaliação existente (ADMIN ou próprio autor)")
    @PutMapping(value = "/{id}", consumes = MediaType.APPLICATION_JSON_VALUE, produces = MediaType.APPLICATION_JSON_VALUE)
    public ResponseEntity<AvaliacaoResponseDTO> update(
            @PathVariable Long id,
            @Valid @RequestBody AvaliacaoRequestDTO dto) {
        return ResponseEntity.ok(avaliacaoService.update(id, dto));
    }

    @Operation(summary = "Remover avaliação existente (ADMIN ou próprio autor)")
    @DeleteMapping(value = "/{id}", produces = MediaType.APPLICATION_JSON_VALUE)
    public ResponseEntity<MessageResponseDTO> delete(@PathVariable Long id) {
        return ResponseEntity.ok(avaliacaoService.delete(id));
    }

    @Operation(summary = "Associar todas as questões (múltipla escolha e abertas) à avaliação informando o valor de cada questão")
    @PostMapping(value = "/{id}/questoes", consumes = MediaType.APPLICATION_JSON_VALUE, produces = MediaType.APPLICATION_JSON_VALUE)
    public ResponseEntity<AvaliacaoResponseDTO> associarQuestoesPost(
            @PathVariable Long id,
            @Valid @RequestBody AssociarQuestoesRequestDTO dto) {
        return ResponseEntity.ok(avaliacaoService.associarTodasQuestoes(id, dto));
    }

    @Operation(summary = "Substituir/atualizar associação completa de questões da avaliação")
    @PutMapping(value = "/{id}/questoes", consumes = MediaType.APPLICATION_JSON_VALUE, produces = MediaType.APPLICATION_JSON_VALUE)
    public ResponseEntity<AvaliacaoResponseDTO> associarQuestoesPut(
            @PathVariable Long id,
            @Valid @RequestBody AssociarQuestoesRequestDTO dto) {
        return ResponseEntity.ok(avaliacaoService.associarTodasQuestoes(id, dto));
    }

    @Operation(summary = "Associar especificamente as questões de múltipla escolha à avaliação")
    @PostMapping(value = "/{id}/questoes/multipla-escolha", consumes = MediaType.APPLICATION_JSON_VALUE, produces = MediaType.APPLICATION_JSON_VALUE)
    public ResponseEntity<AvaliacaoResponseDTO> associarQuestoesMultiplaEscolha(
            @PathVariable Long id,
            @Valid @RequestBody AssociarQuestoesRequestDTO dto) {
        return ResponseEntity.ok(avaliacaoService.associarPorTipo(id, TipoQuestao.MULTIPLA_ESCOLHA, dto));
    }

    @Operation(summary = "Associar especificamente as questões abertas à avaliação")
    @PostMapping(value = "/{id}/questoes/abertas", consumes = MediaType.APPLICATION_JSON_VALUE, produces = MediaType.APPLICATION_JSON_VALUE)
    public ResponseEntity<AvaliacaoResponseDTO> associarQuestoesAbertas(
            @PathVariable Long id,
            @Valid @RequestBody AssociarQuestoesRequestDTO dto) {
        return ResponseEntity.ok(avaliacaoService.associarPorTipo(id, TipoQuestao.ABERTA, dto));
    }

    @Operation(summary = "Gerar PDF da avaliação a partir de um template previamente cadastrado via query param (apenas próprio autor)")
    @GetMapping(value = "/{id}/pdf", produces = MediaType.APPLICATION_PDF_VALUE)
    public ResponseEntity<byte[]> gerarPdfGet(
            @PathVariable Long id,
            @RequestParam Long templateId) {
        return montarRespostaPdf(id, avaliacaoService.gerarPdf(id, templateId));
    }

    @Operation(summary = "Gerar PDF da avaliação a partir de um template previamente cadastrado via JSON body (apenas próprio autor)")
    @PostMapping(value = "/{id}/pdf", consumes = MediaType.APPLICATION_JSON_VALUE, produces = MediaType.APPLICATION_PDF_VALUE)
    public ResponseEntity<byte[]> gerarPdfPost(
            @PathVariable Long id,
            @Valid @RequestBody GerarPdfRequestDTO dto) {
        return montarRespostaPdf(id, avaliacaoService.gerarPdf(id, dto.templateId()));
    }

    private ResponseEntity<byte[]> montarRespostaPdf(Long avaliacaoId, byte[] pdfBytes) {
        HttpHeaders headers = new HttpHeaders();
        headers.setContentType(MediaType.APPLICATION_PDF);
        headers.setContentDisposition(
                ContentDisposition.attachment()
                        .filename("avaliacao-" + avaliacaoId + ".pdf")
                        .build()
        );
        return new ResponseEntity<>(pdfBytes, headers, HttpStatus.OK);
    }
}
