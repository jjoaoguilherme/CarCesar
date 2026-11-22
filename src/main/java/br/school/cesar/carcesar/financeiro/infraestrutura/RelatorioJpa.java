package br.school.cesar.carcesar.financeiro.infraestrutura;

import jakarta.persistence.*;
import java.time.Instant;

@Entity
@Table(name = "finance_snapshots")
class RelatorioJpa {
    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @Column(name = "saved_at", nullable = false)
    private Instant salvoEm;

    @Column(name = "estudante_id")
    private java.util.UUID dono;

    @Lob
    @Column(name = "report", nullable = false)
    private String conteudo;

    protected RelatorioJpa() {}

    RelatorioJpa(java.util.UUID dono, Instant salvoEm, String conteudo) {
        this.dono = dono;
        this.salvoEm = salvoEm;
        this.conteudo = conteudo;
    }

    Instant salvoEm() { return salvoEm; }
    String conteudo() { return conteudo; }
}
