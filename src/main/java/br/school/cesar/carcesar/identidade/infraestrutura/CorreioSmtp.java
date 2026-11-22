package br.school.cesar.carcesar.identidade.infraestrutura;

import br.school.cesar.carcesar.identidade.aplicacao.Correio;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.context.annotation.Profile;
import org.springframework.mail.SimpleMailMessage;
import org.springframework.mail.javamail.JavaMailSender;
import org.springframework.stereotype.Component;

@Component
@Profile("!dev & !test")
class CorreioSmtp implements Correio {
    private final JavaMailSender smtp;
    private final String remetente;

    CorreioSmtp(JavaMailSender smtp, @Value("${CARCESAR_REMETENTE:}") String remetente) {
        this.smtp = smtp;
        this.remetente = remetente;
    }

    public void enviar(String email, String assunto, String mensagem) {
        if (remetente.isBlank()) throw new IllegalStateException("Configure CARCESAR_REMETENTE.");
        var carta = new SimpleMailMessage();
        carta.setFrom(remetente);
        carta.setTo(email);
        carta.setSubject(assunto);
        carta.setText(mensagem);
        smtp.send(carta);
    }
}
