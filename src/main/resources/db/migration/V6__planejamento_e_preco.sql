alter table oferta add revisao_plano bigint default 0 not null;
alter table oferta add percurso json;
alter table oferta add referencia numeric(12,4);
alter table pedido add ordem integer;
alter table pedido add versao_preco bigint default 0 not null;
alter table pedido add concordou boolean default true not null;
alter table pedido add historico json default '[]' format json not null;
create index pedido_plano on pedido(oferta, ordem);
