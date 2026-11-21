# CarCesar

Aplicação acadêmica de caronas da CESAR School. Esta revisão da etapa 1 entrega um servidor Java com Spring Boot, o frontend original e a persistência JPA do relatório que o protótipo já permitia salvar. O Maven inclui o conteúdo de `dist/` no JAR a cada compilação.

## Iniciar e verificar

Instale um **JDK 21** e configure `JAVA_HOME` para a pasta do JDK. Inclua a pasta `bin` do JDK no `PATH` do terminal. O projeto inclui o Maven Wrapper. A primeira execução usa a internet para baixar o Maven e as dependências.

Na pasta do projeto, execute no PowerShell:

```powershell
java -version
.\mvnw.cmd verify
java -jar target/carcesar-0.1.0.jar
```

No Linux ou macOS, use `sh mvnw verify`. Com Maven 3.9 instalado, `mvn verify` também gera o mesmo JAR. Para desenvolver, `.\mvnw.cmd spring-boot:run` inicia diretamente pelo código-fonte.

Abra [a página inicial](http://127.0.0.1:4174/). Em um banco recém-criado, [a consulta do último relatório](http://127.0.0.1:4174/api/finance/snapshots) retorna `null`. Para conferir a gravação pela interface, use o login local de protótipo com e-mail fictício do domínio institucional e uma senha de teste. Escolha **Dar carona → Financeiro → Ver tendências financeiras → Salvar relatório no banco**. Encerre o processo com Ctrl+C, inicie o mesmo JAR na mesma pasta e use **Abrir último relatório salvo**. Os atalhos de demonstração usam dados próprios do navegador.

## Banco e configuração

O H2 é relacional, aceita transações e funciona dentro da JVM. O modo em arquivo conserva dados entre execuções e dispensa um serviço de banco no computador de cada integrante. O Flyway aplica as migrações SQL versionadas da pasta `src/main/resources/db/migration/`. Na inicialização, o Hibernate valida se as tabelas correspondem ao mapeamento JPA.

| Configuração | Valor local padrão | Uso |
| --- | --- | --- |
| `CARCESAR_PORT` | `4174` | Porta HTTP em 127.0.0.1 |
| `CARCESAR_DB_URL` | `jdbc:h2:file:./data/carcesar` | Banco H2 relativo à pasta de execução |
| `CARCESAR_DB_USER` | `sa` | Usuário técnico do H2 local |
| `CARCESAR_DB_PASSWORD` | Vazio | Senha técnica do banco local |

No PowerShell, por exemplo, `$env:CARCESAR_PORT = "4180"` altera a porta para a próxima execução. Para testar outro banco, use `$env:CARCESAR_DB_URL = "jdbc:h2:file:./data/verificacao"`. Para backup, encerre a aplicação e copie o arquivo `data/carcesar.mv.db`. Arquivos locais de dados, ambiente e build ficam fora do Git.

A base H2 começa vazia. O pacote original veio sem banco de uso. Um arquivo SQLite da versão anterior, se existir em outra instalação, precisa de conversão separada. A aplicação abre exclusivamente o banco configurado via JDBC.

## Testes

- `.\mvnw.cmd verify` executa o JUnit e os cenários Cucumber em português, e empacota a aplicação. Os cenários usam HTTP real em uma porta aleatória e H2 em memória. O teste de migração usa H2 em arquivo temporário e verifica que um relatório sobrevive à reabertura sem reaplicar a migração.
- Os resultados Java ficam em `target/surefire-reports/` e o relatório do Cucumber em `target/cucumber.html`.
- Opcionalmente, com Node.js 24, execute `node --test domain.test.cjs screens.test.cjs` para os testes de referência do frontend original. Alguns cenários representam regras a substituir, como aprovação automática, preço revisado sem novo aceite e telas de calendário.

## Estado funcional e organização

Acesso, caronas e mensagens ainda usam o estado local do protótipo. O relatório salvo é compartilhado na instância local. Use dados fictícios até a integração de autenticação e propriedade. O roteiro, os atalhos e os controles de simulação continuam visíveis nesta base de comparação e serão retirados ao integrar os fluxos.

O backend está organizado por contexto. Em `financeiro/`, `dominio` representa e valida o relatório, `aplicacao` define a porta de armazenamento, `infraestrutura` implementa essa porta com JPA e `web` mantém o contrato HTTP usado pelo frontend. Domínio e porta dependem apenas de Java. Os próximos contextos seguem essa direção de dependências conforme seus casos de uso forem implementados.

O [plano acadêmico](docs/plano-academico.md) relaciona linguagem, jornadas, etapas, testes e padrões. O [mapa dos contextos](docs/modelagem/carcesar.cml) importa os [subdomínios](docs/modelagem/subdominios.cml). As telas de referência e os materiais anteriores estão em `docs/referencias/`. O enunciado da disciplina está em `docs/referencias/documentos/Trabalho em grupo.pdf`.
