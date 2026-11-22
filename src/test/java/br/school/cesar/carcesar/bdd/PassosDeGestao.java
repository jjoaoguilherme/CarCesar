package br.school.cesar.carcesar.bdd;

import br.school.cesar.carcesar.identidade.aplicacao.Acesso;
import com.fasterxml.jackson.databind.*;
import io.cucumber.java.pt.*;
import java.net.URI;
import java.net.http.*;
import java.time.Instant;
import java.util.Map;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.web.server.LocalServerPort;
import org.springframework.jdbc.core.JdbcTemplate;
import static org.junit.jupiter.api.Assertions.*;

public class PassosDeGestao {
    @LocalServerPort int porta;
    @Autowired ObjectMapper json;
    @Autowired CaixaDeTeste caixa;
    @Autowired Acesso acesso;
    @Autowired JdbcTemplate banco;
    private AlunoHttp primeiro, segundo;
    private String idSegundo;
    private static final String SESSAO="/api/acesso/sessao", GUIAS="/api/perfil/guias", ADMIN="/api/admin/contas";

    private AlunoHttp novaConta(boolean confirmar) throws Exception {
        var aluno = new AlunoHttp(porta,json,caixa);
        aluno.cadastrar();
        if (confirmar) aluno.confirmar();
        return aluno;
    }
    private JsonNode ler(AlunoHttp aluno,String url) throws Exception {
        var r = aluno.ler(url);
        assertEquals(200,r.statusCode(),r.body());
        return json.readTree(r.body());
    }
    private HttpResponse<String> escrever(AlunoHttp aluno,String url,Object dados) throws Exception {
        return aluno.cliente.send(HttpRequest.newBuilder(URI.create(aluno.origem+url))
                .header("Origin",aluno.origem).header("Content-Type","application/json")
                .PUT(HttpRequest.BodyPublishers.ofString(json.writeValueAsString(dados))).build(),HttpResponse.BodyHandlers.ofString());
    }
    private HttpResponse<String> alterar(AlunoHttp autor,boolean bloquear,String motivo) throws Exception {
        return escrever(autor,ADMIN+"/"+idSegundo+"/situacao", Map.of("bloqueado",bloquear,"motivo",motivo));
    }
    private JsonNode historico() throws Exception { return ler(primeiro,ADMIN+"/"+idSegundo+"/historico"); }

    @Dado("que dois estudantes confirmados entraram em sessões independentes")
    public void contas() throws Exception {
        primeiro=novaConta(true);
        segundo=novaConta(true);
        idSegundo=ler(segundo,SESSAO).get("id").asText();
    }
    @Quando("um estudante altera o perfil e avança nos guias")
    public void editar() throws Exception {
        assertEquals(403,primeiro.ler(ADMIN).statusCode());
        assertEquals(403,alterar(primeiro,true,"Tentativa sem permissão").statusCode());
        var dados=Map.of("nome","Nome Alterado","matricula","M456","telefone","(81) 98888-8888",
                "email",segundo.email,"id",idSegundo,"administrador",true);
        assertEquals(200,escrever(primeiro,"/api/perfil",dados).statusCode());
        assertEquals(400,escrever(primeiro,"/api/perfil",Map.of("nome","Uma","matricula","X","telefone","123")).statusCode());
        assertEquals(200,escrever(primeiro,GUIAS+"/PASSAGEIRO",Map.of("passo",2,"situacao","EM_ANDAMENTO")).statusCode());
        assertEquals(400,escrever(primeiro,GUIAS+"/MOTORISTA",Map.of("passo",5,"situacao","CONCLUIDO")).statusCode());
        for (String estado : new String[]{"DISPENSADO","CONCLUIDO","EM_ANDAMENTO"})
            assertEquals(200,escrever(primeiro,GUIAS+"/TOUR_MOTORISTA",Map.of("passo",0,"situacao",estado)).statusCode());
    }
    @Entao("outra sessão da mesma conta recupera seus dados e o passo salvo")
    public void retomar() throws Exception {
        var outra=new AlunoHttp(porta,json,caixa);
        assertEquals(200,outra.enviar("login",Map.of("email",primeiro.email,"senha",AlunoHttp.SENHA)).statusCode());
        var perfil=ler(outra,SESSAO);
        assertEquals("Nome Alterado",perfil.get("nome").asText());
        assertEquals("M456",perfil.get("matricula").asText());
        assertEquals("81988888888",perfil.get("telefone").asText());
        assertEquals(primeiro.email,perfil.get("email").asText());
        assertFalse(perfil.get("administrador").asBoolean());
        var guias=ler(outra,GUIAS);
        assertEquals(2,guias.at("/PASSAGEIRO/passo").asInt());
        assertEquals("CONCLUIDO",guias.at("/TOUR_MOTORISTA/situacao").asText());
        assertFalse(guias.has("MOTORISTA"));
    }
    @Entao("a outra conta conserva os próprios dados e guias")
    public void isolamento() throws Exception {
        assertEquals("Pessoa Teste",ler(segundo,SESSAO).get("nome").asText());
        assertTrue(ler(segundo,GUIAS).isEmpty());
    }
    @Dado("o primeiro estudante foi designado administrador pela equipe")
    public void promover() { acesso.promoverAdministrador(primeiro.email); }

