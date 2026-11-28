package com.tde.gestaoavaliacao.api.service;

import com.tde.gestaoavaliacao.api.exception.BusinessException;
import com.tde.gestaoavaliacao.api.model.Avaliacao;
import com.tde.gestaoavaliacao.api.model.AvaliacaoQuestao;
import com.tde.gestaoavaliacao.api.model.Template;
import com.tde.gestaoavaliacao.api.model.TipoQuestao;
import org.jsoup.Jsoup;
import org.jsoup.nodes.Document;
import org.jsoup.nodes.Entities;
import org.springframework.core.io.ClassPathResource;
import org.springframework.stereotype.Service;
import org.thymeleaf.context.Context;
import org.thymeleaf.spring6.SpringTemplateEngine;
import org.thymeleaf.templatemode.TemplateMode;
import org.thymeleaf.templateresolver.StringTemplateResolver;
import org.xhtmlrenderer.pdf.ITextRenderer;

import java.io.ByteArrayOutputStream;
import java.io.IOException;
import java.io.InputStream;
import java.math.BigDecimal;
import java.nio.charset.StandardCharsets;
import java.nio.file.Files;
import java.nio.file.Path;
import java.time.format.DateTimeFormatter;
import java.util.ArrayList;
import java.util.List;
import java.util.Locale;

@Service
public class PdfGeneratorService {

    private static final String FALLBACK_TEMPLATE = "template-padrao.html";
    private final SpringTemplateEngine stringTemplateEngine;

    public PdfGeneratorService() {
        StringTemplateResolver resolver = new StringTemplateResolver();
        resolver.setTemplateMode(TemplateMode.HTML);
        resolver.setCacheable(false);
        this.stringTemplateEngine = new SpringTemplateEngine();
        this.stringTemplateEngine.setTemplateResolver(resolver);
    }

    public record OpcaoFormatada(String letra, String texto) {
    }

    public record QuestaoPdfItem(
            int numero,
            String descricao,
            String tipo,
            boolean multiplaEscolha,
            BigDecimal valor,
            List<OpcaoFormatada> opcoes
    ) {
    }

    public byte[] gerarPdfAvaliacao(Avaliacao avaliacao, Template template) {
        String htmlTemplateContent = carregarConteudoTemplate(template.getNomeArquivo());

        List<QuestaoPdfItem> questoesFormatadas = new ArrayList<>();
        int contador = 1;
        for (AvaliacaoQuestao aq : avaliacao.getQuestoesAssociadas()) {
            boolean isMultipla = aq.getQuestao().getTipo() == TipoQuestao.MULTIPLA_ESCOLHA;
            List<OpcaoFormatada> opcoes = new ArrayList<>();
            if (isMultipla && aq.getQuestao().getOpcoes() != null) {
                List<String> rawOpcoes = aq.getQuestao().getOpcoes();
                for (int i = 0; i < rawOpcoes.size(); i++) {
                    String letra = String.valueOf((char) ('a' + i));
                    opcoes.add(new OpcaoFormatada(letra, rawOpcoes.get(i)));
                }
            }
            questoesFormatadas.add(new QuestaoPdfItem(
                    contador++,
                    aq.getQuestao().getDescricao(),
                    aq.getQuestao().getTipo().getValor(),
                    isMultipla,
                    aq.getValorQuestao(),
                    opcoes
            ));
        }

        Context context = new Context(Locale.of("pt", "BR"));
        context.setVariable("avaliacao", avaliacao);
        context.setVariable("template", template);
        context.setVariable("cursoNome", avaliacao.getCurso().getNome());
        context.setVariable("disciplinaNome", avaliacao.getDisciplina().getNome());
        context.setVariable("semestre", avaliacao.getSemestre());
        context.setVariable("docente", avaliacao.getDocente());
        context.setVariable("tipoAvaliacao", avaliacao.getTipo().getCodigo());
        context.setVariable("dataAvaliacaoFormatada",
                avaliacao.getDataAvaliacao().format(DateTimeFormatter.ofPattern("dd/MM/yyyy")));
        context.setVariable("dataElaboracaoFormatada",
                avaliacao.getDataElaboracao().format(DateTimeFormatter.ofPattern("dd/MM/yyyy HH:mm")));
        context.setVariable("valorTotal", avaliacao.getValorAvaliacao());
        context.setVariable("questoes", questoesFormatadas);

        String renderedHtml = stringTemplateEngine.process(htmlTemplateContent, context);

        Document document = Jsoup.parse(renderedHtml);
        document.outputSettings()
                .syntax(Document.OutputSettings.Syntax.xml)
                .escapeMode(Entities.EscapeMode.xhtml)
                .charset(StandardCharsets.UTF_8);

        try (ByteArrayOutputStream outputStream = new ByteArrayOutputStream()) {
            ITextRenderer renderer = new ITextRenderer();
            renderer.setDocumentFromString(document.html());
            renderer.layout();
            renderer.createPDF(outputStream);
            return outputStream.toByteArray();
        } catch (Exception ex) {
            throw new BusinessException("Falha ao gerar o arquivo PDF da avaliação: " + ex.getMessage());
        }
    }

    private String carregarConteudoTemplate(String nomeArquivo) {
        String sanitized = Path.of(nomeArquivo.trim()).getFileName().toString();
        String fileWithExt = sanitized.endsWith(".html") ? sanitized : sanitized + ".html";

        // 1. Tenta carregar do diretório externo ./templates/<nomeArquivo> se existir
        Path externalPath = Path.of("templates", sanitized);
        if (Files.exists(externalPath) && Files.isRegularFile(externalPath)) {
            try {
                return Files.readString(externalPath, StandardCharsets.UTF_8);
            } catch (IOException ignored) {
            }
        }

        // 2. Tenta carregar de classpath:templates/<nomeArquivo>
        for (String candidate : List.of(sanitized, fileWithExt, FALLBACK_TEMPLATE)) {
            ClassPathResource resource = new ClassPathResource("templates/" + candidate);
            if (resource.exists()) {
                try (InputStream is = resource.getInputStream()) {
                    return new String(is.readAllBytes(), StandardCharsets.UTF_8);
                } catch (IOException ignored) {
                }
            }
        }

        throw new BusinessException("Não foi possível carregar o arquivo do template: " + nomeArquivo);
    }
}
