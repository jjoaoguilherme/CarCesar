package br.school.cesar.carcesar.caronas.dominio;

import jakarta.persistence.*;
import java.time.Instant;
import java.util.UUID;
import org.hibernate.annotations.JdbcTypeCode;
import org.hibernate.type.SqlTypes;

@Entity
public class Pedido {
    @Id private UUID id;
    @Version private Long versao;
    private UUID oferta, passageiro;
    private String nome, parada, situacao;
    private long preco;
    private Instant criado;
    private Integer ordem;
    private long versaoPreco;
    private boolean concordou = true;
    @JdbcTypeCode(SqlTypes.JSON) private java.util.List<Revisao> historico = new java.util.ArrayList<>();
    public record Revisao(long versao, long anterior, long novo, Instant quando) {}

    public void revisar(long esperado, long novo) {
        exigirPendente();
        verificarPreco(esperado);
        if (novo <= 0 || novo > 9999999999L || novo == preco)
            throw new IllegalArgumentException("Informe um preço positivo e diferente do atual.");
        historico.add(new Revisao(++versaoPreco, preco, novo, Instant.now()));
        preco = novo;
        concordou = false;
    }
    public void concordar(long esperado) {
        exigirPendente();
        verificarPreco(esperado);
        concordou = true;
    }
    private void verificarPreco(long esperado) {
        if (esperado != versaoPreco) throw new Oferta.Conflito("O preço mudou. Atualize o pedido.");
    }
    public void exigirPendente() {
        if (!"Pendente".equals(situacao)) throw new Oferta.Conflito("O pedido já foi encerrado.");
    }
    public void aceitar() {
        exigirPendente();
        if (!concordou) throw new Oferta.Conflito("Aguarde a concordância do passageiro com o novo preço.");
        situacao = "Aceita";
    }
    public void posicionar(Integer posicao) { ordem = posicao; }
    public UUID id() { return id; }
    public Integer ordem() { return ordem; }
    public boolean aceito() { return "Aceita".equals(situacao); }

    @JdbcTypeCode(SqlTypes.JSON) private Oferta.Ponto ponto;
    protected Pedido() {}
    public Pedido(UUID id,Oferta o,UUID passageiro,String nome,String parada,Oferta.Ponto ponto) {
        this.id=id; this.oferta=o.id(); this.passageiro=passageiro; this.nome=nome;
        this.parada=Oferta.texto(parada,250); this.ponto=ponto; this.preco=o.preco(); criado=Instant.now(); situacao="Pendente";
    }
    public void finalizar(String destino) {
        if(destino.equals(situacao))return;
        if (!(aceito() && destino.equals("Cancelada"))) exigirPendente();
        ordem = null;
        situacao=destino;
    }
    public record Resumo(UUID id,UUID offer,UUID user,String name,String parada,Oferta.Ponto point,String status,long quotedPrice,Instant created,Integer order,long priceVersion,boolean agreed,java.util.List<Revisao> revisions) {}
    public Resumo resumo(){return new Resumo(id,oferta,passageiro,nome,parada,ponto,situacao,preco,criado,ordem,versaoPreco,concordou,java.util.List.copyOf(historico));}
}
