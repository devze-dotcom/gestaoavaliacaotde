package com.tde.gestaoavaliacao.api.service;

import com.tde.gestaoavaliacao.api.dto.MessageResponseDTO;
import com.tde.gestaoavaliacao.api.dto.PageResponseDTO;
import com.tde.gestaoavaliacao.api.dto.TemplateRequestDTO;
import com.tde.gestaoavaliacao.api.dto.TemplateResponseDTO;
import com.tde.gestaoavaliacao.api.exception.BusinessException;
import com.tde.gestaoavaliacao.api.exception.ForbiddenException;
import com.tde.gestaoavaliacao.api.exception.ResourceNotFoundException;
import com.tde.gestaoavaliacao.api.model.Template;
import com.tde.gestaoavaliacao.api.repository.TemplateRepository;
import com.tde.gestaoavaliacao.api.security.SecurityUtils;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

@Service
public class TemplateService {

    private final TemplateRepository templateRepository;
    private final SecurityUtils securityUtils;

    public TemplateService(TemplateRepository templateRepository, SecurityUtils securityUtils) {
        this.templateRepository = templateRepository;
        this.securityUtils = securityUtils;
    }

    @Transactional(readOnly = true)
    public PageResponseDTO<TemplateResponseDTO> findAll(Pageable pageable) {
        Page<Template> page = templateRepository.findAll(pageable);
        return PageResponseDTO.fromPage(page, TemplateResponseDTO::fromEntity);
    }

    @Transactional(readOnly = true)
    public TemplateResponseDTO findById(Long id) {
        return TemplateResponseDTO.fromEntity(findEntityById(id));
    }

    @Transactional
    public TemplateResponseDTO create(TemplateRequestDTO dto) {
        requireAdmin();
        String nome = dto.nome().trim();
        if (templateRepository.existsByNomeIgnoreCase(nome)) {
            throw new BusinessException("Já existe um template cadastrado com o nome: " + nome);
        }

        Template template = new Template();
        template.setNome(nome);
        template.setNomeArquivo(dto.nomeArquivo().trim());

        return TemplateResponseDTO.fromEntity(templateRepository.save(template));
    }

    @Transactional
    public TemplateResponseDTO update(Long id, TemplateRequestDTO dto) {
        requireAdmin();
        Template template = findEntityById(id);

        String nome = dto.nome().trim();
        if (templateRepository.existsByNomeIgnoreCaseAndIdNot(nome, id)) {
            throw new BusinessException("Já existe outro template cadastrado com o nome: " + nome);
        }

        template.setNome(nome);
        template.setNomeArquivo(dto.nomeArquivo().trim());

        return TemplateResponseDTO.fromEntity(templateRepository.save(template));
    }

    @Transactional
    public MessageResponseDTO delete(Long id) {
        requireAdmin();
        Template template = findEntityById(id);
        templateRepository.delete(template);
        return new MessageResponseDTO("Template com ID " + id + " removido com sucesso.");
    }

    private void requireAdmin() {
        if (!securityUtils.getCurrentUser().isAdmin()) {
            throw new ForbiddenException("Apenas usuários com perfil ADMIN podem incluir, alterar ou remover templates.");
        }
    }

    public Template findEntityById(Long id) {
        return templateRepository.findById(id)
                .orElseThrow(() -> new ResourceNotFoundException("Template não encontrado com o ID: " + id));
    }
}
