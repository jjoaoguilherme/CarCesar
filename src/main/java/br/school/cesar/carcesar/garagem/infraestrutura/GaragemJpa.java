package br.school.cesar.carcesar.garagem.infraestrutura;

import br.school.cesar.carcesar.garagem.aplicacao.RegistrosDeGaragem;
import br.school.cesar.carcesar.garagem.dominio.*;
import jakarta.persistence.*;
import org.springframework.stereotype.Repository;
import java.util.*;

@Repository
class GaragemJpa implements RegistrosDeGaragem {
    @PersistenceContext private EntityManager em;
    public List<Veiculo> veiculos(UUID dono) {
        return em.createQuery("from Veiculo where dono=:dono order by modelo, placa, id", Veiculo.class)
                .setParameter("dono",dono).getResultList();
    }
    private static final String MEUS_ABASTECIMENTOS = """
            select a from Abastecimento a, Veiculo v where v.id=a.veiculo and v.dono=:dono
            """;
    public List<Abastecimento> abastecimentos(UUID dono) {
        return em.createQuery(MEUS_ABASTECIMENTOS+" order by a.dataCompra desc, a.ordem desc",Abastecimento.class)
                .setParameter("dono",dono).getResultList();
    }
    public Optional<Veiculo> veiculo(UUID dono, UUID id) {
        return em.createQuery("from Veiculo where dono=:dono and id=:id",Veiculo.class)
                .setParameter("dono",dono).setParameter("id",id).getResultList().stream().findFirst();
    }
    public Optional<Abastecimento> abastecimento(UUID dono, UUID id) {
        return em.createQuery(MEUS_ABASTECIMENTOS+" and a.id=:id",Abastecimento.class)
                .setParameter("dono",dono).setParameter("id",id).getResultList().stream().findFirst();
    }
    public void adicionar(Veiculo v) { em.persist(v); }
    public void adicionar(Abastecimento a) { em.persist(a); }
    public void excluir(Abastecimento a) { em.remove(a); }
    public int vagasEmUso(UUID veiculo) {
        int anteriores = em.createQuery("select coalesce(max(vagas),0) from UsoDeVeiculo where veiculo=:id",Integer.class)
                .setParameter("id",veiculo).getSingleResult();
        int atuais = em.createQuery("select coalesce(max(vagas),0) from Oferta where veiculo=:id and situacao in ('Aberta','Fechada','Em andamento')",Integer.class)
                .setParameter("id",veiculo).getSingleResult();
        return Math.max(anteriores,atuais);
    }
    public void vincular(UUID dono, UUID oferta, UUID veiculo, int vagas) {
        var uso = em.find(UsoDeVeiculo.class,oferta);
        boolean novo = uso == null;
        if (novo) {
            uso = new UsoDeVeiculo(oferta);
        } else if (veiculo(dono,uso.veiculo).isEmpty()) {
            throw new NoSuchElementException();
        }
        uso.veiculo = veiculo;
        uso.vagas = vagas;
        if (novo) em.persist(uso);
    }
    public void desvincular(UUID dono, UUID oferta) {
        em.createQuery("delete from UsoDeVeiculo where oferta=:oferta and veiculo in (select id from Veiculo where dono=:dono)")
                .setParameter("oferta",oferta).setParameter("dono",dono).executeUpdate();
    }
    public List<UUID> ofertasVinculadas(UUID dono) {
        return em.createQuery("select u.oferta from UsoDeVeiculo u, Veiculo v where v.id=u.veiculo and v.dono=:dono",UUID.class)
                .setParameter("dono",dono).getResultList();
    }
}
