package br.school.cesar.carcesar.comunicacao.infraestrutura;
import br.school.cesar.carcesar.caronas.aplicacao.*;
import br.school.cesar.carcesar.caronas.dominio.Oferta;
import org.springframework.jdbc.core.JdbcTemplate;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import java.util.*;
@Service @Transactional
public class Conversas {
    private final JdbcTemplate banco;
    private final Ofertas ofertas;
    private final Pedidos pedidos;
    public Conversas(JdbcTemplate banco,Ofertas ofertas,Pedidos pedidos) {
        this.banco=banco;this.ofertas=ofertas;this.pedidos=pedidos;
    }
    public void enviar(UUID aluno,UUID id,UUID chave,String texto) {
        var pedido=pedidos.findById(id).orElseThrow();
        var r=pedido.resumo();
        var oferta=ofertas.travar(r.offer()).orElseThrow();
        var restrita=banco.queryForList("select oferta from ocupacao_viagem where estudante=? and restrito=true",UUID.class,aluno);
        if(!restrita.isEmpty()&&!restrita.getFirst().equals(r.offer()))throw new Oferta.Conflito("Use a conversa da viagem atual.");
        if(!aluno.equals(r.user())&&!aluno.equals(oferta.dono()))throw new NoSuchElementException();
        var repetidos=banco.queryForList("select remetente,pedido from mensagem where id=?",chave);
        if(!repetidos.isEmpty()){
            if(!repetidos.getFirst().get("REMETENTE").equals(aluno)||!repetidos.getFirst().get("PEDIDO").equals(id))throw new NoSuchElementException();
            return;
        }
        boolean saldoPendente=banco.queryForObject("""
            select count(*) from cobranca c where c.pedido=? and c.original-c.dispensado >
            (select coalesce(sum(valor),0) from recebimento where pedido=c.pedido) -
            (select coalesce(sum(a.valor),0) from ajuste_recebimento a join recebimento r on r.id=a.recebimento where r.pedido=c.pedido)
            """,Integer.class,id)>0;
        if(!pedido.aceito()||!Set.of("Aberta","Fechada","Em andamento").contains(oferta.situacao())&&!saldoPendente)
            throw new Oferta.Conflito("Conversa encerrada para novas mensagens.");
        if(texto==null||texto.isBlank()||texto.strip().length()>600)throw new IllegalArgumentException("Escreva até 600 caracteres.");
        UUID destinatario=aluno.equals(r.user())?oferta.dono():r.user();
        banco.update("insert into mensagem(id,pedido,remetente,destinatario,texto) values(?,?,?,?,?)",chave,id,aluno,destinatario,texto.strip());
    }
    public void ler(UUID aluno,UUID pedido) {
        banco.update("update mensagem set lido=current_timestamp where pedido=? and destinatario=? and lido is null",pedido,aluno);
    }
    public List<Map<String,Object>> listar(UUID aluno) {
        return banco.query("select * from mensagem where remetente=? or destinatario=? order by criado,id",(r,i)->{
            var m=new HashMap<String,Object>();
            m.put("id",r.getObject("id"));m.put("request",r.getObject("pedido"));
            m.put("from",r.getObject("remetente"));m.put("to",r.getObject("destinatario"));
            m.put("body",r.getString("texto"));m.put("at",r.getTimestamp("criado").toInstant());
            m.put("readAt",r.getTimestamp("lido")==null?null:r.getTimestamp("lido").toInstant());
            m.put("servidor",true);return m;
        },aluno,aluno);
    }
}
