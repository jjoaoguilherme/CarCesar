create table lote_csv(id uuid primary key, autor uuid not null references estudante(id), assinatura uuid not null);
