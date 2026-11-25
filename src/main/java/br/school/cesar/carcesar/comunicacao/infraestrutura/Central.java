package br.school.cesar.carcesar.comunicacao.infraestrutura;
import br.school.cesar.carcesar.comunicacao.dominio.Acontecimento;
import org.springframework.context.event.EventListener;
import org.springframework.jdbc.core.JdbcTemplate;
import org.springframework.stereotype.Component;
import org.springframework.transaction.annotation.Transactional;
import java.util.*;
@Component @Transactional
public class Central {
    private final JdbcTemplate banco;
    public Central(JdbcTemplate banco) { this.banco = banco; }
    @EventListener
    public void observar(Acontecimento evento) {
        banco.update("insert into aviso(id,destinatario,oferta,texto,destino) values(?,?,?,?,?)",
            UUID.randomUUID(),evento.destinatario(),evento.oferta(),evento.texto(),evento.destino());
    }
    public List<Map<String,Object>> avisos(UUID aluno) {
        return banco.query("select * from aviso where destinatario=? order by criado desc,id",
            (r,i)-> {
                var aviso=new HashMap<String,Object>();
                aviso.put("id",r.getObject("id"));aviso.put("user",aluno);aviso.put("offer",r.getObject("oferta"));
                aviso.put("text",r.getString("texto"));aviso.put("route",r.getString("destino"));
                aviso.put("at",r.getTimestamp("criado").toInstant());aviso.put("read",r.getBoolean("lido"));
                aviso.put("servidor",true);return aviso;
            },aluno);
    }
    public void ler(UUID aluno,List<UUID> ids) {
        if(ids==null||ids.size()>1000)throw new IllegalArgumentException("Confira os avisos.");
        for(var id:ids)banco.update("update aviso set lido=true where id=? and destinatario=?",id,aluno);
    }
}
