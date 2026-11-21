# CarCesar — interface completa, telas 01 a 18

## Acompanhamento da viagem

O menu **Viagens** reúne caronas prontas para partir e em andamento.
O motorista registra **Embarcou** ou **Não embarcou** em cada parada antes
de avançar. Durante o percurso, ele fica na tela da viagem. O passageiro
também fica nessa tela depois de embarcar.

Ao finalizar o trajeto, a presença registrada gera as cobranças. Cada
passageiro escolhe pagar agora ou pedir para pagar depois. A quitação
confirmada ou a autorização do motorista libera o passageiro. O motorista
volta ao site após resolver todos os pagamentos. Autorizar pagar depois
mantém o saldo pendente. A demonstração usa QR Code ilustrativo e troca
de perfil na mesma aba para testar os dois lados.

## Demonstração com caronas

Na entrada, use **Ver roteiro da demonstração** para abrir os exemplos por
funcionalidade. O roteiro tem atalhos para os dois perfis e inclui viagens
prontas para iniciar ou concluir, histórico, mensagens, pagamentos e dados
financeiros. Em **Financeiro → Importar recebimentos CSV**, a opção
**Usar CSV de exemplo** abre a revisão de uma cobrança sem exigir um arquivo.

Abra a página inicial e clique em **Testar como motorista**. Em **Minhas ofertas**,
abra **Boa Viagem → Brum**, com cinco pedidos pendentes. Selecione passageiros para
simular a rota e use **Aceitar definitivamente** para confirmar as vagas.

**Testar como passageiro** troca para o perfil da Ana. Nesse perfil é possível
buscar caronas de ida e volta, verificar a confirmação em **Minhas caronas**,
avaliar o motorista de uma viagem concluída e testar o fluxo de pagamento.
**Recomeçar exemplo** repõe os registros da demonstração na aba atual.
Os exemplos usam armazenamento separado. Rotas e QR Codes da demonstração
são ilustrativos.

Em **Mensagens**, os perfis de Marina e Ana já têm uma conversa sobre a volta
do Brum. Troque de perfil na mesma aba para enviar e ler mensagens nos dois
lados. As conversas são vinculadas a uma vaga confirmada. Depois da viagem,
o histórico fica disponível para consulta. Mensagens e avisos são locais,
sem sincronização entre dispositivos.

## Tendências financeiras

Com Node.js 24, execute `node carcesar/server.cjs` a partir da pasta do projeto e abra
`http://127.0.0.1:4174/#tendencias-financeiras`. A tela também pode ser aberta
pelo botão **Ver tendências financeiras** no Financeiro.

A visão anual agrupa cada indicador por mês e a visão mensal detalha os dias.
Os filtros de veículo e sentido valem para os dez gráficos. Recebimentos entram
na data da carona, como no painel original. Quando faltam custos de viagem, a
estimativa do período é exibida como sem dados.

**Salvar relatório no banco** grava uma cópia do recorte e dos totais em
`carcesar/data/carcesar.sqlite`. É possível reabrir o último relatório salvo.
O banco funciona no servidor local e guarda os relatórios agregados. Os
registros de caronas, usuários e recebimentos continuam no modo de demonstração
do navegador.

Interface em português, construída para o produto final em HTML, CSS e JavaScript. Sem build obrigatório. Prévia principal: http://127.0.0.1:4174/#ofertas.

## Execução

Na pasta `carcesar/dist`:

```powershell
python -m http.server 4174 --bind 127.0.0.1
```

O usuário autorizou concluir todas as telas em 27/10/2026, substituindo a aprovação individual a cada tela. Referência principal: `docs/CarCesar_Planejamento_Telas_e_Fluxos.pdf`. Preservar a identidade laranja, branco e carvão, textos de produto e responsividade. Limitações técnicas ficam na documentação, não em rótulos de protótipo na interface.

## Mapa de telas

