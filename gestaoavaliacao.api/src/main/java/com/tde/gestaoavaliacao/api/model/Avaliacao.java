package com.tde.gestaoavaliacao.api.model;

import jakarta.persistence.CascadeType;
import jakarta.persistence.Column;
import jakarta.persistence.Entity;
import jakarta.persistence.EnumType;
import jakarta.persistence.Enumerated;
import jakarta.persistence.FetchType;
import jakarta.persistence.GeneratedValue;
import jakarta.persistence.GenerationType;
import jakarta.persistence.Id;
import jakarta.persistence.JoinColumn;
import jakarta.persistence.ManyToOne;
import jakarta.persistence.OneToMany;
import jakarta.persistence.OrderBy;
import jakarta.persistence.Table;

import java.io.Serializable;
import java.math.BigDecimal;
import java.time.LocalDate;
import java.time.LocalDateTime;
import java.util.ArrayList;
import java.util.List;
import java.util.Objects;

@Entity
@Table(name = "avaliacoes")
public class Avaliacao implements Serializable {

    private static final long serialVersionUID = 1L;

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @ManyToOne(fetch = FetchType.LAZY, optional = false)
    @JoinColumn(name = "id_curso", nullable = false)
    private Curso curso;

    @ManyToOne(fetch = FetchType.LAZY, optional = false)
    @JoinColumn(name = "id_disciplina", nullable = false)
    private Disciplina disciplina;

    @ManyToOne(fetch = FetchType.LAZY, optional = false)
    @JoinColumn(name = "id_autor", nullable = false)
    private User autor;

    @Column(name = "semestre", length = 50, nullable = false)
    private String semestre;

    @Column(name = "docente", length = 255, nullable = false)
    private String docente;

    @Column(name = "data_avaliacao", nullable = false)
    private LocalDate dataAvaliacao;

    @Column(name = "data_elaboracao", nullable = false)
    private LocalDateTime dataElaboracao;

    @Enumerated(EnumType.STRING)
    @Column(name = "tipo", length = 60, nullable = false)
    private TipoAvaliacao tipo;

    @Column(name = "valor_avaliacao", precision = 10, scale = 2, nullable = false)
    private BigDecimal valorAvaliacao;

    @Column(name = "qtd_questoes_multipla_escolha", nullable = false)
    private Integer quantidadeQuestoesMultiplaEscolha;

    @Column(name = "qtd_questoes_abertas", nullable = false)
    private Integer quantidadeQuestoesAbertas;

    @OneToMany(mappedBy = "avaliacao", cascade = CascadeType.ALL, orphanRemoval = true)
    @OrderBy("ordem ASC, id ASC")
    private List<AvaliacaoQuestao> questoesAssociadas = new ArrayList<>();

    public Avaliacao() {
    }

    public Long getId() {
        return id;
    }

    public void setId(Long id) {
        this.id = id;
    }

    public Curso getCurso() {
        return curso;
    }

    public void setCurso(Curso curso) {
        this.curso = curso;
    }

    public Disciplina getDisciplina() {
        return disciplina;
    }

    public void setDisciplina(Disciplina disciplina) {
        this.disciplina = disciplina;
    }

    public User getAutor() {
        return autor;
    }

    public void setAutor(User autor) {
        this.autor = autor;
    }

    public String getSemestre() {
        return semestre;
    }

    public void setSemestre(String semestre) {
        this.semestre = semestre;
    }

    public String getDocente() {
        return docente;
    }

    public void setDocente(String docente) {
        this.docente = docente;
    }

    public LocalDate getDataAvaliacao() {
        return dataAvaliacao;
    }

    public void setDataAvaliacao(LocalDate dataAvaliacao) {
        this.dataAvaliacao = dataAvaliacao;
    }

    public LocalDateTime getDataElaboracao() {
        return dataElaboracao;
    }

    public void setDataElaboracao(LocalDateTime dataElaboracao) {
        this.dataElaboracao = dataElaboracao;
    }

    public TipoAvaliacao getTipo() {
        return tipo;
    }

    public void setTipo(TipoAvaliacao tipo) {
        this.tipo = tipo;
    }

    public BigDecimal getValorAvaliacao() {
        return valorAvaliacao;
    }

    public void setValorAvaliacao(BigDecimal valorAvaliacao) {
        this.valorAvaliacao = valorAvaliacao;
    }

    public Integer getQuantidadeQuestoesMultiplaEscolha() {
        return quantidadeQuestoesMultiplaEscolha;
    }

    public void setQuantidadeQuestoesMultiplaEscolha(Integer quantidadeQuestoesMultiplaEscolha) {
        this.quantidadeQuestoesMultiplaEscolha = quantidadeQuestoesMultiplaEscolha;
    }

    public Integer getQuantidadeQuestoesAbertas() {
        return quantidadeQuestoesAbertas;
    }

    public void setQuantidadeQuestoesAbertas(Integer quantidadeQuestoesAbertas) {
        this.quantidadeQuestoesAbertas = quantidadeQuestoesAbertas;
    }

    public List<AvaliacaoQuestao> getQuestoesAssociadas() {
        return questoesAssociadas;
    }

    public void setQuestoesAssociadas(List<AvaliacaoQuestao> questoesAssociadas) {
        this.questoesAssociadas = questoesAssociadas;
    }

    @Override
    public boolean equals(Object o) {
        if (this == o) return true;
        if (o == null || getClass() != o.getClass()) return false;
        Avaliacao avaliacao = (Avaliacao) o;
        return Objects.equals(id, avaliacao.id);
    }

    @Override
    public int hashCode() {
        return Objects.hashCode(id);
    }
}
