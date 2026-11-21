package br.school.cesar.carcesar.financeiro.dominio;

import java.math.BigDecimal;
import java.time.YearMonth;
import java.util.List;

public record Relatorio(int year, int month, String vehicleLabel, String directionLabel, List<Periodo> buckets) {
    public Relatorio {
        if (year < 1900 || year > 2200 || month < 0 || month > 12) {
            throw new IllegalArgumentException("Período inválido.");
        }
        int periodosEsperados = month == 0 ? 12 : YearMonth.of(year, month).lengthOfMonth();
        if (vehicleLabel == null || vehicleLabel.length() > 100 || directionLabel == null
                || directionLabel.length() > 30 || buckets == null || buckets.size() != periodosEsperados
                || buckets.stream().anyMatch(java.util.Objects::isNull)) {
            throw new IllegalArgumentException("Filtros ou períodos inválidos.");
        }
        buckets = List.copyOf(buckets);
    }

    public record Periodo(String label, BigDecimal trips, BigDecimal passengers, BigDecimal occupancy,
                          BigDecimal charged, BigDecimal paid, BigDecimal pending, BigDecimal fuel,
                          BigDecimal net, BigDecimal distance, BigDecimal average) {
        public Periodo {
            if (label == null || !label.matches("[\\p{L}0-9]{1,3}")) {
                throw new IllegalArgumentException("Rótulo de período inválido.");
            }
        }
    }
}
