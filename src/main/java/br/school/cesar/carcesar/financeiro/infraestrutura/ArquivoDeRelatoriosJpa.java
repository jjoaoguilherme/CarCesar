package br.school.cesar.carcesar.financeiro.infraestrutura;

import br.school.cesar.carcesar.financeiro.aplicacao.RelatoriosSalvos;
import br.school.cesar.carcesar.financeiro.dominio.Relatorio;
import com.fasterxml.jackson.core.JsonProcessingException;
import com.fasterxml.jackson.databind.ObjectMapper;
import java.util.Optional;
import java.util.UUID;
import org.springframework.stereotype.Repository;
import org.springframework.transaction.annotation.Transactional;

@Repository
class ArquivoDeRelatoriosJpa implements RelatoriosSalvos {
    private final RegistrosJpa registros;
    private final ObjectMapper json;

    ArquivoDeRelatoriosJpa(RegistrosJpa registros, ObjectMapper json) {
        this.registros = registros;
        this.json = json;
    }

    @Override
    @Transactional
    public void salvar(UUID dono, Registro registro) {
        try {
            registros.save(new RelatorioJpa(dono, registro.savedAt(), json.writeValueAsString(registro.report())));
        } catch (JsonProcessingException e) {
            throw new IllegalStateException("Falha ao gravar relatório.", e);
        }
    }

    @Override
    @Transactional(readOnly = true)
    public Optional<Registro> ultimo(UUID dono) {
        return registros.findFirstByDonoOrderByIdDesc(dono).map(row -> {
            try {
                return new Registro(row.salvoEm(), json.readValue(row.conteudo(), Relatorio.class));
            } catch (JsonProcessingException e) {
                throw new IllegalStateException("Falha ao ler relatório salvo.", e);
            }
        });
    }
}
