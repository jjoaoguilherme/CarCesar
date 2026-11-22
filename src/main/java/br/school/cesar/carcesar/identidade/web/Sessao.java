package br.school.cesar.carcesar.identidade.web;

import br.school.cesar.carcesar.identidade.dominio.Estudante;
import jakarta.servlet.http.HttpServletRequest;
import java.io.Serializable;
import java.util.UUID;

public record Sessao(UUID id, long versao) implements Serializable {
    static Sessao ler(HttpServletRequest req) {
        var sessao = req.getSession(false);
        return sessao == null ? null : (Sessao) sessao.getAttribute("estudante");
    }
    static void iniciar(HttpServletRequest req, Estudante estudante) {
        sair(req);
        req.getSession(true).setAttribute("estudante", new Sessao(estudante.id(), estudante.versaoAcesso()));
    }
    static void sair(HttpServletRequest req) {
        var sessao = req.getSession(false);
        if (sessao != null) sessao.invalidate();
    }
}