| Tela | Acesso | Interações |
| --- | --- | --- |
| 01 Acesso | `#entrar` | Login, cadastro, recuperação e confirmação |
| 02 Escolha de área | `#escolher-area` | Mesma identidade para pegar ou dar carona |
| 03 Guia passageiro | `#boas-vindas-passageiro` | Quatro passos; concluir abre busca |
| 04 Guia motorista | `#boas-vindas-motorista` | Cinco passos; concluir abre ofertas |
| 05 Perfil | `#perfil` | Nome, matrícula, telefone e e-mail; salvar e descartar |
| 06 Notificações | `#notificacoes` | Todas/não lidas, marcar leitura e abrir evento |
| 07 Buscar caronas | `#buscar` | Embarque, campus, data, mapa, proximidade em linha reta |
| 08 Detalhes e solicitação | `#carona/ID` | Detalhes, ponto de embarque, solicitação, privacidade dos contatos |
| 09 Minhas caronas | `#minhas-caronas` | Pedidos, situação da viagem e desistência antes da partida |
| 10 Minhas ofertas | `#ofertas` | Listagem, indicadores e filtros por estado |
| 11 Criar/editar | `#criar`, `#editar/ID` | Trajeto, condições e revisão; veículo, vagas, preço, aprovação e estimativas |
| 12 Gerenciar | `#gerenciar/ID` | Visão geral, solicitações, rota e custos; aceitar, recusar, fechar, reabrir, cancelar |
| 13 Realização | `#viagem/ID` | Partida, previsão preservada, presença, conclusão e distância real informada |
| 14 Financeiro | `#financeiro` | Filtros compartilhados, indicadores, evolução, ranking, CSV com prévia |
| 15 Recebimentos | `#recebimentos` | Cobrado/recebido/pendente, pagamentos parciais, edição e exclusão |
| 16 Veículos | `#veiculos` | Cadastro, edição, remoção, capacidade, combustível e consumo |
| 17 Abastecimentos | `#abastecimentos` | Cadastro, edição, exclusão, litros, total e preço por litro |
| 18 Histórico | `#historico` | Calendário mensal, seleção de dia e lista conforme área ativa |

IDs são provenientes dos registros, e não números de tela. Sem registros, detalhes exibem estado de indisponibilidade. O cabeçalho oferece Perfil, Notificações, Trocar área e Sair. Onboardings concluídos são pulados na escolha de área, mas podem ser revistos pelo menu.

## Estrutura

- `dist/domain.js`: repositório e regras de negócio sem DOM.
- `dist/workspace.js`: telas 06–18, roteamento da área, formulários, diálogos, importação e adaptador de mapas/rotas.
- `dist/workspace.css`: navegação, cartões, tabelas, indicadores, mapas e layout responsivo.
- `dist/app.js`, `profile.js`, `onboarding.js`, `driver-onboarding.js`: acesso, perfil e introdução.
- `domain.test.cjs`, `screens.test.cjs`: regras e renderização com dados isolados em memória.

## Persistência e integrações

Os registros do modo normal são persistidos em `carcesar.data.v1` no localStorage. O perfil usa `carcesar.profile.v1`. A identidade local é estável (`local-student`), para que editar e-mail não faça veículos e viagens desaparecerem. Os perfis fictícios usam uma sessão de demonstração separada no navegador. A sincronização entre dispositivos depende de uma futura integração.

O acesso local aceita e-mail no domínio exato `cesar.school` e senha não vazia. **Criar conta** abre o primeiro acesso com código de demonstração e configuração do perfil. A administração no modo de demonstração usa contas de exemplo. Autenticação real, envio do código por e-mail, autorização administrativa e vagas concorrentes dependem do servidor.

