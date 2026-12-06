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
    String veiculo, enderecoId;
    AlunoHttp entrar() throws Exception {
        var aluno=new AlunoHttp(porta,json,caixa);
        var e=acesso.cadastrar(new Acesso.Cadastro(aluno.email,"Pessoa Teste","M123","81999990000",AlunoHttp.SENHA));
        acesso.confirmar(e.id(),e.versaoAcesso(),caixa.codigo(aluno.email));
        assertEquals(200,aluno.enviar("login",Map.of("email",aluno.email,"senha",AlunoHttp.SENHA)).statusCode());
        return aluno;
    }
    JsonNode http(AlunoHttp aluno,String metodo,String url,Object body,UUID chave,int esperado) throws Exception {
        var resp=resposta(aluno,metodo,url,body,chave);
        assertEquals(esperado,resp.statusCode(),url+" "+resp.body());
        return json.readTree(resp.body());
    }
    HttpResponse<String> resposta(AlunoHttp aluno,String metodo,String url,Object body,UUID chave) throws Exception {
        var builder=HttpRequest.newBuilder(URI.create(aluno.origem+"/api/"+url)).header("Origin",aluno.origem)
                .header("Content-Type","application/json");
        if(chave!=null)builder.header("Idempotency-Key",chave.toString());
        return aluno.cliente.send(builder.method(metodo,body==null?HttpRequest.BodyPublishers.noBody():
                HttpRequest.BodyPublishers.ofString(json.writeValueAsString(body))).build(),HttpResponse.BodyHandlers.ofString());
    }
    Map<String,Object> dados(boolean volta) {
        var entrada=new HashMap<String,Object>(Map.of("vehicle",veiculo,"direction",volta?"from-campus":"to-campus","origin",volta?"Portaria":"Rua A",
                "campus","Brum","destination",volta?"Rua B":"Brum","date","2099-01-04","time",volta?"18:00":"08:00",
                "seats",1,"price",volta?7:5.5,"paymentMode","external"));
        entrada.put("enderecoId",enderecoId);
        return entrada;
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
        var endereco=Map.of("rua","Rua A","numero","77A","bairro","Recife","cidade","Recife","estado","PE",
            "cep","50030-220","complemento","Sala 5","ponto",Map.of("lat",-8.06,"lon",-34.87));
        enderecoId=http(dono,"POST","perfil/enderecos",endereco,null,201).get("id").asText();
        http(a,"POST","caronas",dados(false),UUID.randomUUID(),404);
        for(boolean retorno:List.of(false,true))http(dono,"POST","caronas",dados(retorno),retorno?volta:ida,201);
        http(dono,"POST","caronas",dados(false),ida,201);
        var visiveis=painel(a).get("ofertas");
        visiveis=json.valueToTree(java.util.stream.StreamSupport.stream(visiveis.spliterator(),false)
                .filter(o -> Set.of(ida.toString(),volta.toString()).contains(o.get("id").asText())).toList());
        assertEquals(2,visiveis.size());
        assertTrue(visiveis.get(0).get("veiculo").isNull());
        assertEquals(550,visiveis.get(0).get("centavos").asInt());
        assertEquals(700,visiveis.get(1).get("centavos").asInt());
    }
    @Entao("somente o titular gerencia seus endereços e as ofertas preservam o trajeto publicado")
    public void conferirEnderecos() throws Exception {
        var rota="perfil/enderecos";
        var campi=http(dono,"GET",rota+"/campi",null,null,200);
        assertEquals(3,campi.size());
        var antes=painel(dono).get("ofertas");
        var saida=java.util.stream.StreamSupport.stream(antes.spliterator(),false)
            .filter(o->o.get("id").asText().equals(ida.toString())).findFirst().orElseThrow();
        assertFalse(saida.get("origem").asText().contains("Sala 5"));
        assertEquals(-8.0596986,saida.at("/destinoPonto/lat").asDouble());
        assertEquals(-8.06,saida.at("/origemPonto/lat").asDouble());
        var lista=http(dono,"GET",rota,null,null,200);
        var segundo=json.convertValue(lista.get(0).get("dados"),com.fasterxml.jackson.databind.node.ObjectNode.class);
        segundo.put("numero","88");
        var novo=http(dono,"POST",rota,segundo,null,201);
        assertEquals(2,http(dono,"GET",rota,null,null,200).size());
        assertEquals(0,http(a,"GET",rota,null,null,200).size());
        http(a,"PUT",rota+"/"+enderecoId,segundo,null,404);
        http(a,"DELETE",rota+"/"+enderecoId,null,null,404);
        segundo.put("cep","123");
        http(dono,"PUT",rota+"/"+enderecoId,segundo,null,400);
        segundo.put("cep","50030-220"); segundo.remove("bairro");
        http(dono,"POST",rota,segundo,null,400);
        var estrangeiro=http(a,"POST",rota,novo.get("dados"),null,201);
        var entrada=new HashMap<>(dados(false));
        entrada.put("enderecoId",estrangeiro.get("id").asText());
        http(dono,"POST","caronas",entrada,UUID.randomUUID(),404);
        http(dono,"PUT",rota+"/"+enderecoId,novo.get("dados"),null,200);
        http(dono,"DELETE",rota+"/"+enderecoId,null,null,204);
        http(dono,"DELETE",rota+"/"+novo.get("id").asText(),null,null,204);
        entrada.remove("enderecoId");
        http(dono,"POST","caronas",entrada,UUID.randomUUID(),400);
        var depois=painel(dono).get("ofertas");
        assertEquals(antes,depois);
        var edicao=json.convertValue(saida.get("detalhes"),com.fasterxml.jackson.databind.node.ObjectNode.class);
        edicao.put("seats",2);
        http(dono,"PUT","caronas/"+ida,edicao,null,200);
        // Uma oferta anterior à V12 continua editável sem endereços no perfil.
        edicao.remove("enderecoId");
        banco.update("update oferta set dados=? format json where id=?",json.writeValueAsString(edicao),ida);
        edicao.put("time","09:00");
        http(dono,"PUT","caronas/"+ida,edicao,null,200);
        edicao.put("origin","Rua diferente");
        http(dono,"PUT","caronas/"+ida,edicao,null,400);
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
    @Entao("a viagem exige horário, registra correções e permite interrupção")
    public void viajar() throws Exception {
        selecionar(primeiro,0);
        http(dono,"POST",base()+"confirmacao",grupo(revisao(),primeiro),null,204);
        situacao(ida,"Fechada",204);
        http(dono,"POST",base()+"viagem/iniciar",null,null,409);
        banco.update("update oferta set partida=timestamp '2020-01-01 08:00:00' where id=?",ida);
        http(dono,"POST",base()+"viagem/iniciar",null,null,204);
        http(dono,"POST",base()+"viagem/iniciar",null,null,204);
        http(dono,"POST","caronas",dados(false),UUID.randomUUID(),409);
        http(a,"POST",base()+"viagem/encerrar",Map.of("motivo","Interrupção"),null,404);
        http(dono,"POST",base()+"viagem/encerrar",Map.of("distancia",5),null,409);
        UUID chave=UUID.randomUUID();
        var presente=Map.of("estado","Embarcou");
        http(dono,"PUT",base()+"viagem/embarques/"+primeiro,presente,chave,204);
        http(dono,"PUT",base()+"viagem/embarques/"+primeiro,presente,chave,204);
        assertEquals(1,banco.queryForObject("select count(*) from registro_embarque where pedido=?",Integer.class,primeiro));
        assertEquals(ida.toString(),http(a,"GET","caronas/viagens",null,null,200).get("restrita").asText());
        http(a,"GET","garagem",null,null,409);
        http(dono,"PUT",base()+"viagem/embarques/"+primeiro,Map.of("estado","Não embarcou"),UUID.randomUUID(),204);
        assertTrue(http(a,"GET","caronas/viagens",null,null,200).get("restrita").isNull());
        http(dono,"POST",base()+"viagem/encerrar",Map.of("motivo","Pneu furado"),null,204);
        http(dono,"POST",base()+"viagem/encerrar",Map.of("motivo","Pneu furado"),null,204);
        assertTrue(http(dono,"GET","caronas/viagens",null,null,200).get("restrita").isNull());
        assertEquals("Interrompida",oferta(a).get("situacao").asText());
        situacao(volta,"Cancelada",204);
    }
    @Entao("o encerramento cobra somente presentes e a conferência libera cada participante")
    public void pagarViagem() throws Exception {
        var duas=new HashMap<>(dados(false));duas.put("seats",2);
        http(dono,"PUT","caronas/"+ida,duas,null,200);
        selecionar(primeiro,0);selecionar(segundo,1);
        http(dono,"POST",base()+"confirmacao",grupo(revisao(),primeiro,segundo),null,204);
        situacao(ida,"Fechada",204);
        banco.update("update oferta set partida=timestamp '2020-01-01 08:00:00' where id=?",ida);
        http(dono,"POST",base()+"viagem/iniciar",null,null,204);
        http(dono,"PUT",base()+"viagem/embarques/"+primeiro,Map.of("estado","Embarcou"),UUID.randomUUID(),204);
        http(dono,"PUT",base()+"viagem/embarques/"+segundo,Map.of("estado","Embarcou"),UUID.randomUUID(),204);
        http(dono,"POST",base()+"viagem/encerrar",Map.of("distancia",8),null,204);
        http(dono,"POST",base()+"viagem/encerrar",Map.of("distancia",8),null,204);
        assertEquals(1,banco.queryForObject("select count(*) from cobranca where pedido=?",Integer.class,primeiro));
        String caminho="caronas/pagamentos/"+primeiro+"/";
        http(a,"POST",caminho+"informar",Map.of("valor",100,"data","2020-01-01","referencia","Acima do saldo"),UUID.randomUUID(),409);
        UUID recusado=UUID.randomUUID();
        http(a,"POST",caminho+"informar",Map.of("valor",1,"data","2020-01-01","referencia","Referência incorreta"),recusado,204);
        http(dono,"POST",caminho+"recusar",Map.of("registro",recusado,"motivo","Pagamento não localizado"),UUID.randomUUID(),204);
        UUID envio=UUID.randomUUID();
        var parcial=Map.of("valor",2,"data","2020-01-01","referencia","Pix parcial");
        http(a,"POST",caminho+"informar",parcial,envio,204);
        http(a,"POST",caminho+"informar",parcial,envio,204);
        http(a,"POST",caminho+"informar",parcial,UUID.randomUUID(),409);
        http(b,"POST",caminho+"confirmar",Map.of("registro",envio),UUID.randomUUID(),404);
        UUID confirmacao=UUID.randomUUID();
        http(dono,"POST",caminho+"confirmar",Map.of("registro",envio),confirmacao,204);
        http(dono,"POST",caminho+"confirmar",Map.of("registro",envio),confirmacao,204);
        assertFalse(http(a,"GET","caronas/viagens",null,null,200).get("restrita").isNull());
        http(a,"POST",caminho+"adiar",Map.of(),UUID.randomUUID(),204);
        http(dono,"POST",caminho+"negar",Map.of(),UUID.randomUUID(),204);
        assertFalse(http(a,"GET","caronas/viagens",null,null,200).get("restrita").isNull());
        http(a,"POST",caminho+"adiar",Map.of(),UUID.randomUUID(),204);
        http(dono,"POST",caminho+"autorizar",Map.of(),UUID.randomUUID(),204);
        assertTrue(http(a,"GET","caronas/viagens",null,null,200).get("restrita").isNull());
        assertFalse(http(dono,"GET","caronas/viagens",null,null,200).get("restrita").isNull());
        http(dono,"POST","caronas/pagamentos/"+segundo+"/dispensar",Map.of("motivo","Cortesia acordada"),UUID.randomUUID(),204);
        assertTrue(http(dono,"GET","caronas/viagens",null,null,200).get("restrita").isNull());
        http(dono,"POST",caminho+"dispensar",Map.of("motivo","Acordo entre participantes"),UUID.randomUUID(),204);
        http(dono,"POST",caminho+"ajustar",Map.of("registro",confirmacao,"valor",1,"motivo","Devolução combinada"),UUID.randomUUID(),204);
        var cobrancas=http(a,"GET","caronas/pagamentos",null,null,200).get("cobrancas");
        assertEquals(1,cobrancas.size());
        assertEquals(100,cobrancas.get(0).get("SALDO").asInt());
        String avaliar="caronas/avaliacoes/"+primeiro;
        http(a,"PUT",avaliar,Map.of("score",6),null,400);
        http(b,"PUT",avaliar,Map.of("score",4),null,404);
        http(a,"PUT",avaliar,Map.of("score",5,"comment","Pontual"),null,204);
        http(a,"PUT",avaliar,Map.of("score",4,"comment","Boa carona"),null,204);
        assertEquals(4,http(dono,"GET","caronas/avaliacoes",null,null,200).at("/0/score").asInt());
        assertEquals(0,http(b,"GET","caronas/avaliacoes",null,null,200).size());
        http(a,"DELETE",avaliar,null,null,204);
        assertEquals(0,http(dono,"GET","caronas/avaliacoes",null,null,200).size());
        assertEquals(350,cobrancas.get(0).get("DISPENSADO").asInt());
        assertTrue(http(a,"GET","caronas/viagens",null,null,200).get("restrita").isNull());
        var linha=Map.of("request",primeiro,"amount",1,"date","2020-02-01");
        http(dono,"POST","caronas/importacao",List.of(linha,linha),UUID.randomUUID(),409);
        assertEquals(100,http(a,"GET","caronas/pagamentos",null,null,200).at("/cobrancas/0/SALDO").asInt());
        UUID lote=UUID.randomUUID();
        http(dono,"POST","caronas/importacao",List.of(linha),lote,204);
        http(dono,"POST","caronas/importacao",List.of(linha),lote,204);
        assertEquals(0,http(a,"GET","caronas/pagamentos",null,null,200).at("/cobrancas/0/SALDO").asInt());
        assertEquals(segundo.toString(),http(b,"GET","caronas/pagamentos",null,null,200).at("/cobrancas/0/PEDIDO").asText());
        situacao(volta,"Cancelada",204);
    }
    String base() { return "caronas/"+ida+"/"; }
    JsonNode oferta(AlunoHttp pessoa) throws Exception {
        for (var o : painel(pessoa).get("ofertas")) if(o.get("id").asText().equals(ida.toString()))return o;
        throw new AssertionError("Oferta ausente");
    }
    long revisao() throws Exception { return oferta(dono).get("revisao").asLong(); }
    void selecionar(UUID id,int posicao) throws Exception {
        http(dono,"PUT",base()+"selecao/"+id,Map.of("revisao",revisao(),"posicao",posicao),null,204);
    }
    Map<String,Object> grupo(long versao,UUID... ids) { return Map.of("revisao",versao,"pedidos",List.of(ids)); }
    @Quando("o motorista seleciona dois pedidos e revisa o preço do segundo duas vezes")
    public void selecionarGrupo() throws Exception {
        var ampliada=new HashMap<>(dados(false));ampliada.put("seats",2);
        http(dono,"PUT","caronas/"+ida,ampliada,null,200);
        solicitar(); selecionar(primeiro,0); selecionar(segundo,1);
        assertEquals(2,oferta(a).get("livres").asInt());
        situacao(ida,"Fechada",409);
        String caminho=base()+"pedidos/"+segundo+"/";
        http(dono,"PUT",caminho+"preco",Map.of("versao",0,"centavos",875),null,204);
        http(b,"PUT",caminho+"concordancia",Map.of("versao",1),null,204);
        http(dono,"PUT",caminho+"preco",Map.of("versao",1,"centavos",900),null,204);
        http(b,"PUT",caminho+"concordancia",Map.of("versao",1),null,409);
        http(a,"PUT",caminho+"concordancia",Map.of("versao",2),null,404);
    }
    @Entao("a confirmação é atômica e exige concordância com o último valor")
    public void confirmarGrupo() throws Exception {
        long antes=revisao();
        http(dono,"POST",base()+"confirmacao",grupo(antes,primeiro,segundo),null,409);
        assertEquals("Pendente",painel(a).at("/pedidos/0/status").asText());
        String caminho=base()+"pedidos/"+segundo+"/";
        http(b,"PUT",caminho+"concordancia",Map.of("versao",2),null,204);
        http(dono,"POST",base()+"confirmacao",grupo(antes,primeiro,segundo),null,409);
        http(dono,"POST",base()+"confirmacao",grupo(revisao(),primeiro,segundo),null,204);
        assertEquals(0,oferta(a).get("livres").asInt());
        assertFalse(oferta(a).get("veiculo").isNull());
        var aceito=painel(b).at("/pedidos/0");
        assertEquals("Aceita",aceito.get("status").asText());
        assertEquals(900,aceito.get("quotedPrice").asInt());
        assertEquals(2,aceito.get("revisions").size());
        UUID mensagem=UUID.randomUUID();
        var corpo=Map.of("texto","Encontro na portaria <b>principal</b>.");
        http(dono,"POST","caronas/conversas/"+segundo,corpo,mensagem,201);
        http(dono,"POST","caronas/conversas/"+segundo,corpo,mensagem,201);
        http(a,"POST","caronas/conversas/"+segundo,corpo,UUID.randomUUID(),404);
        var comunicacao=http(b,"GET","caronas/comunicacao",null,null,200);
        assertEquals(1,comunicacao.get("mensagens").size());
        assertEquals(corpo.get("texto"),comunicacao.at("/mensagens/0/body").asText());
        assertEquals(0,http(a,"GET","caronas/comunicacao",null,null,200).get("mensagens").size());
        assertTrue(comunicacao.get("avisos").size()>=3);
        String aviso=comunicacao.at("/avisos/0/id").asText();
        http(a,"PUT","caronas/avisos/lidos",List.of(aviso),null,204);
        assertFalse(http(b,"GET","caronas/comunicacao",null,null,200).at("/avisos/0/read").asBoolean());
        http(b,"PUT","caronas/avisos/lidos",List.of(aviso),null,204);
        http(b,"PUT","caronas/conversas/"+segundo+"/leitura",null,null,204);
        assertTrue(http(b,"GET","caronas/comunicacao",null,null,200).at("/avisos/0/read").asBoolean());
        assertFalse(http(dono,"GET","caronas/comunicacao",null,null,200).at("/mensagens/0/readAt").isNull());

        http(dono,"PUT",caminho+"recusar",null,null,409);
        var mudanca=new HashMap<>(dados(false));mudanca.put("seats",2);mudanca.put("originPoint",Map.of("lat",-8.1,"lon",-34.9));
        http(dono,"PUT","caronas/"+ida,mudanca,null,409);
        http(dono,"PUT",caminho+"preco",Map.of("versao",2,"centavos",500),null,409);
        http(dono,"PUT","caronas/"+ida,dados(false),null,409);
        situacao(ida,"Fechada",204);situacao(ida,"Aberta",409);
        http(b,"PUT",caminho+"desistir",null,null,204);situacao(ida,"Aberta",204);
        assertEquals(1,oferta(a).get("livres").asInt());assertTrue(oferta(b).get("veiculo").isNull());
        http(b,"POST","caronas/conversas/"+segundo,Map.of("texto","Após desistência"),UUID.randomUUID(),409);
        assertEquals(1,http(b,"GET","caronas/comunicacao",null,null,200).get("mensagens").size());
        http(dono,"PUT",base()+"pedidos/"+primeiro+"/cancelar",null,null,204);
        assertEquals("Cancelada",painel(a).at("/pedidos/0/status").asText());
        situacao(ida,"Cancelada",204);situacao(volta,"Cancelada",204);
    }
    @Entao("somente uma seleção vence a disputa pela última vaga e a desistência prevalece")
    public void disputar() throws Exception {
        long versao=revisao(); var selecao=Map.of("revisao",versao,"posicao",0);
        var fila=java.util.concurrent.Executors.newFixedThreadPool(2);
        try {
            var inicio=new java.util.concurrent.CountDownLatch(1);
            var um=fila.submit(()->{inicio.await();return resposta(dono,"PUT",base()+"selecao/"+primeiro,selecao,null).statusCode();});
            var dois=fila.submit(()->{inicio.await();return resposta(dono,"PUT",base()+"selecao/"+segundo,selecao,null).statusCode();});
            inicio.countDown();assertEquals(Set.of(204,409),Set.of(um.get(),dois.get()));
            UUID escolhido=um.get()==204?primeiro:segundo;var pessoa=escolhido.equals(primeiro)?a:b;
            assertEquals(1,oferta(pessoa).get("livres").asInt());
            var previsto=grupo(revisao(),escolhido);
            var largada=new java.util.concurrent.CountDownLatch(1);
            var aceite=fila.submit(()->{largada.await();return resposta(dono,"POST",base()+"confirmacao",previsto,null).statusCode();});
            var saida=fila.submit(()->{largada.await();return resposta(pessoa,"PUT",base()+"pedidos/"+escolhido+"/desistir",null,null).statusCode();});
            largada.countDown();assertEquals(204,saida.get());assertTrue(Set.of(204,409).contains(aceite.get()));
            assertEquals("Cancelada",painel(pessoa).at("/pedidos/0/status").asText());assertEquals(1,oferta(pessoa).get("livres").asInt());
            http(dono,"POST",base()+"confirmacao",previsto,null,409);
            UUID outro=escolhido.equals(primeiro)?segundo:primeiro;selecionar(outro,0);
            var ultima=grupo(revisao(),outro);
            var sinal=new java.util.concurrent.CountDownLatch(1);
            java.util.concurrent.Callable<Integer> confirmar=()->{
                sinal.await();return resposta(dono,"POST",base()+"confirmacao",ultima,null).statusCode();
            };
            var ac1=fila.submit(confirmar);var ac2=fila.submit(confirmar);sinal.countDown();
            assertEquals(Set.of(204,409),Set.of(ac1.get(),ac2.get()));
            assertEquals(0,oferta(pessoa).get("livres").asInt());
            pedir(pessoa,UUID.randomUUID(),409);
        } finally {fila.shutdownNow();}
        situacao(ida,"Cancelada",204);situacao(volta,"Cancelada",204);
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
