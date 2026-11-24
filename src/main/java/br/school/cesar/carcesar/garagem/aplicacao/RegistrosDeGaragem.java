package br.school.cesar.carcesar.garagem.aplicacao;

import br.school.cesar.carcesar.garagem.dominio.*;
import java.util.*;

public interface RegistrosDeGaragem {
    List<Veiculo> veiculos(UUID dono);
    List<Abastecimento> abastecimentos(UUID dono);
    Optional<Veiculo> veiculo(UUID dono, UUID id);
    Optional<Abastecimento> abastecimento(UUID dono, UUID id);
    void adicionar(Veiculo veiculo);
    void adicionar(Abastecimento abastecimento);
    void excluir(Abastecimento abastecimento);
    int vagasEmUso(UUID veiculo);
    void vincular(UUID dono, UUID oferta, UUID veiculo, int vagas);
    void desvincular(UUID dono, UUID oferta);
    List<UUID> ofertasVinculadas(UUID dono);
}
