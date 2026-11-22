package br.school.cesar.carcesar.financeiro.web;

import br.school.cesar.carcesar.financeiro.aplicacao.RelatoriosSalvos;
import br.school.cesar.carcesar.financeiro.dominio.Relatorio;
import com.fasterxml.jackson.core.JsonProcessingException;
import com.fasterxml.jackson.databind.*;
import com.fasterxml.jackson.databind.json.JsonMapper;
import com.fasterxml.jackson.databind.node.NullNode;
import br.school.cesar.carcesar.identidade.dominio.Estudante;
import jakarta.servlet.http.HttpServletRequest;
import java.io.IOException;
import java.time.Instant;
import java.time.temporal.ChronoUnit;
import java.util.Map;
import java.util.Set;
import org.springframework.http.HttpStatus;
import org.springframework.http.MediaType;
import org.springframework.web.bind.annotation.*;
import org.springframework.web.server.ResponseStatusException;

@RestController
@RequestMapping(path = "/api/finance/snapshots", produces = MediaType.APPLICATION_JSON_VALUE)
class RelatoriosController {
    private static final int LIMITE_BYTES = 30_000;
    private final RelatoriosSalvos arquivo;
    private final ObjectReader leitor = JsonMapper.builder()
            .disable(MapperFeature.ALLOW_COERCION_OF_SCALARS)
            .disable(DeserializationFeature.ACCEPT_FLOAT_AS_INT, DeserializationFeature.FAIL_ON_UNKNOWN_PROPERTIES)
            .enable(DeserializationFeature.FAIL_ON_MISSING_CREATOR_PROPERTIES,
                    DeserializationFeature.FAIL_ON_TRAILING_TOKENS, DeserializationFeature.FAIL_ON_NULL_FOR_PRIMITIVES)
            .build().readerFor(Relatorio.class);

    RelatoriosController(RelatoriosSalvos arquivo) {
        this.arquivo = arquivo;
    }

    @GetMapping
    Object ultimo(HttpServletRequest request, @RequestAttribute Estudante estudante) {
        exigirHostLocal(request);
        return arquivo.ultimo(estudante.id()).<Object>map(registro -> registro).orElse(NullNode.getInstance());
    }

    @PostMapping(consumes = MediaType.APPLICATION_JSON_VALUE)
    @ResponseStatus(HttpStatus.CREATED)
    Map<String, Instant> salvar(HttpServletRequest request, @RequestAttribute Estudante estudante) throws IOException {
        exigirHostLocal(request);
        String origem = request.getScheme() + "://" + request.getHeader("Host");
        if (!origem.equals(request.getHeader("Origin"))) {
            throw new ResponseStatusException(HttpStatus.FORBIDDEN, "Origem inválida.");
        }
        byte[] entrada = request.getInputStream().readNBytes(LIMITE_BYTES + 1);
        if (entrada.length > LIMITE_BYTES) {
            throw new ResponseStatusException(HttpStatus.PAYLOAD_TOO_LARGE);
        }
        Relatorio relatorio;
        try {
            relatorio = leitor.readValue(entrada);
        } catch (JsonProcessingException e) {
            throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "Relatório inválido.", e);
        }
        if (relatorio == null) throw new ResponseStatusException(HttpStatus.BAD_REQUEST);
        Instant salvoEm = Instant.now().truncatedTo(ChronoUnit.MILLIS);
        arquivo.salvar(estudante.id(), new RelatoriosSalvos.Registro(salvoEm, relatorio));
        return Map.of("savedAt", salvoEm);
    }

    private static void exigirHostLocal(HttpServletRequest request) {
        if (!Set.of("localhost", "127.0.0.1").contains(request.getServerName())
                || request.getServerPort() != request.getLocalPort()) {
            throw new ResponseStatusException(HttpStatus.FORBIDDEN);
        }
    }
}
