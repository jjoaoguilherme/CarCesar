package br.school.cesar.carcesar.caronas.dominio;

import br.school.cesar.carcesar.garagem.dominio.Veiculo;
import jakarta.persistence.*;
import org.hibernate.annotations.JdbcTypeCode;
import org.hibernate.type.SqlTypes;
import java.math.BigDecimal;
import java.time.*;
import java.util.*;

@Entity
public class Oferta {
    @Id private UUID id;
    @Version private Long versao;
    private UUID dono, veiculo;
    private int vagas;
    private long preco;
    private String situacao, nome;
    private LocalDateTime partida;
    @JdbcTypeCode(SqlTypes.JSON) private Dados dados;
    @JdbcTypeCode(SqlTypes.JSON) private Veiculo.Resumo identificacao;
    private long revisaoPlano;
    @JdbcTypeCode(SqlTypes.JSON) private Rota percurso;
    private BigDecimal referencia;
    public long revisaoPlano() { return revisaoPlano; }
    public Rota percurso() { return revisaoPlano == 0 ? dados.route() : percurso; }
    public BigDecimal referencia() { return referencia == null ? dados.fuelPrice() : referencia; }
    public void atualizarPlano(boolean invalidarPercurso) {
        if (revisaoPlano == 0 && !invalidarPercurso && percurso == null) percurso = dados.route();
        revisaoPlano++;
        if (invalidarPercurso) percurso = null;
    }
    public void verificarPlano(Long esperada) {
        if (esperada == null || esperada != revisaoPlano)
            throw new Conflito("O planejamento mudou. Confira a seleção atualizada.");
    }
    public void guardarPercurso(Rota calculado) { percurso = calculado; atualizarPlano(false); }
    public void referencia(BigDecimal valor) {
        if (valor == null || valor.signum() <= 0 || valor.compareTo(new BigDecimal("999999.99")) > 0)
            throw new IllegalArgumentException("Confira o preço do litro.");
        referencia = valor;
        atualizarPlano(false);
    }
    protected Oferta() {}
    public Oferta(UUID id, UUID dono, String nome) {
        this.id=id; this.dono=dono; this.nome=nome; this.situacao="Aberta";
    }
    public record Ponto(Double lat,Double lon) {
        public Ponto {
            if (lat==null||lon==null||!Double.isFinite(lat)||!Double.isFinite(lon)||Math.abs(lat)>90||Math.abs(lon)>180)
                throw new IllegalArgumentException("Coordenada inválida.");
        }
    }
    public record Pix(String key,String name,String city) {
        public Pix {
            UUID.fromString(key==null?"":key);
            name=texto(name,25); city=texto(city,15);
        }
    }
    public record Rota(BigDecimal km,BigDecimal minutes,List<Ponto> points,Geometria geometry,Instant calculated) {
        public Rota {
            if(km==null||km.signum()<0||minutes==null||minutes.signum()<0||points==null||points.size()>40)
                throw new IllegalArgumentException("Confira o percurso informado.");
        }
    }
    public record Geometria(String type,List<List<Double>> coordinates) {
        public Geometria {
            if(!"LineString".equals(type)||coordinates==null||coordinates.size()>50000)
                throw new IllegalArgumentException("Percurso inválido.");
            for(var par:coordinates) {
                if(par==null||par.size()!=2||par.get(0)==null||par.get(1)==null)throw new IllegalArgumentException("Coordenada inválida.");
                new Ponto(par.get(1),par.get(0));
            }
        }
    }
    public record Dados(UUID vehicle,String direction,String origin,String campus,String destination,
                        LocalDate date,LocalTime time,BigDecimal seats,BigDecimal price,Ponto originPoint,Ponto destinationPoint,
                        BigDecimal fuelPrice,String paymentMode,Pix pixRecipient,Rota route,UUID enderecoId) {
        public boolean mesmoTrajeto(Dados anterior) {
            return anterior!=null && Objects.equals(enderecoId,anterior.enderecoId) && direction.equals(anterior.direction)
                && campus.equals(anterior.campus) && origin.equals(anterior.origin) && destination.equals(anterior.destination)
                && Objects.equals(originPoint,anterior.originPoint) && Objects.equals(destinationPoint,anterior.destinationPoint);
        }
        public Dados comTrajeto(String origem,String destino,Ponto saida,Ponto chegada) {
            return new Dados(vehicle,direction,origem,campus,destino,date,time,seats,price,saida,chegada,fuelPrice,paymentMode,pixRecipient,route,enderecoId);
        }
        public Dados {
            if(vehicle==null||date==null||time==null||!("to-campus".equals(direction)||"from-campus".equals(direction))||
               campus==null||!Set.of("TiraDentes","Brum","Apolo").contains(campus))throw new IllegalArgumentException("Confira veículo, sentido, campus e horário.");
            origin=texto(origin,280);
            destination="from-campus".equals(direction)?texto(destination,280):campus;
            Veiculo.vagasInteiras(seats);
            if(price==null||price.signum()<=0||price.compareTo(new BigDecimal("99999999.99"))>0||price.stripTrailingZeros().scale()>2)
                throw new IllegalArgumentException("Informe um preço positivo em reais com até dois decimais.");
            if(fuelPrice!=null&&fuelPrice.signum()<=0)throw new IllegalArgumentException("Referência de combustível inválida.");
            if(!"external".equals(paymentMode)&&!("pix".equals(paymentMode)&&pixRecipient!=null))
                throw new IllegalArgumentException("Confira a forma de pagamento.");
            if("external".equals(paymentMode))pixRecipient=null;
        }
    }
    static String texto(String s,int limite) {
        if(s==null||s.isBlank()||s.strip().length()>limite)throw new IllegalArgumentException("Confira os campos obrigatórios.");
        return s.strip();
    }
    public static class Conflito extends RuntimeException { public Conflito(String m){super(m);} }
    public void configurar(Dados d,Veiculo v,LocalDateTime agora,boolean temPedidos,int confirmados) {
        if(!Set.of("Aberta","Fechada").contains(situacao)||partida!=null&&!partida.isAfter(agora))throw new Conflito("Esta oferta não pode ser editada.");
        var horario=d.date().atTime(d.time());
        if(!horario.isAfter(agora))throw new IllegalArgumentException("Escolha data e horário futuros.");
        long centavos=d.price().movePointRight(2).longValueExact();
        if(temPedidos && (!d.direction().equals(dados.direction())||preco!=centavos))
            throw new Conflito("Com pedidos ativos, mantenha o preço e o sentido.");
        v.exigirVagas(d.seats().intValueExact());
        if (confirmados > 0 && (d.seats().intValueExact() < confirmados || !veiculo.equals(v.id())
                || !partida.equals(horario) || !d.origin().equals(dados.origin()) || !d.campus().equals(dados.campus())
                || !d.destination().equals(dados.destination()) || !Objects.equals(d.originPoint(),dados.originPoint())
                || !Objects.equals(d.destinationPoint(),dados.destinationPoint())))
            throw new Conflito("Já há passageiros confirmados. Preserve o trajeto, o veículo, o horário e suas vagas.");
        if (!temPedidos && d.route()!=null &&
                (!Objects.equals(Arrays.asList(d.originPoint(),d.destinationPoint()),d.route().points())
                 || d.originPoint()==null || d.destinationPoint()==null))
            throw new IllegalArgumentException("Recalcule o percurso para os pontos informados.");
        if (confirmados == 0) identificacao = v.resumo();
        veiculo=v.id(); dados=d;
        referencia=d.fuelPrice();
        atualizarPlano(true);
        if (!temPedidos) percurso=d.route();
        vagas=d.seats().intValueExact(); partida=horario; preco=centavos;
    }
    public void receber(UUID aluno,LocalDateTime agora) {
        if(dono.equals(aluno)||!"Aberta".equals(situacao)||!partida.isAfter(agora))throw new Conflito("Pedido indisponível para esta oferta.");
    }
    public void mudar(String nova,LocalDateTime agora) {
        if(nova.equals("Aberta")&&!partida.isAfter(agora))throw new Conflito("O horário da oferta já passou.");
        if(nova.equals(situacao))return;
        if(!Set.of("Aberta","Fechada").contains(situacao)||!Set.of("Aberta","Fechada","Cancelada").contains(nova))throw new Conflito("Esta operação não está disponível.");
        situacao=nova;
        atualizarPlano(false);
    }
    public void pagamento(String modo,Pix recebedor) {
        if(!Set.of("Aberta","Fechada").contains(situacao))throw new Conflito("O pagamento está fixado desde a partida.");
        var d=dados;
        dados=new Dados(d.vehicle(),d.direction(),d.origin(),d.campus(),d.destination(),d.date(),d.time(),
            d.seats(),d.price(),d.originPoint(),d.destinationPoint(),d.fuelPrice(),modo,recebedor,d.route(),d.enderecoId());
        atualizarPlano(false);
    }
    public void iniciar() { situacao="Em andamento"; }
    public void encerrar(boolean interrompida) { situacao=interrompida?"Interrompida":"Concluída"; }
    public UUID id(){return id;} public UUID dono(){return dono;}
    public String nome(){return nome;} public String situacao(){return situacao;}
    public Dados dados(){return dados;} public Veiculo.Resumo identificacao(){return identificacao;}
    public long preco(){return preco;} public LocalDateTime partida(){return partida;}
}
