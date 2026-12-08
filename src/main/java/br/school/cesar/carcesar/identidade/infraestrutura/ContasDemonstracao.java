package br.school.cesar.carcesar.identidade.infraestrutura;

import br.school.cesar.carcesar.identidade.aplicacao.Contas;
import br.school.cesar.carcesar.identidade.dominio.Estudante;
import org.springframework.boot.ApplicationArguments;
import org.springframework.boot.ApplicationRunner;
import org.springframework.context.annotation.Profile;
import org.springframework.security.crypto.password.Pbkdf2PasswordEncoder;
import org.springframework.stereotype.Component;
import org.springframework.transaction.annotation.Transactional;

@Component
@Profile("dev")
public class ContasDemonstracao implements ApplicationRunner {
    private final Contas contas;
    public ContasDemonstracao(Contas contas) { this.contas = contas; }

    @Override
    @Transactional
    public void run(ApplicationArguments args) {
        criar("demo.motorista@cesar.school", "Motorista Demonstração", "DEMO01", "Motorista-Demo-01");
        criar("demo.passageiro@cesar.school", "Passageiro Demonstração", "DEMO02", "Passageiro-Demo-02");
    }

    private void criar(String email, String nome, String matricula, String senha) {
        if (contas.porEmail(email).isPresent()) return;
        var encoder = Pbkdf2PasswordEncoder.defaultsForSpringSecurity_v5_8();
        var conta = new Estudante(email, nome, matricula, "81900000000", encoder.encode(senha));
        conta.confirmar();
        contas.cadastrar(conta);
    }
}
