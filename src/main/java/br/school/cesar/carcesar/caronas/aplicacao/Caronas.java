package br.school.cesar.carcesar.caronas.aplicacao;

import br.school.cesar.carcesar.caronas.dominio.*;
import br.school.cesar.carcesar.garagem.aplicacao.RegistrosDeGaragem;
import br.school.cesar.carcesar.garagem.dominio.Veiculo;
import br.school.cesar.carcesar.identidade.aplicacao.Contas;
import br.school.cesar.carcesar.identidade.dominio.Estudante;
import java.time.*;
import java.util.*;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

@Service @Transactional
public class Caronas {
    private final Contas contas;
    private final Ofertas ofertas;
    private final Pedidos pedidos;
    private final RegistrosDeGaragem garagem;
    private static final List<String> ATIVOS=List.of("Pendente","Aceita");
    public Caronas(Contas contas,Ofertas ofertas,Pedidos pedidos,RegistrosDeGaragem garagem) {
        this.contas=contas;this.ofertas=ofertas;this.pedidos=pedidos;this.garagem=garagem;
    }
    private LocalDateTime agora(){return LocalDateTime.now(ZoneId.of("America/Recife"));}
    private Estudante titular(UUID id) {
        var aluno=contas.bloquear(id).orElseThrow();
        if(aluno.bloqueado()||!aluno.confirmado())throw new AcessoRestrito();
        return aluno;
    }
    public static class AcessoRestrito extends RuntimeException {}
    private Oferta minha(UUID aluno,UUID id) {
        return ofertas.travar(id).filter(o->o.dono().equals(aluno)).orElseThrow();
    }
    public record Resumo(UUID id,UUID dono,String nome,String situacao,long centavos,String sentido,String origem,String campus,
            String destino,LocalDate data,LocalTime hora,int vagas,Oferta.Ponto origemPonto,Oferta.Ponto destinoPonto,String pagamento,
            Oferta.Dados detalhes,Veiculo.Resumo veiculo) {
        static Resumo de(Oferta o,UUID aluno) {
            var d=o.dados(); boolean minha=o.dono().equals(aluno);
            return new Resumo(o.id(),o.dono(),o.nome(),o.situacao(),o.preco(),d.direction(),d.origin(),d.campus(),d.destination(),
                    d.date(),d.time(),d.seats().intValueExact(),d.originPoint(),d.destinationPoint(),d.paymentMode(),
                    minha?d:null,minha?o.identificacao():null);
        }
    }
    public record Painel(List<Resumo> ofertas,List<Pedido.Resumo> pedidos) {}
    @Transactional(isolation=org.springframework.transaction.annotation.Isolation.REPEATABLE_READ)
    public Painel consultar(UUID aluno) {
        var hora=agora();
        for(var id:ofertas.vencidas(hora)) {
            var o=ofertas.travar(id).orElseThrow();
            if(o.situacao().equals("Aberta")&&!o.partida().isAfter(hora))mudar(o,"Fechada",hora);
        }
        return new Painel(ofertas.visiveis(aluno).stream().map(o->Resumo.de(o,aluno)).toList(),
                pedidos.visiveis(aluno).stream().map(Pedido::resumo).toList());
    }
    public UUID salvar(UUID aluno,UUID id,Oferta.Dados d,boolean criar) {
        var motorista=titular(aluno);
        var existente=ofertas.travar(id);
        if(existente.isPresent()&&!existente.get().dono().equals(aluno))throw new NoSuchElementException();
        if(criar&&existente.isPresent())return id;
        var o=criar?new Oferta(id,aluno,motorista.nome()):existente.orElseThrow();
        var v=garagem.veiculo(aluno,d.vehicle()).orElseThrow();
        o.configurar(d,v,agora(),!criar&&pedidos.existsByOfertaAndSituacaoIn(id,ATIVOS));
        ofertas.save(o);return id;
    }
    private void mudar(Oferta o,String situacao,LocalDateTime hora) {
        o.mudar(situacao,hora);
        if(!situacao.equals("Aberta"))pedidos.encerrar(o.id(),situacao.equals("Cancelada")?"Cancelada":"Encerrada");
    }
    public void mudar(UUID aluno,UUID id,String situacao) {
        titular(aluno);mudar(minha(aluno,id),situacao,agora());
    }
    public void solicitar(UUID aluno,UUID oferta,UUID id,String parada,Oferta.Ponto ponto) {
        var pessoa=titular(aluno);
        var o=ofertas.travar(oferta).orElseThrow();
        var anterior=pedidos.findById(id);
        if(anterior.isPresent()){
            var r=anterior.get().resumo();
            if(aluno.equals(r.user())&&oferta.equals(r.offer()))return;
            throw new NoSuchElementException();
        }
        o.receber(aluno,agora());
        if(pedidos.existsByOfertaAndPassageiroAndSituacaoIn(oferta,aluno,ATIVOS))throw new Oferta.Conflito("Você já tem uma solicitação ativa.");
        pedidos.save(new Pedido(id,o,aluno,pessoa.nome(),parada,ponto));
    }
    public void finalizar(UUID aluno,UUID oferta,UUID id,boolean desistir) {
        titular(aluno);
        var o=ofertas.travar(oferta).orElseThrow();
        var p=pedidos.findById(id).orElseThrow();
        var r=p.resumo();
        if(!oferta.equals(r.offer())||!(desistir?r.user():o.dono()).equals(aluno))throw new NoSuchElementException();
        if(!o.partida().isAfter(agora())&&o.situacao().equals("Aberta")){mudar(o,"Fechada",agora());return;}
        p.finalizar(desistir?"Cancelada":"Recusada");
    }
}
