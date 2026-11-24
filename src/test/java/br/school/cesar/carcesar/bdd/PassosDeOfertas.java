package br.school.cesar.carcesar.bdd;

import io.cucumber.java.pt.*;
import com.fasterxml.jackson.databind.*;
import java.net.URI;
import java.net.http.*;
import java.util.*;
import br.school.cesar.carcesar.identidade.aplicacao.Acesso;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.web.server.LocalServerPort;
import org.springframework.jdbc.core.JdbcTemplate;
import static org.junit.jupiter.api.Assertions.*;

public class PassosDeOfertas {
    @LocalServerPort int porta;
    @Autowired Acesso acesso;
    @Autowired ObjectMapper json;
    @Autowired CaixaDeTeste caixa;
    @Autowired JdbcTemplate banco;
    AlunoHttp dono,a,b;
    UUID ida=UUID.randomUUID(), volta=UUID.randomUUID(), primeiro=UUID.randomUUID(), segundo=UUID.randomUUID();
    String veiculo;
    AlunoHttp entrar() throws Exception {
        var aluno=new AlunoHttp(porta,json,caixa);
        var e=acesso.cadastrar(new Acesso.Cadastro(aluno.email,"Pessoa Teste","M123","81999990000",AlunoHttp.SENHA));
        acesso.confirmar(e.id(),e.versaoAcesso(),caixa.codigo(aluno.email));
        assertEquals(200,aluno.enviar("login",Map.of("email",aluno.email,"senha",AlunoHttp.SENHA)).statusCode());
        return aluno;
    }
    JsonNode http(AlunoHttp aluno,String metodo,String url,Object body,UUID chave,int esperado) throws Exception {
        var builder=HttpRequest.newBuilder(URI.create(aluno.origem+"/api/"+url)).header("Origin",aluno.origem)
                .header("Content-Type","application/json");
        if(chave!=null)builder.header("Idempotency-Key",chave.toString());
        var resp=aluno.cliente.send(builder.method(metodo,body==null?HttpRequest.BodyPublishers.noBody():
                HttpRequest.BodyPublishers.ofString(json.writeValueAsString(body))).build(),HttpResponse.BodyHandlers.ofString());
        assertEquals(esperado,resp.statusCode(),url+" "+resp.body());
        return json.readTree(resp.body());
    }
    Map<String,Object> dados(boolean volta) {
        return Map.of("vehicle",veiculo,"direction",volta?"from-campus":"to-campus","origin",volta?"Portaria":"Rua A",
                "campus","Brum","destination",volta?"Rua B":"Brum","date","2099-01-04","time",volta?"18:00":"08:00",
                "seats",1,"price",volta?7:5.5,"paymentMode","external");
    }
    JsonNode painel(AlunoHttp aluno) throws Exception{return http(aluno,"GET","caronas",null,null,200);}
    void pedir(AlunoHttp aluno,UUID chave,int status) throws Exception {
        http(aluno,"POST","caronas/"+ida+"/pedidos",Map.of("parada","Parada pessoal"),chave,status);
    }
    void situacao(UUID id,String estado,int status) throws Exception {
        http(dono,"PUT","caronas/"+id+"/situacao/"+estado,null,null,status);
    }
    @Dado("que um motorista publicou uma ida e uma volta com uma vaga cada")
    public void publicar() throws Exception {
        dono=entrar(); a=entrar(); b=entrar();
        veiculo=http(dono,"POST","garagem/veiculos",Map.of("modelo","Argo","cor","Prata","placa","ABC1234",
                "capacidade",3,"consumo",10,"combustivel","Flex"),null,201).get("id").asText();
        http(a,"POST","caronas",dados(false),UUID.randomUUID(),404);
        for(boolean retorno:List.of(false,true))http(dono,"POST","caronas",dados(retorno),retorno?volta:ida,201);
        http(dono,"POST","caronas",dados(false),ida,201);
        var visiveis=painel(a).get("ofertas");
        assertEquals(2,visiveis.size());
        assertTrue(visiveis.get(0).get("veiculo").isNull());
        assertEquals(550,visiveis.get(0).get("centavos").asInt());
        assertEquals(700,visiveis.get(1).get("centavos").asInt());
    }
    @Quando("dois passageiros pedem a mesma vaga de ida")
    public void solicitar() throws Exception {
        pedir(dono,UUID.randomUUID(),409);
        pedir(a,primeiro,201); pedir(a,primeiro,201); pedir(a,UUID.randomUUID(),409); pedir(b,segundo,201);
    }
    @Entao("ambos ficam pendentes e cada passageiro só consulta seu próprio pedido")
    public void pendentes() throws Exception {
        assertEquals(2,painel(dono).get("pedidos").size());
        for(var aluno:List.of(a,b)){
            var ps=painel(aluno).get("pedidos"); assertEquals(1,ps.size());assertEquals("Pendente",ps.get(0).get("status").asText());
        }
        http(b,"PUT","caronas/"+ida+"/pedidos/"+primeiro+"/desistir",null,null,404);
    }
    @E("desistir, fechar e reabrir preservam o histórico e a oferta de volta")
    public void desistir() throws Exception {
        http(a,"PUT","caronas/"+ida+"/pedidos/"+primeiro+"/desistir",null,null,204);
        situacao(ida,"Fechada",204);situacao(ida,"Aberta",204);
        assertEquals("Cancelada",painel(a).at("/pedidos/0/status").asText());
        assertEquals("Encerrada",painel(b).at("/pedidos/0/status").asText());
        assertEquals("Aberta",painel(b).at("/ofertas/1/situacao").asText());
    }
    @E("o horário vencido encerra pendências e o cancelamento libera o veículo")
    public void vencer() throws Exception {
        pedir(a,UUID.randomUUID(),201);
        banco.update("update oferta set partida=timestamp '2020-01-01 08:00:00' where id=?",ida);
        assertEquals("Encerrada",painel(a).at("/pedidos/1/status").asText());
        situacao(ida,"Aberta",409); pedir(b,UUID.randomUUID(),409);
        situacao(ida,"Cancelada",204);
        http(dono,"DELETE","garagem/veiculos/"+veiculo,null,null,409);
        situacao(volta,"Cancelada",204);
        http(dono,"DELETE","garagem/veiculos/"+veiculo,null,null,204);
    }
}
