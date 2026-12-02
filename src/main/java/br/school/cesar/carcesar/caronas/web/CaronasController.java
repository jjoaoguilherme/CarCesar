package br.school.cesar.carcesar.caronas.web;

import br.school.cesar.carcesar.caronas.aplicacao.Caronas;
import br.school.cesar.carcesar.caronas.dominio.Oferta;
import br.school.cesar.carcesar.garagem.dominio.Veiculo;
import br.school.cesar.carcesar.identidade.dominio.Estudante;
import java.util.*;
import org.springframework.web.bind.annotation.*;
import org.springframework.http.HttpStatus;

@RestController @RequestMapping("/api/caronas")
class CaronasController {
    private final br.school.cesar.carcesar.comunicacao.infraestrutura.Central central;
    private final br.school.cesar.carcesar.comunicacao.infraestrutura.Conversas conversas;
    private final br.school.cesar.carcesar.caronas.aplicacao.Viagens viagens;
    private final br.school.cesar.carcesar.financeiro.aplicacao.Pagamentos pagamentos;
    private final br.school.cesar.carcesar.caronas.aplicacao.Avaliacoes avaliacoes;
    private final Caronas caronas;
    CaronasController(Caronas caronas,br.school.cesar.carcesar.comunicacao.infraestrutura.Central central,
            br.school.cesar.carcesar.comunicacao.infraestrutura.Conversas conversas,br.school.cesar.carcesar.caronas.aplicacao.Viagens viagens,br.school.cesar.carcesar.financeiro.aplicacao.Pagamentos pagamentos,br.school.cesar.carcesar.caronas.aplicacao.Avaliacoes avaliacoes){
        this.avaliacoes=avaliacoes;
        this.pagamentos=pagamentos;
        this.viagens=viagens;
        this.caronas=caronas;this.central=central;this.conversas=conversas;
    }
    @GetMapping("/avaliacoes") List<Map<String,Object>> avaliacoes(@RequestAttribute Estudante estudante){return avaliacoes.listar(estudante.id());}
    @PutMapping("/avaliacoes/{pedido}") @ResponseStatus(HttpStatus.NO_CONTENT)
    void avaliar(@RequestAttribute Estudante estudante,@PathVariable UUID pedido,@RequestBody br.school.cesar.carcesar.caronas.aplicacao.Avaliacoes.Nota nota){
        avaliacoes.salvar(estudante.id(),pedido,nota);
    }
    @DeleteMapping("/avaliacoes/{pedido}") @ResponseStatus(HttpStatus.NO_CONTENT)
    void excluir(@RequestAttribute Estudante estudante,@PathVariable UUID pedido){avaliacoes.excluir(estudante.id(),pedido);}
    record Condicoes(String paymentMode,Oferta.Pix pixRecipient) {}
    @PutMapping("/{id}/pagamento") @ResponseStatus(HttpStatus.NO_CONTENT)
    void condicoes(@RequestAttribute Estudante estudante,@PathVariable UUID id,@RequestBody Condicoes c){
        caronas.pagamento(estudante.id(),id,c.paymentMode(),c.pixRecipient());
    }
    @PostMapping("/importacao") @ResponseStatus(HttpStatus.NO_CONTENT)
    void importar(@RequestAttribute Estudante estudante,@RequestHeader("Idempotency-Key") UUID lote,
            @RequestBody List<br.school.cesar.carcesar.financeiro.aplicacao.Pagamentos.Linha> linhas){
        pagamentos.importar(estudante.id(),lote,linhas);
    }
    @GetMapping("/pagamentos")
    Map<String,Object> pagamentos(@RequestAttribute Estudante estudante){return pagamentos.painel(estudante.id());}
    @PostMapping("/pagamentos/{pedido}/{acao}") @ResponseStatus(HttpStatus.NO_CONTENT)
    void pagar(@RequestAttribute Estudante estudante,@PathVariable UUID pedido,@PathVariable String acao,
            @RequestHeader("Idempotency-Key") UUID chave,@RequestBody br.school.cesar.carcesar.financeiro.aplicacao.Pagamentos.Operacao dados){
        pagamentos.operar(estudante.id(),pedido,acao,chave,dados);
    }
    @GetMapping("/viagens") Map<String,Object> viagens(@RequestAttribute Estudante estudante){return viagens.painel(estudante.id());}
    @PostMapping("/{id}/viagem/iniciar") @ResponseStatus(HttpStatus.NO_CONTENT)
    void iniciar(@RequestAttribute Estudante estudante,@PathVariable UUID id){viagens.iniciar(estudante.id(),id);}
    record Presenca(String estado){}
    @PutMapping("/{id}/viagem/embarques/{pedido}") @ResponseStatus(HttpStatus.NO_CONTENT)
    void embarcar(@RequestAttribute Estudante estudante,@PathVariable UUID id,@PathVariable UUID pedido,
            @RequestHeader("Idempotency-Key") UUID chave,@RequestBody Presenca presenca){
        viagens.embarcar(estudante.id(),id,pedido,presenca.estado(),chave);
    }
    record Encerramento(java.math.BigDecimal distancia,String motivo){}
    @PostMapping("/{id}/viagem/encerrar") @ResponseStatus(HttpStatus.NO_CONTENT)
    void encerrar(@RequestAttribute Estudante estudante,@PathVariable UUID id,@RequestBody Encerramento e){
        viagens.encerrar(estudante.id(),id,e.distancia(),e.motivo());
    }
    record Comunicacao(List<Map<String,Object>> avisos,List<Map<String,Object>> mensagens) {}
    @GetMapping("/comunicacao")
    Comunicacao comunicacao(@RequestAttribute Estudante estudante){
        return new Comunicacao(central.avisos(estudante.id()),conversas.listar(estudante.id()));
    }
    @PutMapping("/avisos/lidos") @ResponseStatus(HttpStatus.NO_CONTENT)
    void lerAvisos(@RequestAttribute Estudante estudante,@RequestBody List<UUID> ids){central.ler(estudante.id(),ids);}
    record Texto(String texto) {}
    @PostMapping("/conversas/{pedido}") @ResponseStatus(HttpStatus.CREATED)
    void mensagem(@RequestAttribute Estudante estudante,@PathVariable UUID pedido,
            @RequestHeader("Idempotency-Key") UUID chave,@RequestBody Texto texto){
        conversas.enviar(estudante.id(),pedido,chave,texto.texto());
    }
    @PutMapping("/conversas/{pedido}/leitura") @ResponseStatus(HttpStatus.NO_CONTENT)
    void lerConversa(@RequestAttribute Estudante estudante,@PathVariable UUID pedido){conversas.ler(estudante.id(),pedido);}

