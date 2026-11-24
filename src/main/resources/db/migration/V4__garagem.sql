create table veiculo (
    id uuid primary key,
    dono uuid not null references estudante(id),
    modelo varchar(80) not null,
    cor varchar(40) not null,
    placa varchar(7) not null,
    capacidade integer not null check (capacidade between 1 and 20),
    combustivel varchar(12) not null,
    consumo numeric(10,1) not null check (consumo > 0),
    arquivado boolean not null default false,
    placa_ativa varchar(7) generated always as (case when not arquivado then placa end),
    unique (dono, placa_ativa)
);
create table abastecimento (
    id uuid primary key,
    veiculo uuid not null references veiculo(id),
    data_compra date not null,
    litros numeric(12,2) not null check (litros > 0),
    centavos bigint not null check (centavos > 0),
    ordem bigint generated always as identity
);
create index abastecimento_por_veiculo on abastecimento(veiculo, data_compra, ordem);
create table uso_de_veiculo (
    oferta uuid primary key,
    veiculo uuid not null references veiculo(id),
    vagas integer not null check (vagas between 1 and 20)
);
create index uso_por_veiculo on uso_de_veiculo(veiculo);
