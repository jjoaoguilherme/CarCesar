# CarCesar

Aplicação acadêmica de caronas da CESAR School em Java, Spring Boot e H2. O servidor gerencia cadastro, confirmação de e-mail, sessão, recuperação de senha, edição de perfil, progresso dos guias administração de contas, garagem, ofertas, pedidos e planejamento de caronas. A interface HTML/CSS/JS usa a mesma origem da API.

## Execução para avaliação

A entrega roda no computador do avaliador. O GitHub disponibiliza o código-fonte. Cada instalação cria seu próprio banco H2. Para avaliar a interação entre motorista e passageiro, use duas contas no mesmo servidor, uma em janela normal e outra em janela privativa.

No Windows, extraia o projeto, instale o JDK 21 e configure `JAVA_HOME` e o `PATH` conforme a seção **Iniciar e verificar**. Abra o PowerShell na pasta que contém `pom.xml` e execute `.\mvnw.cmd clean verify`. Quando aparecer **BUILD SUCCESS**, escolha uma das opções abaixo.

**Para avaliar sem configurar e-mail**, siga os dois últimos comandos da seção **Iniciar e verificar** para abrir o perfil `dev`. Cadastre um estudante fictício com domínio `@cesar.school`. Abra o arquivo de mensagem mais recente em `data/caixa-local/`, confira o destinatário e insira o código de oito dígitos no site.

