package br.school.cesar.carcesar.comunicacao.dominio;
import java.util.UUID;
public record Acontecimento(UUID destinatario, UUID oferta, String texto, String destino) {}
