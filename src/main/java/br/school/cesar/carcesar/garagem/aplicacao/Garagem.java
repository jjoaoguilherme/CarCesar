package br.school.cesar.carcesar.garagem.aplicacao;

import br.school.cesar.carcesar.garagem.dominio.*;
import br.school.cesar.carcesar.identidade.aplicacao.Contas;
import java.time.*;
import java.util.*;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

@Service
@Transactional
public class Garagem {
    private final RegistrosDeGaragem registros;
    private final Contas contas;
    public Garagem(RegistrosDeGaragem registros, Contas contas) {
        this.registros = registros;
        this.contas = contas;
    }
    public record Inventario(List<Veiculo.Resumo> veiculos, List<Abastecimento.Resumo> abastecimentos, List<UUID> ofertasVinculadas) {}
    // A mesma trava ordena gravações da garagem, vinculação de vagas e bloqueios administrativos.
    private void travarTitular(UUID dono) {
        var conta = contas.bloquear(dono).orElseThrow();
        if (conta.bloqueado() || !conta.confirmado()) throw new AcessoRestrito();
    }
    public static class AcessoRestrito extends RuntimeException {}
    @Transactional(readOnly=true, isolation=org.springframework.transaction.annotation.Isolation.REPEATABLE_READ)
    public Inventario consultar(UUID dono) {
        return new Inventario(registros.veiculos(dono).stream().map(Veiculo::resumo).toList(),
                registros.abastecimentos(dono).stream().map(Abastecimento::resumo).toList(), registros.ofertasVinculadas(dono));
    }
    private Veiculo veiculo(UUID dono, UUID id) {
        if (id == null) throw new IllegalArgumentException("Selecione o veículo.");
        return registros.veiculo(dono,id).orElseThrow();
    }
    public Veiculo.Resumo salvarVeiculo(UUID dono, UUID id, UUID operacao, Veiculo.Dados dados) {
        travarTitular(dono);
        if (id == null) {
            UUID chave = operacao == null ? UUID.randomUUID() : operacao;
            var existente = registros.veiculo(dono,chave);
            if (existente.isPresent()) return existente.get().resumo();
            var novo = new Veiculo(chave,dono,dados);
            registros.adicionar(novo);
            return novo.resumo();
        }
        var veiculo = veiculo(dono,id);
        veiculo.editar(dados,registros.vagasEmUso(id));
        return veiculo.resumo();
    }
    public void arquivar(UUID dono, UUID id) {
        travarTitular(dono);
        veiculo(dono,id).arquivar(registros.vagasEmUso(id));
    }
    public Abastecimento.Resumo salvarAbastecimento(UUID dono, UUID id, UUID operacao, Abastecimento.Dados dados) {
        travarTitular(dono);
        var veiculo = veiculo(dono,dados.veiculo());
        var hoje = LocalDate.now(ZoneId.of("America/Recife"));
        if (id == null) {
            UUID chave = operacao == null ? UUID.randomUUID() : operacao;
            var existente = registros.abastecimento(dono,chave);
            if (existente.isPresent()) return existente.get().resumo();
            veiculo.exigirAtivo();
            var novo = new Abastecimento(chave,dados,hoje);
            registros.adicionar(novo);
            return novo.resumo();
        }
        var anterior = registros.abastecimento(dono,id).orElseThrow();
        if (!anterior.veiculo().equals(dados.veiculo())) veiculo.exigirAtivo();
        anterior.editar(dados,hoje);
        return anterior.resumo();
    }
    public void excluirAbastecimento(UUID dono, UUID id) {
        travarTitular(dono);
        registros.excluir(registros.abastecimento(dono,id).orElseThrow());
    }
    public void vincular(UUID dono, UUID oferta, UUID veiculo, int vagas) {
        travarTitular(dono);
        veiculo(dono,veiculo).exigirVagas(vagas);
        registros.vincular(dono,oferta,veiculo,vagas);
    }
    public void desvincular(UUID dono, UUID oferta) {
        travarTitular(dono);
        registros.desvincular(dono,oferta);
    }
}
