package br.school.cesar.carcesar.identidade.dominio;

public enum Guia {
    PASSAGEIRO(4), MOTORISTA(5), TOUR_PASSAGEIRO(1), TOUR_MOTORISTA(1);
    private final int passos;
    Guia(int passos) { this.passos = passos; }
    public enum Situacao { EM_ANDAMENTO, DISPENSADO, CONCLUIDO }
    public record Progresso(int passo, Situacao situacao) {}

    public Progresso registrar(Progresso anterior, Progresso novo) {
        if (novo == null || novo.situacao() == null || novo.passo() < 0 || novo.passo() >= passos)
            throw new IllegalArgumentException("Passo de guia inválido.");
        if (anterior != null && (anterior.situacao() == Situacao.CONCLUIDO ||
                anterior.situacao() == Situacao.DISPENSADO && novo.situacao() == Situacao.EM_ANDAMENTO))
            return anterior;
        return novo;
    }
}
