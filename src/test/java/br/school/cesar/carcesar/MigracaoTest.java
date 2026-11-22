package br.school.cesar.carcesar;

import java.nio.file.Path;
import java.sql.DriverManager;
import org.flywaydb.core.Flyway;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.io.TempDir;
import static org.junit.jupiter.api.Assertions.*;

class MigracaoTest {
    @Test
    void reabrirArquivoPreservaDadosESoAplicaPrimeiraMigracaoUmaVez(@TempDir Path pasta) throws Exception {
        String url = "jdbc:h2:file:" + pasta.resolve("carcesar").toAbsolutePath();
        Flyway flyway = Flyway.configure().dataSource(url, "sa", "").load();
        Flyway.configure().dataSource(url, "sa", "").target("1").load().migrate();
        try (var conexao = DriverManager.getConnection(url, "sa", "");
             var stmt = conexao.createStatement()) {
            stmt.executeUpdate("insert into finance_snapshots(saved_at, report) values (current_timestamp, '{}')");
        }
        assertEquals(1, flyway.migrate().migrationsExecuted);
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
