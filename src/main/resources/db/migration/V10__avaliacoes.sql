create table avaliacao (
 pedido uuid not null references embarque(pedido), autor uuid not null references estudante(id),
 avaliado uuid not null references estudante(id), nota integer not null check(nota between 1 and 5),
 comentario varchar(300) not null, atualizado timestamp with time zone not null,
 primary key(pedido,autor)
);
create index avaliacao_recebida on avaliacao(avaliado);
