package br.school.cesar.carcesar.garagem.dominio;

import java.math.BigDecimal;
import java.util.Locale;
import java.util.Set;
import java.util.UUID;

public class Veiculo {
    private UUID id, dono;
    private String modelo, cor, placa, combustivel;
    private int capacidade;
    private BigDecimal consumo;
    private boolean arquivado;

    protected Veiculo() {}
    public Veiculo(UUID id, UUID dono, Dados dados) {
        this.id = id;
        this.dono = dono;
        editar(dados, 0);
    }
    public record Dados(String modelo, String cor, String placa, BigDecimal capacidade, String combustivel, BigDecimal consumo) {}
    public record Resumo(UUID id, String modelo, String cor, String placa, int capacidade, String combustivel,
                         BigDecimal consumo, boolean arquivado) {}

    public void editar(Dados dados, int vagasEmUso) {
        exigirAtivo();
        int lugares = vagasInteiras(dados.capacidade());
        if (lugares < vagasEmUso)
            throw new EmUso("A capacidade não pode invalidar vagas de caronas ativas.");
        String identificacao = texto(dados.placa(),8).toUpperCase(Locale.ROOT);
        if (!identificacao.matches("[A-Z]{3}-?[0-9][A-Z0-9][0-9]{2}"))
            throw new IllegalArgumentException("Informe uma placa brasileira válida.");
        if (dados.combustivel() == null || !Set.of("Gasolina","Etanol","Flex","Diesel").contains(dados.combustivel()))
            throw new IllegalArgumentException("Selecione o combustível.");
        modelo = texto(dados.modelo(),80);
        cor = texto(dados.cor(),40);
        placa = identificacao.replace("-","");
        combustivel = dados.combustivel();
        capacidade = lugares;
        consumo = Abastecimento.positivo(dados.consumo(), 9, 1, "Consumo");
    }
    private static String texto(String valor, int limite) {
        if (valor == null || valor.isBlank() || valor.strip().length() > limite)
            throw new IllegalArgumentException("Confira modelo, cor e placa do veículo.");
        return valor.strip();
    }
    public static int vagasInteiras(BigDecimal vagas) {
        if (vagas == null || vagas.compareTo(BigDecimal.ONE) < 0 || vagas.compareTo(BigDecimal.valueOf(20)) > 0 ||
                vagas.stripTrailingZeros().scale() > 0)
            throw new IllegalArgumentException("Informe de 1 a 20 vagas inteiras de passageiros.");
        return vagas.intValueExact();
    }
    public void exigirVagas(int vagas) {
        exigirAtivo();
        if (vagas < 1 || vagas > capacidade) throw new EmUso("As vagas excedem a capacidade disponível.");
    }
    public void exigirAtivo() {
        if (arquivado) throw new EmUso("Este veículo está arquivado.");
    }
    public void arquivar(int vagasEmUso) {
        if (vagasEmUso > 0) throw new EmUso("Veículo vinculado a uma carona ativa.");
        arquivado = true;
    }
    public static class EmUso extends RuntimeException {
        public EmUso(String mensagem) { super(mensagem); }
    }
    public UUID id() { return id; }
    public Resumo resumo() { return new Resumo(id,modelo,cor,placa,capacidade,combustivel,consumo,arquivado); }
}