**Para testar a entrega na caixa de entrada**, dê dois cliques em `Abrir CarCesar.cmd`. Na primeira execução, digite na janela a senha de app de 16 caracteres do Gmail remetente e, quando solicitado, o endereço completo desse mesmo Gmail. O iniciador protege a senha com a conta do Windows e abre o site. Mantenha a janela aberta. No site, cadastre um endereço institucional ao qual tenha acesso e confirme o código recebido. O Gmail usado pelo servidor para enviar mensagens e o endereço do estudante que recebe o código têm funções distintas. [Gerenciar senhas de app do Google](https://myaccount.google.com/apppasswords)

### Contas para testar motorista e passageiro

Ao iniciar com o perfil `dev`, o sistema cria estas duas contas de estudante já confirmadas. Use um banco de desenvolvimento com dados fictícios, pois estas credenciais são públicas.

| Área a escolher | Login | Senha |
|---|---|---|
| Dar carona | `demo.motorista@cesar.school` | `Motorista-Demo-01` |
| Pegar carona | `demo.passageiro@cesar.school` | `Passageiro-Demo-02` |

Entre como motorista na janela normal e como passageiro em uma janela privativa do mesmo navegador. Para testar uma solicitação, cadastre um veículo e um endereço no perfil do motorista, publique uma oferta futura e use a conta de passageiro para procurar a carona na mesma data e sentido.

## Endereços e mapa das caronas

Em **Meu perfil → Meus endereços**, cadastre rua, número, bairro, cidade, UF e CEP. O complemento é opcional e privado. O CarCesar consulta o Photon ao completar os campos e usa os dados do OpenStreetMap. Confira sugestões aproximadas ou clique no mapa para posicionar o marcador. A consulta externa exclui o complemento. A variável opcional `CARCESAR_PHOTON_URL` aceita o endereço do endpoint de pesquisa de uma instalação própria do Photon. A consulta e as imagens do mapa dependem de conexão. Os endereços e pontos já salvos ficam no banco local.

Em **Criar carona**, selecione o endereço do perfil e o campus. Na ida o campus é o destino. Na volta ele é a saída. Para ajustar uma portaria só naquela viagem, escolha saída ou destino e clique no mapa. O ajuste exige novo cálculo do percurso. Uma oferta publicada conserva seu trajeto mesmo se o endereço do perfil for editado ou excluído. Os três pontos do catálogo foram obtidos dos marcadores de cada prédio indicados pela [CESAR School](https://www.cesar.school/infraestrutura-e-localizacao/).

## Iniciar e verificar

Instale um **JDK 21** e configure `JAVA_HOME` para a pasta do JDK. Inclua a pasta `bin` do JDK no `PATH` do terminal. O projeto inclui o Maven Wrapper. A primeira execução usa a internet para baixar o Maven e as dependências.

Na pasta do projeto, execute no PowerShell:

```powershell
java -version
.\mvnw.cmd clean verify
$env:SPRING_PROFILES_ACTIVE = "dev"
java -jar target/carcesar-0.1.0.jar
```

No Linux ou macOS, use `sh mvnw verify`. Com Maven 3.9 instalado, `mvn verify` também gera o mesmo JAR. Para desenvolver, `.\mvnw.cmd spring-boot:run` inicia diretamente pelo código-fonte.

### Testar o acesso em desenvolvimento

1. Abra [a página inicial](http://127.0.0.1:4174/) e clique em **Criar conta**. Informe nome e sobrenome, matrícula, telefone com DDD, um endereço fictício terminado em `@cesar.school` e uma senha de teste com 10 a 128 caracteres.
2. No perfil `dev`, cada mensagem é gravada em um arquivo de texto em `data/caixa-local/`. Encontre o arquivo pelo destinatário e pelo assunto, copie o código de oito dígitos e confirme-o na página. Essa caixa é acessível pelo sistema de arquivos do desenvolvedor. O código não aparece no site.
3. Escolha **Pegar carona** ou **Dar carona**. Em **Meu perfil**, confira os dados do cadastro. Use uma janela privativa ou outro perfil do navegador para cadastrar o segundo estudante. Duas abas do mesmo perfil compartilham a sessão.
4. Na área do motorista, salve um relatório em **Financeiro → Ver tendências financeiras**. O segundo estudante só poderá consultar os relatórios vinculados à própria conta.
5. Saia e use **Esqueci minha senha**. Abra o link da caixa local, defina uma nova senha e entre novamente. Uma sessão anterior da mesma conta perde acesso à API. Ao recarregar uma janela com a sessão antiga, aparece o login.

Para selecionar outra pasta de mensagens, defina `CARCESAR_CAIXA_LOCAL` antes da inicialização. Use o perfil de desenvolvimento apenas com dados fictícios.

### Conferir perfil, guias e administração

1. Em **Meu perfil**, altere nome, matrícula ou telefone e salve. Entre com a mesma conta em outra janela privativa e confira os valores. O e-mail institucional continua vinculado à confirmação original.
2. Escolha a área de passageiro, avance um passo no guia e recarregue. O guia retoma o passo salvo. Use **Pular guia** ou conclua a apresentação. Para consultar o conteúdo de novo, use **Rever o guia**. O motorista e o passageiro têm progressos independentes.
3. Para disponibilizar a administração, crie e confirme uma segunda conta de teste. Encerre o servidor com Ctrl+C. Na mesma pasta e com a mesma configuração de banco, execute o comando abaixo, substituindo o endereço pelo dessa conta. Reinicie a aplicação e autentique-se com ela.

```powershell
java -jar target/carcesar-0.1.0.jar promover-admin exemplo@cesar.school
java -jar target/carcesar-0.1.0.jar
```

4. Abra **Administração**, busque o primeiro estudante pelo nome ou e-mail, bloqueie a conta e informe o motivo. Na janela do estudante, recarregue para ver **Acesso bloqueado**. Na administração, filtre por **Bloqueado**, consulte o histórico e reative a conta com um novo motivo. Confira os dois registros e o retorno do acesso do estudante.

O bloqueio vale nas sessões abertas e nos novos logins. O servidor permite consultar a própria sessão e sair. A tela restrita recupera viagens em andamento e saldos da própria participação disponíveis naquele navegador. A sincronização dessas exceções entre dispositivos faz parte das etapas de viagem e pagamento.

### Conferir veículos e abastecimentos

1. Entre como motorista, abra **Veículos** e cadastre o modelo, a cor, uma placa brasileira, a capacidade de passageiros, o combustível e o consumo em km/L. A mesma placa pode pertencer a dois estudantes. Cada um pode ter somente um cadastro ativo dessa placa.
2. Em **Abastecimentos**, registre 20,50 litros por R$ 123,00 para esse veículo. Confira R$ 6,00 por litro. Abra uma segunda sessão da mesma conta e confirme que o lançamento aparece. Em uma conta diferente, abra a garagem para conferir o isolamento.
3. Na tela existente de criar carona, selecione o veículo. A referência sugerida vem da compra mais recente desse veículo e pode ser alterada. Depois de publicar, tente remover o veículo ou reduzir sua capacidade abaixo das vagas anunciadas em outra sessão. Cancele a oferta na sessão de origem e repita.
4. Após arquivar o veículo, consulte a compra em **Abastecimentos**. É possível corrigir ou excluir compras antigas. Para lançar uma nova, selecione um veículo ativo.

A garagem usa o banco H2 da aplicação. O cadastro começa vazio para cada conta e os dados anteriores do protótipo continuam no navegador de origem. O H2 mantém as novas ofertas e suas vagas. A interface final consulta as ofertas do banco. Os registros legados do protótipo ficam no armazenamento original do navegador.

### Conferir ofertas e pedidos em duas contas

1. Abra uma sessão como motorista e outra em janela privativa como passageiro, com contas confirmadas distintas. Na área do motorista, publique uma ida para um dos campi com data futura, preço por pessoa e um veículo ativo.
2. Como passageiro, abra **Buscar caronas**. Informe sentido, campus, data e parada, abra a oferta e solicite a vaga. Confira **Pendente** em **Minhas caronas**. No motorista, reabra **Gerenciar** para consultar o pedido e o número de vagas livres.
3. Desista na janela do passageiro e confira o estado **Cancelada** nas duas sessões. Para uma volta, publique outra oferta com encontro no campus e destino final. O passageiro informa onde quer descer.
4. Fechar solicitações encerra os pedidos pendentes. Reabrir antes do horário permite novos pedidos. Cancelar encerra a oferta e libera o veículo quando ele já não tem outras ofertas ativas. Após o horário de partida, o servidor encerra os pedidos pendentes ao consultar as caronas.

A busca exibe trajeto, horário, motorista, vagas e preço. O painel de cada estudante inclui somente os pedidos feitos por ele e os recebidos nas próprias ofertas. As ofertas novas recebem pedidos pendentes. Em **Gerenciar**, selecione os pedidos para compor o trajeto. A vaga continua livre até **Aceitar definitivamente**. O grupo, as paradas e os preços ficam gravados no H2.

### Verificar o planejamento com duas contas

1. Abra o motorista e o passageiro em perfis de navegador diferentes. Publique uma oferta futura e envie um pedido na outra conta.
2. Na gestão da oferta, selecione o passageiro e altere o preço. Em **Minhas caronas**, o passageiro vê o valor anterior e o novo e pode concordar ou desistir. As telas de gestão e participação consultam as mudanças enquanto estão abertas. Recarregar também atualiza os dados.
3. Depois da concordância, clique em **Aceitar definitivamente**. Confira o preço, a ordem e as vagas nas duas contas. A desistência libera a vaga.
4. Para comparar percursos, marque origem, destino e paradas no mapa ou informe as coordenadas. A primeira ordenação usa proximidade em linha reta. Com paradas na seleção, o navegador consulta o OSRM e compara as posições possíveis da nova parada. Informe o preço por litro e o consumo do veículo para conferir a previsão de combustível. Com o serviço indisponível ou sem pontos suficientes, use os endereços e confirme manualmente.

### Envio por e-mail

Fora dos perfis de desenvolvimento e teste, o adaptador usa SMTP com STARTTLS obrigatório. Configure no ambiente `CARCESAR_SMTP_HOST`, `CARCESAR_SMTP_PORT` (padrão 587), `CARCESAR_SMTP_USER`, `CARCESAR_SMTP_PASSWORD` e `CARCESAR_REMETENTE`. `CARCESAR_SMTP_AUTH` é verdadeiro por padrão. Para sair do perfil local no PowerShell, use `Remove-Item Env:SPRING_PROFILES_ACTIVE` se a variável estiver definida. O endereço base de recuperação vem de `CARCESAR_URL` ou de `http://127.0.0.1` na porta configurada. Use a mesma origem para abrir o site e o link. A execução acadêmica documentada é em loopback.

### Sessão, confirmação e recuperação

O servidor usa PBKDF2 com salt individual para senhas e códigos de confirmação. O código expira em 15 minutos, aceita cinco erros e pode ser reenviado após um minuto. Um reenvio substitui o código anterior. O link de recuperação contém um token aleatório de 256 bits, expira em 20 minutos e só pode ser usado uma vez. O banco armazena apenas o resumo do token. Os pedidos de recuperação têm a mesma resposta pública para endereços existentes e desconhecidos.

A sessão usa cookie HttpOnly e SameSite=Strict, expira após 30 minutos de inatividade e é substituída no login e na confirmação. Logout encerra a sessão atual. Redefinir a senha revoga as sessões anteriores da mesma conta. Reiniciar o servidor também encerra as sessões em memória. As operações de escrita da API validam a origem do navegador. Até 60 requisições de escrita de acesso por IP são aceitas a cada cinco minutos, excetuando logout. `CARCESAR_COOKIE_SECURE=true` habilita o atributo Secure para HTTPS.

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

A identidade, o perfil editável, os guias, as decisões administrativas, os veículos e os abastecimentos são persistidos no servidor. Novas ofertas e pedidos ficam no H2 e podem ser consultados em outras sessões. Viagens anteriores e mensagens do protótipo ainda usam o armazenamento local da conta. Os relatórios gravados após o cadastro ficam associados ao estudante autenticado. A migração V2 preserva os relatórios anteriores sem atribuí-los a contas novas. As páginas de prévia e o script de demonstração estão excluídos do JAR.

O backend está organizado por contexto. Em `financeiro/`, `dominio` representa e valida o relatório, `aplicacao` define a porta de armazenamento, `infraestrutura` implementa essa porta com JPA e `web` mantém o contrato HTTP usado pelo frontend. Domínio e porta dependem apenas de Java. Os próximos contextos seguem essa direção de dependências conforme seus casos de uso forem implementados.

O [plano acadêmico](docs/plano-academico.md) relaciona linguagem, jornadas, etapas, testes e padrões. O [mapa dos contextos](docs/modelagem/carcesar.cml) importa os [subdomínios](docs/modelagem/subdominios.cml). As telas de referência e os materiais anteriores estão em `docs/referencias/`. O enunciado da disciplina está em `docs/referencias/documentos/Trabalho em grupo.pdf`.

## Mensagens e notificações

Após o aceite, abra **Enviar mensagem** no pedido ou **Mensagens** no menu. A conversa fica disponível nas duas contas e conserva seu histórico depois da desistência ou do cancelamento. Cada mensagem tem até 600 caracteres. O destinatário marca a leitura ao abrir a conversa.

A central **Notificações** abre em Não lidas e reúne pedidos, confirmações, revisões de preço e cancelamentos. Abra o aviso para acessar a carona e marcá-lo como lido. Os filtros por carona e situação também se aplicam à ação de marcar avisos como lidos.

## Viagem

Feche as solicitações e, no horário anunciado, abra **Preparar partida**. O motorista confirma cada embarque na ordem da rota e pode corrigir uma presença durante o percurso. Passageiros ausentes ficam liberados. Ao entrar novamente, o sistema recupera a participação ativa.

Ao chegar, informe a distância realizada. Se precisar interromper, use **Interromper viagem** e registre o motivo. A interrupção libera as contas e conserva o histórico.

## Pagamentos

Após o encerramento normal, o passageiro informa valor, data e referência do pagamento. Para Pix, use o QR Code ou Copia e Cola do saldo e autorize no aplicativo do banco. O motorista confere o recebimento e confirma ou recusa com motivo. Pagamentos parciais reduzem o saldo.

**Pagar depois** solicita autorização ao motorista. Com autorização, o passageiro retoma o site e consulta a dívida em **Meus pagamentos**. O motorista fica liberado depois da resolução de todos os presentes.

Em **Recebimentos**, é possível registrar dinheiro recebido externamente, dispensar o saldo com motivo e registrar ajuste ou devolução de um recebimento. A tela conserva os valores originais, as dispensas e os ajustes. Um ajuste pode reabrir saldo, e a participação já liberada continua livre.

Para verificar, use perfis de navegador separados. Confirme dois passageiros, registre os embarques e encerre o percurso. Informe um pagamento parcial na primeira conta, confira como motorista e autorize pagar o restante depois. Resolva o segundo passageiro e confira a liberação do motorista.

## Avaliações, indicadores e entrega

Em **Viagens**, abra uma viagem concluída normalmente. Após a liberação, escolha **Avaliar** no cartão do participante presente. Salve uma nota entre 1 e 5 e, se quiser, um comentário de até 300 caracteres. Reabra o cartão para editar ou excluir. O destinatário consulta **Avaliações recebidas** em **Meu perfil**.

O motorista encontra os dez indicadores em **Financeiro** e os gráficos por ano ou mês em **Tendências financeiras**. O relatório salvo pertence à conta. A importação aceita arquivos UTF-8 de até 1 MB, com cabeçalho `cobranca;valor;data` e até 1000 linhas. Use o código exibido em Recebimentos. Confira a prévia e confirme o lote. A gravação revalida o proprietário, a data, duplicatas e o saldo acumulado.

O [guia funcional](docs/CarCesar-entrega.pdf) reúne o domínio, os fluxos e a sequência de demonstração. O [plano acadêmico](docs/plano-academico.md) contém o mapa de histórias, a divisão proposta e os quatro níveis de DDD. Os modelos do Context Mapper estão em `docs/modelagem`.
