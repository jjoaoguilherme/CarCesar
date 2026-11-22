package br.school.cesar.carcesar.identidade.aplicacao;

import br.school.cesar.carcesar.identidade.dominio.*;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import java.util.*;

@Service
@Transactional
public class PerfilEGuias {
    private final Contas contas;
    private final RegistrosDeConta registros;
    public PerfilEGuias(Contas contas, RegistrosDeConta registros) {
        this.contas = contas;
        this.registros = registros;
    }
    private Estudante titular(UUID id) {
        var conta = contas.bloquear(id).orElseThrow();
        if (!conta.confirmado() || conta.bloqueado()) throw new AcessoRestrito();
        return conta;
    }
    public static class AcessoRestrito extends RuntimeException {}
    public Estudante editar(UUID id, String nome, String matricula, String telefone) {
        var conta = titular(id);
        conta.atualizarPerfil(nome, matricula, telefone);
        return conta;
    }
    @Transactional(readOnly = true)
    public Map<Guia, Guia.Progresso> consultarGuias(UUID id) { return registros.guias(id); }
    public Guia.Progresso registrar(UUID id, Guia guia, Guia.Progresso novo) {
        titular(id);
        var anterior = registros.guias(id).get(guia);
        var resultado = guia.registrar(anterior, novo);
        if (!resultado.equals(anterior)) registros.guardar(id, guia, resultado);
        return resultado;
    }
}
