package br.school.cesar.carcesar.identidade.web;

import java.net.URI;
import java.util.Set;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.stereotype.Component;

@Component
class OrigensPermitidas {
    private final String compartilhada;

    OrigensPermitidas(@Value("${CARCESAR_URL:}") String url) {
        if (url.isBlank()) {
            compartilhada = "";
            return;
        }
        URI uri = URI.create(url);
        if (!Set.of("http", "https").contains(uri.getScheme()) || uri.getHost() == null
                || uri.getUserInfo() != null || uri.getQuery() != null || uri.getFragment() != null
                || !(uri.getPath().isEmpty() || uri.getPath().equals("/"))) {
            throw new IllegalArgumentException("CARCESAR_URL deve ser a origem HTTP(S), sem caminho ou credenciais.");
        }
        compartilhada = uri.getScheme() + "://" + uri.getRawAuthority();
    }

    boolean permite(String recebida, String origemRequisicao, String host) {
        if (recebida == null || recebida.equals("null")) return false;
        if (!compartilhada.isEmpty() && compartilhada.equals(recebida)) return true;
        return Set.of("127.0.0.1", "localhost").contains(host) && origemRequisicao.equals(recebida);
    }
}
