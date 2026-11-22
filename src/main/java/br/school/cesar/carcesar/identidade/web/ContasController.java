package br.school.cesar.carcesar.identidade.web;

import br.school.cesar.carcesar.identidade.aplicacao.*;
import br.school.cesar.carcesar.identidade.dominio.*;
import org.springframework.http.HttpStatus;
import org.springframework.web.bind.annotation.*;
import java.util.*;

@RestController
@RequestMapping("/api")
class ContasController {
    private final PerfilEGuias perfis;
    private final RegistrosDeConta registros;
    private final AlterarSituacao situacoes;
    ContasController(PerfilEGuias perfis, RegistrosDeConta registros, AlterarSituacao situacoes) {
        this.perfis = perfis;
        this.registros = registros;
        this.situacoes = situacoes;
    }
    record Edicao(String nome, String matricula, String telefone) {}
    record Decisao(Boolean bloqueado, String motivo) {}

    @PutMapping("/perfil")
    AcessoController.Perfil editar(@RequestAttribute Estudante estudante, @RequestBody Edicao dados) {
        return AcessoController.Perfil.de(perfis.editar(estudante.id(),dados.nome(),dados.matricula(),dados.telefone()));
    }
    @GetMapping("/perfil/guias")
    Map<Guia,Guia.Progresso> guias(@RequestAttribute Estudante estudante) {
        return perfis.consultarGuias(estudante.id());
    }
    @PutMapping("/perfil/guias/{guia}")
    Guia.Progresso registrar(@RequestAttribute Estudante estudante, @PathVariable Guia guia, @RequestBody Guia.Progresso dados) {
        return perfis.registrar(estudante.id(),guia,dados);
    }

    private static void exigirAdministrador(Estudante e) {
        if (!e.administrador() || !e.confirmado() || e.bloqueado()) throw new PerfilEGuias.AcessoRestrito();
    }
    @GetMapping("/admin/contas")
    List<RegistrosDeConta.Resumo> listar(@RequestAttribute Estudante estudante) {
        exigirAdministrador(estudante);
        return registros.contas();
    }
    @GetMapping("/admin/contas/{id}/guias")
    Map<Guia,Guia.Progresso> guiasDaConta(@RequestAttribute Estudante estudante, @PathVariable UUID id) {
        exigirAdministrador(estudante);
        return perfis.consultarGuias(id);
    }
    @GetMapping("/admin/contas/{id}/historico")
    List<RegistrosDeConta.Acao> historico(@RequestAttribute Estudante estudante, @PathVariable UUID id) {
        exigirAdministrador(estudante);
        return registros.historico(id);
    }
    @PutMapping("/admin/contas/{id}/situacao") @ResponseStatus(HttpStatus.NO_CONTENT)
    void decidir(@RequestAttribute Estudante estudante, @PathVariable UUID id, @RequestBody Decisao dados) {
        exigirAdministrador(estudante);
        if (dados.bloqueado() == null) throw new IllegalArgumentException("Informe a situação desejada.");
        situacoes.executar(estudante.id(), id, dados.bloqueado(), dados.motivo());
    }
    @ExceptionHandler(IllegalArgumentException.class) @ResponseStatus(HttpStatus.BAD_REQUEST)
    Map<String,String> invalido(IllegalArgumentException e) { return Map.of("message",e.getMessage()); }
    @ExceptionHandler(PerfilEGuias.AcessoRestrito.class) @ResponseStatus(HttpStatus.FORBIDDEN)
    Map<String,String> negado() { return Map.of("message","Sua conta não pode realizar esta operação."); }
    @ExceptionHandler(NoSuchElementException.class) @ResponseStatus(HttpStatus.NOT_FOUND)
    Map<String,String> ausente() { return Map.of("message","Conta não encontrada."); }
}
