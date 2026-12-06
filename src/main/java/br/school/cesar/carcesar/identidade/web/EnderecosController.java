package br.school.cesar.carcesar.identidade.web;

import br.school.cesar.carcesar.identidade.aplicacao.Enderecos;
import br.school.cesar.carcesar.identidade.dominio.Estudante;
import br.school.cesar.carcesar.identidade.infraestrutura.Geocodificador;
import java.util.*;
import org.springframework.http.HttpStatus;
import org.springframework.web.bind.annotation.*;

@RestController
@RequestMapping("/api/perfil/enderecos")
class EnderecosController {
    private final Enderecos enderecos;
    private final Geocodificador mapa;
    EnderecosController(Enderecos enderecos,Geocodificador mapa) { this.enderecos=enderecos; this.mapa=mapa; }
    @ExceptionHandler(NoSuchElementException.class) @ResponseStatus(HttpStatus.NOT_FOUND)
    Map<String,String> ausente() { return Map.of("message","Endereço indisponível."); }
    @ExceptionHandler(IllegalArgumentException.class) @ResponseStatus(HttpStatus.BAD_REQUEST)
    Map<String,String> invalido(IllegalArgumentException e) { return Map.of("message",e.getMessage()); }
    @ExceptionHandler(org.springframework.web.client.RestClientException.class) @ResponseStatus(HttpStatus.SERVICE_UNAVAILABLE)
    Map<String,String> mapaIndisponivel() { return Map.of("message","Busca de endereço indisponível. Marque o ponto no mapa."); }
    @GetMapping List<Enderecos.Salvo> listar(@RequestAttribute Estudante estudante) { return enderecos.listar(estudante.id()); }
    @GetMapping("/campi") List<Enderecos.Campus> campi() { return enderecos.campi(); }
    @PostMapping("/localizar") List<Geocodificador.Resultado> localizar(@RequestBody Enderecos.Dados dados) { return mapa.localizar(dados); }
    @PostMapping @ResponseStatus(HttpStatus.CREATED)
    Enderecos.Salvo criar(@RequestAttribute Estudante estudante,@RequestBody Enderecos.Dados dados) { return enderecos.salvar(estudante.id(),null,dados); }
    @PutMapping("/{id}") Enderecos.Salvo editar(@RequestAttribute Estudante estudante,@PathVariable UUID id,@RequestBody Enderecos.Dados dados) {
        return enderecos.salvar(estudante.id(),id,dados);
    }
    @DeleteMapping("/{id}") @ResponseStatus(HttpStatus.NO_CONTENT)
    void excluir(@RequestAttribute Estudante estudante,@PathVariable UUID id) { enderecos.excluir(estudante.id(),id); }
}
