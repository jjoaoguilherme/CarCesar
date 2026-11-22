package br.school.cesar.carcesar.identidade.aplicacao;

import br.school.cesar.carcesar.identidade.dominio.Estudante;
import java.util.Optional;
import java.util.UUID;

public interface Contas {
    void cadastrar(Estudante estudante);
    Optional<Estudante> procurar(UUID id);
    Optional<Estudante> bloquear(UUID id);
    Optional<Estudante> porEmail(String email);
    Optional<Estudante> porRecuperacao(String resumo);
}
