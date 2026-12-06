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
    private final org.springframework.context.ApplicationEventPublisher eventos;
    private void avisar(UUID aluno,Oferta oferta,String texto) {
        eventos.publishEvent(new br.school.cesar.carcesar.comunicacao.dominio.Acontecimento(
            aluno,oferta.id(),texto,(aluno.equals(oferta.dono())?"gerenciar/":"carona/")+oferta.id()));
    }
    private final br.school.cesar.carcesar.identidade.aplicacao.Enderecos enderecos;
    private final Contas contas;
    private final Ofertas ofertas;
    private final Pedidos pedidos;
    private final RegistrosDeGaragem garagem;
    private static final List<String> ATIVOS=List.of("Pendente","Aceita");
    public Caronas(Contas contas,Ofertas ofertas,Pedidos pedidos,RegistrosDeGaragem garagem,org.springframework.context.ApplicationEventPublisher eventos, br.school.cesar.carcesar.identidade.aplicacao.Enderecos enderecos) {
        this.enderecos=enderecos;
        this.eventos=eventos;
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
            Oferta.Dados detalhes,Veiculo.Resumo veiculo,int livres,Long revisao,Oferta.Rota percurso,java.math.BigDecimal referencia,String telefone) {
        static Resumo de(Oferta o,UUID aluno,int ocupadas,boolean participante,String telefone) {
            var d=o.dados(); boolean minha=o.dono().equals(aluno);
            return new Resumo(o.id(),o.dono(),o.nome(),o.situacao(),o.preco(),d.direction(),d.origin(),d.campus(),d.destination(),
                    d.date(),d.time(),d.seats().intValueExact(),d.originPoint(),d.destinationPoint(),d.paymentMode(),
                    minha||participante?d:null,minha||participante?o.identificacao():null,d.seats().intValueExact()-ocupadas,minha?o.revisaoPlano():null,
                    minha?o.percurso():null,minha?o.referencia():null,telefone);
        }
    }
    public record Painel(List<Resumo> ofertas,List<Pedido.Resumo> pedidos,Map<UUID,String> contatos) {}
    @Transactional(isolation=org.springframework.transaction.annotation.Isolation.REPEATABLE_READ)
    public Painel consultar(UUID aluno) {
        var hora=agora();
        for(var id:ofertas.vencidas(hora)) {
            var o=ofertas.travar(id).orElseThrow();
            if(o.situacao().equals("Aberta")&&!o.partida().isAfter(hora))mudar(o,"Fechada",hora);
        }
        var visiveis = pedidos.visiveis(aluno).stream().map(Pedido::resumo).toList();
        var participacoes = new HashSet<UUID>();
        var contatos = new HashMap<UUID,String>();
        for (var p : visiveis) {
            if (!"Aceita".equals(p.status())) continue;
            if (p.user().equals(aluno)) participacoes.add(p.offer());
            else contas.procurar(p.user()).ifPresent(e -> contatos.put(p.id(),e.telefone()));
        }
        var ocupacao = new HashMap<UUID,Integer>();
        pedidos.ocupacao().forEach(total -> ocupacao.put(total.getOferta(),total.getTotal().intValue()));
        var resumos = ofertas.visiveis(aluno).stream().map(o -> {
            boolean participante = participacoes.contains(o.id());
            String telefone = participante ? contas.procurar(o.dono()).map(Estudante::telefone).orElse(null) : null;
            return Resumo.de(o,aluno,ocupacao.getOrDefault(o.id(),0),participante,telefone);
        }).toList();
        return new Painel(resumos,visiveis,contatos);
    }
    public UUID salvar(UUID aluno,UUID id,Oferta.Dados d,boolean criar) {
        var motorista=titular(aluno);
        var existente=ofertas.travar(id);
        if(existente.isPresent()&&!existente.get().dono().equals(aluno))throw new NoSuchElementException();
        if(criar&&existente.isPresent())return id;
        var o=criar?new Oferta(id,aluno,motorista.nome()):existente.orElseThrow();
        var v=garagem.veiculo(aluno,d.vehicle()).orElseThrow();
        if (!criar && grupo(o).size()>d.seats().intValueExact())
            throw new Oferta.Conflito("Remova paradas da seleção antes de reduzir as vagas.");
        if (!d.mesmoTrajeto(o.dados())) {
            if(d.enderecoId()==null) throw new IllegalArgumentException("Selecione um endereço cadastrado no perfil.");
            var endereco=enderecos.obter(aluno,d.enderecoId());
            String codigo=d.campus();
            var campus=enderecos.campi().stream().filter(c->c.codigo().equals(codigo)).findFirst().orElseThrow();
            boolean volta="from-campus".equals(d.direction());
            var saida=d.originPoint()!=null ? d.originPoint() : volta ? campus.ponto() : endereco.dados().ponto();
            var chegada=d.destinationPoint()!=null ? d.destinationPoint() : volta ? endereco.dados().ponto() : campus.ponto();
            d=d.comTrajeto(volta ? campus.endereco() : endereco.rotulo(),volta ? endereco.rotulo() : campus.codigo(),saida,chegada);
        }
        o.configurar(d,v,agora(),!criar&&pedidos.existsByOfertaAndSituacaoIn(id,ATIVOS),ocupadas(id));
        ofertas.saveAndFlush(o);return id;
    }
    private int ocupadas(UUID id) { return pedidos.countByOfertaAndSituacao(id,"Aceita"); }
    private void mudar(Oferta o,String situacao,LocalDateTime hora) {
        if ("Cancelada".equals(situacao) || "Fechada".equals(situacao) && grupo(o).stream().anyMatch(p -> !p.aceito()))
            o.atualizarPlano(true);
        if(!o.situacao().equals(situacao)) for(var p:pedidos.findByOferta(o.id())) {
            if(Set.of("Pendente","Aceita").contains(p.resumo().status()))
                avisar(p.resumo().user(),o,"Oferta "+situacao.toLowerCase()+".");
        }
        o.mudar(situacao,hora);
        if(!situacao.equals("Aberta")) for(var p:pedidos.findByOferta(o.id())) {
            if(p.resumo().status().equals("Pendente") || situacao.equals("Cancelada")&&p.aceito())
                p.finalizar(situacao.equals("Cancelada")?"Cancelada":"Encerrada");
        }
    }
    public void mudar(UUID aluno,UUID id,String situacao) {
        titular(aluno);
        var o = minha(aluno,id);
        if ("Fechada".equals(situacao) && o.partida().isAfter(agora()) && grupo(o).stream().anyMatch(p -> !p.aceito()))
            throw new Oferta.Conflito("Confirme ou remova a seleção antes de fechar.");
        if ("Aberta".equals(situacao) && ocupadas(id) >= o.dados().seats().intValueExact())
            throw new Oferta.Conflito("Não há vagas livres.");
        mudar(o,situacao,agora());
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
        if (ocupadas(oferta)>=o.dados().seats().intValueExact()) throw new Oferta.Conflito("Não há vagas livres.");
        if(pedidos.existsByOfertaAndPassageiroAndSituacaoIn(oferta,aluno,ATIVOS))throw new Oferta.Conflito("Você já tem uma solicitação ativa.");
        pedidos.save(new Pedido(id,o,aluno,pessoa.nome(),parada,ponto));
        avisar(o.dono(),o,pessoa.nome()+" solicitou uma vaga.");
    }
    private List<Pedido> grupo(Oferta o) {
        return pedidos.findByOfertaAndOrdemIsNotNullOrderByOrdemAsc(o.id());
    }
    private Pedido pedido(UUID oferta, UUID id) {
        return pedidos.findById(id).filter(p -> oferta.equals(p.resumo().offer())).orElseThrow();
    }
    private void exigirAberta(Oferta o) {
        if (!"Aberta".equals(o.situacao()) || !o.partida().isAfter(agora()))
            throw new Oferta.Conflito("As solicitações desta oferta já encerraram.");
    }
    public void selecionar(UUID aluno, UUID id, UUID participante, Long revisao, Integer posicao) {
        titular(aluno);
        var o = minha(aluno,id);
        exigirAberta(o);
        o.verificarPlano(revisao);
        var p = pedido(id,participante);
        p.exigirPendente();
        var membros = grupo(o);
        if (posicao == null) {
            if (!membros.remove(p)) throw new Oferta.Conflito("O pedido já saiu da seleção.");
            p.posicionar(null);
        } else {
            if (membros.contains(p) || membros.size() >= o.dados().seats().intValueExact())
                throw new Oferta.Conflito("Confira a seleção e as vagas disponíveis.");
            if (posicao < 0 || posicao > membros.size()) throw new IllegalArgumentException("Posição inválida.");
            membros.add(posicao,p);
        }
        for (int i=0; i<membros.size(); i++) membros.get(i).posicionar(i);
        o.atualizarPlano(true);
    }
    public void confirmar(UUID aluno, UUID id, Long revisao,List<UUID> esperados) {
        titular(aluno);
        var o = minha(aluno,id);
        exigirAberta(o);
        o.verificarPlano(revisao);
        var membros = grupo(o);
        var novos = membros.stream().filter(p -> !p.aceito()).toList();
        if (novos.isEmpty() || !novos.stream().map(Pedido::id).toList().equals(esperados)
                || ocupadas(id)+novos.size()>o.dados().seats().intValueExact())
            throw new Oferta.Conflito("Confira os passageiros selecionados e as vagas.");
        novos.forEach(p -> {
            p.aceitar();
            avisar(p.resumo().user(),o,"Sua vaga foi confirmada.");
        });
        o.atualizarPlano(false);
    }
    public void preco(UUID aluno, UUID id, UUID participante, Long versao, Long centavos, boolean concordar) {
        titular(aluno);
        var o = ofertas.travar(id).orElseThrow();
        var p = pedido(id,participante);
        if (!(concordar ? p.resumo().user() : o.dono()).equals(aluno)) throw new NoSuchElementException();
        exigirAberta(o);
        if (versao == null) throw new IllegalArgumentException("Informe a versão do preço.");
        if (concordar) p.concordar(versao);
        else {
            if (centavos == null) throw new IllegalArgumentException("Informe o novo preço.");
            p.revisar(versao,centavos);
        }
        avisar(concordar?o.dono():p.resumo().user(),o,
                concordar?"O passageiro concordou com o novo preço.":"O preço do pedido foi revisado. Confira e manifeste sua concordância.");
        o.atualizarPlano(false);
    }
    public long percurso(UUID aluno, UUID id, Long revisao, Oferta.Rota rota) {
        titular(aluno);
        var o = minha(aluno,id);
        o.verificarPlano(revisao);
        if (!Set.of("Aberta","Fechada").contains(o.situacao())) throw new Oferta.Conflito("Planejamento encerrado.");
        var pontos = new ArrayList<Oferta.Ponto>();
        pontos.add(o.dados().originPoint());
        grupo(o).forEach(p -> pontos.add(p.resumo().point()));
        pontos.add(o.dados().destinationPoint());
        if (rota == null || pontos.contains(null) || !pontos.equals(rota.points()))
            throw new IllegalArgumentException("Confira os pontos do percurso.");
        o.guardarPercurso(rota);
        return o.revisaoPlano();
    }
    public void combustivel(UUID aluno,UUID id,Long revisao,java.math.BigDecimal valor) {
        titular(aluno);
        var o = minha(aluno,id);
        o.verificarPlano(revisao);
        if (!Set.of("Aberta","Fechada").contains(o.situacao())) throw new Oferta.Conflito("Planejamento encerrado.");
        o.referencia(valor);
    }
    public void pagamento(UUID aluno,UUID id,String modo,Oferta.Pix recebedor) {
        titular(aluno);var o=minha(aluno,id);
        o.pagamento(modo,recebedor);
        for(var p:pedidos.findByOferta(id))if(ATIVOS.contains(p.resumo().status()))
            avisar(p.resumo().user(),o,"A forma de pagamento foi atualizada.");
    }
    public void finalizar(UUID aluno,UUID oferta,UUID id,String acao) {
        boolean desistir = "desistir".equals(acao);
        titular(aluno);
        var o=ofertas.travar(oferta).orElseThrow();
        var p=pedidos.findById(id).orElseThrow();
        var r=p.resumo();
        if(!oferta.equals(r.offer())||!(desistir?r.user():o.dono()).equals(aluno))throw new NoSuchElementException();
        if(!p.aceito()&&!o.partida().isAfter(agora())&&o.situacao().equals("Aberta")){mudar(o,"Fechada",agora());return;}
        if (!Set.of("Aberta","Fechada").contains(o.situacao())) throw new Oferta.Conflito("A viagem já foi encerrada.");
        boolean compunhaRota = p.ordem() != null;
        boolean alterou = !r.status().equals("recusar".equals(acao)?"Recusada":"Cancelada");
        if ("cancelar".equals(acao) && !p.aceito() && !"Cancelada".equals(r.status()))
            throw new Oferta.Conflito("Esta participação ainda não está confirmada.");
        p.finalizar("recusar".equals(acao) ? "Recusada" : "Cancelada");
        if (compunhaRota) o.atualizarPlano(true);
        if (alterou) avisar(desistir?o.dono():r.user(),o,desistir?"O passageiro desistiu da carona.":"Sua participação foi "+p.resumo().status().toLowerCase()+".");
    }
}
