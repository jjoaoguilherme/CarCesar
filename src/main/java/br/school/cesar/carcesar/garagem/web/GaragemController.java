package br.school.cesar.carcesar.garagem.web;

import br.school.cesar.carcesar.garagem.aplicacao.Garagem;
import br.school.cesar.carcesar.garagem.dominio.*;
import br.school.cesar.carcesar.identidade.dominio.Estudante;
import java.util.*;
import org.springframework.dao.DataIntegrityViolationException;
import org.springframework.http.HttpStatus;
import org.springframework.web.bind.annotation.*;

@RestController
@RequestMapping("/api/garagem")
class GaragemController {
    private final Garagem garagem;
    GaragemController(Garagem garagem) { this.garagem = garagem; }
    @GetMapping
    Garagem.Inventario consultar(@RequestAttribute Estudante estudante) { return garagem.consultar(estudante.id()); }

    @PostMapping("/veiculos") @ResponseStatus(HttpStatus.CREATED)
    Veiculo.Resumo cadastrar(@RequestAttribute Estudante estudante,
            @RequestHeader(value="Idempotency-Key",required=false) UUID operacao, @RequestBody Veiculo.Dados dados) {
        return garagem.salvarVeiculo(estudante.id(),null,operacao,dados);
    }
    @PutMapping("/veiculos/{id}")
    Veiculo.Resumo editar(@RequestAttribute Estudante estudante, @PathVariable UUID id, @RequestBody Veiculo.Dados dados) {
        return garagem.salvarVeiculo(estudante.id(),id,null,dados);
    }
    @DeleteMapping("/veiculos/{id}") @ResponseStatus(HttpStatus.NO_CONTENT)
    void arquivar(@RequestAttribute Estudante estudante, @PathVariable UUID id) { garagem.arquivar(estudante.id(),id); }

    @PostMapping("/abastecimentos") @ResponseStatus(HttpStatus.CREATED)
    Abastecimento.Resumo registrar(@RequestAttribute Estudante estudante,
            @RequestHeader(value="Idempotency-Key",required=false) UUID operacao, @RequestBody Abastecimento.Dados dados) {
        return garagem.salvarAbastecimento(estudante.id(),null,operacao,dados);
    }
    @PutMapping("/abastecimentos/{id}")
    Abastecimento.Resumo corrigir(@RequestAttribute Estudante estudante, @PathVariable UUID id, @RequestBody Abastecimento.Dados dados) {
        return garagem.salvarAbastecimento(estudante.id(),id,null,dados);
    }
    @DeleteMapping("/abastecimentos/{id}") @ResponseStatus(HttpStatus.NO_CONTENT)
    void excluir(@RequestAttribute Estudante estudante, @PathVariable UUID id) { garagem.excluirAbastecimento(estudante.id(),id); }

    record Vinculo(UUID veiculo, java.math.BigDecimal vagas) {}
    @PutMapping("/vinculos/{oferta}") @ResponseStatus(HttpStatus.NO_CONTENT)
    void vincular(@RequestAttribute Estudante estudante, @PathVariable UUID oferta, @RequestBody Vinculo dados) {
        garagem.vincular(estudante.id(),oferta,dados.veiculo(),Veiculo.vagasInteiras(dados.vagas()));
    }
    @DeleteMapping("/vinculos/{oferta}") @ResponseStatus(HttpStatus.NO_CONTENT)
    void liberar(@RequestAttribute Estudante estudante, @PathVariable UUID oferta) { garagem.desvincular(estudante.id(),oferta); }

    @ExceptionHandler(NoSuchElementException.class) @ResponseStatus(HttpStatus.NOT_FOUND)
    Map<String,String> ausente() { return Map.of("message","Registro indisponível."); }
    @ExceptionHandler(IllegalArgumentException.class) @ResponseStatus(HttpStatus.BAD_REQUEST)
    Map<String,String> invalido(IllegalArgumentException e) { return Map.of("message",e.getMessage()); }
    @ExceptionHandler(Veiculo.EmUso.class) @ResponseStatus(HttpStatus.CONFLICT)
    Map<String,String> emUso(Veiculo.EmUso e) { return Map.of("message",e.getMessage()); }
    @ExceptionHandler(DataIntegrityViolationException.class) @ResponseStatus(HttpStatus.CONFLICT)
    Map<String,String> conflito() { return Map.of("message","O registro conflita com outro cadastro. Confira se a placa já está ativa."); }
    @ExceptionHandler(Garagem.AcessoRestrito.class) @ResponseStatus(HttpStatus.FORBIDDEN)
    Map<String,String> restrito() { return Map.of("message","Acesso restrito."); }
}
