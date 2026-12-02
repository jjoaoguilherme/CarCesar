# Desenvolvimento e entrega do CarCesar

## Requisitos e divisão

O enunciado da disciplina exige um sistema web em Java com banco relacional, apresentação web e mapeamento objeto-relacional. A equipe escolheu Spring Boot, JPA/Hibernate, H2 e o frontend HTML/CSS/JS existente. O projeto será um monólito modular com um único processo Java. Os contextos são fronteiras de responsabilidade dentro dele.

O grupo deve ter de quatro a seis integrantes. Cada integrante desenvolve duas funcionalidades altas, uma média e duas baixas, ou quatro baixas. Cada funcionalidade contabilizada precisa ser completa e incluir uma operação de escrita. A classificação abaixo mantém a proposta acadêmica da equipe e será acompanhada pelas operações verificáveis de cada entrega.

| Integrante | Funcionalidades propostas | Exemplos de escrita a demonstrar |
| --- | --- | --- |
| 1 | Gestão de caronas e painel financeiro/tendências (duas altas) | Publicar e gerir uma oferta. Gravar e reabrir um relatório privado. |
| 2 | Pagamentos/recebimentos (média), onboarding/perfil/administração e avaliações (duas baixas) | Conferir pagamento, salvar perfil ou bloquear conta e registrar avaliação. |
| 3 | Planejamento para os dois papéis (média), viabilidade e veículos (duas baixas) | Registrar a ordem de paradas, revisar preço de um pedido a partir da viabilidade e manter veículo. |
| 4 | Mensagens (média), notificações e abastecimentos (duas baixas) | Enviar mensagem, marcar aviso como lido e registrar abastecimento. |
| 5 | Sem definição | Em aberto. |

Na entrega, código, documentos e CML devem estar juntos em um repositório GitHub público ou privado com acesso para `@profsauloaraujo`. O endereço remoto está pendente. O registro das interações com IA é de responsabilidade do usuário.

## Domínio e linguagem onipresente

Um **estudante** participa como **motorista** ou **passageiro** com a mesma conta. O motorista publica uma **oferta** para um trecho de ida ou de volta. Uma **solicitação** é o pedido de um passageiro naquela oferta. Um pedido pendente e uma **seleção provisória** permitem planejar as paradas. A vaga é ocupada no **aceite definitivo**, com o preço individual vigente e a concordância do passageiro quando o preço foi revisado.

A **viagem** começa na partida registrada pelo motorista. O **embarque** confirma presença. Na volta, o embarque é comum no campus e as paradas individuais são desembarques. O **encerramento do percurso** fixa as presenças e gera uma **cobrança** para cada presente. Um **recebimento** registra o valor conferido pelo motorista. **Adiamento autorizado** libera o passageiro e mantém o saldo. **Dispensa** reduz a obrigação sem gerar receita. O **relatório salvo** preserva o recorte e os valores do momento da gravação.

## Mapa inicial da história do usuário

Leia as atividades da esquerda para a direita. Cada coluna será detalhada com os cenários de sucesso e de exceção quando sua funcionalidade entrar em desenvolvimento. Os números indicam as etapas correspondentes.

| Ator | Entrar e se preparar (2–4) | Combinar a carona (5–7) | Viajar (7–8) | Acertar e consultar (9–11) |
| --- | --- | --- | --- | --- |
| Passageiro | Verificar e-mail e completar perfil | Buscar, solicitar, concordar com novo preço e conversar | Consultar instruções e acompanhar o embarque | Informar pagamento ou pedir adiamento, avaliar e consultar saldo |
| Motorista | Completar perfil, cadastrar veículo e abastecer | Publicar, ordenar paradas, revisar preço e confirmar participantes | Fechar pedidos, partir, registrar presenças e encerrar | Conferir recebimentos, avaliar, consultar indicadores e salvar relatório |
| Administração | Buscar, bloquear e reativar contas | Aplicar restrições da conta | Permitir concluir participação em curso | Permitir resolver pendência coberta pela exceção |

Os 27 arquivos de interface e as 20 capturas em `docs/referencias/telas/` são a referência de alta fidelidade. A cada fluxo integrado, comparar a tela real com a referência, conservar a identidade visual e registrar a captura revista quando mudar a interação. Capturas do roteiro e da simulação documentam o estado original.

## DDD e arquitetura limpa

