package br.school.cesar.carcesar.identidade.aplicacao;

import java.util.UUID;
import br.school.cesar.carcesar.identidade.dominio.Estudante;

class AlteracaoDeAcesso implements AlterarSituacao {
    private final Contas contas;
    AlteracaoDeAcesso(Contas contas) { this.contas = contas; }

    public boolean executar(UUID autor, UUID alvo, boolean bloquear, String motivo) {
        if (autor.equals(alvo)) throw new IllegalArgumentException("Escolha outra conta para alterar o acesso.");
        if (motivo == null || motivo.isBlank() || motivo.strip().length() > 300)
            throw new IllegalArgumentException("Informe um motivo de até 300 caracteres.");
        // Uma ordem de bloqueio estável também cobre operações simultâneas entre administradores.
        boolean autorPrimeiro = autor.compareTo(alvo) < 0;
        var primeira = travar(autorPrimeiro ? autor : alvo);
        var segunda = travar(autorPrimeiro ? alvo : autor);
        var responsavel = autorPrimeiro ? primeira : segunda;
        var estudante = autorPrimeiro ? segunda : primeira;
        if (!responsavel.administrador() || responsavel.bloqueado() || !responsavel.confirmado())
            throw new PerfilEGuias.AcessoRestrito();
        if (estudante.bloqueado() == bloquear) return false;
        estudante.definirBloqueio(bloquear);
        return true;
    }
    private Estudante travar(UUID id) {
        return contas.bloquear(id).orElseThrow(() -> new java.util.NoSuchElementException("Conta indisponível."));
    }
}
