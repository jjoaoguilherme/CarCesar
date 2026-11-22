/* Contextual tours explain existing controls without submitting or changing data. */
(()=>{
 const $=s=>document.querySelector(s), seen=new Set();
 let context=null, steps=[], index=0, dialog=null, previousFocus=null, timer=0, frame=0;
 const item=(selector,title,text)=>({selector,title,text});
 const nav=(path,title,text)=>item(`.cc-sidebar nav a[href="#${path}"]`,title,text);
 const common=()=>[
  item('header a[href="#notificacoes"]','Suas notificações','Acompanhe confirmações, pedidos e mudanças nas suas caronas.'),
  item('header a[href="#perfil"]','Mantenha seu perfil completo','Confira seu nome e telefone antes de publicar uma carona. Seu contato fica disponível aos participantes após a confirmação.'),
  item('.cc-header-switch','Uma conta, duas áreas','Alterne entre motorista e passageiro sempre que precisar.'),
  item('.cc-tour-launch','Este guia fica por aqui','Use “Guia desta tela” para rever as opções da página em que você estiver. O guia inicial também continua disponível logo abaixo.')
 ];
 function plan({area,view}){
  const intro=item('.cc-sidebar > .profile-kicker',area==='driver'?'Você está na área do motorista':'Você está na área do passageiro','Vamos conhecer as opções desta tela. Você pode avançar, voltar ou pular a qualquer momento. Nenhum dado será alterado pelo guia.');
  const menus=area==='driver'?[
   nav('ofertas','Minhas ofertas','Veja suas caronas, vagas e pedidos. Abra uma oferta para gerenciar solicitações, rota e viagem.'),
   nav('criar','Publique uma ida ou uma volta','Escolha o sentido, o campus, os pontos do trajeto e o horário. Cada trecho tem vagas, preço e reservas independentes.'),
   nav('veiculos','Cadastre seu veículo','Informe modelo, placa, capacidade e consumo. Você precisa de um veículo para publicar uma oferta.'),
   nav('abastecimentos','Registre seus abastecimentos','Guarde os valores e volumes abastecidos para acompanhar seu combustível.'),
   nav('financeiro','Acompanhe os resultados','Confira receitas, custos e saldo das viagens. Use os filtros de período e sentido para comparar os trechos.'),
   nav('recebimentos','Controle os pagamentos','Após concluir a viagem, registre os pagamentos dos passageiros presentes. O pagamento é combinado diretamente entre vocês.'),
   nav('historico','Seu histórico e calendário','Consulte suas viagens por data e separe ida e volta nos filtros.')
  ]:[
   nav('buscar','Encontre sua carona','Escolha ida ou volta, campus, data e sua parada para buscar ofertas.'),
   nav('minhas-caronas','Acompanhe seus pedidos','Veja solicitações pendentes e confirmadas. Um pedido pendente ainda não reserva sua vaga.'),
   nav('historico','Reveja seus caminhos','Consulte suas caronas no histórico e no calendário, com filtros de ida e volta.')
  ];
  const action=(key,title,text)=>item(`[data-cc="${key}"]`,title,text);
  const specific={
   veiculos:[action('vehicle-new','Adicione seu veículo','Cadastre modelo, cor, placa, capacidade de passageiros, combustível e consumo.'),action('vehicle-edit','Atualize os dados','Mantenha as informações corretas. A capacidade deve respeitar as vagas de ofertas ativas.'),action('vehicle-delete','Remova quando não estiver em uso','Um veículo vinculado a uma carona ativa não pode ser removido.')],
   abastecimentos:[action('fuel-new','Registre um abastecimento','Informe veículo, data, litros e valor total. O preço por litro é calculado a partir desses dados.'),item('.cc-table-wrap','Compare os registros','Confira os litros, o total e o preço por litro de cada abastecimento.'),action('fuel-edit','Corrija um registro','Edite os dados quando necessário. Isso não reescreve os custos de viagens anteriores.'),action('fuel-delete','Exclua um registro incorreto','Confira o registro antes de confirmar a exclusão.')],
   financeiro:[item('[data-form="finance-filter"]','Escolha o período e os trechos','Filtre por datas, veículo e sentido. Confirme em Aplicar filtros.'),item('.cc-metrics','Entenda seus resultados','Cobrado é o valor devido; recebido é o pagamento registrado. O resultado desconta apenas o combustível estimado e pode estar incompleto.'),action('export','Exporte seu relatório','Baixe um CSV com os dados do período e dos filtros escolhidos.'),action('csv-open','Importe recebimentos','Importe pagamentos de cobranças já existentes e revise antes de confirmar.')],
   recebimentos:[item('.cc-metrics','Confira cada cobrança','Compare o valor cobrado, recebido e pendente por passageiro.'),action('receipt-form','Registre um pagamento','Informe o valor recebido e a data. Pagamentos parciais são permitidos até o saldo devido.'),action('receipt-edit','Corrija um pagamento','Ajuste os dados do recebimento registrado.'),action('receipt-delete','Exclua um lançamento','Confira o lançamento antes de remover: o saldo pendente será recalculado.')],
   historico:[item('#cc-month','Escolha o mês','Selecione um mês e pressione Consultar para carregar as viagens do período.'),item('.cc-calendar','Consulte um dia','Escolha uma data no calendário para ver as caronas daquele dia. Use Ver o mês inteiro para retirar o filtro de dia.'),action('filter-direction','Idas, voltas ou ambas','Combine o sentido com o período para encontrar a viagem desejada.')],
   gerenciar:[item('.cc-tabs','Gerencie sua oferta','Visão geral reúne os dados; Solicitações mostra os pedidos; Rota organiza as paradas. A estimativa de resultado aparece junto aos pedidos.'),action('accept','Simule uma parada','Selecione o passageiro após conferir a parada. A confirmação depende de vagas disponíveis.'),action('reject','Recuse um pedido','O passageiro será informado de que a solicitação não foi aceita.'),action('close','Encerre novos pedidos','Feche as solicitações quando estiver pronto para iniciar a viagem. Pedidos pendentes serão encerrados.'),action('reopen','Receba novos pedidos','Reabra a oferta se ainda houver vagas. Pedidos encerrados não são reativados.'),action('cancel-offer','Cancele a oferta','Confira antes de confirmar: os participantes serão avisados do cancelamento.'),action('driver-route','Confira o percurso','Calcule a rota usando origem, paradas confirmadas e destino. Os pontos precisam de localização no mapa.'),action('recommend','Compare as paradas','Ordene os pedidos por proximidade ou desvio estimado. A recomendação não aprova passageiros automaticamente.')],
   viagem:[item('.cc-timeline','Acompanhe a viagem','Veja as etapas de publicação, início e chegada.'),item('[data-form="start"]','Inicie quando estiver pronto','Confira participantes e rota. Informe a referência de combustível para estimar custos.'),item('[data-form="finish"]','Registre a chegada','Informe os quilômetros realmente percorridos e marque quem viajou. Somente os presentes geram cobrança.'),item('[data-form="cost"]','Complete os custos','Ajuste distância, consumo e preço por litro para atualizar a estimativa de combustível.')],
   carona:[item('.cc-facts','Confira antes de reservar','Verifique sentido, horário, vagas e preço deste trecho.'),item('#cc-boarding','Sua parada','Informe seu embarque na ida ou seu desembarque na volta. Na volta, o encontro é no campus.'),item('[data-form="request"] button[type="submit"]','Solicite sua vaga','O pedido pode depender da aprovação do motorista. Acompanhe a confirmação em Minhas caronas.'),action('passenger-route','Veja o percurso com sua parada','Marque sua localização e consulte a prévia do trajeto antes de combinar a viagem.')],
   'minhas-caronas':[action('filter-direction','Organize seus trechos','Separe ida e volta para acompanhar cada reserva.'),item('.cc-content .cc-panel','Acompanhe a solicitação','Confira a situação do pedido e da viagem. Abra Ver detalhes para consultar a carona.'),action('withdraw','Desista se não puder ir','Você pode desistir antes de a viagem começar. Uma vaga confirmada volta a ficar disponível.')],
   notificacoes:[item('.cc-content .cc-tabs','Filtre suas notificações','Separe as novidades das mensagens já lidas para acompanhar os avisos.'),action('read-all','Marque todas como lidas','Use esta opção após conferir os avisos. As mensagens continuam disponíveis.'),action('read','Controle a leitura','Marque cada aviso como lido ou não lido. Use Ver detalhes para abrir a carona relacionada.')]
  };
  const fields=view==='buscar'?[
   item('.cc-direction-picker','Primeiro, escolha o sentido','Na ida você vai até o campus. Na volta você encontra o motorista no campus e informa onde quer desembarcar.'),
   item('#cc-campus','Escolha seu campus','Selecione TiraDentes, Brum ou Apolo. A busca considera o campus e o sentido escolhidos.'),
   item('#cc-boarding','Informe sua parada','Na ida, informe onde deseja embarcar. Na volta, informe onde deseja desembarcar.'),
   item('#cc-date','Quando você vai?','Escolha a data da carona que deseja encontrar.'),
   item('[data-form="search"] details','Marque sua parada no mapa','Abra esta opção para indicar a localização. Ela ajuda a ordenar as ofertas por proximidade.'),
   item('[data-form="search"] button[type="submit"]','Busque e confira os detalhes','Ao buscar, você verá as ofertas disponíveis. Confira horário, preço e trajeto antes de solicitar uma vaga.')
  ]:['criar','editar'].includes(view)?[
   item('.cc-steps','Sua oferta em três etapas','Defina o trajeto, informe vagas e condições e revise tudo antes de publicar.'),
   item('.cc-direction-picker','Ida e volta são ofertas separadas','Escolha o sentido deste trecho. Na volta, o encontro acontece no campus e os passageiros informam os desembarques.'),
   item('#cc-campus','Selecione o campus','Escolha TiraDentes, Brum ou Apolo. Ele será o destino da ida ou o campus de saída da volta.'),
   item('#cc-origin','Deixe a saída bem combinada','Na ida, informe seu endereço de saída. Na volta, descreva o ponto de encontro no campus, como a portaria.'),
   item('#cc-destination','Destino final da volta','Informe até onde você vai após sair do campus. Os desembarques dos passageiros serão considerados no percurso.'),
   item('#cc-date','Defina a data','Selecione o dia deste trecho. A oferta precisa ter data e horário futuros.'),
   item('#cc-time','Combine o horário','Na volta, este é o horário de saída do campus.'),
   item('[data-form="offer"] details','Localize o trajeto','Marque os pontos de saída e destino nas opções de mapa para permitir o cálculo do percurso.'),
   item('#cc-vehicle','Escolha o veículo','Use um veículo cadastrado. As vagas devem respeitar sua capacidade.'),
   item('#cc-seats','Vagas para passageiros','Informe quantas pessoas você pode levar, sem contar o motorista.'),
   item('#cc-price','Preço deste trecho','Defina o valor por passageiro. Ida e volta têm preços próprios.'),
   item('#cc-approval','Modo de confirmação','Escolha entre analisar os pedidos manualmente ou confirmar automaticamente enquanto houver vagas.'),
   item('#cc-fuelPrice','Referência de combustível','Informe o preço do litro para estimar o custo do trajeto.'),
   item('[data-form="offer"] button[type="submit"]','Continue quando estiver pronto','Avance para a próxima etapa ou salve na revisão final. O guia não publica nem altera sua oferta.')
  ]:view==='ofertas'?[
   item('.cc-metrics','Um resumo da sua atividade','Veja ofertas abertas, pedidos pendentes e viagens concluídas.'),
   item('[data-cc="filter-direction"]','Filtre ida e volta','Separe as ofertas por sentido ou veja todos os trechos.'),
   item('[data-cc="offer-filter"]','Acompanhe cada situação','Filtre caronas abertas, fechadas, em andamento, concluídas ou canceladas.')
  ]:[item('.cc-content > .cc-page-heading',document.title.replace(' — CarCesar',''),'Aqui estão as opções da página atual. Consulte os registros e use os controles abaixo para gerenciá-los.'),
   item('.cc-page-heading .primary','Ação principal','Use este botão para adicionar um registro. O formulário permite revisar os dados antes de salvar.'),
   item('[data-cc="filter-direction"]','Separe os sentidos','Consulte somente as idas, somente as voltas ou todos os trechos.'),
   item('.cc-content form','Preencha ou filtre os dados','Confira os campos e escolha as opções antes de confirmar. Nada é enviado enquanto você acompanha este guia.'),
   item('.cc-content .cc-panel','Detalhes desta página','Consulte as informações, situações e ações disponíveis. As opções variam conforme os registros e o andamento da carona.')];
  const home=['ofertas','buscar'].includes(view);
  const current=specific[view]||fields;
  return [intro,...current,...(home?menus:[]),...(home?common():common().slice(-1))].filter(s=>{const e=$(s.selector);return e&&e.getClientRects().length;});
 }
 function save(status){const key=`carcesar.tour.${window.carcesarConta.id}.${context.area}.v1`;seen.add(key);try{if(!window.CCDemo?.active)localStorage.setItem(key,status);}catch{}}
 function finish(status){if(!dialog?.open)return;save(status);dialog.close();dialog.remove();dialog=null;cancelAnimationFrame(frame);const focus=previousFocus?.isConnected?previousFocus:$('.cc-tour-launch');focus?.focus({preventScroll:true});}
 function position(){if(!dialog?.open)return;const target=$(steps[index].selector),card=dialog.querySelector('.cc-tour-card'),spot=dialog.querySelector('.cc-tour-spot');if(!target?.getClientRects().length){finish('skipped');return;}const r=target.getBoundingClientRect(),pad=6,w=innerWidth,h=innerHeight;Object.assign(spot.style,{left:Math.max(4,r.left-pad)+'px',top:Math.max(4,r.top-pad)+'px',width:Math.min(r.width+pad*2,w-8)+'px',height:Math.min(r.height+pad*2,h-8)+'px'});const cw=card.offsetWidth,ch=card.offsetHeight;let left=Math.min(Math.max(12,r.left),w-cw-12),top=r.bottom+18;if(top+ch>h-12)top=r.top-ch-18;if(top<12){top=Math.max(12,h-ch-12);if(r.right+cw+24<w)left=r.right+18;}Object.assign(card.style,{left:left+'px',top:top+'px'});}
 function draw(){const s=steps[index];dialog.querySelector('.cc-tour-count').textContent=`${context.area==='driver'?'MOTORISTA':'PASSAGEIRO'} · ${index+1} DE ${steps.length}`;dialog.querySelector('#cc-tour-title').textContent=s.title;dialog.querySelector('#cc-tour-text').textContent=s.text;dialog.querySelector('[data-tour="back"]').disabled=index===0;dialog.querySelector('[data-tour="next"]').textContent=index===steps.length-1?'Concluir':'Próximo →';$(s.selector)?.scrollIntoView({block:'center',inline:'nearest',behavior:'instant'});position();dialog.querySelector('[data-tour="next"]').focus({preventScroll:true});}
 function start(){clearTimeout(timer);if(!context||dialog?.open)return;steps=plan(context);if(!steps.length)return;index=0;previousFocus=document.activeElement;dialog=document.createElement('dialog');dialog.className='cc-tour';dialog.setAttribute('aria-labelledby','cc-tour-title');dialog.setAttribute('aria-describedby','cc-tour-text');dialog.innerHTML='<div class="cc-tour-spot" aria-hidden="true"></div><section class="cc-tour-card"><div class="cc-tour-top"><span class="cc-tour-count"></span><button type="button" data-tour="skip">Pular guia</button></div><h2 id="cc-tour-title"></h2><p id="cc-tour-text"></p><div class="cc-tour-actions"><button type="button" data-tour="back">← Voltar</button><button type="button" data-tour="next">Próximo →</button></div></section>';document.body.append(dialog);dialog.addEventListener('cancel',e=>{e.preventDefault();finish('skipped');});dialog.addEventListener('click',e=>{const action=e.target.closest('[data-tour]')?.dataset.tour;if(action==='skip')finish('skipped');if(action==='back'&&index>0){index--;draw();}if(action==='next'){if(index===steps.length-1)finish('complete');else{index++;draw();}}});dialog.showModal();draw();}
 window.CCTour={screen(next){clearTimeout(timer);if(dialog?.open)finish('skipped');context=next;const key=`carcesar.tour.${window.carcesarConta.id}.${next.area}.v1`;let done=seen.has(key);try{done=done||Boolean(localStorage.getItem(key));}catch{}if(!window.CCDemo?.active&&!done&&['ofertas','buscar'].includes(next.view))timer=setTimeout(start,350);}};
 document.addEventListener('click',e=>{if(e.target.closest('.cc-tour-launch'))start();});
 window.addEventListener('hashchange',()=>{if(dialog?.open)finish('skipped');});
 const update=()=>{cancelAnimationFrame(frame);frame=requestAnimationFrame(position);};window.addEventListener('resize',update);window.addEventListener('scroll',update,true);
})();