| Nível | Artefato e evolução |
| --- | --- |
| Preliminar | Descrição do domínio, glossário e mapa de histórias acima. Rever os termos com o fluxo de cada etapa e usar o mesmo vocabulário nas telas e no Gherkin. |
| Estratégico | `modelagem/subdominios.cml` separa os cinco contextos. `modelagem/carcesar.cml` registra o mapa pretendido e as dependências. Os contextos de caronas e financeiro trocam dados através das participações. A comunicação usa eventos para entregar avisos. |
| Tático | O modelo representa o relatório salvo e, na etapa 2, o Estudante, seu identificador e a Sessão vinculada à versão de acesso. Adicionar agregados, entidades, objetos de valor, portas e invariantes ao implementar cada contexto. Por exemplo, Oferta limita o aceite por vagas e versão de preço, e Cobrança controla saldo e confirmação única. |
| Operacional | Entregar cada fatia pelo frontend, adaptador HTTP, caso de uso e adaptador JPA. Manter as regras independentes de Spring, aplicar migrações incrementais e exercitar transações, concorrência e autorização no servidor. |

Abra os dois arquivos juntos com o Context Mapper no VS Code ou no Eclipse. O mapa usa `TO_BE` para identificar as fronteiras previstas. Validar referências, sintaxe e consistência após cada evolução dos modelos.

## Padrões de projeto

| Padrão | Problema concreto e aplicação | Teste que demonstrará o padrão |
| --- | --- | --- |
| Decorator (implementado na etapa 3) | `AlteracaoAuditada` envolve o caso de uso de bloqueio/reativação para registrar administrador, motivo e horário. O caso de uso envolvido mantém a regra de mudança de estado. O decorador executa alteração e auditoria na mesma transação. | Uma mudança concluída gera um registro. Uma ação rejeitada ou revertida preserva estado e histórico. |
| Strategy (etapa 6) | A ordenação dos candidatos passa da proximidade inicial ao menor acréscimo de rota depois da primeira seleção. Uma estratégia por critério permite trocar o cálculo sem duplicar a gestão de vagas. | O mesmo conjunto de candidatos muda de ordem conforme a seleção, preservando a ordem dos já escolhidos. |
| Observer (etapa 7) | O aceite ou a alteração de preço produz um evento. A central observa o evento e registra avisos para os envolvidos. Pagamentos acrescentam novos eventos na etapa 9. Persistir os avisos junto à operação para que um rollback não deixe notificações indevidas. | Aceite concluído avisa o destinatário uma vez. Falha ao confirmar o grupo não gera aviso. |
| Iterator (etapa 11) | Percorrer os registros do CSV de recebimentos mantendo número de linha e valores. A prévia e a aplicação percorrem o mesmo formato, com validação por linha, soma acumulada e transação do lote. Usar o iterador do leitor de CSV quando ele já cumprir esse contrato. | Um erro no fim do arquivo indica a linha e impede gravação parcial. Um lote válido registra todos os recebimentos uma única vez. |

### Perfil e administração na etapa 3

O titular edita nome, matrícula e telefone. O e-mail confirmado identifica a conta. Cada guia pertence ao estudante e à área escolhida. O passo salvo permite retomar em outra sessão. Dispensar ou concluir um guia encerra a apresentação automática e mantém a revisão disponível.

A administração consulta a situação do perfil e dos guias por área, busca as contas e altera o acesso com motivo obrigatório. O registro identifica autor, conta afetada, instante e decisão. Repetir a mesma decisão preserva o histórico. O cenário de falha de auditoria força a reversão da mudança no H2. Bloquear uma conta preserva a situação do e-mail. Na interface, o estudante bloqueado pode sair ou resolver uma participação em andamento e o respectivo saldo. Viagem e pagamento ainda dependem dos registros do navegador até as etapas 8 e 9.

As capturas da etapa documentam o [perfil editável](referencias/telas/etapa-3/perfil.png), o [guia retomado](referencias/telas/etapa-3/guia-retomado.png) e o [histórico administrativo](referencias/telas/etapa-3/administracao.png) em contas de teste.

### Garagem na etapa 4

**Veículo ativo** é o cadastro que o motorista pode selecionar para uma oferta ou uma nova compra. A capacidade conta somente passageiros. **Arquivar** retira o veículo das opções e conserva os lançamentos anteriores. Uma placa brasileira, normalizada sem hífen, identifica um veículo ativo por proprietário. **Abastecimento** registra uma compra. O valor fica em centavos e o preço por litro resulta da divisão pelo volume. A referência da oferta usa a data mais recente e, em caso de empate, a ordem de cadastro.

