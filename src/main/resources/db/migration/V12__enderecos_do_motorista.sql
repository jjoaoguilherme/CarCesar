create table endereco_motorista (
    id uuid primary key, dono uuid not null references estudante(id),
    rua varchar(100) not null, numero varchar(12) not null, bairro varchar(55) not null,
    cidade varchar(55) not null, estado char(2) not null, cep char(8) not null,
    complemento varchar(120) not null, lat double precision not null check(lat between -90 and 90),
    lon double precision not null check(lon between -180 and 180)
);
create index endereco_por_motorista on endereco_motorista(dono);
create table campus (
    codigo varchar(20) primary key, nome varchar(20) not null, endereco varchar(200) not null,
    lat double precision not null, lon double precision not null
);
insert into campus values
 ('Brum','Brum','Avenida Cais do Apolo, 77, Bairro do Recife, Recife - PE, CEP 50030-220',-8.0596986,-34.8724827),
 ('TiraDentes','Tiradentes','Rua Bione, Cais do Apolo, 220, Bairro do Recife, Recife - PE, CEP 50030-390',-8.058257,-34.8719944),
 ('Apolo','Apolo','Cais do Apolo, 463, Bairro do Recife, Recife - PE, CEP 50030-230',-8.0562471,-34.8719589);
