package br.school.cesar.carcesar;

import org.springframework.boot.SpringApplication;
import org.springframework.boot.WebApplicationType;
import br.school.cesar.carcesar.identidade.aplicacao.Acesso;
import org.springframework.boot.autoconfigure.SpringBootApplication;

@SpringBootApplication
public class CarCesarApplication {
    public static void main(String[] args) {
        if (args.length == 2 && args[0].equals("promover-admin")) {
            var app = new SpringApplication(CarCesarApplication.class);
            app.setWebApplicationType(WebApplicationType.NONE);
            try (var contexto = app.run()) {
                contexto.getBean(Acesso.class).promoverAdministrador(args[1]);
                System.out.println("Conta administrativa configurada.");
            }
            return;
        }
        SpringApplication.run(CarCesarApplication.class, args);
    }
}
