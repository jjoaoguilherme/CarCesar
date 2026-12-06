package br.school.cesar.carcesar.identidade.aplicacao;

import br.school.cesar.carcesar.caronas.dominio.Oferta.Ponto;
import java.util.*;
import org.springframework.jdbc.core.JdbcTemplate;
import org.springframework.jdbc.core.RowMapper;
import org.springframework.stereotype.Service;

@Service
public class Enderecos {
    private final JdbcTemplate banco;
    public Enderecos(JdbcTemplate banco) { this.banco = banco; }

    public record Dados(String rua,String numero,String bairro,String cidade,String estado,String cep,String complemento,Ponto ponto) {
        public Dados {
            rua = campo(rua,100); numero = campo(numero,12); bairro = campo(bairro,55); cidade = campo(cidade,55);
            estado = campo(estado,2).toUpperCase(Locale.ROOT);
            if (!List.of("AC AL AP AM BA CE DF ES GO MA MT MS MG PA PB PR PE PI RJ RN RS RO RR SC SP SE TO".split(" ")).contains(estado))
                throw new IllegalArgumentException("Selecione uma UF brasileira.");
            if (cep == null || !cep.matches("[0-9]{5}-?[0-9]{3}")) throw new IllegalArgumentException("Confira o CEP.");
            cep = cep.replace("-","");
            complemento = complemento == null ? "" : complemento.strip();
            if (complemento.length()>120) throw new IllegalArgumentException("Complemento muito longo.");
        }
        private static String campo(String valor,int limite) {
            if (valor==null || valor.isBlank() || valor.strip().length()>limite)
                throw new IllegalArgumentException("Confira os campos obrigatórios do endereço.");
            return valor.strip();
        }
        public String rotulo() { return rua+", "+numero+", "+bairro+", "+cidade+" - "+estado+", CEP "+cep; }
    }
    public record Salvo(UUID id,Dados dados,String rotulo) {}
    public record Campus(String codigo,String nome,String endereco,Ponto ponto) {}
    private static final RowMapper<Salvo> LER = (rs,i) -> {
        var dados = new Dados(rs.getString("rua"),rs.getString("numero"),rs.getString("bairro"),rs.getString("cidade"),
            rs.getString("estado"),rs.getString("cep"),rs.getString("complemento"),new Ponto(rs.getDouble("lat"),rs.getDouble("lon")));
        return new Salvo(rs.getObject("id",UUID.class),dados,dados.rotulo());
    };
    public List<Campus> campi() {
        return banco.query("select * from campus order by nome",(rs,i)->new Campus(rs.getString("codigo"),rs.getString("nome"),
            rs.getString("endereco"),new Ponto(rs.getDouble("lat"),rs.getDouble("lon"))));
    }
    public List<Salvo> listar(UUID dono) {
        return banco.query("select * from endereco_motorista where dono=? order by rua,numero,id",LER,dono);
    }
    public Salvo obter(UUID dono,UUID id) {
        return banco.query("select * from endereco_motorista where dono=? and id=?",LER,dono,id).stream().findFirst().orElseThrow();
    }
    public Salvo salvar(UUID dono,UUID id,Dados d) {
        if(d.ponto()==null) throw new IllegalArgumentException("Localize o endereço ou marque o ponto no mapa.");
        if(id==null) {
            id=UUID.randomUUID();
            banco.update("insert into endereco_motorista (rua,numero,bairro,cidade,estado,cep,complemento,lat,lon,dono,id) values (?,?,?,?,?,?,?,?,?,?,?)",
                d.rua(),d.numero(),d.bairro(),d.cidade(),d.estado(),d.cep(),d.complemento(),d.ponto().lat(),d.ponto().lon(),dono,id);
        } else if(banco.update("update endereco_motorista set rua=?,numero=?,bairro=?,cidade=?,estado=?,cep=?,complemento=?,lat=?,lon=? where dono=? and id=?",
                d.rua(),d.numero(),d.bairro(),d.cidade(),d.estado(),d.cep(),d.complemento(),d.ponto().lat(),d.ponto().lon(),dono,id)==0) throw new NoSuchElementException();
        return new Salvo(id,d,d.rotulo());
    }
    public void excluir(UUID dono,UUID id) {
        if(banco.update("delete from endereco_motorista where dono=? and id=?",dono,id)==0) throw new NoSuchElementException();
    }
}
