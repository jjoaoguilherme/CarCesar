package br.school.cesar.carcesar.identidade.aplicacao;

import java.util.UUID;

public interface AlterarSituacao {
    boolean executar(UUID autor, UUID alvo, boolean bloquear, String motivo);
}