O contexto Garagem mantém as vagas comprometidas por veículo e oferta. A edição verifica a maior quantidade anunciada entre as ofertas ativas. O servidor serializa gravações da mesma conta e verifica a titularidade antes de alterar veículos, compras ou vínculos. A oferta guarda a cópia do veículo e a referência de combustível escolhida. A etapa 5 levará a oferta completa ao servidor. Os cenários Cucumber exercitam o isolamento, a manutenção do histórico e os conflitos entre sessões. As telas da etapa estão em [Veículos](referencias/telas/etapa-4/veiculos.png) e [Abastecimentos](referencias/telas/etapa-4/abastecimentos.png).

### Ofertas e pedidos na etapa 5

Uma **oferta** representa um trecho com horário, veículo e preço por pessoa. Um **pedido de vaga** registra a parada do passageiro e o preço vigente em centavos. O motorista publica ida e volta separadamente. O passageiro informa embarque na ida e desembarque na volta. O servidor obtém a identidade da sessão e a identificação do veículo na garagem.

A oferta e seus pedidos formam um agregado no CML. O servidor serializa mudanças no mesmo trecho e impede pedidos ativos duplicados. Fechar, vencer ou cancelar altera os pedidos correspondentes na mesma transação. O cenário Cucumber cobre dois pedidos pendentes para uma vaga, desistência, fechamento, reabertura, vencimento e liberação do veículo. As capturas mostram a [gestão da oferta](referencias/telas/etapa-5/gestao-da-oferta.png) e o [pedido do passageiro](referencias/telas/etapa-5/pedido-pendente.png).

## Etapas e critérios de verificação

Cada etapa requer aprovação explícita. Ao concluir uma etapa, mostrar o resultado, os testes e os passos para conferência. Registrar os commits após a aprovação. O push depende da configuração do remoto.

| Etapa | Entrega funcional | Modelagem, evidência e teste de aceite |
| --- | --- | --- |
| 1. Base Java | Servir as telas originais, migrar uma base H2 e manter a gravação/leitura local de relatório | Mapa inicial em CML, glossário, histórias e referência visual. Cucumber verifica HTTP e persistência, JUnit verifica reabertura do arquivo. |
| 2. Cadastro e acesso | Cadastro institucional, e-mail de uso único, login, sessão, recuperação e logout. Retirar os atalhos fictícios da entrada. | Modelar Estudante e Sessão. Validar duas contas, duplicidade, expiração e recuperação. |
| 3. Perfil e administração | Perfil, progresso dos guias, busca administrativa, bloqueio e reativação | Vincular guias à conta, modelar restrições, aplicar Decorator à auditoria e provar bloqueio via API. |
| 4. Garagem | Veículos e abastecimentos por motorista | Modelar capacidade, placa ativa e referência de combustível. Testar persistência e isolamento entre proprietários. |
| 5. Ofertas e pedidos | Publicar ida e volta, buscar, solicitar, desistir, cancelar e encerrar pedidos vencidos | Ampliar o agregado Oferta. Testar em duas sessões que pendência não ocupa vaga. |
| 6. Planejamento e aceite (aprovada) | Rotas, seleção provisória, viabilidade, revisão individual do preço e aceite definitivo do grupo | Documentar e testar Strategy. Exercitar última vaga concorrente, desistência simultânea, preço desatualizado e indisponibilidade de rota. |
| 7. Comunicação | Conversas privadas, leitura, notificações e filtros | Modelar eventos e aplicar Observer. Testar o aviso e a conversa entre dois participantes e a privacidade diante de um terceiro. |
| 8. Viagem | Partida, embarques sequenciais e correções, retomada na tela restrita, encerramento normal ou excepcional | Separar percurso de resolução financeira. Testar ausência sem cobrança, sessões restritas, interrupção e repetição do encerramento. |
| 9. Pagamento | Pix por saldo, pagamento externo, conferência, adiamento, dispensa, ajustes e liberação | Modelar Cobrança e Recebimento. Testar valores parciais, confirmação única e liberação individual com dois passageiros. |
| 10. Avaliações | Criar, editar, excluir e consultar avaliações recebidas | Modelar a relação entre presença, autor e participação. Testar elegibilidade, unicidade e avaliação opcional. |
| 11. Financeiro | Dez indicadores, tendências, relatórios privados, importação e exportação | Aplicar Iterator no CSV, calcular com dados do servidor e validar filtros, saldo, custos ausentes, lote atômico e acesso ao relatório próprio. |
| 12. Entrega acadêmica | Revisar a experiência completa em desktop e celular e remover os últimos vestígios de demonstração na interface final | Percorrer em contas independentes. Consolidar CML, histórias, protótipos de alta fidelidade, PDF funcional, instruções reproduzíveis e evidências dos quatro padrões. Conferir a distribuição e a disponibilidade dos artefatos no GitHub. |

