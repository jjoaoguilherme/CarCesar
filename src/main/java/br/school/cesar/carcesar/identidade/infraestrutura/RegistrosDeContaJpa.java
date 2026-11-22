package br.school.cesar.carcesar.identidade.infraestrutura;

import br.school.cesar.carcesar.identidade.aplicacao.RegistrosDeConta;
import br.school.cesar.carcesar.identidade.dominio.Guia;
import jakarta.persistence.*;
import org.springframework.stereotype.Repository;
import java.util.*;

@Repository
class RegistrosDeContaJpa implements RegistrosDeConta {
    @PersistenceContext private EntityManager em;

    public List<Resumo> contas() {
        return em.createQuery("""
                select id,nome,email,confirmado,bloqueado,administrador,
                       (nome <> '' and matricula <> '' and telefone <> '')
                  from Estudante order by lower(nome), email
                """,
                Resumo.class).getResultList();
    }
    public Map<Guia,Guia.Progresso> guias(UUID estudante) {
        var mapa = new EnumMap<Guia, Guia.Progresso>(Guia.class);
        em.createQuery("from RegistroDeGuia where estudante=:id", RegistroDeGuia.class)
                .setParameter("id", estudante).getResultList()
                .forEach(r -> mapa.put(r.guia, new Guia.Progresso(r.passo, r.situacao)));
        return mapa;
    }
    public void guardar(UUID estudante, Guia guia, Guia.Progresso progresso) {
        var registro = em.createQuery("from RegistroDeGuia where estudante=:id and guia=:guia", RegistroDeGuia.class)
                .setParameter("id",estudante).setParameter("guia",guia).getResultList().stream()
                .findFirst().orElseGet(() -> new RegistroDeGuia(estudante,guia));
        registro.passo = progresso.passo();
        registro.situacao = progresso.situacao();
        if (registro.id == null) em.persist(registro);
    }
    public List<Acao> historico(UUID alvo) {
        return em.createQuery("""
                select e.email, a.instante, a.bloqueado, a.motivo from RegistroAdministrativo a
                join Estudante e on e.id=a.autor where a.alvo=:id order by a.id desc
                """, Acao.class).setParameter("id",alvo).getResultList();
    }
    public void auditar(UUID autor, UUID alvo, boolean bloqueado, String motivo) {
        em.persist(new RegistroAdministrativo(autor,alvo,bloqueado,motivo));
    }
}
