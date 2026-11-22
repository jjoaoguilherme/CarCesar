package br.school.cesar.carcesar.identidade.infraestrutura;

import br.school.cesar.carcesar.identidade.dominio.Guia;
import jakarta.persistence.*;
import java.util.UUID;

@Entity @Table(name="progresso_guia")
class RegistroDeGuia {
    @Id @GeneratedValue(strategy=GenerationType.IDENTITY) Long id;
    UUID estudante;
    @Enumerated(EnumType.STRING) Guia guia;
    int passo;
    @Enumerated(EnumType.STRING) Guia.Situacao situacao;
    protected RegistroDeGuia() {}
    RegistroDeGuia(UUID estudante, Guia guia) { this.estudante = estudante; this.guia = guia; }
}
