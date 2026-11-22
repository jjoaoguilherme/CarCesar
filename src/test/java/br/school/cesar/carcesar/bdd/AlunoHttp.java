package br.school.cesar.carcesar.bdd;

import com.fasterxml.jackson.databind.*;
import java.net.*;
import java.net.http.*;
import java.util.*;
import static org.junit.jupiter.api.Assertions.*;

class AlunoHttp {
    final String email = UUID.randomUUID() + "@cesar.school";
    static final String SENHA = "senha-apenas-de-teste";
    final HttpClient cliente = HttpClient.newBuilder().cookieHandler(new CookieManager(null, CookiePolicy.ACCEPT_ALL)).build();
    final String origem;
    final ObjectMapper json;
    final CaixaDeTeste caixa;
    AlunoHttp(int porta, ObjectMapper json, CaixaDeTeste caixa) {
        this.origem = "http://127.0.0.1:" + porta;
        this.json = json;
        this.caixa = caixa;
    }
    HttpResponse<String> enviar(String acao, Object dados) throws Exception {
        return cliente.send(HttpRequest.newBuilder(URI.create(origem+"/api/acesso/"+acao))
                .header("Content-Type","application/json").header("Origin",origem)
                .POST(HttpRequest.BodyPublishers.ofString(json.writeValueAsString(dados))).build(), HttpResponse.BodyHandlers.ofString());
    }
    HttpResponse<String> ler(String caminho) throws Exception {
        return cliente.send(HttpRequest.newBuilder(URI.create(origem+caminho)).GET().build(),HttpResponse.BodyHandlers.ofString());
    }
    Map<String,String> cadastro(String endereco) {
        return Map.of("email",endereco,"senha",SENHA,"nome","Pessoa Teste","matricula","A123","telefone","81999999999");
    }
    void cadastrar() throws Exception {
        var resposta = enviar("cadastro",cadastro(" "+email.toUpperCase(Locale.ROOT)+" "));
        assertEquals(201,resposta.statusCode(),resposta.body());
        var perfil = json.readTree(resposta.body());
        assertEquals(email,perfil.get("email").asText());
        assertFalse(perfil.get("confirmado").asBoolean());
        assertFalse(perfil.has("senha"));
    }
    void confirmar() throws Exception {
        var resposta = enviar("confirmacao",Map.of("codigo",caixa.codigo(email)));
        assertEquals(200,resposta.statusCode(),resposta.body());
    }
}
