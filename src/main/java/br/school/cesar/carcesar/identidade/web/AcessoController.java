package br.school.cesar.carcesar.identidade.web;

import br.school.cesar.carcesar.identidade.aplicacao.Acesso;
import br.school.cesar.carcesar.identidade.dominio.Estudante;
import jakarta.servlet.http.HttpServletRequest;
import java.util.*;
import org.slf4j.LoggerFactory;
import org.springframework.dao.DataIntegrityViolationException;
import org.springframework.http.*;
import org.springframework.web.bind.annotation.*;

@RestController
@RequestMapping("/api/acesso")
class AcessoController {
    private final Acesso acesso;
    AcessoController(Acesso acesso) { this.acesso = acesso; }

    record Perfil(UUID id, String email, String nome, String matricula, String telefone, boolean confirmado, boolean administrador, boolean bloqueado) {
        static Perfil de(Estudante e) { return new Perfil(e.id(), e.email(), e.nome(), e.matricula(), e.telefone(), e.confirmado(), e.administrador(), e.bloqueado()); }
    }
    record Login(String email, String senha) {}
    record Email(String email) {}
    record Codigo(String codigo) {}
    record NovaSenha(String token, String senha) {}

    @PostMapping("/cadastro") @ResponseStatus(HttpStatus.CREATED)
    Perfil cadastrar(@RequestBody Acesso.Cadastro dados, HttpServletRequest req) {
        return iniciar(req, acesso.cadastrar(dados));
    }
    @PostMapping("/login")
    Perfil entrar(@RequestBody Login dados, HttpServletRequest req) {
        return iniciar(req, acesso.entrar(dados.email(), dados.senha()));
    }
    private Perfil iniciar(HttpServletRequest req, Estudante estudante) {
        Sessao.iniciar(req, estudante);
        return Perfil.de(estudante);
    }
    @GetMapping("/sessao")
    Perfil atual(@RequestAttribute Estudante estudante) { return Perfil.de(estudante); }

    @PostMapping("/confirmacao")
    Perfil confirmar(@RequestBody Codigo dados, @RequestAttribute Estudante estudante, HttpServletRequest req) {
        var conta = acesso.confirmar(estudante.id(), estudante.versaoAcesso(), dados.codigo())
                .orElseThrow(() -> new IllegalArgumentException("Código inválido ou expirado. Confira o e-mail ou peça outro código."));
        return iniciar(req, conta);
    }
    @PostMapping("/reenvio") @ResponseStatus(HttpStatus.NO_CONTENT)
    void reenviar(@RequestAttribute Estudante estudante) { acesso.reenviar(estudante.id(), estudante.versaoAcesso()); }

    @PostMapping("/recuperacao") @ResponseStatus(HttpStatus.ACCEPTED)
    void recuperar(@RequestBody Email dados) {
        try { acesso.recuperar(dados.email()); }
        catch (Acesso.FalhaDeEntrega e) {
            LoggerFactory.getLogger(AcessoController.class).warn("Falha na entrega de e-mail de recuperação. Confira o transporte configurado.");
        }
    }
    @PostMapping("/redefinicao") @ResponseStatus(HttpStatus.NO_CONTENT)
    void redefinir(@RequestBody NovaSenha dados, HttpServletRequest req) {
        acesso.redefinir(dados.token(), dados.senha());
        Sessao.sair(req);
    }
    @PostMapping("/logout") @ResponseStatus(HttpStatus.NO_CONTENT)
    void sair(HttpServletRequest req) { Sessao.sair(req); }

    @ExceptionHandler(IllegalArgumentException.class) @ResponseStatus(HttpStatus.BAD_REQUEST)
    Map<String,String> invalido(IllegalArgumentException e) { return Map.of("message", e.getMessage()); }
    @ExceptionHandler(Acesso.CredenciaisInvalidas.class) @ResponseStatus(HttpStatus.UNAUTHORIZED)
    Map<String,String> negado() { return Map.of("message","E-mail ou senha inválidos."); }
    @ExceptionHandler({Acesso.Duplicado.class, DataIntegrityViolationException.class}) @ResponseStatus(HttpStatus.CONFLICT)
    Map<String,String> duplicado() { return Map.of("message","Já existe um cadastro com esse e-mail."); }
    @ExceptionHandler(Acesso.ReenvioLimitado.class) @ResponseStatus(HttpStatus.TOO_MANY_REQUESTS)
    Map<String,String> aguarde() { return Map.of("message","Aguarde um minuto antes de solicitar outro código."); }
    @ExceptionHandler(Acesso.FalhaDeEntrega.class) @ResponseStatus(HttpStatus.SERVICE_UNAVAILABLE)
    Map<String,String> entrega() { return Map.of("message","Não foi possível enviar o e-mail. Tente novamente."); }
}
