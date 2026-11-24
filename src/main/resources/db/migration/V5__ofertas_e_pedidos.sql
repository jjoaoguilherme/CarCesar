create table oferta (
 id uuid primary key, versao bigint not null, dono uuid not null references estudante(id), veiculo uuid not null references veiculo(id),
 vagas integer not null check(vagas between 1 and 20), preco bigint not null check(preco>0),
 partida timestamp not null, situacao varchar(16) not null, nome varchar(150) not null,
 dados json not null, identificacao json not null
);
create index oferta_busca on oferta(situacao, partida);
create index oferta_veiculo on oferta(veiculo,situacao);
create table pedido (
 id uuid primary key, versao bigint not null, oferta uuid not null references oferta(id), passageiro uuid not null references estudante(id),
 nome varchar(150) not null, parada varchar(250) not null, ponto json, preco bigint not null,
 criado timestamp with time zone not null, situacao varchar(16) not null,
 passageiro_ativo uuid generated always as (case when situacao in ('Pendente','Aceita') then passageiro end),
 unique(oferta,passageiro_ativo)
);
create index pedido_por_passageiro on pedido(passageiro);