    @Quando("a administração bloqueia a segunda conta por um motivo")
    public void bloquear() throws Exception {
        var lista=ler(primeiro,ADMIN);
        assertTrue(lista.findValuesAsText("email").contains(segundo.email));
        assertTrue(lista.get(0).get("perfilCompleto").asBoolean());
        assertEquals(200,primeiro.ler(ADMIN+"/"+idSegundo+"/guias").statusCode());
        assertEquals(403,segundo.ler(ADMIN+"/"+idSegundo+"/guias").statusCode());
        assertEquals(400,alterar(primeiro,true," ").statusCode());
        assertEquals(204,alterar(primeiro,true,"Solicitação da equipe").statusCode());
        assertEquals(204,alterar(primeiro,true,"Repetição").statusCode());
    }
    @Entao("a sessão já aberta perde o acesso normal e pode sair")
    public void barrar() throws Exception {
        assertTrue(ler(segundo,SESSAO).get("bloqueado").asBoolean());
        assertEquals(403,segundo.ler(GUIAS).statusCode());
        assertEquals(403,segundo.ler("/api/finance/snapshots").statusCode());
        assertEquals(403,escrever(segundo,"/api/perfil",Map.of()).statusCode());
        assertEquals(204,segundo.enviar("logout",Map.of()).statusCode());
        assertEquals(200,segundo.enviar("login",Map.of("email",segundo.email,"senha",AlunoHttp.SENHA)).statusCode());
        assertEquals(403,segundo.ler(GUIAS).statusCode());
    }
    @Quando("a administração reativa a segunda conta")
    public void reativar() throws Exception { assertEquals(204,alterar(primeiro,false,"Revisão concluída").statusCode()); }
    @Entao("o acesso retorna e o histórico identifica autor, datas e motivos sem duplicação")
    public void verificarHistorico() throws Exception {
        assertFalse(ler(segundo,SESSAO).get("bloqueado").asBoolean());
        assertEquals(200,segundo.ler(GUIAS).statusCode());
        assertEquals(403,segundo.ler(ADMIN+"/"+idSegundo+"/historico").statusCode());
        var eventos=historico();
        assertEquals(2,eventos.size());
        assertEquals("Solicitação da equipe",eventos.get(1).get("motivo").asText());
        assertEquals("Revisão concluída",eventos.get(0).get("motivo").asText());
        for (var evento:eventos) {
            assertEquals(primeiro.email,evento.get("autor").asText());
            assertDoesNotThrow(()->Instant.parse(evento.get("instante").asText()));
        }
    }
    @Dado("que há um administrador confirmado e um estudante com e-mail pendente")
    public void pendente() throws Exception {
        primeiro=novaConta(true); promover(); segundo=novaConta(false);
        idSegundo=ler(segundo,SESSAO).get("id").asText();
    }
    @Quando("a administração bloqueia e reativa o estudante pendente")
    public void ciclo() throws Exception { bloquear(); reativar(); }
    @Entao("ele ainda precisa confirmar o e-mail")
    public void verificarPendente() throws Exception {
        assertFalse(ler(segundo,SESSAO).get("confirmado").asBoolean());
        assertEquals(403,segundo.ler(GUIAS).statusCode());
        assertThrows(IllegalStateException.class,()->acesso.promoverAdministrador(segundo.email));
    }
    @Quando("a gravação da auditoria falha durante um bloqueio")
    public void falha() throws Exception {
        banco.execute("alter table auditoria_acesso add constraint falha_de_teste check (motivo <> 'Falha de teste')");
        try { assertEquals(500,alterar(primeiro,true,"Falha de teste").statusCode()); }
        finally { banco.execute("alter table auditoria_acesso drop constraint falha_de_teste"); }
    }
    @Entao("a conta continua ativa e o histórico não registra o bloqueio")
    public void rollback() throws Exception {
        assertFalse(ler(segundo,SESSAO).get("bloqueado").asBoolean());
        assertTrue(historico().isEmpty());
    }
}
