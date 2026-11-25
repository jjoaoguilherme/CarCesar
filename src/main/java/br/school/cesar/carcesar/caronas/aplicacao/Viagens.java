package br.school.cesar.carcesar.caronas.aplicacao;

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
public class Viagens {
    private final JdbcTemplate banco;
    private final Ofertas ofertas;
    private final Pedidos pedidos;
    private final ApplicationEventPublisher eventos;
    public Viagens(JdbcTemplate banco,Ofertas ofertas,Pedidos pedidos,ApplicationEventPublisher eventos){
        this.banco=banco;this.ofertas=ofertas;this.pedidos=pedidos;this.eventos=eventos;
    }
    private void serializar(){banco.queryForObject("select id from trava_viagens where id=1 for update",Integer.class);}
    private Oferta minha(UUID aluno,UUID id){
        return ofertas.travar(id).filter(o->o.dono().equals(aluno)).orElseThrow();
    }
    private Map<String,Object> viagem(UUID oferta){
        var linhas=banco.queryForList("select * from viagem where oferta=? for update",oferta);
        if(linhas.isEmpty())throw new NoSuchElementException();
        return linhas.getFirst();
    }
    private void avisar(UUID aluno,UUID oferta,String texto){
        eventos.publishEvent(new Acontecimento(aluno,oferta,texto,"viagem/"+oferta));
    }
    public void iniciar(UUID aluno,UUID id){
        serializar();
        var o=minha(aluno,id);
        if(!banco.queryForList("select oferta from viagem where oferta=?",id).isEmpty())return;
        if(!o.situacao().equals("Fechada")||o.partida().isAfter(LocalDateTime.now(ZoneId.of("America/Recife"))))
            throw new Oferta.Conflito("Feche as solicitações e aguarde o horário anunciado.");
        var membros=pedidos.findByOfertaAndOrdemIsNotNullOrderByOrdemAsc(id).stream().filter(p->p.aceito()).toList();
        var participantes=new ArrayList<UUID>();participantes.add(aluno);
        membros.forEach(p->participantes.add(p.resumo().user()));
        for(var pessoa:participantes)
            if(!banco.queryForList("select estudante from ocupacao_viagem where estudante=?",pessoa).isEmpty())
                throw new Oferta.Conflito("Um participante já está em outra viagem.");
        banco.update("insert into viagem(oferta,motorista,estado,iniciada) values(?,?,'Em andamento',current_timestamp)",id,aluno);
        for(var pessoa:participantes)banco.update("insert into ocupacao_viagem values(?,?,?)",pessoa,id,pessoa.equals(aluno));
        for(var p:membros){
            banco.update("insert into embarque(pedido,oferta,passageiro,ordem,estado) values(?,?,?,?,'Aguardando')",p.id(),id,p.resumo().user(),p.ordem());
            avisar(p.resumo().user(),id,"A viagem começou. Aguarde seu embarque.");
        }
        o.iniciar();
    }
    public void embarcar(UUID aluno,UUID id,UUID pedido,String estado,UUID chave){
        serializar();minha(aluno,id);
        var v=viagem(id);
        if(!v.get("ESTADO").equals("Em andamento"))throw new Oferta.Conflito("O percurso já encerrou.");
        if(!Set.of("Embarcou","Não embarcou").contains(estado))throw new IllegalArgumentException("Confira a presença.");
        var linhas=banco.queryForList("select * from embarque where pedido=? and oferta=?",pedido,id);
        if(linhas.isEmpty())throw new NoSuchElementException();
        var e=linhas.getFirst();
        var anterior=banco.queryForList("select pedido,estado from registro_embarque where id=?",chave);
        if(!anterior.isEmpty()){
            if(!anterior.getFirst().get("PEDIDO").equals(pedido)||!anterior.getFirst().get("ESTADO").equals(estado))throw new Oferta.Conflito("Operação já usada.");
            return;
        }
        if(e.get("ESTADO").equals("Aguardando")){
            var proximo=banco.queryForObject("select pedido from embarque where oferta=? and estado='Aguardando' order by ordem limit 1",UUID.class,id);
            if(!pedido.equals(proximo))throw new Oferta.Conflito("Registre primeiro o embarque anterior.");
        }
        UUID pessoa=(UUID)e.get("PASSAGEIRO");
        if(estado.equals("Embarcou")){
            var ocupacao=banco.queryForList("select oferta from ocupacao_viagem where estudante=?",pessoa);
            if(!ocupacao.isEmpty()&&!ocupacao.getFirst().get("OFERTA").equals(id))throw new Oferta.Conflito("O passageiro está em outra viagem.");
            banco.update("merge into ocupacao_viagem key(estudante) values(?,?,true)",pessoa,id);
        }else banco.update("delete from ocupacao_viagem where estudante=? and oferta=?",pessoa,id);
        banco.update("update embarque set estado=? where pedido=?",estado,pedido);
        banco.update("insert into registro_embarque(id,pedido,autor,estado) values(?,?,?,?)",chave,pedido,aluno,estado);
        avisar(pessoa,id,"Presença registrada como "+estado.toLowerCase()+".");
    }
    public void encerrar(UUID aluno,UUID id,BigDecimal distancia,String motivo){
        serializar();var o=minha(aluno,id);var v=viagem(id);
        boolean interromper=motivo!=null;
        String destino=interromper?"Interrompida":"Percurso encerrado";
        if(destino.equals(v.get("ESTADO")))return;
        if(!"Em andamento".equals(v.get("ESTADO")))throw new Oferta.Conflito("O percurso já encerrou.");
        if(interromper){
            if(motivo.isBlank()||motivo.strip().length()>600)throw new IllegalArgumentException("Informe o motivo da interrupção.");
        }else{
            if(distancia==null||distancia.signum()<=0||distancia.compareTo(new BigDecimal("100000"))>0)
                throw new IllegalArgumentException("Informe a distância realizada.");
            if(banco.queryForObject("select count(*) from embarque where oferta=? and estado='Aguardando'",Integer.class,id)>0)
                throw new Oferta.Conflito("Registre todos os embarques.");
        }
        banco.update("update viagem set estado=?,encerrada=current_timestamp,distancia=?,motivo=? where oferta=?",destino,distancia,motivo,id);
        if(interromper){
            banco.update("delete from ocupacao_viagem where oferta=?",id);
            banco.update("update embarque set liberado=true where oferta=?",id);
        }else if(banco.queryForObject("select count(*) from embarque where oferta=? and estado='Embarcou'",Integer.class,id)==0){
            banco.update("delete from ocupacao_viagem where oferta=?",id);
            banco.update("update viagem set estado='Encerrada' where oferta=?",id);
        }
        if(!interromper)banco.update("""
            insert into cobranca(pedido,original)
            select e.pedido,p.preco from embarque e join pedido p on p.id=e.pedido where e.oferta=? and e.estado='Embarcou'
            """,id);
        for(var e:banco.queryForList("select passageiro from embarque where oferta=?",id))avisar((UUID)e.get("PASSAGEIRO"),id,destino+".");
        o.encerrar(interromper);
    }
    public UUID restrita(UUID aluno){
        var ids=banco.queryForList("select oferta from ocupacao_viagem where estudante=? and restrito=true",UUID.class,aluno);
        return ids.isEmpty()?null:ids.getFirst();
    }
    @Transactional(isolation=org.springframework.transaction.annotation.Isolation.REPEATABLE_READ)
    public Map<String,Object> painel(UUID aluno){
        var viagens=banco.queryForList("select * from viagem where motorista=? or oferta in(select oferta from embarque where passageiro=?)",aluno,aluno);
        var embarques=banco.queryForList("select e.* from embarque e join viagem v on v.oferta=e.oferta where v.motorista=? or e.passageiro=?",aluno,aluno);
        var resultado=new HashMap<String,Object>();
        resultado.put("viagens",viagens);resultado.put("embarques",embarques);resultado.put("restrita",restrita(aluno));
        return resultado;
    }
}
