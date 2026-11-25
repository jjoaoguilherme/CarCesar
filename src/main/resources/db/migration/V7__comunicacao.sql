create table aviso (
 id uuid primary key, destinatario uuid not null references estudante(id),
 oferta uuid not null references oferta(id), texto varchar(600) not null, destino varchar(200) not null,
 criado timestamp with time zone default current_timestamp not null, lido boolean default false not null
);
create index aviso_destinatario on aviso(destinatario,criado);
create table mensagem (
 id uuid primary key, pedido uuid not null references pedido(id),
 remetente uuid not null references estudante(id), destinatario uuid not null references estudante(id),
 texto varchar(600) not null, criado timestamp with time zone default current_timestamp not null,
 lido timestamp with time zone
);
create index mensagem_pedido on mensagem(pedido,criado);
