package br.school.cesar.carcesar.identidade.dominio;

import java.time.Duration;
import java.time.Instant;
import java.util.Locale;
import java.util.UUID;

public class Estudante {
    private UUID id;
    private String email, nome, matricula, telefone, senha;
    private boolean confirmado, administrador, bloqueado;
    private long versaoAcesso;
    private String codigo, recuperacao;
    private Instant codigoAte, ultimoCodigo, recuperacaoAte, ultimaRecuperacao;
    private int errosCodigo;

    protected Estudante() {}

    public Estudante(String email, String nome, String matricula, String telefone, String senhaProtegida) {
        this.email = normalizarEmail(email);
        if (!this.email.matches("[a-z0-9._%+\\-]+@cesar\\.school") || this.email.length() > 254)
            throw new IllegalArgumentException("Use seu e-mail do domínio @cesar.school.");
        atualizarPerfil(nome, matricula, telefone);
        this.id = UUID.randomUUID();
        this.senha = senhaProtegida;
    }

    public void atualizarPerfil(String nome, String matricula, String telefone) {
        String completo = texto(nome, 150);
        String identificacao = texto(matricula, 50);
        String numero = texto(telefone, 25);
        if (!completo.matches("(?U)\\S+(?:\\s+\\S+)+"))
            throw new IllegalArgumentException("Informe nome e sobrenome.");
        if (!numero.matches("[+0-9 ().-]+") || !numero.replaceAll("\\D", "").matches("(?:55)?[0-9]{10,11}"))
            throw new IllegalArgumentException("Informe um telefone válido com DDD.");
        this.nome = completo;
        this.matricula = identificacao;
        this.telefone = numero.replaceAll("\\D", "");
    }

    public boolean administrador() { return administrador; }
    public boolean bloqueado() { return bloqueado; }
    public void definirBloqueio(boolean novo) { bloqueado = novo; }
    public void promover() {
        if (!confirmado || bloqueado) throw new IllegalStateException("É necessária uma conta confirmada e ativa.");
        administrador = true;
    }

    public static String normalizarEmail(String email) {
        return email == null ? "" : email.strip().toLowerCase(Locale.ROOT);
    }

    private static String texto(String valor, int maximo) {
        if (valor == null || valor.isBlank() || valor.strip().length() > maximo)
            throw new IllegalArgumentException("Confira os dados obrigatórios do cadastro.");
        return valor.strip();
    }

    public boolean podeEnviarCodigo(Instant agora) {
        return !confirmado && (ultimoCodigo == null || !agora.isBefore(ultimoCodigo.plusSeconds(60)));
    }

    public void emitirCodigo(String protegido, Instant agora) {
        codigo = protegido;
        ultimoCodigo = agora;
        codigoAte = agora.plus(Duration.ofMinutes(15));
        errosCodigo = 0;
    }

    public boolean aceitaTentativa(Instant agora) {
        return !confirmado && codigo != null && errosCodigo < 5 && agora.isBefore(codigoAte);
    }

    public void errarCodigo() { errosCodigo++; }

    public void confirmar() {
        confirmado = true;
        codigo = null;
        codigoAte = null;
        versaoAcesso++;
    }

    public boolean podeRecuperar(Instant agora) {
        return ultimaRecuperacao == null || !agora.isBefore(ultimaRecuperacao.plusSeconds(60));
    }

    public void iniciarRecuperacao(String resumo, Instant agora) {
        recuperacao = resumo;
        ultimaRecuperacao = agora;
        recuperacaoAte = agora.plus(Duration.ofMinutes(20));
    }

    public boolean recuperacaoValida(String resumo, Instant agora) {
        return resumo.equals(recuperacao) && recuperacaoAte != null && agora.isBefore(recuperacaoAte);
    }

    public void redefinirSenha(String protegida) {
        senha = protegida;
        recuperacao = null;
        recuperacaoAte = null;
        versaoAcesso++;
    }

    public UUID id() { return id; }
    public String email() { return email; }
    public String nome() { return nome; }
    public String matricula() { return matricula; }
    public String telefone() { return telefone; }
    public String senha() { return senha; }
    public String codigo() { return codigo; }
    public boolean confirmado() { return confirmado; }
    public long versaoAcesso() { return versaoAcesso; }
}
