package br.school.cesar.carcesar.bdd;

import br.school.cesar.carcesar.identidade.aplicacao.Correio;
import java.util.concurrent.ConcurrentHashMap;
import java.util.regex.Pattern;

public class CaixaDeTeste implements Correio {
    private final ConcurrentHashMap<String,String> cartas = new ConcurrentHashMap<>();
    public void enviar(String email, String assunto, String mensagem) { cartas.put(email, mensagem); }
    String extrair(String email, String padrao) {
        var trecho = Pattern.compile(padrao).matcher(cartas.getOrDefault(email,""));
        if (!trecho.find()) throw new AssertionError("Mensagem esperada ausente na caixa de teste.");
        return trecho.group(1);
    }
    String codigo(String email) { return extrair(email, "([0-9]{8})"); }
    String token(String email) { return extrair(email, "#redefinir/([a-zA-Z0-9_-]+)"); }
}
