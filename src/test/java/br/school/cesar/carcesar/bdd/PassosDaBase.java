package br.school.cesar.carcesar.bdd;

import com.fasterxml.jackson.databind.*;
import com.fasterxml.jackson.databind.node.*;
import io.cucumber.java.pt.*;
import java.net.URI;
import java.net.http.*;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.web.server.LocalServerPort;
import static org.junit.jupiter.api.Assertions.*;

public class PassosDaBase {
    @LocalServerPort private int porta;
    @Autowired private CaixaDeTeste caixa;
    @Autowired private ObjectMapper json;
    private static final String RELATORIOS = "/api/finance/snapshots";
    private HttpClient cliente = HttpClient.newHttpClient();

    private AlunoHttp abrirConta() throws Exception {
        var aluno = new AlunoHttp(porta,json,caixa);
        aluno.cadastrar();
        aluno.confirmar();
        return aluno;
    }
    private HttpResponse<String> resposta;
    private ObjectNode relatorio;
    private String salvoEm;

    private String origem() { return "http://127.0.0.1:" + porta; }

    private HttpResponse<String> ler(String caminho) throws Exception {
        return cliente.send(HttpRequest.newBuilder(URI.create(origem() + caminho)).GET().build(),
                HttpResponse.BodyHandlers.ofString());
    }

    private void gravar(String origemDaPagina, String conteudo) throws Exception {
        HttpRequest request = HttpRequest.newBuilder(URI.create(origem() + RELATORIOS))
                .header("Content-Type", "application/json").header("Origin", origemDaPagina)
                .POST(HttpRequest.BodyPublishers.ofString(conteudo)).build();
        resposta = cliente.send(request, HttpResponse.BodyHandlers.ofString());
    }

    @Quando("abro a página inicial")
    public void abrir() throws Exception { resposta = ler("/"); }

    @Entao("encontro o formulário de acesso do CarCesar")
    public void conferirPagina() throws Exception {
        assertEquals(200, resposta.statusCode());
        assertTrue(resposta.body().contains("aria-label=\"Acesso ao CarCesar\""));
        assertTrue(resposta.body().contains("src=\"app.js\""));
        var script = ler("/app.js");
        assertEquals(200, script.statusCode());
        assertTrue(script.body().contains("Entrar na minha conta"));
    }

    @Dado("que ainda não salvei um relatório nesta base de teste")
    public void iniciarSemRelatorios() throws Exception {
        cliente = abrirConta().cliente;
        var vazio = ler(RELATORIOS);
        assertEquals(200, vazio.statusCode());
        assertTrue(json.readTree(vazio.body()).isNull());
    }

    @Quando("salvo um relatório anual com os valores exibidos na interface")
    public void salvar() throws Exception {
        relatorio = json.createObjectNode().put("year", 2026).put("month", 0)
                .put("vehicleLabel", "Todos os veículos").put("directionLabel", "Ida e volta");
        ArrayNode meses = relatorio.putArray("buckets");
        for (String mes : "Jan Fev Mar Abr Mai Jun Jul Ago Set Out Nov Dez".split(" ")) {
            meses.addObject().put("label", mes).put("trips", 1).put("passengers", 2)
                    .put("occupancy", 100).put("charged", 1000).put("paid", 500).put("pending", 500)
                    .putNull("fuel").putNull("net").put("distance", 12).put("average", 2);
        }
        gravar(origem(), relatorio.toString());
        assertEquals(201, resposta.statusCode(), resposta.body());
        salvoEm = json.readTree(resposta.body()).required("savedAt").asText();
        assertDoesNotThrow(() -> java.time.Instant.parse(salvoEm));
    }

    @Entao("posso reabrir o mesmo relatório com a data de gravação")
    public void reabrir() throws Exception {
        var leitura = ler(RELATORIOS);
        assertEquals(200, leitura.statusCode());
        var registro = json.readTree(leitura.body());
        assertEquals(salvoEm, registro.required("savedAt").asText());
        assertEquals(relatorio, registro.required("report"));
        var segundo = abrirConta();
        var outroRelatorio = segundo.ler(RELATORIOS);
        assertEquals(200,outroRelatorio.statusCode());
        assertTrue(json.readTree(outroRelatorio.body()).isNull());
        assertEquals(segundo.email,json.readTree(segundo.ler("/api/acesso/sessao").body()).required("email").asText());
        assertNotEquals(segundo.email,json.readTree(ler("/api/acesso/sessao").body()).required("email").asText());
    }

    @Quando("envio um relatório a partir de outra origem")
    public void gravarDeOutraOrigem() throws Exception { gravar("https://outra.example", "{}"); }

    @Quando("envio um relatório sem os períodos esperados")
    public void gravarIncompleto() throws Exception { cliente = abrirConta().cliente; gravar(origem(), "{}"); }

    @Entao("a gravação é recusada com status {int}")
    public void conferirRecusa(int status) { assertEquals(status, resposta.statusCode()); }
}
