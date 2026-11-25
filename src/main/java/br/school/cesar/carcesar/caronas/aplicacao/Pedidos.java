package br.school.cesar.carcesar.caronas.aplicacao;

import br.school.cesar.carcesar.caronas.dominio.Pedido;
import org.springframework.data.jpa.repository.*;
import org.springframework.data.repository.Repository;
import java.util.*;

public interface Pedidos extends Repository<Pedido,UUID> {
    interface Ocupacao { UUID getOferta(); Long getTotal(); }
    @Query("select p.oferta as oferta, count(p) as total from Pedido p where p.situacao='Aceita' group by p.oferta")
    List<Ocupacao> ocupacao();
    int countByOfertaAndSituacao(UUID oferta,String situacao);
    List<Pedido> findByOfertaAndOrdemIsNotNullOrderByOrdemAsc(UUID oferta);
    List<Pedido> findByOferta(UUID oferta);
    Pedido save(Pedido pedido);
    Optional<Pedido> findById(UUID id);
    boolean existsByOfertaAndPassageiroAndSituacaoIn(UUID oferta,UUID passageiro,List<String> situacoes);
    boolean existsByOfertaAndSituacaoIn(UUID oferta,List<String> situacoes);
    @Query("from Pedido p where p.passageiro=:aluno or p.oferta in (select o.id from Oferta o where o.dono=:aluno) order by p.criado,p.id")
    List<Pedido> visiveis(UUID aluno);
    @Modifying @Query("update Pedido set situacao=:destino, ordem=null where oferta=:oferta and (situacao='Pendente' or (:destino='Cancelada' and situacao='Aceita'))")
    void encerrar(UUID oferta,String destino);
}