As telas possuem estados vazios, erros, confirmação e retorno de ações. Escritas no repositório são revertidas se a persistência falhar. Mudanças de veículo/abastecimento não reescrevem referências históricas de viagens. Valores financeiros são armazenados em centavos. Somente passageiros presentes geram cobrança e recebimentos acima do saldo são rejeitados. Uma nova conclusão da mesma viagem é bloqueada. Contatos e veículo são ocultados ao passageiro antes do aceite ou após desistência/cancelamento.

Mapas utilizam Leaflet 1.9.4 via CDN, com integridade, e tiles do OpenStreetMap. Clique para selecionar pontos ou informe coordenadas; não há geocodificação de endereços. Campus não foi inventado: o usuário informa o nome e marca o destino. O adaptador OSRM usa pontos explícitos e salva geometria, distância e horário de cálculo. Há fallback para consulta de endereços quando o cálculo não está disponível. A recomendação usa proximidade antes do primeiro aceite e menor inserção calculada depois; confirmados são preservados. O serviço público não oferece garantia operacional: configurar provedor e políticas adequadas na implantação real. Referências: https://leafletjs.com/download.html e https://project-osrm.org/docs/v5.24.0/api/.

CSV de entrada para recebimentos: UTF-8, cabeçalho `cobranca;valor;data`, código de cobrança existente, valor em reais e data AAAA-MM-DD. Máximo 1 MB e 1.000 linhas. A prévia valida autorização local, saldo cumulativo, duplicatas e datas antes de aplicar o lote. O relatório exportado respeita os filtros financeiros. Não se importa histórico de viagens sem referência nem se processam pagamentos.

## Validação

```powershell
node --test carcesar/domain.test.cjs carcesar/screens.test.cjs
```

12 testes passaram: capacidade, duplicidade, aprovação manual/automática, edição restrita, transições, presença, cobrança, pagamentos parciais, rollback, inserção de paradas, datas, CSV, privacidade e renderização vazia/preenchida das páginas. JavaScript conferido com `node --check`.

No navegador: páginas principais abertas e cabeçalhos conferidos; modal de veículo e validação de placa exercitados sem salvar dados de teste; mapa Leaflet/OSM carregou; layout inspecionado na largura do painel. Captura: `telas-integradas.png`. Não foi concluído um percurso inteiro pela UI com escrita: a origem isolada na porta 4175 não respondeu. Os fluxos de dados foram verificados nos testes automatizados. Roteamento online completo e concorrência multiusuário não são certificados por esses testes.

## Proposta visual em avaliação — Minhas ofertas

Aplicada somente a `#ofertas`, pela classe `cc-offers-theme`. Creme da referência do usuário: `#FBFAE6`; navegação selecionada laranja, cabeçalho creme com desenho de trajeto e indicadores em carvão esverdeado, pêssego e creme. Demais telas mantêm a paleta anterior até aprovação. Em até 700px, o fundo creme acompanha o menu horizontal. Conferida a prévia no navegador e a sintaxe JavaScript. Captura: `previa-paleta-creme.png`.

Revisão da proposta: o usuário pediu menos elementos e cores. Em `#ofertas`, manter somente o creme `#FBFAE6` no menu e o cartão de ofertas abertas escuro `#2D3027`. Cabeçalho, demais cartões, seleção e estado vazio voltaram ao estilo original; desenho decorativo removido. Proposta ainda limitada a essa tela. Captura atual: `previa-paleta-creme-discreta.png`.

## Padrão visual aprovado e aplicado às demais telas

O usuário aprovou a versão discreta e autorizou sua aplicação geral. Todas as telas da área de trabalho (06–18) agora usam `cc-area-theme`: cada opção de navegação em um cartão `#FBFAE6`, sem painel envolvendo o menu; separador vertical no desktop; selo escuro `#2D3027` com texto creme e ponto laranja identificando motorista ou passageiro. O primeiro indicador de cada grupo recebe o destaque escuro. No perfil, o item de navegação usa o mesmo cartão creme. Cabeçalho com controles ampliados permanece compartilhado. Acesso, escolha de área e guias conservam seus layouts específicos. Essa decisão substitui a restrição anterior de testar somente em Minhas ofertas.