### Etapa 6 · Planejamento e aceite

Uma **parada selecionada** tem posição no trajeto e continua pendente. O **aceite definitivo** ocupa a vaga e fixa o preço. Uma **revisão de preço** registra valores anterior e novo, instante e versão. A manifestação do passageiro vale para aquela revisão. A oferta mantém a revisão do planejamento e o percurso correspondente aos pontos ordenados.

A gestão usa Strategy ao ordenar candidatos. A função de proximidade mede a linha reta até a referência do sentido escolhido. A de desvio compara o acréscimo calculado para as inserções na rota. Ambas usam o mesmo desempate por data e identificador. O teste de ordenação exercita os dois critérios no mesmo conjunto. O agregado serializa mudanças em cada oferta e confirma o grupo numa transação. Os cenários de duas sessões cobrem a última vaga, o conflito de versão, a desistência e o rollback do grupo.

As referências visuais registram o [planejamento com percurso](referencias/telas/etapa-6/planejamento-com-percurso.png), a [seleção sem coordenadas](referencias/telas/etapa-6/selecao-do-motorista.png) e a [concordância do passageiro](referencias/telas/etapa-6/revisao-do-preco.png). Na validação do percurso, foram usados pontos de teste no Recife. A indisponibilidade do roteador foi exercitada em sessão de teste independente.

### Etapa 7 · Comunicação

As conversas pertencem ao pedido de vaga, com remetente e destinatário definidos pelo servidor. Cada envio usa uma chave de repetição. A leitura registra a data apenas para o destinatário. O histórico continua acessível aos envolvidos depois do encerramento da participação. Texto é escapado pela interface.

O padrão Observer usa eventos da aplicação e um observador síncrono para persistir avisos na mesma transação da operação. Um rollback do aceite em grupo também desfaz seus avisos. A central conserva avisos lidos, filtros por oferta e situação e links para o detalhe do destinatário.

### Etapa 8 · Percurso

Viagem mantém estado operacional separado da oferta. Embarque registra cada presença e correção com autor e instante. A ocupação de viagem impede iniciar percursos concorrentes com os mesmos participantes. A restrição de navegação começa na partida para o motorista e no embarque para o passageiro. O encerramento excepcional exige motivo, preserva o histórico e libera os participantes.

### Etapa 9 · Cobranças e resolução financeira

Cada presente recebe uma cobrança pelo preço confirmado quando o percurso termina normalmente. Envio de pagamento, recebimento, dispensa e ajuste têm registros distintos. A conferência manual gera um recebimento único. A chave de operação protege tentativas repetidas. O saldo considera o valor original, a dispensa, os recebimentos e seus ajustes.

Pagamento parcial mantém a restrição até o saldo ficar resolvido. Adiamento autorizado ou dispensa liberam o passageiro individualmente. O motorista permanece na viagem enquanto algum presente aguarda resolução. Ajustes posteriores recompõem o saldo sem recriar a restrição de uma participação liberada. O motivo da dispensa e das devoluções permanece disponível.

O Pix usa a chave aleatória, nome e cidade informados pelo motorista e o saldo vigente. A confirmação continua manual. A forma de pagamento pode ser atualizada antes da partida e avisa os participantes. A importação CSV, os indicadores e a apresentação consolidada dos relatórios pertencem à etapa 11.

A verificação das etapas 7–9 inclui 20 cenários Cucumber, dois testes de migração, 24 testes JavaScript e conferência das telas em sessões independentes do Edge. Foram exercitados os modos de pagamento externo e Pix, incluindo geração do Copia e Cola, sem transferência bancária. As referências visuais da etapa 9 estão em `docs/referencias/telas/etapa-9/`.

## Fechamento das etapas 10 a 12

A avaliação é única por participação e autor. A aplicação deriva o destinatário da viagem encerrada, restringe a consulta aos envolvidos e mostra no perfil as avaliações recebidas. O banco preserva edição e exclusão pelo autor.

O painel usa dados de viagens, cobranças e recebimentos da conta autenticada. As tendências consideram dispensa e ajustes no cálculo de saldo. O importador usa um Iterator para percorrer as linhas, revalida as operações na mesma transação e identifica a repetição do lote. A suíte verifica que um erro após a primeira linha reverte a gravação inteira.

A conferência final percorreu as telas no Edge com sessões independentes. As imagens de avaliações, painel de desktop e tendências em largura de celular estão em `referencias/telas/etapa-12/`. O guia funcional está em `CarCesar-entrega.pdf`. A publicação e a concessão de acesso ao docente dependem do endereço remoto.
