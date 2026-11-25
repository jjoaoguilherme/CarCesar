create table viagem (
 oferta uuid primary key references oferta(id), motorista uuid not null references estudante(id),
 estado varchar(30) not null, iniciada timestamp with time zone not null,
 encerrada timestamp with time zone, distancia numeric(12,3), motivo varchar(600)
);
create table embarque (
 pedido uuid primary key references pedido(id), oferta uuid not null references viagem(oferta),
 passageiro uuid not null references estudante(id), ordem integer not null,
 estado varchar(20) not null, liberado boolean default false not null
);
create table registro_embarque (
 id uuid primary key, pedido uuid not null references embarque(pedido),
 autor uuid not null references estudante(id), estado varchar(20) not null,
 registrado timestamp with time zone default current_timestamp not null
);
create table ocupacao_viagem (
 estudante uuid primary key references estudante(id), oferta uuid not null references viagem(oferta),
 restrito boolean not null
);
create table trava_viagens (id integer primary key);
insert into trava_viagens values(1);
