package br.school.cesar.carcesar.identidade.web;

import org.junit.jupiter.api.Test;
import static org.junit.jupiter.api.Assertions.*;

class OrigensPermitidasTest {
    @Test void aceitaSomenteServidorConfiguradoMesmoAtrasDeProxy() {
        var origens = new OrigensPermitidas("https://carcesar.example/");
        assertTrue(origens.permite("https://carcesar.example", "http://127.0.0.1:4174", "127.0.0.1"));
        assertFalse(origens.permite("https://outro.example", "https://outro.example", "outro.example"));
        assertFalse(origens.permite("https://carcesar.example.evil.test", "http://127.0.0.1:4174", "127.0.0.1"));
        assertFalse(origens.permite(null, "http://127.0.0.1:4174", "127.0.0.1"));
        assertFalse(origens.permite("null", "http://127.0.0.1:4174", "127.0.0.1"));
    }

    @Test void redeLocalExigeEnderecoEPortaConfigurados() {
        var origens = new OrigensPermitidas("http://192.168.1.10:4174");
        assertTrue(origens.permite("http://192.168.1.10:4174", "http://192.168.1.10:4174", "192.168.1.10"));
        assertFalse(origens.permite("http://192.168.1.10:8080", "http://192.168.1.10:8080", "192.168.1.10"));
        assertFalse(new OrigensPermitidas("").permite("http://192.168.1.10:4174", "http://192.168.1.10:4174", "192.168.1.10"));
    }

    @Test void preservaAcessoLocalERecusaOrigemDiferente() {
        var origens = new OrigensPermitidas("");
        assertTrue(origens.permite("http://localhost:4174", "http://localhost:4174", "localhost"));
        assertFalse(origens.permite("http://localhost:8080", "http://localhost:4174", "localhost"));
    }

    @Test void rejeitaUrlQueNaoSejaUmaOrigem() {
        for (String url : new String[]{"file:///tmp/test", "https://exemplo.com/app", "https://u:p@exemplo.com", "https://exemplo.com?q=1", "https://exemplo.com#frag"}) {
            assertThrows(IllegalArgumentException.class, () -> new OrigensPermitidas(url));
        }
    }
}
