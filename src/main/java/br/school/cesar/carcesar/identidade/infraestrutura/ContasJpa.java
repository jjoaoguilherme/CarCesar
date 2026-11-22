package br.school.cesar.carcesar.identidade.infraestrutura;

import br.school.cesar.carcesar.identidade.aplicacao.Contas;
import br.school.cesar.carcesar.identidade.dominio.Estudante;
import jakarta.persistence.*;
import java.util.Optional;
import java.util.UUID;
import org.springframework.stereotype.Repository;

@Repository
class ContasJpa implements Contas {
    @PersistenceContext private EntityManager em;

    public void cadastrar(Estudante estudante) {
        em.persist(estudante);
        em.flush();
    }
    public Optional<Estudante> procurar(UUID id) {
        return Optional.ofNullable(em.find(Estudante.class, id));
    }
    public Optional<Estudante> bloquear(UUID id) {
        return Optional.ofNullable(em.find(Estudante.class, id, LockModeType.PESSIMISTIC_WRITE));
    }
    public Optional<Estudante> porEmail(String email) {
        return em.createQuery("from Estudante where email = :valor", Estudante.class)
                .setParameter("valor", email).setLockMode(LockModeType.PESSIMISTIC_WRITE).getResultList().stream().findFirst();
    }
    public Optional<Estudante> porRecuperacao(String resumo) {
        return em.createQuery("from Estudante where recuperacao = :valor", Estudante.class)
                .setParameter("valor", resumo).setLockMode(LockModeType.PESSIMISTIC_WRITE).getResultList().stream().findFirst();
    }
}
