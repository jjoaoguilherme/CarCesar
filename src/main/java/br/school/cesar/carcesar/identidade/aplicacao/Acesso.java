package br.school.cesar.carcesar.identidade.aplicacao;

import br.school.cesar.carcesar.identidade.dominio.Estudante;
import java.nio.charset.StandardCharsets;
import java.security.*;
import java.time.Instant;
import java.util.*;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.security.crypto.password.Pbkdf2PasswordEncoder;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

@Service
@Transactional
public class Acesso {
    public record Cadastro(String email, String nome, String matricula, String telefone, String senha) {}
    public static class Duplicado extends RuntimeException {}
    public static class ReenvioLimitado extends RuntimeException {}
    public static class CredenciaisInvalidas extends RuntimeException {}
    public static class FalhaDeEntrega extends RuntimeException {
        FalhaDeEntrega(RuntimeException causa) { super(causa); }
    }

    private final Contas contas;
    private final Correio correio;
    private final String url;
    private final SecureRandom sorteio = new SecureRandom();
    private final Pbkdf2PasswordEncoder senhas = Pbkdf2PasswordEncoder.defaultsForSpringSecurity_v5_8();
    private final String senhaNeutra = senhas.encode(UUID.randomUUID().toString());

    public Acesso(Contas contas, Correio correio, @Value("${carcesar.url}") String url) {
        this.contas = contas;
        this.correio = correio;
        this.url = url.replaceFirst("/+$", "");
    }

    public Estudante cadastrar(Cadastro dados) {
        validarSenha(dados.senha());
        var estudante = new Estudante(dados.email(), dados.nome(), dados.matricula(), dados.telefone(), senhas.encode(dados.senha()));
        if (contas.porEmail(estudante.email()).isPresent()) throw new Duplicado();
        contas.cadastrar(estudante);
        enviarCodigo(estudante);
        return estudante;
    }

    public void promoverAdministrador(String email) {
        contas.porEmail(Estudante.normalizarEmail(email))
                .orElseThrow(() -> new IllegalArgumentException("Conta não encontrada."))
                .promover();
    }

    private void enviarCodigo(Estudante estudante) {
        String codigo = "%08d".formatted(sorteio.nextInt(100_000_000));
        estudante.emitirCodigo(senhas.encode(codigo), Instant.now());
        entregar(estudante.email(), "Confirme seu e-mail no CarCesar",
                "Digite este código na página de confirmação do CarCesar: " + codigo + "\nO código é válido por 15 minutos.");
    }

    private void entregar(String email, String assunto, String mensagem) {
        try { correio.enviar(email, assunto, mensagem); }
        catch (RuntimeException e) { throw new FalhaDeEntrega(e); }
    }

    public Estudante entrar(String email, String senha) {
        if (senha == null || senha.isEmpty() || senha.length() > 128) throw new CredenciaisInvalidas();
        var conta = contas.porEmail(Estudante.normalizarEmail(email));
        boolean correta = senhas.matches(senha, conta.map(Estudante::senha).orElse(senhaNeutra));
        if (!correta || conta.isEmpty()) throw new CredenciaisInvalidas();
        return conta.get();
    }

    @Transactional(readOnly = true)
    public Optional<Estudante> consultar(UUID id, long versao) {
        return contas.procurar(id).filter(c -> c.versaoAcesso() == versao);
    }

    private Estudante paraAlterar(UUID id, long versao) {
        return contas.bloquear(id).filter(c -> c.versaoAcesso() == versao).orElseThrow(CredenciaisInvalidas::new);
    }

    public void reenviar(UUID id, long versao) {
        var conta = paraAlterar(id, versao);
        if (!conta.podeEnviarCodigo(Instant.now())) throw new ReenvioLimitado();
        enviarCodigo(conta);
    }

    public Optional<Estudante> confirmar(UUID id, long versao, String codigo) {
        var conta = paraAlterar(id, versao);
        if (!conta.aceitaTentativa(Instant.now())) return Optional.empty();
        if (codigo == null || !codigo.matches("[0-9]{8}") || !senhas.matches(codigo, conta.codigo())) {
            conta.errarCodigo();
            return Optional.empty();
        }
        conta.confirmar();
        return Optional.of(conta);
    }

    public void recuperar(String email) {
        var candidato = contas.porEmail(Estudante.normalizarEmail(email));
        Instant agora = Instant.now();
        if (candidato.isEmpty() || !candidato.get().podeRecuperar(agora)) return;
        var conta = candidato.get();
        byte[] bytes = new byte[32];
        sorteio.nextBytes(bytes);
        String token = Base64.getUrlEncoder().withoutPadding().encodeToString(bytes);
        conta.iniciarRecuperacao(resumir(token), agora);
        entregar(conta.email(), "Redefinição de senha do CarCesar",
                "Abra o link em até 20 minutos para escolher sua nova senha:\n" + url + "/#redefinir/" + token);
    }

    public void redefinir(String token, String senha) {
        validarSenha(senha);
        if (token == null || !token.matches("[a-zA-Z0-9_-]{43}")) throw linkInvalido();
        String resumo = resumir(token);
        var conta = contas.porRecuperacao(resumo)
                .filter(c -> c.recuperacaoValida(resumo, Instant.now())).orElseThrow(Acesso::linkInvalido);
        conta.redefinirSenha(senhas.encode(senha));
    }

    private static IllegalArgumentException linkInvalido() {
        return new IllegalArgumentException("O link expirou ou já foi utilizado. Solicite outro.");
    }
    private static void validarSenha(String senha) {
        if (senha == null || senha.isBlank() || senha.length() < 10 || senha.length() > 128)
            throw new IllegalArgumentException("Use uma senha com 10 a 128 caracteres.");
    }
    private static String resumir(String token) {
        try {
            return HexFormat.of().formatHex(MessageDigest.getInstance("SHA-256").digest(token.getBytes(StandardCharsets.US_ASCII)));
        } catch (NoSuchAlgorithmException e) { throw new IllegalStateException(e); }
    }
}
