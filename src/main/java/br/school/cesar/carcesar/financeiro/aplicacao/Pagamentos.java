package br.school.cesar.carcesar.financeiro.aplicacao;

import br.school.cesar.carcesar.caronas.dominio.Oferta;
import br.school.cesar.carcesar.comunicacao.dominio.Acontecimento;
import org.springframework.context.ApplicationEventPublisher;
import org.springframework.jdbc.core.JdbcTemplate;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import java.math.BigDecimal;
import java.time.*;
import java.util.*;

@Service @Transactional
public class Pagamentos {
    private final JdbcTemplate banco;
    private final ApplicationEventPublisher eventos;
    public Pagamentos(JdbcTemplate banco,ApplicationEventPublisher eventos){this.banco=banco;this.eventos=eventos;}
    public record Operacao(BigDecimal valor,LocalDate data,String referencia,String motivo,UUID registro) {}
    private long centavos(BigDecimal valor){
        if(valor==null||valor.signum()<=0||valor.scale()>2||valor.compareTo(new BigDecimal("99999999.99"))>0)
            throw new IllegalArgumentException("Informe um valor positivo com até duas casas decimais.");
        return valor.movePointRight(2).longValueExact();
    }
    private String texto(String valor,int maximo){
        if(valor==null||valor.strip().length()<3||valor.strip().length()>maximo)
            throw new IllegalArgumentException("Confira a referência ou o motivo informado.");
        return valor.strip();
    }
    private LocalDate data(LocalDate data){
        if(data==null||data.isAfter(LocalDate.now(ZoneId.of("America/Recife"))))throw new IllegalArgumentException("Confira a data do pagamento.");
        return data;
    }
    private long recebido(UUID pedido){
        Long total=banco.queryForObject("select coalesce(sum(valor),0) from recebimento where pedido=?",Long.class,pedido);
        Long ajustes=banco.queryForObject("select coalesce(sum(a.valor),0) from ajuste_recebimento a join recebimento r on r.id=a.recebimento where r.pedido=?",Long.class,pedido);
        return total-ajustes;
    }
    private long saldo(UUID pedido){
        return banco.queryForObject("select original-dispensado from cobranca where pedido=?",Long.class,pedido)-recebido(pedido);
    }
    private void dentroDoSaldo(long valor,UUID pedido){
        if(valor>saldo(pedido))throw new Oferta.Conflito("O valor supera o saldo atual.");
    }
    public void operar(UUID aluno,UUID pedido,String acao,UUID chave,Operacao dados){
        banco.queryForObject("select id from trava_viagens where id=1 for update",Integer.class);
        var linhas=banco.queryForList("""
            select c.*,e.passageiro,e.oferta,v.motorista from cobranca c
            join embarque e on e.pedido=c.pedido join viagem v on v.oferta=e.oferta where c.pedido=?
            """,pedido);
        if(linhas.isEmpty())throw new NoSuchElementException();
        var c=linhas.getFirst();
        UUID motorista=(UUID)c.get("MOTORISTA"),passageiro=(UUID)c.get("PASSAGEIRO"),oferta=(UUID)c.get("OFERTA");
        boolean propria=Set.of("informar","adiar").contains(acao);
        if(!aluno.equals(propria?passageiro:motorista))throw new NoSuchElementException();
        var restrita=banco.queryForList("select oferta from ocupacao_viagem where estudante=? and restrito=true",UUID.class,aluno);
        if(!restrita.isEmpty()&&!restrita.getFirst().equals(oferta))throw new Oferta.Conflito("Resolva a viagem atual.");
        var repetida=banco.queryForList("select * from operacao_financeira where id=?",chave);
        if(!repetida.isEmpty()){
            var r=repetida.getFirst();
            if(!r.get("AUTOR").equals(aluno)||!r.get("PEDIDO").equals(pedido)||!r.get("ACAO").equals(acao))
                throw new Oferta.Conflito("Chave de operação já utilizada.");
            return;
        }
        switch(acao){
            case "informar" -> {
                long valor=centavos(dados.valor());dentroDoSaldo(valor,pedido);
                if(banco.queryForObject("select count(*) from envio_pagamento where pedido=? and estado='Em análise'",Integer.class,pedido)>0)
                    throw new Oferta.Conflito("Já existe pagamento em análise.");
                banco.update("insert into envio_pagamento(id,pedido,valor,data,referencia,estado) values(?,?,?,?,?,'Em análise')",
                    chave,pedido,valor,data(dados.data()),texto(dados.referencia(),80));
            }
            case "confirmar","recusar" -> {
                var envios=banco.queryForList("select * from envio_pagamento where id=? and pedido=?",dados.registro(),pedido);
                if(envios.isEmpty())throw new NoSuchElementException();
                var envio=envios.getFirst();
                if(!envio.get("ESTADO").equals("Em análise"))throw new Oferta.Conflito("Este envio já foi conferido.");
                boolean aceitar=acao.equals("confirmar");
                if(aceitar){
                    long valor=((Number)envio.get("VALOR")).longValue();dentroDoSaldo(valor,pedido);
                    banco.update("insert into recebimento(id,pedido,valor,data,envio) values(?,?,?,?,?)",chave,pedido,valor,envio.get("DATA"),dados.registro());
                }
                banco.update("update envio_pagamento set estado=?,motivo=? where id=?",aceitar?"Confirmado":"Recusado",
                    aceitar?null:texto(dados.motivo(),600),dados.registro());
            }
            case "receber" -> {
                long valor=centavos(dados.valor());dentroDoSaldo(valor,pedido);
                banco.update("insert into recebimento(id,pedido,valor,data) values(?,?,?,?)",chave,pedido,valor,data(dados.data()));
            }
            case "adiar" -> {
                if(saldo(pedido)<=0)throw new Oferta.Conflito("Cobrança já resolvida.");
                if(Set.of("Aguardando","Aceito").contains(String.valueOf(c.get("ADIAMENTO"))))
                    throw new Oferta.Conflito("O adiamento já foi solicitado ou autorizado.");
                banco.update("update cobranca set adiamento='Aguardando' where pedido=?",pedido);
            }
            case "autorizar","negar" -> {
                if(!"Aguardando".equals(c.get("ADIAMENTO")))throw new Oferta.Conflito("Não há pedido de adiamento.");
                banco.update("update cobranca set adiamento=? where pedido=?",acao.equals("autorizar")?"Aceito":"Recusado",pedido);
            }
            case "dispensar" -> {
                long saldo=saldo(pedido);
                if(saldo<=0)throw new Oferta.Conflito("Não há saldo para dispensar.");
                banco.update("update cobranca set dispensado=dispensado+?,motivo=? where pedido=?",saldo,texto(dados.motivo(),600),pedido);
            }
            case "ajustar" -> {
                var recebimentos=banco.queryForList("select * from recebimento where id=? and pedido=?",dados.registro(),pedido);
                if(recebimentos.isEmpty())throw new NoSuchElementException();
                long valor=centavos(dados.valor());
                long ajustado=banco.queryForObject("select coalesce(sum(valor),0) from ajuste_recebimento where recebimento=?",Long.class,dados.registro());
                if(valor>((Number)recebimentos.getFirst().get("VALOR")).longValue()-ajustado)
                    throw new Oferta.Conflito("O ajuste supera o recebimento restante.");
                banco.update("insert into ajuste_recebimento(id,recebimento,valor,motivo,autor) values(?,?,?,?,?)",chave,dados.registro(),valor,texto(dados.motivo(),600),aluno);
            }
            default -> throw new IllegalArgumentException("Operação financeira inválida.");
        }
        banco.update("insert into operacao_financeira values(?,?,?,?)",chave,aluno,pedido,acao);
        boolean adiado="Aceito".equals(banco.queryForObject("select adiamento from cobranca where pedido=?",String.class,pedido));
        if(saldo(pedido)==0||adiado){
            banco.update("update embarque set liberado=true where pedido=?",pedido);
            banco.update("delete from ocupacao_viagem where estudante=? and oferta=?",passageiro,oferta);
        }
        if(banco.queryForObject("select count(*) from embarque where oferta=? and estado='Embarcou' and liberado=false",Integer.class,oferta)==0){
            banco.update("delete from ocupacao_viagem where estudante=? and oferta=?",motorista,oferta);
            banco.update("update viagem set estado='Encerrada' where oferta=?",oferta);
        }
        String mensagem=switch(acao){
            case "informar" -> "Um pagamento foi informado para conferência.";
            case "confirmar" -> "Seu pagamento foi confirmado.";
            case "recusar" -> "O pagamento foi recusado. Confira o motivo.";
            case "adiar" -> "O passageiro pediu para pagar depois.";
            case "autorizar" -> "Pagamento posterior autorizado.";
            case "negar" -> "O motorista pediu o pagamento agora.";
            case "dispensar" -> "O saldo restante foi dispensado.";
            case "ajustar" -> "Um ajuste foi registrado no recebimento.";
            default -> "Um recebimento foi registrado.";
        };
        eventos.publishEvent(new Acontecimento(propria?motorista:passageiro,oferta,mensagem,"viagem/"+oferta));
    }
    public record Linha(UUID request,BigDecimal amount,LocalDate date){}
    public void importar(UUID aluno,UUID lote,List<Linha> linhas){
        if(linhas==null||linhas.isEmpty()||linhas.size()>1000)throw new IllegalArgumentException("Importe entre 1 e 1000 linhas.");
        banco.queryForObject("select id from trava_viagens where id=1 for update",Integer.class);
        var assinatura=UUID.nameUUIDFromBytes(linhas.toString().getBytes(java.nio.charset.StandardCharsets.UTF_8));
        var anterior=banco.queryForList("select autor,assinatura from lote_csv where id=?",lote);
        if(!anterior.isEmpty()){
            if(anterior.getFirst().get("AUTOR").equals(aluno)&&anterior.getFirst().get("ASSINATURA").equals(assinatura))return;
            throw new Oferta.Conflito("O lote já foi utilizado.");
        }
        banco.update("insert into lote_csv values(?,?,?)",lote,aluno,assinatura);
        Iterator<Linha> registros=linhas.iterator();
        int numero=1;
        while(registros.hasNext()){
            var linha=registros.next();numero++;
            if(linha==null||linha.request()==null)throw new IllegalArgumentException("Confira a cobrança na linha "+numero+".");
            long valor=centavos(linha.amount());
            if(banco.queryForObject("select count(*) from recebimento where pedido=? and data=? and valor=?",Integer.class,linha.request(),linha.date(),valor)>0)
                throw new Oferta.Conflito("Recebimento repetido na linha "+numero+".");
            operar(aluno,linha.request(),"receber",UUID.randomUUID(),new Operacao(linha.amount(),linha.date(),null,null,null));
        }
    }
    @Transactional(isolation=org.springframework.transaction.annotation.Isolation.REPEATABLE_READ)
    public Map<String,Object> painel(UUID aluno){
        String visivel="select e.pedido from embarque e join viagem v on v.oferta=e.oferta where e.passageiro=? or v.motorista=?";
        var cobrancas=banco.queryForList("select * from cobranca where pedido in("+visivel+")",aluno,aluno);
        for(var c:cobrancas){UUID id=(UUID)c.get("PEDIDO");c.put("RECEBIDO",recebido(id));c.put("SALDO",saldo(id));}
        return Map.of("cobrancas",cobrancas,
            "envios",banco.queryForList("select * from envio_pagamento where pedido in("+visivel+") order by criado desc",aluno,aluno),
            "recebimentos",banco.queryForList("select * from recebimento where pedido in("+visivel+")",aluno,aluno),
            "ajustes",banco.queryForList("select a.* from ajuste_recebimento a join recebimento r on r.id=a.recebimento where r.pedido in("+visivel+")",aluno,aluno));
    }
}
