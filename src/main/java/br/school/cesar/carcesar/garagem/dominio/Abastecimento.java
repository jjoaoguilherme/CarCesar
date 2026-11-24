package br.school.cesar.carcesar.garagem.dominio;

import java.math.*;
import java.time.LocalDate;
import java.util.UUID;

public class Abastecimento {
    private UUID id, veiculo;
    private LocalDate dataCompra;
    private BigDecimal litros;
    private long centavos, ordem;

    protected Abastecimento() {}
    public Abastecimento(UUID id, Dados dados, LocalDate hoje) {
        this.id = id;
        editar(dados, hoje);
    }
    public record Dados(UUID veiculo, LocalDate data, BigDecimal litros, BigDecimal total) {}
    public record Resumo(UUID id, UUID veiculo, LocalDate data, BigDecimal litros, long centavos, BigDecimal precoPorLitro) {}

    public void editar(Dados dados, LocalDate hoje) {
        if (dados.data() == null || dados.data().isAfter(hoje))
            throw new IllegalArgumentException("Informe uma data válida, não futura.");
        this.veiculo = dados.veiculo();
        dataCompra = dados.data();
        litros = positivo(dados.litros(), 10, 2, "Litros");
        centavos = positivo(dados.total(), 10, 2, "Valor total").movePointRight(2).longValueExact();
    }
    static BigDecimal positivo(BigDecimal valor, int inteiros, int decimais, String campo) {
        if (valor == null || valor.signum() <= 0 || valor.compareTo(BigDecimal.TEN.pow(inteiros)) >= 0 ||
                valor.stripTrailingZeros().scale() > decimais)
            throw new IllegalArgumentException(campo + " deve ser positivo e ter até " + decimais + " casa(s) decimal(is).");
        return valor;
    }
    public UUID veiculo() { return veiculo; }
    public Resumo resumo() {
        var preco = BigDecimal.valueOf(centavos, 2).divide(litros, 2, RoundingMode.HALF_UP);
        return new Resumo(id, veiculo, dataCompra, litros, centavos, preco);
    }
}
