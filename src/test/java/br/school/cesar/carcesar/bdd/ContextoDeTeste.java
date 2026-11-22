package br.school.cesar.carcesar.bdd;

import io.cucumber.spring.CucumberContextConfiguration;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.test.context.ActiveProfiles;

@CucumberContextConfiguration
@SpringBootTest(webEnvironment = SpringBootTest.WebEnvironment.RANDOM_PORT)
@ActiveProfiles("test")
@org.springframework.context.annotation.Import(ContextoDeTeste.CorreioDeTeste.class)
public class ContextoDeTeste {
    @org.springframework.boot.test.context.TestConfiguration
    static class CorreioDeTeste {
        @org.springframework.context.annotation.Bean
        CaixaDeTeste caixa() { return new CaixaDeTeste(); }
    }
}
