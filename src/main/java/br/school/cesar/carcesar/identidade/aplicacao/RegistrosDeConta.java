package br.school.cesar.carcesar.identidade.aplicacao;

import br.school.cesar.carcesar.identidade.dominio.Guia;
import java.time.Instant;
import java.util.*;

public interface RegistrosDeConta {
    record Resumo(UUID id, String nome, String email, Boolean confirmado, Boolean bloqueado, Boolean administrador, Boolean perfilCompleto) {}
    record Acao(String autor, Instant instante, Boolean bloqueado, String motivo) {}
    List<Resumo> contas();
    Map<Guia, Guia.Progresso> guias(UUID estudante);
    void guardar(UUID estudante, Guia guia, Guia.Progresso progresso);
    List<Acao> historico(UUID alvo);
    void auditar(UUID autor, UUID alvo, boolean bloqueado, String motivo);
}
