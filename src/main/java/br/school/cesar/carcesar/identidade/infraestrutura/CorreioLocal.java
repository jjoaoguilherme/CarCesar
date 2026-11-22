package br.school.cesar.carcesar.identidade.infraestrutura;

import br.school.cesar.carcesar.identidade.aplicacao.Correio;
import java.io.IOException;
import java.io.UncheckedIOException;
import java.nio.file.*;
import java.util.UUID;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.context.annotation.Profile;
import org.springframework.stereotype.Component;

@Component
@Profile("dev")
class CorreioLocal implements Correio {
    private final Path pasta;
    CorreioLocal(@Value("${CARCESAR_CAIXA_LOCAL:data/caixa-local}") Path pasta) { this.pasta = pasta; }

    public void enviar(String email, String assunto, String mensagem) {
        try {
            Files.createDirectories(pasta);
            Files.writeString(pasta.resolve(UUID.randomUUID() + ".txt"),
                    "Para: " + email + "\nAssunto: " + assunto + "\n\n" + mensagem, StandardOpenOption.CREATE_NEW);
        } catch (IOException e) {
            throw new UncheckedIOException("Falha na caixa de desenvolvimento.", e);
        }
    }
}
