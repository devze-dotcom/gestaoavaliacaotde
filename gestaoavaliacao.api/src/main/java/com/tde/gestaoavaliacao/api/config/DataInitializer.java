package com.tde.gestaoavaliacao.api.config;

import com.tde.gestaoavaliacao.api.model.Avaliacao;
import com.tde.gestaoavaliacao.api.model.AvaliacaoQuestao;
import com.tde.gestaoavaliacao.api.model.Curso;
import com.tde.gestaoavaliacao.api.model.Disciplina;
import com.tde.gestaoavaliacao.api.model.FormatoAula;
import com.tde.gestaoavaliacao.api.model.NivelDificuldade;
import com.tde.gestaoavaliacao.api.model.Questao;
import com.tde.gestaoavaliacao.api.model.Template;
import com.tde.gestaoavaliacao.api.model.TipoAvaliacao;
import com.tde.gestaoavaliacao.api.model.TipoQuestao;
import com.tde.gestaoavaliacao.api.model.TurnoDisciplina;
import com.tde.gestaoavaliacao.api.model.User;
import com.tde.gestaoavaliacao.api.model.UserTipo;
import com.tde.gestaoavaliacao.api.repository.AvaliacaoRepository;
import com.tde.gestaoavaliacao.api.repository.CursoRepository;
import com.tde.gestaoavaliacao.api.repository.DisciplinaRepository;
import com.tde.gestaoavaliacao.api.repository.QuestaoRepository;
import com.tde.gestaoavaliacao.api.repository.TemplateRepository;
import com.tde.gestaoavaliacao.api.repository.UserRepository;
import org.springframework.boot.CommandLineRunner;
import org.springframework.context.annotation.Profile;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.stereotype.Component;
import org.springframework.transaction.annotation.Transactional;

import java.math.BigDecimal;
import java.time.LocalDate;
import java.time.LocalDateTime;
import java.util.List;

@Component
@Profile("!test")
public class DataInitializer implements CommandLineRunner {

    private final UserRepository userRepository;
    private final CursoRepository cursoRepository;
    private final DisciplinaRepository disciplinaRepository;
    private final QuestaoRepository questaoRepository;
    private final AvaliacaoRepository avaliacaoRepository;
    private final TemplateRepository templateRepository;
    private final PasswordEncoder passwordEncoder;

    public DataInitializer(UserRepository userRepository,
                           CursoRepository cursoRepository,
                           DisciplinaRepository disciplinaRepository,
                           QuestaoRepository questaoRepository,
                           AvaliacaoRepository avaliacaoRepository,
                           TemplateRepository templateRepository,
                           PasswordEncoder passwordEncoder) {
        this.userRepository = userRepository;
        this.cursoRepository = cursoRepository;
        this.disciplinaRepository = disciplinaRepository;
        this.questaoRepository = questaoRepository;
        this.avaliacaoRepository = avaliacaoRepository;
        this.templateRepository = templateRepository;
        this.passwordEncoder = passwordEncoder;
    }

