package br.school.cesar.carcesar.caronas.aplicacao;

import br.school.cesar.carcesar.caronas.dominio.Pedido;
import org.springframework.data.jpa.repository.*;
import org.springframework.data.repository.Repository;
import java.util.*;

public interface Pedidos extends Repository<Pedido,UUID> {
    Pedido save(Pedido pedido);
    Optional<Pedido> findById(UUID id);
    boolean existsByOfertaAndPassageiroAndSituacaoIn(UUID oferta,UUID passageiro,List<String> situacoes);
    boolean existsByOfertaAndSituacaoIn(UUID oferta,List<String> situacoes);
    @Query("from Pedido p where p.passageiro=:aluno or p.oferta in (select o.id from Oferta o where o.dono=:aluno) order by p.criado,p.id")
    List<Pedido> visiveis(UUID aluno);
    @Modifying @Query("update Pedido set situacao=:destino where oferta=:oferta and situacao='Pendente'")
    void encerrar(UUID oferta,String destino);
}
