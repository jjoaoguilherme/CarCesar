package br.school.cesar.carcesar;

import java.nio.file.Path;
import java.sql.DriverManager;
import org.flywaydb.core.Flyway;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.io.TempDir;
import static org.junit.jupiter.api.Assertions.*;

class MigracaoTest {
    @Test
    void migrarPedidoDaEtapaCincoMantemOPrecoOriginal(@TempDir Path pasta) throws Exception {
        String url = "jdbc:h2:file:" + pasta.resolve("etapa5").toAbsolutePath();
        Flyway.configure().dataSource(url,"sa","").target("5").load().migrate();
        try (var conexao = DriverManager.getConnection(url,"sa",""); var stmt = conexao.createStatement()) {
            stmt.execute("set @aluno = random_uuid()");
            stmt.execute("set @passageiro = random_uuid()");
            stmt.execute("set @veiculo = random_uuid()");
            stmt.execute("set @oferta = random_uuid()");
            stmt.executeUpdate("""
                insert into estudante(id,email,nome,matricula,telefone,senha,confirmado,versao_acesso,erros_codigo)
                values(@aluno,'teste@cesar.school','Teste','M1','81900000000','teste',true,1,0),
                      (@passageiro,'passageiro@cesar.school','Passageiro','M2','81900000001','teste',true,1,0)
                """);
            stmt.executeUpdate("""
                insert into veiculo(id,dono,modelo,cor,placa,capacidade,combustivel,consumo)
                values(@veiculo,@aluno,'Argo','Prata','AAA1234',3,'Flex',10)
                """);
            stmt.executeUpdate("""
                insert into oferta(id,versao,dono,veiculo,vagas,preco,partida,situacao,nome,dados,identificacao)
                values(@oferta,1,@aluno,@veiculo,1,575,current_timestamp,'Aberta','Teste','{}' format json,'{}' format json)
                """);
            stmt.executeUpdate("""
                insert into pedido(id,versao,oferta,passageiro,nome,parada,preco,criado,situacao)
                values(random_uuid(),1,@oferta,@passageiro,'Passageiro','Portaria',575,current_timestamp,'Pendente')
                """);
        }
        assertEquals(6,Flyway.configure().dataSource(url,"sa","").load().migrate().migrationsExecuted);
        try (var conexao=DriverManager.getConnection(url,"sa","");var stmt=conexao.createStatement();
             var pedido=stmt.executeQuery("select preco,concordou,versao_preco,ordem,historico from pedido")) {
            assertTrue(pedido.next());
            assertEquals(575,pedido.getLong("preco"));
            assertTrue(pedido.getBoolean("concordou"));
            assertEquals(0,pedido.getLong("versao_preco"));
            assertNull(pedido.getObject("ordem"));
            assertEquals("[]",pedido.getString("historico"));
        }
    }
    @Test
    void reabrirArquivoPreservaDadosESoAplicaPrimeiraMigracaoUmaVez(@TempDir Path pasta) throws Exception {
        String url = "jdbc:h2:file:" + pasta.resolve("carcesar").toAbsolutePath();
        Flyway flyway = Flyway.configure().dataSource(url, "sa", "").load();
        Flyway.configure().dataSource(url, "sa", "").target("1").load().migrate();
        try (var conexao = DriverManager.getConnection(url, "sa", "");
             var stmt = conexao.createStatement()) {
            stmt.executeUpdate("insert into finance_snapshots(saved_at, report) values (current_timestamp, '{}')");
        }
        assertEquals(10, flyway.migrate().migrationsExecuted);
        assertEquals(0, flyway.migrate().migrationsExecuted);
        try (var conexao = DriverManager.getConnection(url, "sa", "");
             var stmt = conexao.createStatement();
             var linhas = stmt.executeQuery("select report from finance_snapshots")) {
            assertTrue(linhas.next());
            assertEquals("{}", linhas.getString(1));
            assertFalse(linhas.next());
        }
    }
}
