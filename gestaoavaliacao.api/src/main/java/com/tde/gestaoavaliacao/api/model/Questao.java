package com.tde.gestaoavaliacao.api.model;

import jakarta.persistence.Column;
import jakarta.persistence.Entity;
import jakarta.persistence.GeneratedValue;
import jakarta.persistence.GenerationType;
import jakarta.persistence.Id;
import jakarta.persistence.ManyToMany;
import jakarta.persistence.Table;

import java.io.Serializable;
import java.util.HashSet;
import java.util.Objects;
import java.util.Set;

@Entity
@Table(name = "questoes")
public class Questao implements Serializable {

    private static final long serialVersionUID = 1L;

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @Column(name = "tipo", length = 50, nullable = false)
    private String tipo;

    @Column(name = "nivel", length = 50, nullable = false)
    private String nivel;

    @Column(name = "descricao", columnDefinition = "TEXT")
    private String descricao;

    @Column(name = "quantidade_opcoes", nullable = false)
    private Integer quantidadeOpcoes;

    @ManyToMany(mappedBy = "questoes")
    private Set<Avaliacao> avaliacoes = new HashSet<>();

    public Questao() {
    }

    public Questao(Long id, String tipo, String nivel, String descricao, Integer quantidadeOpcoes) {
        this.id = id;
        this.tipo = tipo;
        this.nivel = nivel;
        this.descricao = descricao;
        this.quantidadeOpcoes = quantidadeOpcoes;
    }

    public Long getId() {
        return id;
    }

    public void setId(Long id) {
        this.id = id;
    }

    public String getTipo() {
        return tipo;
    }

    public void setTipo(String tipo) {
        this.tipo = tipo;
    }

    public String getNivel() {
        return nivel;
    }

    public void setNivel(String nivel) {
        this.nivel = nivel;
    }

    public String getDescricao() {
        return descricao;
    }

    public void setDescricao(String descricao) {
        this.descricao = descricao;
    }

    public Integer getQuantidadeOpcoes() {
        return quantidadeOpcoes;
    }

    public void setQuantidadeOpcoes(Integer quantidadeOpcoes) {
        this.quantidadeOpcoes = quantidadeOpcoes;
    }

    public Set<Avaliacao> getAvaliacoes() {
        return avaliacoes;
    }

    public void setAvaliacoes(Set<Avaliacao> avaliacoes) {
        this.avaliacoes = avaliacoes;
    }

    @Override
    public boolean equals(Object o) {
        if (this == o) return true;
        if (o == null || getClass() != o.getClass()) return false;
        Questao questao = (Questao) o;
        return Objects.equals(id, questao.id);
    }

    @Override
    public int hashCode() {
        return Objects.hashCode(id);
    }

    @Override
    public String toString() {
        return "Questao{" +
                "id=" + id +
                ", tipo='" + tipo + '\'' +
                ", nivel='" + nivel + '\'' +
                ", quantidadeOpcoes=" + quantidadeOpcoes +
                '}';
    }
}
