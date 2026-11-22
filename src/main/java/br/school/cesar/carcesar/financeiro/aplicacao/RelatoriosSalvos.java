package br.school.cesar.carcesar.financeiro.aplicacao;

import br.school.cesar.carcesar.financeiro.dominio.Relatorio;
import java.time.Instant;
import java.util.Optional;
import java.util.UUID;

public interface RelatoriosSalvos {
    record Registro(Instant savedAt, Relatorio report) {}

    void salvar(UUID dono, Registro registro);
    Optional<Registro> ultimo(UUID dono);
}
