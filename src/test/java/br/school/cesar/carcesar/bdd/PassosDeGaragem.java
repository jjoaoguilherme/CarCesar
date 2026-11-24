package br.school.cesar.carcesar.bdd;

import com.fasterxml.jackson.databind.*;
import br.school.cesar.carcesar.identidade.aplicacao.Acesso;
import io.cucumber.java.pt.*;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.web.server.LocalServerPort;
import java.net.URI;
import java.net.http.*;
import java.time.LocalDate;
import java.util.*;
import static org.junit.jupiter.api.Assertions.*;

public class PassosDeGaragem {
    @LocalServerPort int porta;
    @Autowired ObjectMapper json;
    @Autowired CaixaDeTeste caixa;
    @Autowired Acesso acesso;
    AlunoHttp motorista, outro, segundaSessao;
    String id, compra, anterior;
    final String primeiraOferta=UUID.randomUUID().toString(), segundaOferta=UUID.randomUUID().toString();
    final String veiculos="/veiculos", compras="/abastecimentos", usos="/vinculos/";
    Map<String,Object> carro(String placa,Object capacidade) {
        return Map.of("modelo","Fiat Argo","cor","Prata","placa",placa,"capacidade",capacidade,
                "consumo",10.5,"combustivel","Flex","dono",UUID.randomUUID().toString());
    }
    Map<String,Object> abastecer(String id,String data,Object litros,Object total) {
        return Map.of("veiculo",id,"data",data,"litros",litros,"total",total);
    }
    JsonNode chamada(AlunoHttp conta,String metodo,String caminho,Object dados,int status) throws Exception {
        return chamada(conta,metodo,caminho,dados,status,null);
    }
    JsonNode chamada(AlunoHttp conta,String metodo,String caminho,Object dados,int status,UUID operacao) throws Exception {
        var builder=HttpRequest.newBuilder(URI.create(conta.origem+"/api/garagem"+caminho))
                .header("Origin",conta.origem).header("Content-Type","application/json");
        if (operacao!=null) builder.header("Idempotency-Key",operacao.toString());
        var resposta=conta.cliente.send(builder.method(metodo,dados==null?HttpRequest.BodyPublishers.noBody():
                HttpRequest.BodyPublishers.ofString(json.writeValueAsString(dados))).build(),HttpResponse.BodyHandlers.ofString());
        assertEquals(status,resposta.statusCode(),metodo+" "+caminho+" "+resposta.body());
        return json.readTree(resposta.body());
    }
    JsonNode garagem(AlunoHttp conta) throws Exception {return chamada(conta,"GET","",null,200);}
    String novo(AlunoHttp conta) throws Exception {
        return chamada(conta,"POST",veiculos,carro("abc-1d23",4),201).get("id").asText();
    }
    @Dado("que dois motoristas acessaram suas próprias garagens")
    public void preparar() throws Exception {
        motorista=new AlunoHttp(porta,json,caixa);
        outro=new AlunoHttp(porta,json,caixa);
        chamada(motorista,"GET","",null,401);
        for (var aluno:List.of(motorista,outro)) {
            var conta=acesso.cadastrar(new Acesso.Cadastro(aluno.email,"Pessoa Motorista","M123","81999999999",AlunoHttp.SENHA));
            assertTrue(acesso.confirmar(conta.id(),conta.versaoAcesso(),caixa.codigo(aluno.email)).isPresent());
            assertEquals(200,aluno.enviar("login",Map.of("email",aluno.email,"senha",AlunoHttp.SENHA)).statusCode());
        }
        id=novo(motorista);
    }
    @Quando("cadastram a mesma placa e o primeiro tenta repeti-la na própria garagem")
    public void placas() throws Exception {
        assertNotEquals(id,novo(outro));
        chamada(motorista,"POST",veiculos,carro("ABC1D23",4),409);
    }
    @Entao("as placas ativas são únicas por proprietário e a edição respeita a capacidade")
    public void verificarVeiculos() throws Exception {
        assertEquals(1,garagem(motorista).get("veiculos").size());
        assertEquals("ABC1D23",garagem(motorista).at("/veiculos/0/placa").asText());
        chamada(outro,"PUT",veiculos+"/"+id,carro("ABC1234",3),404);
        chamada(outro,"DELETE",veiculos+"/"+id,null,404);
        for (Object valor:List.of(0,2.5,21)) chamada(motorista,"PUT",veiculos+"/"+id,carro("ABC1234",valor),400);
        chamada(motorista,"PUT",veiculos+"/"+id,carro("ABC!1234",2),400);
        chamada(motorista,"PUT",veiculos+"/"+id,carro("ABC1234",2),200);
    }
    @E("arquivar o veículo libera a placa e preserva o cadastro anterior")
    public void arquivar() throws Exception {
        chamada(motorista,"DELETE",veiculos+"/"+id,null,204);
        assertTrue(garagem(motorista).at("/veiculos/0/arquivado").asBoolean());
        chamada(motorista,"POST",veiculos,carro("ABC-1234",3),201);
        chamada(motorista,"PUT",veiculos+"/"+id,carro("ABC1234",3),409);
        assertEquals(2,garagem(motorista).get("veiculos").size());
    }
    @Quando("o primeiro registra e corrige dois abastecimentos no seu veículo")
    public void abastecimentos() throws Exception {
        chamada(outro,"POST",compras,abastecer(id,"2020-01-01",10,20),404);
        chamada(motorista,"POST",compras,abastecer(id,LocalDate.now().plusDays(2).toString(),10,20),400);
        chamada(motorista,"POST",compras,abastecer(id,"2020-01-01",0,20),400);
        chamada(motorista,"POST",compras,abastecer(id,"2020-01-01",10,0.001),400);
        anterior=chamada(motorista,"POST",compras,abastecer(id,"2020-01-01",5,25),201).get("id").asText();
        UUID operacao=UUID.randomUUID();
        var dados=abastecer(id,"2020-02-02",8,42);
        compra=chamada(motorista,"POST",compras,dados,201,operacao).get("id").asText();
        assertEquals(compra,chamada(motorista,"POST",compras,dados,201,operacao).get("id").asText());
        assertEquals(2,garagem(motorista).get("abastecimentos").size());
        chamada(motorista,"PUT",compras+"/"+compra,abastecer(id,"2020-02-02",8,42.49),200);
    }
    @Entao("o último abastecimento sugere o preço por litro e só o titular pode corrigir ou excluir")
    public void conferirCompra() throws Exception {
        var recente=garagem(motorista).at("/abastecimentos/0");
        assertEquals(compra,recente.get("id").asText());
        assertEquals(4249,recente.get("centavos").asInt());
        assertEquals(5.31,recente.get("precoPorLitro").asDouble());
        assertEquals(0,garagem(outro).get("abastecimentos").size());
        chamada(outro,"DELETE",compras+"/"+compra,null,404);
        String alheio=novo(outro);
        chamada(outro,"PUT",compras+"/"+compra,abastecer(alheio,"2020-01-01",1,5),404);
        chamada(motorista,"PUT",compras+"/"+compra,abastecer(alheio,"2020-01-01",1,5),404);
    }
    @E("o histórico do veículo arquivado continua disponível para correções")
    public void preservarCompras() throws Exception {
        chamada(motorista,"DELETE",veiculos+"/"+id,null,204);
        chamada(motorista,"POST",compras,abastecer(id,"2020-01-01",1,5),409);
        chamada(motorista,"PUT",compras+"/"+compra,abastecer(id,"2020-01-03",1,5),200);
        chamada(motorista,"DELETE",compras+"/"+compra,null,204);
        assertEquals(anterior,garagem(motorista).at("/abastecimentos/0/id").asText());
    }
    @Quando("duas ofertas utilizam o mesmo veículo com quantidades diferentes de vagas")
    public void vincular() throws Exception {
        chamada(motorista,"PUT",usos+primeiraOferta,Map.of("veiculo",id,"vagas",3),204);
        chamada(motorista,"PUT",usos+segundaOferta,Map.of("veiculo",id,"vagas",2),204);
        chamada(motorista,"PUT",usos+primeiraOferta,Map.of("veiculo",id,"vagas",5),409);
        chamada(outro,"PUT",usos+primeiraOferta,Map.of("veiculo",novo(outro),"vagas",1),404);
        chamada(outro,"DELETE",usos+primeiraOferta,null,204);
    }
    @Entao("outra sessão do titular só pode reduzir a capacidade até o maior número de vagas em uso")
    public void limite() throws Exception {
        segundaSessao=new AlunoHttp(porta,json,caixa);
        assertEquals(200,segundaSessao.enviar("login",Map.of("email",motorista.email,"senha",AlunoHttp.SENHA)).statusCode());
        assertEquals(2,garagem(segundaSessao).get("ofertasVinculadas").size());
        chamada(segundaSessao,"PUT",veiculos+"/"+id,carro("ABC1D23",2),409);
        chamada(segundaSessao,"PUT",veiculos+"/"+id,carro("ABC1D23",3),200);
    }
    @E("somente a liberação das duas ofertas permite arquivar o veículo")
    public void liberar() throws Exception {
        chamada(motorista,"DELETE",usos+primeiraOferta,null,204);
        chamada(segundaSessao,"DELETE",veiculos+"/"+id,null,409);
        chamada(segundaSessao,"PUT",veiculos+"/"+id,carro("ABC1D23",2),200);
        chamada(motorista,"DELETE",usos+segundaOferta,null,204);
        chamada(segundaSessao,"DELETE",veiculos+"/"+id,null,204);
    }
}
