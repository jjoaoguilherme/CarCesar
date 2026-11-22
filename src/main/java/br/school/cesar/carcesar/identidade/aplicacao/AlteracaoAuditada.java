package br.school.cesar.carcesar.identidade.aplicacao;

import java.util.UUID;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

@Service
public class AlteracaoAuditada implements AlterarSituacao {
    private final AlterarSituacao operacao;
    private final RegistrosDeConta registros;
    public AlteracaoAuditada(Contas contas, RegistrosDeConta registros) {
        this.operacao = new AlteracaoDeAcesso(contas);
        this.registros = registros;
    }
    @Transactional
    public boolean executar(UUID autor, UUID alvo, boolean bloquear, String motivo) {
        boolean mudou = operacao.executar(autor, alvo, bloquear, motivo);
        if (mudou) registros.auditar(autor, alvo, bloquear, motivo.strip());
        return mudou;
    }
}
