create table cobranca (
 pedido uuid primary key references embarque(pedido), original bigint not null check(original>0),
 dispensado bigint default 0 not null, adiamento varchar(20), motivo varchar(600)
);
insert into cobranca(pedido,original)
select e.pedido,p.preco from embarque e join pedido p on p.id=e.pedido join viagem v on v.oferta=e.oferta
where e.estado='Embarcou' and v.estado in ('Percurso encerrado','Encerrada');
create table envio_pagamento (
 id uuid primary key, pedido uuid not null references cobranca(pedido), valor bigint not null check(valor>0),
 data date not null, referencia varchar(80) not null, estado varchar(20) not null,
 motivo varchar(600), criado timestamp with time zone default current_timestamp not null,
 pendente uuid generated always as (case when estado='Em análise' then pedido end), unique(pendente)
);
create table recebimento (
 id uuid primary key, pedido uuid not null references cobranca(pedido), valor bigint not null check(valor>0),
 data date not null, envio uuid unique references envio_pagamento(id)
);
create table ajuste_recebimento (
 id uuid primary key, recebimento uuid not null references recebimento(id), valor bigint not null check(valor>0),
 motivo varchar(600) not null, autor uuid not null references estudante(id),
 criado timestamp with time zone default current_timestamp not null
);
create table operacao_financeira (
 id uuid primary key, autor uuid not null references estudante(id), pedido uuid not null references cobranca(pedido),
 acao varchar(30) not null
);
