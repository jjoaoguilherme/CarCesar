package br.school.cesar.carcesar.garagem.infraestrutura;

import jakarta.persistence.*;
import java.util.UUID;

@Entity
@Table(name="uso_de_veiculo")
class UsoDeVeiculo {
    @Id UUID oferta;
    UUID veiculo;
    int vagas;
    protected UsoDeVeiculo() {}
    UsoDeVeiculo(UUID oferta) { this.oferta = oferta; }
}