## Tema escuro em avaliação

Por solicitação do usuário, somente `#ofertas` tem a opção Tema escuro junto ao botão Criar carona. A preferência é salva em `carcesar.theme.offers`, com fallback em memória. Fundo carvão `#191B18`, superfícies escuras com leve tom oliva, textos claros e laranja preservado. O selo da área passa a creme para contraste. Seletores escuros dependem da tela estar visível; outras telas continuam claras. Conferidos no navegador: ativação, navegação e preferência após recarregar. Captura: `previa-tema-escuro.png`. Aguardar avaliação antes de expandir o tema.

Tema escuro, revisão 2: a versão oliva foi rejeitada. Nova proposta somente em Minhas ofertas: fundo grafite `#121318`, cartões cinza `#1E2027`, navegação com bordas discretas e selo da área escuro. Laranja preservado nas ações e seleção. Captura: `previa-tema-grafite.png`. Continua aguardando avaliação antes de ampliar.

Tema escuro suspenso a pedido do usuário: opção, lógica e estilos removidos. Todas as telas usam novamente o tema claro aprovado. A antiga preferência local não é mais consultada. As capturas anteriores são apenas registros das propostas descartadas.

## Ida e volta do campus

Busca, publicação, detalhes, participações, gestão de paradas, viagem, histórico, financeiro e guias agora distinguem ida ao campus e volta do campus. Cada sentido é uma oferta independente, com horário, vagas, preço e reservas próprios. Na volta, todos se encontram no ponto informado pelo motorista no campus; cada passageiro informa seu desembarque. Não há reserva automática dos dois trechos.

Ofertas antigas sem `direction` continuam como `to-campus`, com destino no campus. Novas voltas usam `from-campus`, destino final explícito e pedidos com `stopKind: dropoff`, `dropoff` e coordenada da parada. Solicitações ativas bloqueiam mudança de sentido. A rota da volta parte do encontro no campus, passa pelos desembarques aceitos e termina no destino do motorista. A busca ordena por proximidade em linha reta ao destino final, quando há coordenadas; isso não garante que a parada esteja no percurso.

Verificação: 16 testes de domínio e renderização aprovados (`node --test carcesar/domain.test.cjs carcesar/screens.test.cjs`), incluindo independência de vagas/cobranças, compatibilidade anterior, validação de destino e apresentação da volta. Alternância de sentido verificada no navegador em busca e publicação. Captura: `buscar-volta-campus.png`. Persistência continua local; roteamento online completo e uso multiusuário dependem das integrações já documentadas.

## Onboarding contextual

O botão “Guia desta tela” na barra lateral abre um tour sobre os controles reais da página, com destaque, explicação, progresso, Voltar, Próximo, Concluir e Pular. O tour usa diálogo modal nativo, mantém o foco nos controles do guia, fecha com Esc e devolve o foco ao botão de origem. Os alvos inexistentes ou ocultos são omitidos. Não navega entre páginas, publica ofertas ou altera formulários.

Na primeira visita a Buscar caronas ou Minhas ofertas, o tour da área abre automaticamente. Conclusão ou dispensa são lembradas no navegador por área (`carcesar.tour.passenger.v1` e `carcesar.tour.driver.v1`), com fallback em memória se o armazenamento falhar. O guia pode sempre ser reaberto manualmente. Os guias iniciais anteriores permanecem acessíveis.

Cobertura: busca, criação/edição por etapa, menus das duas áreas, veículos, abastecimentos, financeiro, recebimentos, histórico, detalhes, participações, gestão e viagem. As explicações dependem dos controles presentes no estado atual. Verificado no navegador: abertura por área, avanço, retorno, conclusão das 14 etapas do passageiro, Esc, preferência após recarga e guia da criação de volta. Os 16 testes existentes continuam aprovados. Captura: `onboarding-na-tela.png`.
