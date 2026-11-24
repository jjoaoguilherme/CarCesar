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
    @JdbcTypeCode(SqlTypes.JSON) private Oferta.Ponto ponto;
    protected Pedido() {}
    public Pedido(UUID id,Oferta o,UUID passageiro,String nome,String parada,Oferta.Ponto ponto) {
        this.id=id; this.oferta=o.id(); this.passageiro=passageiro; this.nome=nome;
        this.parada=Oferta.texto(parada,250); this.ponto=ponto; this.preco=o.preco(); criado=Instant.now(); situacao="Pendente";
    }
    public void finalizar(String destino) {
        if(destino.equals(situacao))return;
        if(!"Pendente".equals(situacao))throw new Oferta.Conflito("O pedido já foi encerrado.");
        situacao=destino;
    }
    public record Resumo(UUID id,UUID offer,UUID user,String name,String parada,Oferta.Ponto point,String status,long quotedPrice,Instant created) {}
    public Resumo resumo(){return new Resumo(id,oferta,passageiro,nome,parada,ponto,situacao,preco,criado);}
}
