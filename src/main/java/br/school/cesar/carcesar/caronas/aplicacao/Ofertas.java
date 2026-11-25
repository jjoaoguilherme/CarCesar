package br.school.cesar.carcesar.caronas.aplicacao;

import br.school.cesar.carcesar.caronas.dominio.Oferta;
import java.time.LocalDateTime;
import java.util.*;
import jakarta.persistence.LockModeType;
import org.springframework.data.jpa.repository.*;
import org.springframework.data.repository.Repository;

public interface Ofertas extends Repository<Oferta,UUID> {
    Oferta saveAndFlush(Oferta oferta);
    @Lock(LockModeType.PESSIMISTIC_WRITE)
    @Query("from Oferta where id=:id") Optional<Oferta> travar(UUID id);
    @Query("select id from Oferta where situacao='Aberta' and partida<=:agora order by id")
    List<UUID> vencidas(LocalDateTime agora);
    @Query("from Oferta o where o.dono=:aluno or o.situacao='Aberta' or o.id in (select p.oferta from Pedido p where p.passageiro=:aluno) order by o.partida,o.id")
    List<Oferta> visiveis(UUID aluno);
}
