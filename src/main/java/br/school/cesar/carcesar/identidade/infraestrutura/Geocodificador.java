package br.school.cesar.carcesar.identidade.infraestrutura;

import br.school.cesar.carcesar.caronas.dominio.Oferta.Ponto;
import br.school.cesar.carcesar.identidade.aplicacao.Enderecos.Dados;
import com.fasterxml.jackson.databind.JsonNode;
import java.net.URI;
import java.text.Normalizer;
import java.util.*;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.stereotype.Component;
import org.springframework.web.client.RestClient;
import org.springframework.web.util.UriComponentsBuilder;
import org.springframework.http.client.SimpleClientHttpRequestFactory;

@Component
public class Geocodificador {
    private final RestClient cliente;
    private final String endpoint;
    public Geocodificador(@Value("${CARCESAR_PHOTON_URL:https://photon.komoot.io/api/}") String endpoint) {
        this.endpoint=endpoint;
        var conexao=new SimpleClientHttpRequestFactory();
        conexao.setConnectTimeout(3000); conexao.setReadTimeout(6000);
        cliente=RestClient.builder().requestFactory(conexao).build();
    }
    public record Resultado(String local,Ponto ponto,boolean exato) {}
    private static String normalizar(String texto) {
        return Normalizer.normalize(texto,Normalizer.Form.NFD).replaceAll("\\p{M}","").toLowerCase(Locale.ROOT).strip();
    }
    public List<Resultado> localizar(Dados d) {
        var opcoes=buscar(d,d.rotulo()+", Brasil");
        if (!opcoes.isEmpty()) return opcoes;
        return buscar(d,d.rua()+" "+d.numero()+", "+d.cidade()+", "+d.estado()+", Brasil");
    }
    private List<Resultado> buscar(Dados d,String consulta) {
        URI uri=UriComponentsBuilder.fromUriString(endpoint).queryParam("q","{endereco}").queryParam("limit",5)
            .encode().buildAndExpand(consulta).toUri();
        JsonNode json=cliente.get().uri(uri).retrieve().body(JsonNode.class);
        var resultados=new ArrayList<Resultado>();
        for(JsonNode item:json.path("features")) {
            var p=item.path("properties"); var xy=item.path("geometry").path("coordinates");
            if(!"BR".equalsIgnoreCase(p.path("countrycode").asText()) || xy.size()!=2
                || !xy.get(0).isNumber() || !xy.get(1).isNumber()) continue;
            String rua=p.path("street").asText(p.path("name").asText()), numero=p.path("housenumber").asText();
            String cidade=p.path("city").asText(), cep=p.path("postcode").asText();
            if(!normalizar(cidade).equals(normalizar(d.cidade()))) continue;
            String local=String.join(" ",rua,numero,p.path("district").asText(),cidade,p.path("state").asText(),cep).strip();
            boolean exato=normalizar(rua).equals(normalizar(d.rua())) && numero.equalsIgnoreCase(d.numero()) && cep.replace("-","").equals(d.cep());
            resultados.add(new Resultado(local,new Ponto(xy.get(1).asDouble(),xy.get(0).asDouble()),exato));
        }
        return resultados;
    }
}