    @Override
    @Transactional
    public void run(String... args) {
        if (userRepository.count() > 0) {
            return;
        }

        // 1. Cursos iniciais
        Curso engSoftware = cursoRepository.save(new Curso(
                null,
                "Engenharia de Software",
                "Bacharelado em Engenharia de Software - UNIFAN",
                FormatoAula.PRESENCIAL
        ));

        Curso ads = cursoRepository.save(new Curso(
                null,
                "Análise e Desenvolvimento de Sistemas",
                "Curso Superior de Tecnologia em ADS - UNIFAN",
                FormatoAula.SEMI_PRESENCIAL
        ));

        // 2. Disciplinas iniciais
        Disciplina progBackend = disciplinaRepository.save(new Disciplina(
                null,
                "Programação Backend",
                "Desenvolvimento de APIs RESTful, arquitetura MVC, persistência relacional e segurança JWT",
                80,
                TurnoDisciplina.NOTURNO,
                engSoftware
        ));

        Disciplina bancoDados = disciplinaRepository.save(new Disciplina(
                null,
                "Banco de Dados Relacional",
                "Modelagem relacional, SQL avançado, indexação e paginação em disco",
                60,
                TurnoDisciplina.VESPERTINO,
                ads
        ));

        // 3. Usuários iniciais (ADMIN e AUTOR)
        User admin = new User(
                null,
                "Administrador do Sistema",
                "admin@unifan.edu.br",
                passwordEncoder.encode("123456"),
                UserTipo.ADMIN
        );
        userRepository.save(admin);

        User autorThiago = new User(
                null,
                "Thiago de Lima Mariano",
                "autor@unifan.edu.br",
                passwordEncoder.encode("123456"),
                UserTipo.AUTOR
        );
        autorThiago.getCursos().add(engSoftware);
        autorThiago.getDisciplinas().add(progBackend);
        userRepository.save(autorThiago);

        User autorMariana = new User(
                null,
                "Mariana Oliveira Santos",
                "mariana@unifan.edu.br",
                passwordEncoder.encode("123456"),
                UserTipo.AUTOR
        );
        autorMariana.getCursos().add(ads);
        autorMariana.getDisciplinas().add(bancoDados);
        userRepository.save(autorMariana);

        // 4. Questões iniciais para Programação Backend
        Questao q1 = new Questao();
        q1.setTipo(TipoQuestao.MULTIPLA_ESCOLHA);
        q1.setNivelDificuldade(NivelDificuldade.FACIL);
        q1.setDescricao("Qual anotação do Spring Boot combina @Configuration, @EnableAutoConfiguration e @ComponentScan?");
        q1.setDisciplina(progBackend);
        q1.setAutor(autorThiago);
        q1.setQuantidadeOpcoes(4);
        q1.getOpcoes().addAll(List.of(
                "@RestController",
                "@SpringBootApplication",
                "@EnableWebSecurity",
                "@Entity"
        ));
        q1.setOpcaoCorreta("B");
        questaoRepository.save(q1);

        Questao q2 = new Questao();
        q2.setTipo(TipoQuestao.MULTIPLA_ESCOLHA);
        q2.setNivelDificuldade(NivelDificuldade.MEDIA);
        q2.setDescricao("No Spring Data JPA, qual interface é utilizada nos repositórios para realizar paginação em disco via SQL LIMIT/OFFSET?");
        q2.setDisciplina(progBackend);
        q2.setAutor(autorThiago);
        q2.setQuantidadeOpcoes(4);
        q2.getOpcoes().addAll(List.of(
                "Pageable",
                "ArrayList",
                "HashSet",
                "TransactionTemplate"
        ));
        q2.setOpcaoCorreta("A");
        questaoRepository.save(q2);

        Questao q3 = new Questao();
        q3.setTipo(TipoQuestao.ABERTA);
        q3.setNivelDificuldade(NivelDificuldade.DIFICIL);
        q3.setDescricao("Explique o funcionamento da autenticação stateless com JSON Web Token (JWT) em uma API RESTful e a importância de parametrizar segredos e credenciais via variáveis de ambiente.");
        q3.setDisciplina(progBackend);
        q3.setAutor(autorThiago);
        questaoRepository.save(q3);

        // 5. Templates previamente cadastrados para geração de PDF
        templateRepository.save(new Template(null, "Template Padrão Institucional UNIFAN", "template-padrao.html"));
        templateRepository.save(new Template(null, "Template Compacto Econômico", "template-compacto.html"));
        templateRepository.save(new Template(null, "Template Formal Acadêmico", "template-formal.html"));

        // 6. Avaliação inicial de demonstração já com questões associadas
        Avaliacao av2Demo = new Avaliacao();
        av2Demo.setCurso(engSoftware);
        av2Demo.setDisciplina(progBackend);
        av2Demo.setAutor(autorThiago);
        av2Demo.setSemestre("2026.2");
        av2Demo.setDocente("Prof. Thiago de Lima Mariano");
        av2Demo.setDataAvaliacao(LocalDate.of(2026, 12, 1));
        av2Demo.setDataElaboracao(LocalDateTime.now());
        av2Demo.setTipo(TipoAvaliacao.AV2);
        av2Demo.setValorAvaliacao(new BigDecimal("10.00"));
        av2Demo.setQuantidadeQuestoesMultiplaEscolha(2);
        av2Demo.setQuantidadeQuestoesAbertas(1);

        av2Demo.getQuestoesAssociadas().add(new AvaliacaoQuestao(av2Demo, q1, new BigDecimal("3.00"), 1));
        av2Demo.getQuestoesAssociadas().add(new AvaliacaoQuestao(av2Demo, q2, new BigDecimal("3.00"), 2));
        av2Demo.getQuestoesAssociadas().add(new AvaliacaoQuestao(av2Demo, q3, new BigDecimal("4.00"), 3));

        avaliacaoRepository.save(av2Demo);
    }
}
