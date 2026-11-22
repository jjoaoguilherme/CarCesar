package br.school.cesar.carcesar.bdd;

import io.cucumber.java.pt.*;
import com.fasterxml.jackson.databind.ObjectMapper;
import java.util.Map;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.web.server.LocalServerPort;
import org.springframework.jdbc.core.JdbcTemplate;
import static org.junit.jupiter.api.Assertions.*;

public class PassosDeAcesso {
    @LocalServerPort private int porta;
    @Autowired private ObjectMapper json;
    @Autowired private CaixaDeTeste caixa;
    @Autowired private JdbcTemplate banco;
    private AlunoHttp aluno;
    private String codigo, token;
    private static final String SESSAO="/api/acesso/sessao";
    private static final String RELATORIOS="/api/finance/snapshots";

    @Dado("que cadastrei uma conta institucional")
    public void cadastrar() throws Exception {
        aluno = new AlunoHttp(porta,json,caixa);
        aluno.cadastrar();
        codigo = caixa.codigo(aluno.email);
    }
    @Entao("o cadastro exige domínio institucional e e-mail único")
    public void validar() throws Exception {
        assertEquals(400,aluno.enviar("cadastro",aluno.cadastro("aluno@sub.cesar.school")).statusCode());
        assertEquals(409,aluno.enviar("cadastro",aluno.cadastro(aluno.email)).statusCode());
    }
    @Entao("a conta pendente só acessa a confirmação")
    public void pendente() throws Exception {
        assertEquals(403,aluno.ler(RELATORIOS).statusCode());
        assertEquals(200,aluno.ler(SESSAO).statusCode());
        assertEquals(429,aluno.enviar("reenvio",Map.of()).statusCode());
        assertEquals(400,aluno.enviar("confirmacao",Map.of("codigo","errado")).statusCode());
    }
    @Quando("confirmo o código recebido")
    public void confirmar() throws Exception { aluno.confirmar(); }

    @Entao("acesso minha conta em uma sessão e posso sair")
    public void sair() throws Exception {
        assertEquals(200,aluno.ler(RELATORIOS).statusCode());
        assertEquals(400,aluno.enviar("confirmacao",Map.of("codigo",codigo)).statusCode());
        assertEquals(204,aluno.enviar("logout",Map.of()).statusCode());
        assertEquals(401,aluno.ler(SESSAO).statusCode());
        assertEquals(401,aluno.ler(RELATORIOS).statusCode());
    }
    @Quando("o código vence")
    public void vencer() {
        banco.update("update estudante set codigo_ate = dateadd('MINUTE',-1,current_timestamp), ultimo_codigo = dateadd('MINUTE',-16,current_timestamp) where email=?", aluno.email);
    }
    @Entao("consigo solicitar outro após o intervalo e há um limite de erros")
    public void limitar() throws Exception {
        assertEquals(400,aluno.enviar("confirmacao",Map.of("codigo",codigo)).statusCode());
        assertEquals(204,aluno.enviar("reenvio",Map.of()).statusCode());
        for (int i=0;i<5;i++) assertEquals(400,aluno.enviar("confirmacao",Map.of("codigo","errado")).statusCode());
        assertEquals(400,aluno.enviar("confirmacao",Map.of("codigo",caixa.codigo(aluno.email))).statusCode());
    }
    @Quando("solicito recuperação para endereços cadastrados e desconhecidos")
    public void recuperar() throws Exception {
        var desconhecida=aluno.enviar("recuperacao",Map.of("email","desconhecido@cesar.school"));
        var conhecida=aluno.enviar("recuperacao",Map.of("email",aluno.email));
        assertEquals(202,conhecida.statusCode());
        assertEquals(conhecida.statusCode(),desconhecida.statusCode());
        assertEquals(conhecida.body(),desconhecida.body());
        token=caixa.token(aluno.email);
    }
    @Entao("a resposta é genérica e o link válido muda a senha uma única vez")
    public void redefinir() throws Exception {
        var outraSessao=new AlunoHttp(porta,json,caixa);
        var dados=Map.of("token",token,"senha","senha-alterada-para-teste");
        assertEquals(204,outraSessao.enviar("redefinicao",dados).statusCode());
        assertEquals(401,aluno.ler(SESSAO).statusCode());
        assertEquals(400,outraSessao.enviar("redefinicao",dados).statusCode());
        assertEquals(401,aluno.enviar("login",Map.of("email",aluno.email,"senha",AlunoHttp.SENHA)).statusCode());
        assertEquals(200,aluno.enviar("login",Map.of("email",aluno.email,"senha",dados.get("senha"))).statusCode());
    }
    @Quando("solicito recuperação e o link vence")
    public void expirarLink() throws Exception {
        assertEquals(202,aluno.enviar("recuperacao",Map.of("email",aluno.email)).statusCode());
        token=caixa.token(aluno.email);
        banco.update("update estudante set recuperacao_ate = dateadd('MINUTE',-1,current_timestamp) where email=?",aluno.email);
    }
    @Entao("preciso de outro link para redefinir a senha")
    public void rejeitarLink() throws Exception {
        assertEquals(400,aluno.enviar("redefinicao",Map.of("token",token,"senha",AlunoHttp.SENHA)).statusCode());
    }
}
