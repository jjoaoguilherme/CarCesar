package br.school.cesar.carcesar.caronas.aplicacao;

import java.util.*;
import org.springframework.jdbc.core.JdbcTemplate;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

@Service @Transactional
public class Avaliacoes {
    private final JdbcTemplate banco;
    public Avaliacoes(JdbcTemplate banco){this.banco=banco;}
    public record Nota(java.math.BigDecimal score,String comment){}
    public void salvar(UUID aluno,UUID pedido,Nota nota){
        var envolvidos=banco.queryForList("""
            select v.motorista,e.passageiro from embarque e join viagem v on v.oferta=e.oferta
            where e.pedido=? and e.estado='Embarcou' and v.estado in ('Encerrada','Percurso encerrado')
            and (v.motorista=? or e.passageiro=?)
            """,pedido,aluno,aluno);
        if(envolvidos.isEmpty())throw new NoSuchElementException();
        if(nota.score()==null||nota.score().stripTrailingZeros().scale()>0||nota.score().doubleValue()<1||nota.score().doubleValue()>5)
            throw new IllegalArgumentException("Escolha uma nota inteira de 1 a 5.");
        var comentario=Objects.toString(nota.comment(),"").strip();
        if(comentario.length()>300)throw new IllegalArgumentException("Use até 300 caracteres.");
        var par=envolvidos.getFirst();
        var alvo=aluno.equals(par.get("MOTORISTA"))?par.get("PASSAGEIRO"):par.get("MOTORISTA");
        banco.update("merge into avaliacao key(pedido,autor) values(?,?,?,?,?,current_timestamp)",pedido,aluno,alvo,nota.score().intValueExact(),comentario);
    }
    public void excluir(UUID aluno,UUID pedido){banco.update("delete from avaliacao where autor=? and pedido=?",aluno,pedido);}
    public List<Map<String,Object>> listar(UUID aluno){
        return banco.queryForList("""
            select a.pedido as "request",a.autor as "author",a.avaliado as "target",e.nome as "name",
            a.nota as "score",a.comentario as "comment" from avaliacao a join estudante e on e.id=a.autor
            where autor=? or avaliado=? order by atualizado desc
            """,aluno,aluno);
    }
}
