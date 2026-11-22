package br.school.cesar.carcesar.identidade.infraestrutura;

import jakarta.persistence.*;
import java.time.Instant;
import java.util.UUID;

@Entity @Table(name="auditoria_acesso")
class RegistroAdministrativo {
    @Id @GeneratedValue(strategy=GenerationType.IDENTITY) Long id;
    UUID autor;
    UUID alvo;
    Instant instante;
    boolean bloqueado;
    String motivo;
    protected RegistroAdministrativo() {}
    RegistroAdministrativo(UUID autor, UUID alvo, boolean bloqueado, String motivo) {
        this.autor = autor;
        this.alvo = alvo;
        this.bloqueado = bloqueado;
        this.motivo = motivo;
        this.instante = Instant.now();
    }
}
