package br.school.cesar.carcesar.identidade.web;

import br.school.cesar.carcesar.identidade.aplicacao.Acesso;
import jakarta.servlet.http.*;
import org.springframework.stereotype.Component;
import org.springframework.web.servlet.HandlerInterceptor;
import org.springframework.web.servlet.config.annotation.*;
import java.io.IOException;
import java.time.Instant;
import java.util.*;

@Component
class ProtecaoApi implements HandlerInterceptor, WebMvcConfigurer {
    private static final Set<String> PUBLICOS = Set.of("/api/acesso/cadastro", "/api/acesso/login",
            "/api/acesso/recuperacao", "/api/acesso/redefinicao", "/api/acesso/logout");
    private static final Set<String> PENDENTES = Set.of("/api/acesso/sessao", "/api/acesso/confirmacao", "/api/acesso/reenvio");
    private final Map<String, Janela> janelas = new HashMap<>();
    private record Janela(long fim, int total) {}
    private final br.school.cesar.carcesar.caronas.aplicacao.Viagens viagens;
    private final Acesso acesso;
    private final OrigensPermitidas origens;
    private final int limite;
    ProtecaoApi(Acesso acesso,@org.springframework.beans.factory.annotation.Value("${carcesar.acesso.tentativas-por-janela:60}") int limite,br.school.cesar.carcesar.caronas.aplicacao.Viagens viagens, OrigensPermitidas origens) {
        this.origens = origens;
        this.viagens=viagens;
        this.acesso = acesso;
        this.limite = limite;
    }

    @Override public void addInterceptors(InterceptorRegistry registry) {
        registry.addInterceptor(this).addPathPatterns("/api/**");
    }

    @Override public boolean preHandle(HttpServletRequest req, HttpServletResponse res, Object handler) throws IOException {
        res.setHeader("Cache-Control", "no-store");
        String caminho = req.getRequestURI();
        if (!Set.of("GET","HEAD","OPTIONS").contains(req.getMethod())) {
            String origem = req.getScheme() + "://" + req.getHeader("Host");
            if (!origens.permite(req.getHeader("Origin"), origem, req.getServerName()))
                return negar(res, 403, "Origem inválida.");
            if (caminho.startsWith("/api/acesso/") && !caminho.endsWith("/logout") && !permitir(req.getRemoteAddr()))
                return negar(res, 429, "Muitas tentativas. Tente novamente em alguns minutos.");
        }
        if (PUBLICOS.contains(caminho)) return true;
        var sessao = Sessao.ler(req);
        var estudante = sessao == null ? Optional.<br.school.cesar.carcesar.identidade.dominio.Estudante>empty()
                : acesso.consultar(sessao.id(), sessao.versao());
        if (estudante.isEmpty()) {
            Sessao.sair(req);
            return negar(res, 401, "Entre para continuar.");
        }
        if (estudante.get().bloqueado() && !caminho.equals("/api/acesso/sessao"))
            return negar(res, 403, "O acesso desta conta está bloqueado.");
        if (caminho.startsWith("/api/admin/") && !estudante.get().administrador())
            return negar(res, 403, "Acesso exclusivo da administração.");
        if (!estudante.get().confirmado() && !PENDENTES.contains(caminho))
            return negar(res, 403, "Confirme seu e-mail para continuar.");
        UUID restrita=viagens.restrita(estudante.get().id());
        if(restrita!=null&&!caminho.equals("/api/acesso/sessao")&&!(req.getMethod().equals("GET")&&caminho.equals("/api/caronas"))
                &&!caminho.equals("/api/caronas/viagens")&&!caminho.equals("/api/caronas/comunicacao")
                &&!caminho.startsWith("/api/caronas/pagamentos")&&!caminho.startsWith("/api/caronas/conversas/")&&!caminho.startsWith("/api/caronas/"+restrita+"/viagem/"))
            return negar(res,409,"Conclua a participação na sua viagem atual.");
        req.setAttribute("estudante", estudante.get());
        return true;
    }

    private synchronized boolean permitir(String ip) {
        long agora = Instant.now().getEpochSecond();
        janelas.values().removeIf(janela -> janela.fim() <= agora);
        var janela = janelas.getOrDefault(ip, new Janela(agora + 300, 0));
        if (janela.total() >= limite) return false;
        janelas.put(ip, new Janela(janela.fim(), janela.total() + 1));
        return true;
    }
    private static boolean negar(HttpServletResponse res, int status, String mensagem) throws IOException {
        res.setStatus(status);
        res.setContentType("application/json;charset=UTF-8");
        res.getWriter().write("{\"message\":\"" + mensagem + "\"}");
        return false;
    }
}