    @GetMapping Caronas.Painel listar(@RequestAttribute Estudante estudante){return caronas.consultar(estudante.id());}
    @PostMapping @ResponseStatus(HttpStatus.CREATED)
    UUID publicar(@RequestAttribute Estudante estudante,@RequestHeader("Idempotency-Key") UUID chave,@RequestBody Oferta.Dados dados){
        return caronas.salvar(estudante.id(),chave,dados,true);
    }
    @PutMapping("/{id}") UUID editar(@RequestAttribute Estudante estudante,@PathVariable UUID id,@RequestBody Oferta.Dados dados){
        return caronas.salvar(estudante.id(),id,dados,false);
    }
    @PutMapping("/{id}/situacao/{situacao}") @ResponseStatus(HttpStatus.NO_CONTENT)
    void mudar(@RequestAttribute Estudante estudante,@PathVariable UUID id,@PathVariable String situacao){
        caronas.mudar(estudante.id(),id,situacao);
    }
    record Solicitacao(String parada,Oferta.Ponto ponto){}
    @PostMapping("/{id}/pedidos") @ResponseStatus(HttpStatus.CREATED)
    void solicitar(@RequestAttribute Estudante estudante,@PathVariable UUID id,@RequestHeader("Idempotency-Key") UUID chave,@RequestBody Solicitacao dados){
        caronas.solicitar(estudante.id(),id,chave,dados.parada(),dados.ponto());
    }
    @PutMapping("/{oferta}/pedidos/{id}/{acao:desistir|recusar|cancelar}") @ResponseStatus(HttpStatus.NO_CONTENT)
    void finalizar(@RequestAttribute Estudante estudante,@PathVariable UUID oferta,@PathVariable UUID id,@PathVariable String acao){
        caronas.finalizar(estudante.id(),oferta,id,acao);
    }
    record Selecao(Long revisao,Integer posicao) {}
    record Grupo(Long revisao,List<UUID> pedidos) {}
    record Preco(Long versao,Long centavos) {}
    record Percurso(Long revisao,Oferta.Rota rota) {}
    record Litro(Long revisao,java.math.BigDecimal valor) {}

    @PutMapping("/{oferta}/selecao/{id}") @ResponseStatus(HttpStatus.NO_CONTENT)
    void selecionar(@RequestAttribute Estudante estudante,@PathVariable UUID oferta,@PathVariable UUID id,@RequestBody Selecao s) {
        caronas.selecionar(estudante.id(),oferta,id,s.revisao(),s.posicao());
    }
    @PostMapping("/{oferta}/confirmacao") @ResponseStatus(HttpStatus.NO_CONTENT)
    void confirmar(@RequestAttribute Estudante estudante,@PathVariable UUID oferta,@RequestBody Grupo g) {
        caronas.confirmar(estudante.id(),oferta,g.revisao(),g.pedidos());
    }
    @PutMapping("/{oferta}/pedidos/{id}/{acao:preco|concordancia}") @ResponseStatus(HttpStatus.NO_CONTENT)
    void preco(@RequestAttribute Estudante estudante,@PathVariable UUID oferta,@PathVariable UUID id,@PathVariable String acao,@RequestBody Preco p) {
        caronas.preco(estudante.id(),oferta,id,p.versao(),p.centavos(),acao.equals("concordancia"));
    }
    @PutMapping("/{oferta}/percurso")
    long percurso(@RequestAttribute Estudante estudante,@PathVariable UUID oferta,@RequestBody Percurso p) {
        return caronas.percurso(estudante.id(),oferta,p.revisao(),p.rota());
    }
    @PutMapping("/{oferta}/combustivel") @ResponseStatus(HttpStatus.NO_CONTENT)
    void combustivel(@RequestAttribute Estudante estudante,@PathVariable UUID oferta,@RequestBody Litro l) {
        caronas.combustivel(estudante.id(),oferta,l.revisao(),l.valor());
    }
    @ExceptionHandler(NoSuchElementException.class) @ResponseStatus(HttpStatus.NOT_FOUND)
    Map<String,String> ausente(){return Map.of("message","Registro indisponível.");}
    @ExceptionHandler(IllegalArgumentException.class) @ResponseStatus(HttpStatus.BAD_REQUEST)
    Map<String,String> invalido(RuntimeException e){return Map.of("message",e.getMessage());}
    @ExceptionHandler({Oferta.Conflito.class,Veiculo.EmUso.class}) @ResponseStatus(HttpStatus.CONFLICT)
    Map<String,String> conflito(RuntimeException e){return Map.of("message",e.getMessage());}
    @ExceptionHandler(Caronas.AcessoRestrito.class) @ResponseStatus(HttpStatus.FORBIDDEN)
    Map<String,String> restrito(){return Map.of("message","Acesso restrito.");}
}
