const CC=(()=>{
 const {Repository,empty,assert,direction,destination,stopAddress}=CarCesarDomain;
 const demo=null;
 const who=()=>window.carcesarConta.id;
 const repo=new Repository(empty());
 let loteCsv;
 let area='driver',view='',selected='',toast='',step=0,draft={},filters={},search={},offerFilter='Todas',noticeFilter='Não lidas',noticeRide='',noticeStatus='all',month=new Date().toISOString().slice(0,7),day='',csvRows=[];
 function demoSearch(sense='to-campus'){
   const sample=repo.data.offers.find(o=>o.owner!==demo.user&&o.status==='Aberta'&&direction(o)===sense);
   if(!sample)return {};
   const returning=sense==='from-campus';
   return {direction:sense,campus:sample.campus,date:sample.date,boarding:returning?'Madalena':'Pina',
     point:returning?{lat:-8.0581,lon:-34.9069}:{lat:-8.0897,lon:-34.8847},submitted:true};
 }
 if(demo)search=demoSearch();
 const esc=s=>String(s??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
 const money=n=>(Number(n||0)/100).toLocaleString('pt-BR',{style:'currency',currency:'BRL'});
 const today=()=>new Intl.DateTimeFormat('sv-SE',{timeZone:'America/Fortaleza'}).format(new Date());
 const mine=()=>repo.data.offers.filter(o=>o.owner===who());
 const vehicles=()=>repo.data.vehicles.filter(v=>v.owner===who()&&!v.removed);
 const dayKey=s=>s?new Intl.DateTimeFormat('sv-SE',{timeZone:'America/Fortaleza'}).format(new Date(s.length===10?s+'T12:00:00':s)):'';
 const date=s=>s?new Date(s.length===10?s+'T12:00:00':s).toLocaleDateString('pt-BR',{timeZone:'America/Fortaleza'}):'—';
 const link=(r,l,p=false)=>`<a class="${p?'primary':'cc-button'}" href="#${esc(r)}">${l}${p?' ↗':''}</a>`;
 const button=(a,l,id='',kind='cc-button')=>`<button type="button" class="${kind}" data-cc="${a}" data-id="${esc(id)}">${l}</button>`;
 const badge=s=>`<span class="cc-badge ${['Aceita','Concluída','Recebido','Aberta'].includes(s)?'good':['Cancelada','Recusada'].includes(s)?'bad':''}">${esc(s)}</span>`;
 const input=(n,l,v='',t='text',x='')=>`<div class="field"><label for="cc-${n}">${l}</label><input id="cc-${n}" name="${n}" type="${t}" value="${esc(v)}" ${x}></div>`;
 const select=(n,l,opts,v='',attributes='')=>`<div class="field"><label for="cc-${n}">${l}</label><select id="cc-${n}" name="${n}" ${attributes}>${opts.map(([k,l])=>`<option value="${esc(k)}" ${String(k)===String(v)?'selected':''}>${esc(l)}</option>`).join('')}</select></div>`;
 const campusOptions=[['','Selecione o campus'],['TiraDentes','Tiradentes'],['Brum','Brum'],['Apolo','Apolo']];
 const vehicleOptions=()=>[['','Selecione um veículo'],...vehicles().map(v=>[v.id,`${v.model} · ${v.plate}`])];
 const form=(kind,body,label='Salvar',id='')=>`<form data-form="${kind}" data-id="${esc(id)}">${body}<p class="cc-form-error" role="alert"></p><div class="cc-actions"><button class="primary" type="submit">${label} ↗</button></div></form>`;
 const emptyState=(t,d,a='')=>`<div class="cc-empty"><div class="cc-empty-symbol">↗</div><h3>${t}</h3><p>${d}</p>${a}</div>`;
 const panel=(t,b)=>`<section class="cc-panel"><div class="cc-panel-title"><h3>${t}</h3></div>${b}</section>`;
 const split=(a,b)=>`<div class="cc-split">${a}${b}</div>`;
 const pedidoRemoto=id=>repo.data.requests.find(r=>r.id===id&&r.servidor);
 const getOffer=()=>repo.data.offers.find(o=>o.id===selected);
 const metric=(l,v,n='')=>`<div class="cc-metric"><span>${l}</span><strong>${v}</strong><small>${n}</small></div>`;
 const directionName=o=>direction(o)==='from-campus'?'Volta do campus':'Ida ao campus';
 const stopLabel=o=>direction(o)==='from-campus'?'Desembarque':'Embarque';
 const directionOptions=[['to-campus','Ida ao campus'],['from-campus','Volta do campus']];
 const directionFilters={};
 const matchesDirection=o=>!directionFilters[view]||directionFilters[view]==='Todos os sentidos'||directionName(o)===directionFilters[view];
 const directionFilter=()=>tabs(['Todos os sentidos','Ida ao campus','Volta do campus'],directionFilters[view]||'Todos os sentidos','filter-direction');
 const directionBadge=o=>`<span class="cc-direction-label">${direction(o)==='from-campus'?'↙':'↗'} ${directionName(o)}</span>`;
 function directionPicker(value,action){return `<fieldset class="cc-direction-picker"><legend>Qual é o sentido da carona?</legend><div>${directionOptions.map(([key,label])=>`<button type="button" data-cc="${action}" data-id="${key}" aria-pressed="${value===key}" class="${value===key?'selected':''}"><span aria-hidden="true">${key==='to-campus'?'↗':'↙'}</span><span><strong>${label}</strong><small>${key==='to-campus'?'Chegue à School em boa companhia':'Compartilhe o caminho depois da aula'}</small></span></button>`).join('')}</div></fieldset>`;}
 const pendingLabel=o=>{
   const count=repo.data.requests.filter(r=>r.offer===o.id&&r.status==='Pendente').length;
   return count?`<span class="cc-badge">${count} ${count===1?'pedido pendente':'pedidos pendentes'}</span>`:'';
 };
 const listOffers=items=>items.map(o=>`<article class="cc-ride"><div class="cc-ride-top">${directionBadge(o)}<span>${date(o.date)} <b>· ${esc(o.time)}</b></span>${badge(o.status)}</div><div class="cc-route"><span class="cc-route-line"></span><div><small>SAÍDA</small><h3>${esc(o.origin)}</h3></div><div><small>DESTINO</small><h3>${esc(destination(o))}</h3></div></div><div class="cc-ride-bottom"><span><strong>${money(o.price)}</strong> / pessoa</span><span>${repo.free(o)} vagas</span>${o.owner===who()?pendingLabel(o):''}${link(`${o.owner===who()?'gerenciar':'carona'}/${o.id}`,o.owner===who()?'Gerenciar ↗':'Ver carona ↗')}</div></article>`).join('');
 const tabs=(items,current,action)=>`<div class="cc-tabs" role="group" aria-label="Filtrar resultados">${items.map(t=>`<button type="button" data-cc="${action}" data-id="${esc(t)}" class="${current===t?'active':''}" aria-pressed="${current===t}">${esc(t)}</button>`).join('')}</div>`;
 function point(data,p){const lat=data[p+'Lat'],lon=data[p+'Lon'];if(lat===''&&lon==='')return null;assert(lat!==''&&lon!==''&&Number.isFinite(+lat)&&Number.isFinite(+lon)&&Math.abs(+lat)<=90&&Math.abs(+lon)<=180,'Informe coordenadas válidas ou deixe ambas vazias.');return {lat:+lat,lon:+lon};}
 function coordinates(p,v,label='Localização no mapa'){return `<details class="cc-details"><summary>${label}</summary><p>Clique no mapa para marcar o ponto ou informe suas coordenadas.</p><div class="cc-map-canvas" data-picker="${p}" role="region" aria-label="Selecionar ponto no mapa"><p class="cc-muted">Carregando mapa. Se estiver indisponível, informe as coordenadas abaixo.</p></div><div class="cc-grid">${input(p+'Lat','Latitude',v?.lat??'','number','step="any" min="-90" max="90"')}${input(p+'Lon','Longitude',v?.lon??'','number','step="any" min="-180" max="180"')}</div></details>`;}
 function map(p,route){return p?`<div class="cc-map-canvas" data-point="${esc(JSON.stringify(p))}" data-route="${esc(JSON.stringify(route?.geometry||null))}" role="region" aria-label="Mapa do percurso"><p class="cc-muted">O mapa precisa de conexão com a internet. Os endereços permanecem disponíveis.</p></div><p class="cc-muted">OpenStreetMap · Percurso calculado, sem trânsito em tempo real.</p>`:`<div class="cc-map-empty"><span>⌖</span><h3>Seu caminho no mapa</h3><p>Marque a localização para consultar o mapa e planejar o percurso.</p></div>`;}
 let activeMaps=[];
 function initMaps(){if(!globalThis.L)return;document.querySelectorAll('.cc-map-canvas:not([data-endereco-mapa])').forEach(el=>{if(el.dataset.ready)return;el.dataset.ready='true';el.innerHTML='';const prefix=el.dataset.picker;const lat=prefix?document.querySelector('#cc-'+prefix+'Lat'):null,lon=prefix?document.querySelector('#cc-'+prefix+'Lon'):null;let p=el.dataset.point?JSON.parse(el.dataset.point):lat?.value&&lon?.value?{lat:+lat.value,lon:+lon.value}:null;const m=L.map(el,{zoomAnimation:false}).setView(p?[p.lat,p.lon]:[-14,-52],p?14:4);activeMaps.push(m);L.tileLayer('https://tile.openstreetmap.org/{z}/{x}/{y}.png',{maxZoom:19,attribution:'&copy; OpenStreetMap contributors'}).addTo(m);let marker=p?L.circleMarker([p.lat,p.lon],{radius:8,color:'#ff6002',fillOpacity:1}).addTo(m):null;const geometry=el.dataset.route?JSON.parse(el.dataset.route):null;if(geometry){const line=L.geoJSON(geometry,{style:{color:'#ff6002',weight:5}}).addTo(m);m.fitBounds(line.getBounds(),{padding:[20,20]});}if(prefix)m.on('click',e=>{lat.value=e.latlng.lat.toFixed(6);lon.value=e.latlng.lng.toFixed(6);if(marker)marker.setLatLng(e.latlng);else marker=L.circleMarker(e.latlng,{radius:8,color:'#ff6002',fillOpacity:1}).addTo(m);});const details=el.closest('details');details?.addEventListener('toggle',()=>{if(details.open)m.invalidateSize();});});}
 window.addEventListener('carcesar:maps-ready',initMaps);

 const distance=(a,b)=>{const r=n=>n*Math.PI/180;return 6371*2*Math.asin(Math.sqrt(Math.sin(r(a.lat-b.lat)/2)**2+Math.cos(r(a.lat))*Math.cos(r(b.lat))*Math.sin(r(a.lon-b.lon)/2)**2));};
 const summary=(o,request)=>`${directionBadge(o)}<dl class="cc-facts"><div><dt>Data e horário</dt><dd>${date(o.date)} · ${esc(o.time)}</dd></div><div><dt>Vagas disponíveis</dt><dd>${repo.free(o)} de ${o.seats}</dd></div><div><dt>${request?.status==='Aceita'?'Seu preço confirmado':request?'Preço do seu pedido':'Preço por pessoa'}</dt><dd>${money(repo.priceFor(request,o))}</dd></div><div><dt>Aprovação</dt><dd>${esc(o.approval)}</dd></div></dl>`;
 const missing=()=>emptyState('Carona indisponível','Não encontramos esta carona para a sua conta.',link(area==='driver'?'ofertas':'buscar','Voltar à minha área'));
 const chatLink=id=>link('mensagens/'+encodeURIComponent(id),'Enviar mensagem');
 const chatUnread=chat=>chat.messages.filter(m=>m.to===who()&&!m.readAt).length;
 function messagesPage(){
   const chats=repo.conversations(who());
   const chat=selected?repo.conversationFor(who(),selected):null;
   const inbox=`<section class="cc-chat-inbox" aria-label="Caixa de entrada"><h2>Conversas</h2>
     ${chats.map(entry=>{
       const last=entry.messages.at(-1),unread=chatUnread(entry);
       return `<a class="cc-chat-link" href="#mensagens/${encodeURIComponent(entry.request.id)}"
         ${entry.request.id===selected?'aria-current="page"':''}><strong>${esc(entry.name)}</strong>
         ${unread?`<span class="cc-chat-counter" aria-label="${unread} não lidas">${unread}</span>`:''}
         <small>${esc(entry.offer.origin)} → ${esc(destination(entry.offer))}</small>
         <small>${last?esc((last.from===who()?'Você: ':'')+last.body):'Iniciar conversa'}</small></a>`;
     }).join('')||'<p class="cc-muted">As conversas aparecem quando uma vaga é confirmada.</p>'}</section>`;
   if(!chat)return `<div class="cc-chat-layout">${inbox}${emptyState(
     selected?'Conversa indisponível':'Escolha uma conversa',
     selected?'Abra uma conversa da sua caixa de entrada.':'Combine o ponto de encontro ou avise sobre a carona.')}</div>`;
   const {offer,request,name,messages,open}=chat;
   const timestamp=new Intl.DateTimeFormat('pt-BR',{dateStyle:'short',timeStyle:'short',timeZone:'America/Fortaleza'});
   return `<div class="cc-chat-layout">${inbox}<section class="cc-chat-thread" aria-label="Conversa com ${esc(name)}">
     <header><h2>${esc(name)}</h2><p>${esc(offer.origin)} → ${esc(destination(offer))} · ${date(offer.date)} às ${esc(offer.time)}</p></header>
     <div class="cc-chat-history" aria-label="Histórico de mensagens">${messages.length?messages.map(message=>
       `<article class="cc-chat-message ${message.from===who()?'own':''}"><p>${esc(message.body)}</p>
       <small>${message.from===who()?'Você':esc(name)} · ${timestamp.format(new Date(message.at))}</small></article>`
     ).join(''):'<p class="cc-muted">Envie a primeira mensagem para combinar a carona.</p>'}</div>
     ${open?form('chat-message',`<div class="field"><label for="cc-message-body">Mensagem</label>
       <textarea id="cc-message-body" name="body" rows="2" maxlength="600" required placeholder="Escreva sua mensagem"></textarea></div>`,
       'Enviar mensagem',request.id):'<p class="cc-muted">Conversa encerrada. O histórico continua disponível.</p>'}</section></div>`;
 }
 function scrollChat(){
   const history=document.querySelector('.cc-chat-history');
   if(history)history.scrollTop=history.scrollHeight;
 }
 function demoGuide(){
   const {approval,prepare,underway,completed,chat}=repo.data.demoExamples;
   const groups=[
     ['Acesso e comunidade',[
       ['Primeiro acesso','Faça o cadastro com um e-mail de exemplo, confirme o código na tela e preencha o perfil.','previa-onboarding.html?demo=1'],
       ['Administração','Veja contas ativas, bloqueadas e com e-mail pendente.','previa-administracao.html?demo=1'],
       ['Perfil do estudante','O perfil da Marina já tem matrícula, telefone e e-mail de exemplo.','motorista','perfil'],
       ['Guias de uso','Percorra o guia da Ana e use o botão Guia desta tela nas demais páginas.','passageiro','boas-vindas-passageiro']]],
     ['Busca e gestão de caronas',[
       ['Buscar e pedir uma vaga','Compare as ofertas do Brum ou troque para Volta do campus.','passageiro','buscar'],
       ['Buscar volta do campus','Veja as ofertas para desembarcar perto da Madalena.','passageiro','buscar?exemplo=volta'],
       ['Acompanhar pedidos','Veja uma vaga pendente, uma confirmada e uma carona concluída.','passageiro','minhas-caronas'],
       ['Criar uma oferta','Abra o formulário com trajeto, veículo e condições já preenchidos.','motorista','criar?exemplo=1'],
       ['Pedidos, rota e viabilidade','Cinco pedidos para três vagas. Monte o grupo, compare custos e confirme quando estiver pronto.','motorista','gerenciar/'+approval],
       ['Partida da viagem','Abra uma oferta com pedidos encerrados e um passageiro confirmado.','motorista','viagem/'+prepare],
       ['Concluir a viagem','Informe a distância e confirme a presença na carona em andamento.','motorista','viagem/'+underway],
       ['Testar viagem como passageiro','Abra Viagens e use Iniciar viagem de exemplo para testar o embarque, a chegada e o pagamento.','passageiro','viagens']]],
     ['Financeiro e pagamentos',[
       ['Dashboard e CSV','Confira cobranças e custos de vários meses. Em Importar recebimentos CSV, use o arquivo de exemplo.','motorista','financeiro'],
       ['Tendências financeiras','Alterne entre o ano e um mês e salve um relatório de exemplo.','motorista','tendencias-financeiras'],
       ['Pagamento com Pix','Abra a cobrança da viagem concluída para ver o QR Code ilustrativo.','passageiro','pagamentos'],
       ['Recebimentos','Confira o envio de R$ 8,00 do Bruno e veja recebimentos anteriores.','motorista','recebimentos']]],
     ['Veículos, histórico e avaliação',[
       ['Veículos','Compare um Fiat Argo e um Renault Kwid já cadastrados.','motorista','veiculos'],
       ['Abastecimentos','Veja três lançamentos com litros, valor total e preço por litro.','motorista','abastecimentos'],
       ['Histórico e calendário','Consulte viagens realizadas e programadas no calendário.','motorista','historico'],
       ['Avaliação da carona','Abra a avaliação da Marina para a Ana numa viagem concluída.','motorista','viagem/'+completed]]],
     ['Mensagens e notificações',[
       ['Mensagens','Abra a conversa de Marina e Ana sobre a volta do Brum e envie uma resposta.','motorista','mensagens/'+chat],
       ['Notificações','Veja avisos de pedidos, confirmações, pagamentos e mensagens.','motorista','notificacoes']]]
   ];
   return '<div class="cc-demo-guide">'+groups.map(([title,examples])=>
     `<section><h2>${title}</h2><div class="cc-demo-guide-grid">${examples.map(([name,note,role,path])=>{
       const href=path?(role===demo.role?'#'+path:'?demo='+role+'#'+path):role;
       return `<a href="${esc(href)}"><strong>${name}</strong><span>${note}</span><small>${path?role==='motorista'?'Área do motorista':'Área do passageiro':'Acesso institucional'} <span aria-hidden="true">↗</span></small></a>`;
     }).join('')}</div></section>`).join('')+'</div>';
 }
 const matchesNoticeStatus=offer=>noticeStatus==='all'||
   (noticeStatus==='active'?['Aberta','Fechada','Em andamento'].includes(offer.status)||offer.tripStatus==='Percurso encerrado':
     noticeStatus==='finished'?offer.status==='Concluída'&&offer.tripStatus!=='Percurso encerrado':['Cancelada','Interrompida'].includes(offer.status));
 const filteredNotices=()=>repo.requestNotices(who()).filter(entry=>matchesNoticeStatus(entry.offer));
 function notices(){
   const all=filteredNotices();
   const rides=[...new Map(all.map(entry=>[entry.offer.id,entry.offer])).values()]
     .sort((a,b)=>(b.date+b.time).localeCompare(a.date+a.time));
   if(noticeRide&&!rides.some(offer=>offer.id===noticeRide))noticeRide='';
   const scoped=all.filter(entry=>!noticeRide||entry.offer.id===noticeRide);
   const unread=scoped.filter(entry=>!entry.notice.read);
   const rows=noticeFilter==='Não lidas'?unread:scoped;
   const rideLabel=offer=>`${offer.origin} → ${destination(offer)} · ${date(offer.date)} às ${offer.time} · ${directionName(offer)}`;
   return `<div class="cc-notice-filter">
     <label for="cc-notice-status">Situação das caronas</label>
     <select id="cc-notice-status">${[['all','Todas as situações'],['active','Em vigor'],['finished','Finalizadas'],['cancelled','Canceladas']].map(([value,label])=>
       `<option value="${value}" ${noticeStatus===value?'selected':''}>${label}</option>`).join('')}</select>
     <label for="cc-notice-ride">Notificações da carona</label>
     <select id="cc-notice-ride"><option value="">Todas as caronas</option>
     ${rides.map(offer=>`<option value="${esc(offer.id)}" ${noticeRide===offer.id?'selected':''}>${esc(rideLabel(offer))}</option>`).join('')}</select>
     <p class="cc-muted">Avisos de solicitações de passageiros. Filtre pela carona para organizar sua caixa de entrada.</p></div>
     ${tabs(['Não lidas','Todas'],noticeFilter,'notice-filter')}
     <div class="cc-toolbar"><span>${unread.length} não lidas · ${scoped.length} no total</span>
       ${unread.length?button('read-all',noticeRide?'Marcar desta carona como lidas':noticeStatus==='all'?'Marcar todas como lidas':'Marcar deste filtro como lidas'):''}</div>
     ${rows.length?rows.map(({notice,offer})=>`<article class="cc-row ${!notice.read?'cc-unread':''}">
       <div><small>${date(notice.at)}</small><h4>${esc(notice.text)}</h4>
       <p>${esc(rideLabel(offer))} · ${esc(offer.status)}</p>
       ${button('notice-open','Abrir carona',notice.id)}</div>
       ${notice.read?badge('Lida'):button('read','Marcar como lida',notice.id)}</article>`).join(''):
       emptyState(noticeFilter==='Não lidas'?'Nenhuma notificação não lida':'Nenhuma notificação por aqui',
         noticeFilter==='Não lidas'?'Os avisos lidos ficam em Todas.':'Os pedidos de passageiros desta carona aparecerão aqui.')}`;
 }

 function searchPage(){Enderecos.perfil.retorno='#buscar';
   if(!Enderecos.salvos.length)return emptyState('Cadastre um endereço','Salve um endereço no perfil para buscar caronas.',link('perfil','Cadastrar meu primeiro endereço',true));
   if(search.submitted && !Enderecos.salvos.some(a=>a.id===search.enderecoId)) search.submitted=false;
   const returning=direction(search)==='from-campus';let rows=repo.data.offers.filter(o=>direction(o)===direction(search)&&o.owner!==who()&&o.status==='Aberta'&&repo.free(o)>0&&new Date(`${o.date}T${o.time}`)>new Date()&&(!search.date||o.date===search.date));const near=o=>returning?o.destinationPoint:o.originPoint;if(search.point)rows.sort((a,b)=>(near(a)?distance(search.point,near(a)):Infinity)-(near(b)?distance(search.point,near(b)):Infinity));return `${directionPicker(direction(search),'search-direction')}${split(`<div>${panel(returning?'Do campus para o seu destino':'Qual é o seu próximo caminho?',form('search',`${select('enderecoId',returning?'Endereço de desembarque':'Endereço de embarque',[['','Selecione seu endereço'],...Enderecos.salvos.map(a=>[a.id,a.rotulo])],search.enderecoId,'required')}${input('date','Data da carona',search.date||today(),'date',`required min="${today()}"`)}`,'Buscar caronas'))}<p class="cc-muted">${returning?'O motorista define o encontro no campus. Você informa seu desembarque para avaliar o trajeto.':'Escolha seu embarque e encontre uma carona até o campus.'}</p>${map(search.point)}</div>`,`<section><div class="cc-toolbar"><h3>${search.submitted?'Caronas encontradas':'Encontre sua companhia'}</h3>${search.submitted?`<span>${rows.length} opções</span>`:''}</div>${search.submitted?`<p class="cc-muted">${search.point?(returning?'Ordenadas pela proximidade em linha reta entre seu desembarque e o destino final do motorista.':'Ordenadas pela proximidade em linha reta entre seu embarque e a origem do motorista.')+' Ofertas sem localização aparecem ao final.':'Todas as ofertas elegíveis são exibidas. Marque seu ponto para ordenar por proximidade.'}</p>${rows.length?listOffers(rows):emptyState('Nenhuma carona para essa busca','Experimente outra data ou sentido. A distância não exclui ofertas.')}`:emptyState(returning?'Sua volta pode ser compartilhada':'Seu próximo encontro começa aqui',returning?'Selecione o endereço de desembarque e a data.':'Selecione o endereço de embarque e a data.')}</section>`)}`;}

 function detail(){const o=getOffer();if(!o)return missing();const returning=direction(o)==='from-campus',r=repo.data.requests.find(r=>r.offer===o.id&&r.user===who()&&['Pendente','Aceita'].includes(r.status));const compatible=direction(search)===direction(o);const savedPoint=r?.point||(compatible?search.point:null);return split(panel(`${esc(o.origin)} → ${esc(destination(o))}`,`${badge(o.status)}${summary(o,r)}${revisaoDePreco(r)}<p><strong>Pagamento:</strong> ${paymentLabel(o)}</p>${returning?`<div class="cc-callout"><strong>Encontro no campus</strong><br>${esc(o.campus)} · ${esc(o.origin)}<br>${date(o.date)} às ${esc(o.time)}</div>`:''}${map(savedPoint||o.originPoint)}${panel(returning?'Onde você vai descer':'Seu embarque',r?`<p>${esc(stopAddress(r))}</p>${badge(r.status)}`:(o.owner===who()?link('gerenciar/'+o.id,'Gerenciar minha oferta'):o.status!=='Aberta'||repo.free(o)<=0||new Date(`${o.date}T${o.time}`)<=new Date()?'<p>Esta carona não está recebendo solicitações.</p>':form('request',`${input('boarding',returning?'Ponto de desembarque':'Ponto de embarque',compatible?search.boarding||'':'','text','required')}${coordinates('boarding',compatible?search.point:null,returning?'Marcar desembarque no mapa':'Marcar embarque no mapa')}`,'Solicitar vaga',o.id)))}`),`<div>${panel('Quem vai com você',`<div class="cc-person"><span>${esc((o.driverName||'C')[0])}</span><div><h3>${esc(o.driverName||'Motorista')}</h3><p>Comunidade CESAR School</p></div></div>${r?.status==='Aceita'?`<p>Telefone: ${esc(o.driverPhone||'Não informado')}</p><p>${esc(o.vehicleSnapshot.model)} · ${esc(o.vehicleSnapshot.color)} · ${esc(o.vehicleSnapshot.plate)}</p>${chatLink(r.id)}`:'<p class="cc-muted">O contato e os dados do veículo ficam disponíveis após a confirmação da vaga.</p>'}`)}${panel('Antes de solicitar',`<p>${returning?'Todos embarcam no ponto de encontro do campus. Confira seu desembarque e a prévia do trajeto.':'Confira seu embarque, o horário e o trajeto até o campus.'}</p><p>O valor é por trecho. Ida e volta são solicitadas separadamente.</p><p class="cc-muted">Pedido pendente não reserva vaga. O pagamento é combinado diretamente com o motorista.</p>`)}${button('passenger-route',returning?'Ver percurso com meu desembarque':'Ver percurso com meu embarque',o.id)}<div id="cc-passenger-route" role="status"></div></div>`);}

 function revisaoDePreco(r){
   if(!r?.servidor||r.status!=='Pendente'||!r.priceVersion)return '';
   const anterior=r.revisions.at(-1);
   return panel('Revisão do preço individual','<p>De '+money(anterior.anterior)+' para <strong>'+money(r.quotedPrice)+'</strong>.</p>'+
     (r.agreed?'Você concordou com este valor.':button('agree-price','Concordar com o novo preço',r.id,'primary')));
 }
 function participations(){const rows=repo.data.requests.filter(r=>r.user===who()&&repo.data.offers.some(o=>o.id===r.offer&&matchesDirection(o)));return directionFilter()+(rows.length?rows.map(r=>{const o=repo.data.offers.find(o=>o.id===r.offer);if(!o)return '';return panel(`${esc(o.origin)} → ${esc(destination(o))}`,`<div class="cc-toolbar"><span>${directionBadge(o)} ${date(o.date)} · ${esc(o.time)}</span>${badge(r.status)}</div>${revisaoDePreco(r)}<p>${stopLabel(o)}: ${esc(stopAddress(r))}</p>${direction(o)==='from-campus'?`<p>Encontro: ${esc(o.origin)} · ${esc(o.campus)}</p>`:''}<p>${money(repo.priceFor(r,o))} · Viagem ${esc(o.status.toLowerCase())}</p><div class="cc-actions">${link('carona/'+o.id,'Ver detalhes')}${r.status==='Aceita'?chatLink(r.id):''}${o.status==='Concluída'&&r.present?reviewButton(r):''}${['Pendente','Aceita'].includes(r.status)&&['Aberta','Fechada'].includes(o.status)?button('withdraw','Desistir da carona',r.id):''}</div>`);}).join(''):emptyState('Seu lugar ainda está por aí','Busque uma carona e acompanhe cada etapa da sua participação.',link('buscar','Buscar caronas',true)));}
 function offers(){const rows=mine().filter(o=>matchesDirection(o)&&(offerFilter==='Todas'||o.status===offerFilter));return `<div class="cc-metrics">${metric('Ofertas abertas',mine().filter(o=>o.status==='Aberta').length)}${metric('Pedidos pendentes',repo.data.requests.filter(r=>r.status==='Pendente'&&mine().some(o=>o.id===r.offer)).length)}${metric('Viagens concluídas',mine().filter(o=>o.status==='Concluída').length)}</div>${directionFilter()}${tabs(['Todas','Aberta','Fechada','Em andamento','Concluída','Cancelada'],offerFilter,'offer-filter')}<div class="cc-card-grid">${rows.length?listOffers(rows):emptyState('Um lugar no carro. Novas conexões.','Publique uma ida ou uma volta do campus e compartilhe o caminho.',link('criar','Criar carona',true))}</div>`;}
 const paymentLabel=o=>o.paymentMode==='pix'?'Pix por QR Code no CarCesar':'Pagamento por fora';
 function paymentFields(o){
   const pix=o.paymentMode==='pix',recipient=o.pixRecipient||{};
   return `<div class="cc-payment-settings">
     ${select('paymentMode','Forma de pagamento',[['external','Combinar pagamento por fora'],['pix','Pix com QR Code no CarCesar']],o.paymentMode||'external')}
     <fieldset data-pix-fields ${pix?'':'hidden disabled'}><legend>Dados para receber o Pix</legend>
       ${input('pixKey','Chave Pix aleatória',recipient.key||'','text','required maxlength="36" autocomplete="off" placeholder="Cole a chave gerada pelo seu banco"')}
       <div class="cc-grid">${input('pixName','Nome do recebedor',recipient.name||'','text','required maxlength="25"')}
       ${input('pixCity','Cidade do recebedor',recipient.city||'','text','required maxlength="15"')}</div>
       <p class="cc-muted">Use uma chave aleatória da sua própria conta. O QR Code é gerado após a conclusão, com o saldo da carona.</p>
     </fieldset></div>`;
 }
 function readPaymentTerms(data){
   return CarCesarDomain.paymentTerms(data.paymentMode,{key:data.pixKey,name:data.pixName,city:data.pixCity});
 }
 function trajetoOferta(old){
   const volta=direction(draft)==='from-campus';
   const opcoes=[['','Selecione um endereço'],...Enderecos.salvos.map(a=>[a.id,a.rotulo])];
   if(old && draft.usarPublicado) opcoes.splice(1,0,['publicado','Manter endereço publicado · '+(volta?old.destination:old.origin)]);
   return directionPicker(direction(draft),'offer-direction')+`<div class="cc-grid">
     ${select('campus',volta?'Campus de saída':'Campus de destino',[['','Selecione o campus'],...Enderecos.campi.map(c=>[c.codigo,c.nome+' · '+c.endereco])],draft.campus,'required')}
     ${select('enderecoEscolhido',volta?'Endereço de destino':'Endereço de saída',opcoes,draft.usarPublicado?'publicado':draft.enderecoId,'required')}
     ${input('date','Data',draft.date||today(),'date',`required min="${today()}"`)}
     ${input('time','Horário de saída',draft.time||'','time','required')}</div>
     <a href="#perfil">Gerenciar meus endereços</a>
     ${select('ajuste','Clique no mapa para ajustar',[['origin','Saída desta carona'],['destination','Destino desta carona']],volta?'destination':'origin')}
     <div class="cc-map-canvas" data-endereco-mapa data-oferta-mapa>Carregando mapa…</div>`;
 }
 function montarMapaOferta(el){
   const f=el.closest('form');
   const volta=direction(draft)==='from-campus';
   const atualizar=Enderecos.mapa(el,()=>({Saída:draft.originPoint,Destino:draft.destinationPoint}),p=>{
     const lado=f.elements.ajuste.value;
     if(!draft[lado+'Point'] || (!draft.enderecoId && draft.usarPublicado))return;
     draft[lado+'Point']=p; draft.route=null; atualizar();
   });
   f.elements.campus.onchange=()=>{
     const c=Enderecos.campi.find(c=>c.codigo===f.elements.campus.value);
     draft.campus=c?.codigo||'';
     if(draft.usarPublicado && !draft.enderecoId && draft.campus!==getOffer()?.campus){
       draft.usarPublicado=false; f.elements.enderecoEscolhido.value='';
       const pessoal=volta?'destination':'origin';
       draft[pessoal]=''; draft[pessoal+'Point']=null;
     }
     const lado=volta?'origin':'destination';
     draft[lado]=volta?c?.endereco:c?.codigo; draft[lado+'Point']=c?.ponto; draft.route=null;
     atualizar();
   };
   f.elements.enderecoEscolhido.onchange=()=>{
     const a=Enderecos.salvos.find(a=>a.id===f.elements.enderecoEscolhido.value);
     draft.usarPublicado=false; draft.enderecoId=a?.id;
     const lado=volta?'destination':'origin';
     draft[lado]=a?.rotulo; draft[lado+'Point']=a?.dados.ponto; draft.route=null;
     if(f.elements.enderecoEscolhido.value==='publicado'){
       const o=getOffer(); draft.usarPublicado=true; draft.enderecoId=o.enderecoId;
       draft[lado]=o[lado]; draft[lado+'Point']=o[lado+'Point'];
     }
     atualizar();
   };
 }
 function offerForm(){const old=getOffer();if(selected&&(!old||old.owner!==who()))return missing();const hasActive=old&&repo.data.requests.some(r=>r.offer===old.id&&['Pendente','Aceita'].includes(r.status));if(step===1&&!vehicles().length)return emptyState('Primeiro, seu veículo','Cadastre um veículo para informar as vagas e continuar.',link('veiculos?return=criar','Cadastrar veículo',true));const labels=['Trajeto','Vagas e condições','Revisão'];let body='';if(step===0){
    Enderecos.perfil.retorno=location.hash;
    if(!old && !Enderecos.salvos.length)return emptyState('Cadastre um endereço','Salve o ponto de saída ou de chegada no seu perfil.',link('perfil','Cadastrar meu primeiro endereço',true));
    body=trajetoOferta(old);
  }else if(step===1)body=`<div class="cc-grid">${select('vehicle','Veículo',vehicleOptions(),draft.vehicle)}${input('seats','Vagas para passageiros',draft.seats||1,'number','required min="1" max="20" step="1"')}${input('price','Preço por passageiro neste trecho (R$)',draft.price||'','number',`required min="0.01" step="0.01" ${hasActive?'readonly':''}`)}${input('fuelPrice','Referência de combustível (R$/L)',draft.fuelPrice??referenciaDoVeiculo(draft.vehicle),'number','min="0.01" step="0.01"')}</div><p class="cc-muted">As vagas não incluem você.</p>${!old?paymentFields(draft):''}${hasActive?'<p class="cc-muted">Para mudar um valor, abra o pedido pendente em Gestão de caronas.</p>':''}`;else {const v=vehicles().find(v=>v.id===draft.vehicle);body=`${summary({...draft,price:Math.round(draft.price*100),id:selected})}<p><strong>Pagamento:</strong> ${paymentLabel(draft)}</p><p><strong>${esc(draft.origin)} → ${esc(destination(draft))}</strong></p><p>${esc(v?.model)} · ${esc(v?.plate)}</p><div class="cc-map-canvas" data-endereco-mapa data-revisao-mapa>Carregando mapa…</div><div class="cc-callout">${draft.route?`Percurso previsto: ${draft.route.km.toFixed(1)} km · Combustível: ${draft.fuelPrice&&v?.consumption?money(Math.round(draft.route.km/v.consumption*draft.fuelPrice*100)):'referência do litro pendente'}. Receita com todas as vagas: ${money(Math.round(draft.price*100)*draft.seats)}.`:'Distância e custo ainda não calculados. Você pode publicar com os endereços e conferir o percurso antes da partida.'}</div>${button('draft-route','Calcular percurso e combustível')}<p class="cc-muted">Estimativas não incluem trânsito, pedágios ou outros custos.</p>`;}return `<div class="cc-steps">${labels.map((l,i)=>`<span class="${i===step?'current':''}">${i+1} ${l}</span>`).join('')}</div>${panel(labels[step],form('offer',`${body}${step?button('wizard-back','← Voltar'):''}`,step===2?(selected?'Salvar oferta':'Publicar carona'):'Continuar',selected))}`;}
 const resultText=value=>value===null?'Sem estimativa':value===0?'Empate':value>0?'Lucro de '+money(value):'Prejuízo de '+money(-value);
 function viability(o){
   const estimate=repo.tripEstimate(o);
   const simulating=repo.routeSelection(o).length>0;
   return `<section class="cc-viability" aria-label="Viabilidade da carona">
     <h3>Vale a pena fazer esta carona?</h3>
     <div class="cc-viability-values"><div><small>${simulating?'Receita na simulação':'Receita com confirmados'}</small><strong>${money(estimate.revenue)}</strong></div>
       <div><small>Combustível previsto</small><strong>${estimate.cost===null?'Sem estimativa':money(estimate.cost)}</strong></div>
       <div><small>Resultado previsto</small><strong>${resultText(estimate.result)}</strong></div></div>
     <p>O resultado compara a receita com o gasto estimado de combustível. As sugestões por pedido consideram a parada adicional.</p>
     ${estimate.cost===null?'<p>Calcule a rota e informe o valor do litro para ver a estimativa.</p>':''}
     <div class="cc-actions">${button('fuel-reference','Preço do combustível',o.id)}
       ${!repo.planningRoute(o)?button('driver-route','Calcular rota',o.id):''}</div></section>`;
 }
 function selectionPanel(o){
   const selected=repo.routeSelection(o);
   if(o.status!=='Aberta')return '';
   return panel('Passageiros na simulação',`<div class="cc-selection">
     <p>${selected.length} de ${repo.free(o)} vagas livres em simulação. Os pedidos seguem pendentes até o aceite definitivo.</p>
     ${selected.length?`<ul>${selected.map(r=>`<li>
       <div><strong>${esc(r.name||'Estudante')}</strong><small>${esc(stopAddress(r))} · ${money(repo.priceFor(r,o))}${r.agreed===false?" · aguardando concordância":""}</small></div>
       <div class="cc-actions">${button('change-price','Alterar preço',r.id)}${button('unselect-ride','Remover',r.id)}</div>
     </li>`).join('')}</ul><div class="cc-actions">${button('confirm-selection','Aceitar definitivamente',o.id,'primary')}</div>`:
       '<p class="cc-muted">Selecione passageiros para comparar o trajeto e o resultado antes de confirmar.</p>'}</div>`);
 }
 function requestRows(o){
   const selected=repo.routeSelection(o);
   const selectedIds=new Set(selected.map(r=>r.id));
   let rows=repo.data.requests.filter(r=>r.offer===o.id&&!selectedIds.has(r.id)).sort((a,b)=>Number(b.status==='Pendente')-Number(a.status==='Pendente'));
   if(o.servidor&&!repo.planningMembers(o).length){
     const {ordenarPedidos,criteriosDePlanejamento}=CarCesarDomain;
     const pendentes=rows.filter(r=>r.status==='Pendente');
     ordenarPedidos(pendentes,criteriosDePlanejamento.proximidade,{referencia:direction(o)==='from-campus'?o.destinationPoint:o.originPoint,distancia:distance});
     rows=[...pendentes,...rows.filter(r=>r.status!=='Pendente')];
   }
   return rows.length?rows.map(r=>{
     const pending=r.status==='Pendente'&&o.status==='Aberta';
     const forecast=pending?repo.tripEstimate(o,r):null;
     return `<article class="cc-row cc-request-row"><div>
       <h4>${esc(r.name||'Estudante')}</h4><p>${stopLabel(o)}: ${esc(stopAddress(r))}</p>
       <p>${r.status==='Aceita'?'Preço confirmado':'Preço do pedido'}: <strong>${money(repo.priceFor(r,o))}</strong></p>
       ${r.status==='Aceita'?`<p>Contato: ${esc(r.phone||'Não informado')}</p>`:''}
       ${pending&&r.agreed===false?'<p>Aguardando concordância com o novo preço.</p>':''}${pending&&r.detour!=null?`<small>Desvio adicional: ${Number(r.detour).toFixed(1)} km</small>`:''}</div>${badge(r.status)}
       ${forecast?.minimum!=null?`<div class="cc-request-estimate"><strong>Se incluir este pedido</strong>
         <span>${resultText(forecast.result)} com o preço atual</span>
         <span>Preço mínimo para ter lucro: <strong>${money(forecast.minimum)}</strong></span></div>`:''}
       ${r.status==='Aceita'?`<div class="cc-actions">${chatLink(r.id)}${o.servidor&&['Aberta','Fechada'].includes(o.status)?button('cancel-member','Cancelar participação',r.id):''}</div>`:''}
       ${pending?`<div class="cc-actions">${selected.length<repo.free(o)?button('accept','Selecionar para a rota',r.id,'primary'):''}${button('reject','Recusar',r.id)}
         ${button('change-price','Alterar preço',r.id)}</div>`:''}</article>`;
   }).join(''):emptyState('Nenhum pedido por enquanto','As solicitações de participação aparecerão aqui.');
 }
 function routePanel(o,showMap=true){
   const route=repo.planningRoute(o);
   const members=repo.planningMembers(o);
   const simulation=members.some(r=>r.status==='Pendente');
   return `${directionBadge(o)}
     ${direction(o)==='from-campus'?`<p>Encontro no campus: <strong>${esc(o.origin)}</strong> · ${esc(o.campus)}</p>`:''}
     ${showMap?map(o.originPoint,route):''}
     <ol class="cc-stops"><li>${esc(o.origin)}</li>${members.map(r=>
       `<li>${stopLabel(o)}: ${esc(stopAddress(r))} · ${esc(r.name||'Passageiro')}${r.status==='Pendente'?' (simulação)':''}</li>`).join('')}
       <li>${esc(destination(o))}</li></ol>
     <p>${route?`${simulation?'Percurso simulado':'Percurso previsto'}: <strong>${route.km.toFixed(1)} km</strong>`:'Percurso ainda não calculado.'}</p>
     <div class="cc-actions">${button('driver-route','Calcular rota',o.id)}
       ${showMap&&o.status==='Aberta'?button('recommend',direction(o)==='from-campus'?'Recomendar desembarques':'Recomendar embarques',o.id):''}</div>
     <p class="cc-muted">Seleções da simulação só entram na viagem após o aceite definitivo.</p>`;
 }
 function management(){
   const o=getOffer();
   if(!o||o.owner!==who())return missing();
   const options=['Visão geral','Solicitações','Rota'];
   const requestedTab=new URLSearchParams(location.hash.split('?')[1]).get('tab');
   const tab=options.includes(requestedTab)?requestedTab:options[0];
   const pending=repo.data.requests.filter(r=>r.offer===o.id&&r.status==='Pendente').length;
   const confirmed=repo.confirmed(o.id).length;
   const stages=['Solicitações abertas','Preparar partida','Em viagem','Concluída'];
   const current=['Aberta','Fechada','Em andamento','Concluída'].indexOf(o.status);
   const next=current===1?link('viagem/'+o.id,'Preparar partida',true):
     current===2?link('viagem/'+o.id,'Acompanhar viagem',true):
     current===3?link('viagem/'+o.id,'Ver viagem',true):'';
   const editable=current===0||current===1;
   const tabsHtml=options.map(option=>`<a class="${tab===option?'active':''}" ${tab===option?'aria-current="page"':''}
     href="#gerenciar/${esc(o.id)}?tab=${encodeURIComponent(option)}">${option}</a>`).join('');
   const offersActions=`<div class="cc-actions">
     ${current===0?button('close','Fechar solicitações',o.id):''}
     ${current===1&&new Date(o.date+'T'+o.time)>new Date()?button('reopen','Reabrir solicitações',o.id):''}
     ${editable?button('cancel-offer','Cancelar oferta',o.id,'cc-button danger'):''}</div>`;
   const requests=panel('Solicitações de participação',
     `${current===0&&pending?'<p class="cc-muted">Ordene por proximidade ou menor desvio antes de escolher.</p>'+button('recommend','Ordenar pedidos pela rota',o.id):''}
       ${editable?viability(o):''}${requestRows(o)}`);
   let content;
   if(tab==='Solicitações')content=split(requests,selectionPanel(o));
   else if(tab==='Rota')content=split(panel('O caminho da carona',routePanel(o)),selectionPanel(o));
   else content=split(requests,`<div>${selectionPanel(o)}${panel('Paradas do trajeto',routePanel(o,false))}</div>`);
   return `${link('ofertas','← Minhas ofertas')}
     <section class="cc-manage-banner" aria-label="Resumo da oferta">
       <div class="cc-toolbar"><div>${directionBadge(o)} ${badge(o.status)}</div><span>${date(o.date)} · ${esc(o.time)}</span></div>
       <h2>${esc(o.origin)} → ${esc(destination(o))}</h2>
       <p class="cc-muted">Pagamento: ${paymentLabel(o)}</p>
       <div class="cc-actions">${editable?link('editar/'+o.id,'Editar oferta'):''}${editable?button('payment-terms','Alterar forma de pagamento',o.id):''}${next}</div>
     </section>
     ${current<0?'':`<ol class="cc-manage-stages" aria-label="Etapas da carona">${stages.map((stage,i)=>
       `<li ${i===current?'aria-current="step"':''} class="${i<current?'done':''}"><span>${i+1}</span>${stage}</li>`).join('')}</ol>`}
     <div class="cc-metrics">${metric('Pedidos pendentes',pending)}${metric('Passageiros confirmados',confirmed)}
       ${metric('Vagas livres',repo.free(o))}${metric(repo.routeSelection(o).length?'Rota simulada':'Rota prevista',repo.planningRoute(o)?repo.planningRoute(o).km.toFixed(1)+' km':'Sem estimativa')}</div>
     <div class="cc-tabs">${tabsHtml}</div>${content}${offersActions}`;
 }
 function liveTripPage(){
   const offer=getOffer();

   if(offer&&(offer.liveTrip||['Fechada','Em andamento'].includes(offer.status)))
     return (demo&&offer.demoPassengerJourney?`<section class="cc-demo-controls"><strong>Controles da demonstração</strong>
       <p>Use estes atalhos para testar o que aconteceria no outro perfil.</p><div class="cc-actions">
       ${offer.status==='Em andamento'?button('demo-arrive','Simular chegada',offer.id):''}
       <a class="cc-button" href="?demo=${demo.role==='passageiro'?'motorista':'passageiro'}#viagem/${offer.id}">
         Testar como ${demo.role==='passageiro'?'motorista':'passageiro'}</a></div></section>`:'')+
       CarCesarLiveTrip.render({repo,user:who(),id:offer.id,esc,money,date,button,link,form,input,demo,reviewButton})+
       (offer.servidor?repo.confirmed(offer.id).filter(r=>offer.owner===who()||r.user===who()).map(r=>panel('Conversa com '+esc(offer.owner===who()?r.name:offer.driverName),
         (repo.data.messages||[]).filter(m=>m.request===r.id).map(m=>'<p>'+esc(m.body)+'</p>').join('')+
         (repo.conversationFor(who(),r.id)?.open?form('chat-message','<textarea name="body" maxlength="600" required aria-label="Mensagem"></textarea>','Enviar',r.id):'<p>Conversa encerrada. O histórico continua disponível.</p>'))).join(''):'');
   return trip();
 }
 function tripsPage(){
   const rows=repo.data.offers.filter(o=>o.owner===who()&&
     (['Fechada','Em andamento'].includes(o.status)||o.liveTrip&&o.status==='Concluída')||
     repo.confirmed(o.id).some(r=>r.user===who())&&
       (o.status==='Em andamento'||o.liveTrip&&o.status==='Concluída'));
   return (demo?.role==='passageiro'?`<div class="cc-callout"><strong>Teste o percurso completo como passageiro</strong><p>O exemplo começa com seu embarque confirmado. Depois você pode simular a chegada, pagar ou pedir para pagar depois.</p>${button('demo-passenger-trip','Iniciar viagem de exemplo','','primary')}</div>`:'')+(rows.length?rows.map(o=>panel(esc(o.origin)+' → '+esc(destination(o)),
     `<p>${date(o.date)} · ${esc(o.time)} · ${badge(o.status)}</p>
       ${link('viagem/'+o.id,o.status==='Concluída'?'Ver encerramento':'Acompanhar viagem',true)}`)).join(''):
       emptyState('Nenhuma viagem no momento','As caronas prontas para sair e em andamento aparecem aqui.'));
 }
 function activeTripPath(){
   if(repo.restrita)return 'viagem/'+repo.restrita;
   const active=repo.activeTrip(who());
   return active?'viagem/'+active.id:null;
 }
 function trip(){const o=getOffer();if(!o||o.owner!==who())return missing();const rows=repo.confirmed(o.id);return split(panel('Da partida à chegada',`${badge(o.status)}<h3>${esc(o.origin)} → ${esc(destination(o))}</h3>${summary(o)}<div class="cc-timeline"><span class="done">Oferta publicada</span><span class="${o.started?'done':''}">Viagem iniciada</span><span class="${o.completed?'done':''}">Chegada registrada</span></div>${o.status==='Fechada'?form('start',input('fuelPrice','Preço de referência do litro (R$)',o.fuelPrice||'','number','min="0.01" step="0.01"'),'Iniciar viagem',o.id):o.status==='Em andamento'?form('finish',`${input('actualKm','Distância realmente percorrida (km)','','number','required min="0.1" step="0.1"')}<fieldset class="cc-presence"><legend>Quem viajou com você?</legend>${rows.length?rows.map(r=>`<label><input type="checkbox" name="present" value="${r.id}" checked> ${esc(r.name||'Passageiro')} · ${esc(stopAddress(r))}</label>`).join(''):'<p>Sem passageiros confirmados.</p>'}</fieldset><p class="cc-muted">Somente presentes geram cobrança.</p>`,'Concluir viagem',o.id):o.status==='Concluída'?`<p>Concluída em ${date(o.completed)} · ${o.actualKm} km informados</p>${rows.map(r=>`<p>${esc(r.name||'Passageiro')} — ${r.present?'Presente':'Ausente'} ${r.present?reviewButton(r):''}</p>`).join('')}${link('recebimentos','Acompanhar recebimentos',true)}`:`<p>Feche as solicitações para iniciar sua carona.</p>${link('gerenciar/'+o.id,'Gerenciar oferta')}`}`),panel('Percurso e combustível',`${o.started?`<p>Previsão na partida: ${o.plannedKm?o.plannedKm.toFixed(1)+' km':'não disponível'}</p><p>Combustível estimado: ${repo.cost(o)==null?'Dados incompletos':money(repo.cost(o))}</p>`:routePanel(o)}${o.status==='Concluída'?form('cost',`${input('actualKm','Distância realizada (km)',o.actualKm,'number','min="0.1" step="0.1" required')}${input('consumption','Consumo (km/L)',o.consumption||'','number','min="0.1" step="0.1" required')}${input('fuelPrice','Referência (R$/L)',o.fuelPrice||'','number','min="0.01" step="0.01" required')}`,'Atualizar estimativa',o.id):''}`));}
 function pendenciasDaConta(){
   return repo.data.offers.filter(o=>{
     const motorista=o.owner===who();
     const envolvidos=repo.confirmed(o.id).filter(r=>motorista||r.user===who());
     if(o.status==='Em andamento')return motorista||envolvidos.some(r=>r.boardingState!=='Não embarcou');
     return o.status==='Concluída'&&envolvidos.some(r=>repo.charge(r)>repo.paid(r.id));
   });
 }
 function abrirRestrito(){
   openAreas(false,false);
   document.querySelector('#area-page').hidden=true;
   const pagina=document.querySelector('#workspace-page');
   pagina.hidden=false;
   const pendencias=pendenciasDaConta(), rota=location.hash.slice(1);
   const oferta=pendencias.find(o=>rota==='pendencia/'+o.id)||pendencias[0];
   let corpo='';
   if(oferta){
     selected=oferta.id;view='viagem';area=oferta.owner===who()?'driver':'passenger';
     const atalhos=pendencias.length>1?pendencias.map(o=>link('pendencia/'+o.id,esc(o.origin)+' → '+esc(destination(o)))).join(' '):'';
     const acao=(chave,...args)=>permitidasNoBloqueio.has(chave)?button(chave,...args):'';
     corpo=atalhos+CarCesarLiveTrip.render({repo,user:who(),id:selected,esc,money,date,button:acao,
       link:()=>'',form,input,demo:null,reviewButton:()=>'',restrito:true});
   }
   document.body.classList.toggle('cc-in-trip',false);
   pagina.className='cc-area-theme cc-acesso-restrito';
   pagina.innerHTML=panel('Acesso bloqueado',oferta?'<p>Você pode concluir sua participação e resolver os pagamentos desta carona.</p>':'<p>As atividades da conta estão suspensas.</p>')+
     (toast?'<p role="status">'+esc(toast)+'</p>':'')+corpo;
   document.title='Acesso bloqueado — CarCesar';
 }
 const permitidasNoBloqueio=new Set(['modal-close','live-board-yes','live-board-no','live-finish','live-pay-later',
   'live-later-yes','live-later-no','pix-payment','pix-reported','copy-pix','payment-report','payment-confirm','payment-reject',
   'receipt','receipt-form','live-start']);
 async function conferirOperacao(chave,id,recebimento){
   if(!await conferirSessao())throw Error('Não foi possível confirmar sua sessão.');
   if(!window.carcesarConta.bloqueado||chave==='modal-close')return;
   const oferta=pendenciasDaConta().find(o=>o.id===selected);
   assert(oferta&&permitidasNoBloqueio.has(chave),'Operação indisponível para esta conta.');
   if(chave==='copy-pix')return;
   if(chave==='live-start'||chave==='live-finish'){
     assert(id===oferta.id&&oferta.status==='Em andamento'&&oferta.owner===who(),'Viagem indisponível.');
     return;
   }
   const pedidoId=chave==='receipt'?recebimento:
     ['payment-confirm','payment-reject'].includes(chave)?repo.data.paymentReports?.find(p=>p.id===id)?.request:id;
   const pedido=repo.confirmed(oferta.id).find(r=>r.id===pedidoId);
   assert(pedido&&(oferta.owner===who()||pedido.user===who()),'Participação indisponível.');
   if(chave==='receipt')assert(!id,'Somente novos recebimentos estão disponíveis.');
 }
 function dashboard(){const trips=mine().filter(o=>o.status==='Concluída'&&(!filters.from||dayKey(o.completed||o.date)>=filters.from)&&(!filters.to||dayKey(o.completed||o.date)<=filters.to)&&(!filters.vehicle||o.vehicle===filters.vehicle)&&(!filters.direction||direction(o)===filters.direction));const rows=repo.data.requests.filter(r=>r.present&&trips.some(o=>o.id===r.offer));const charged=rows.reduce((s,r)=>s+repo.charge(r),0),paid=rows.reduce((s,r)=>s+repo.paid(r.id),0),complete=trips.filter(o=>repo.cost(o)!=null),cost=complete.reduce((s,o)=>s+repo.cost(o),0),seats=trips.reduce((s,o)=>s+o.seats,0);const groups={};complete.forEach(o=>{const key=direction(o)+'|'+o.origin.trim().toLowerCase()+'|'+destination(o).trim().toLowerCase(),g=groups[key]||{label:directionName(o)+' · '+o.origin+' → '+destination(o),km:0,result:0,count:0};g.km+=o.actualKm||o.plannedKm;g.result+=rows.filter(r=>r.offer===o.id).reduce((s,r)=>s+repo.paid(r.id),0)-repo.cost(o);g.count++;groups[key]=g;});return `${panel('Seu período, em perspectiva',form('finance-filter',`<div class="cc-grid">${input('from','De',filters.from||'','date')}${input('to','Até',filters.to||'','date')}${select('vehicle','Veículo',[['','Todos'],...vehicles().map(v=>[v.id,v.model])],filters.vehicle)}${select('direction','Sentido',[['','Ida e volta'],...directionOptions],filters.direction)}</div>`,'Aplicar filtros'))}<div class="cc-actions cc-trend-actions">${link('tendencias-financeiras','Ver tendências financeiras',true)}</div><div class="cc-metrics">${metric('Caronas realizadas',trips.length)}${metric('Passageiros',rows.length,`${new Set(rows.map(r=>r.user)).size} pessoas diferentes`)}${metric('Ocupação',seats?Math.round(rows.length/seats*100)+'%':'—')}${metric('Total cobrado',money(charged))}${metric('Recebido',money(paid))}${metric('Pendente',money(charged-paid))}${metric('Combustível estimado',complete.length?money(cost):trips.length?'—':money(0),`${complete.length} de ${trips.length} viagens com custo`)}${metric(complete.length<trips.length?'Resultado parcial':'Resultado estimado',complete.length||!trips.length?money(paid-cost):'—','Recebido menos combustível')}${metric('Distância considerada',trips.reduce((s,o)=>s+(o.actualKm||o.plannedKm||0),0).toFixed(1)+' km','Realizada informada; na ausência, prevista')}${metric('Média de passageiros',trips.length?(rows.length/trips.length).toFixed(1):'—')}</div>${complete.length<trips.length?'<div class="cc-callout">Há viagens com custo incompleto. Complete os dados antes de avaliar o resultado do período.</div>':''}${split(panel('Evolução dos recebimentos',trips.length?`<div class="cc-bars">${trips.map(o=>{const value=rows.filter(r=>r.offer===o.id).reduce((s,r)=>s+repo.paid(r.id),0),max=Math.max(...trips.map(t=>rows.filter(r=>r.offer===t.id).reduce((s,r)=>s+repo.paid(r.id),0)),1);return `<a href="#viagem/${o.id}"><span>${date(o.completed)}</span><i style="width:${Math.max(2,value/max*100)}%"></i><b>${money(value)}</b></a>`;}).join('')}</div>`:emptyState('Os resultados começam na primeira viagem','Conclua uma carona e registre os recebimentos.')),panel('Percursos por resultado / km',Object.values(groups).length?Object.values(groups).sort((a,b)=>b.result/b.km-a.result/a.km).map(g=>`<article class="cc-row"><div><h4>${esc(g.label)}</h4><small>${g.count} viagens · ${g.km.toFixed(1)} km</small></div><strong>${money(g.result/g.km)}/km</strong></article>`).join(''):emptyState('Sem percursos para comparar','O ranking usa viagens com distância e custo completos.')))}<p class="cc-muted">Resultado sem manutenção, seguro ou depreciação. Idas e voltas são viagens independentes. Percursos agrupados por sentido, origem e destino. Recebimentos pertencem ao período da viagem, mesmo quando pagos depois.</p>${panel('Seus dados',`<div class="cc-actions">${button('export','Exportar relatório CSV')}${button('csv-open','Importar recebimentos CSV')}</div><p class="cc-muted">Importe pagamentos para cobranças existentes e revise antes de confirmar.</p>`)}`;}
 let trendFilters = {year: Number(today().slice(0,4)), month: 0, vehicle: '', direction: ''}, savedTrend = null;
 function reviewButton(request){
   const existing=repo.rideReview(who(),request.id);
   return button('ride-review',existing?'Minha avaliação · '+existing.score+'/5':'Avaliar carona',request.id);
 }
 function rideReviewModal(id){
   const target=repo.reviewTarget(who(),id);
   assert(target,'Avaliação indisponível.');
   const previous=repo.rideReview(who(),id);
   const ratings=[['','Escolha a nota'],...Array.from({length:5},(_,i)=>[String(i+1),(i+1)+' de 5 estrelas'])];
   modal('Avaliar carona',form('ride-review',`<p>${esc(target.offer.origin)} → ${esc(destination(target.offer))}</p>
     <p>Como foi viajar com <strong>${esc(target.name)}</strong>?</p>
     ${select('score','Nota',ratings,previous?.score,'required')}
     <div class="field"><label for="cc-review-comment">Comentário (opcional)</label>
       <textarea id="cc-review-comment" name="comment" maxlength="300" rows="3">${esc(previous?.comment||'')}</textarea></div>
     ${previous?button('review-delete','Excluir avaliação',id,'cc-button danger'):''}`,'Salvar avaliação',id));
 }
 function resumoFinanceiro(r){
   const ajustes=(repo.data.adjustments||[]).filter(a=>repo.data.receipts.some(p=>p.id===a.receipt&&p.request===r.id));
   return '<p>Valor original '+money(r.original)+' · Dispensado '+money(r.dispensado)+' · Recebido líquido '+money(r.paid)+' · Devolvido/ajustado '+money(ajustes.reduce((s,a)=>s+a.amount,0))+'</p>'+
     (r.waiverReason?'<p>Dispensa — '+esc(r.waiverReason)+'</p>':'')+
     ajustes.map(a=>'<p>Ajuste de '+money(a.amount)+' — '+esc(a.reason)+'</p>').join('');
 }
 function payments(){
   const reviewing=area==='driver';
   const offersById=new Map(repo.data.offers.map(offer=>[offer.id,offer]));
   const entries=repo.data.requests.flatMap(request=>{
     const offer=offersById.get(request.offer);
     if(!offer||(reviewing?offer.owner!==who():request.user!==who())||!(request.original||repo.charge(request)))return [];
     return [{request,offer,reports:repo.paymentReports(request.id)}];
   }).filter(entry=>!reviewing||entry.reports.length);
   const inReview=entry=>entry.reports.some(report=>report.status==='Em análise');
   entries.sort((a,b)=>Number(inReview(b))-Number(inReview(a))||
     (b.offer.completed||b.offer.date).localeCompare(a.offer.completed||a.offer.date));
   const pending=entries.filter(inReview).length;
   const intro=reviewing?'Compare os dados informados com o pagamento que você recebeu. A confirmação atualiza o saldo da carona.':
     'Já pagou o motorista? Informe o valor, a data e a referência. O saldo muda depois da confirmação.';
   const cards=entries.map(({request,offer,reports})=>{
     const paid=repo.paid(request.id),balance=repo.charge(request)-paid;
     const waiting=inReview({reports});
     const pix=offer.paymentMode==='pix';
     const reportRows=reports.map(report=>{
       const controls=reviewing&&report.status==='Em análise'?`<div class="cc-actions">
         ${button('payment-reject','Recusar',report.id)}${button('payment-confirm','Confirmar recebimento',report.id,'primary')}</div>`:'';
       return `<article class="cc-payment-report"><div class="cc-payment-line"><div>
         <strong>${money(report.amount)}</strong><p>${date(report.date)} · Referência ${esc(report.reference)}</p>
         </div>${badge(report.status)}</div>
         ${report.reason?`<p class="cc-muted">Motivo da recusa: ${esc(report.reason)}</p>`:''}${controls}</article>`;
     }).join('');
     const name=reviewing?request.name||'Passageiro':offer.driverName||'Motorista';
     return `<details class="cc-payment-entry" name="payment-charges">
       <summary><span class="cc-payment-route"><strong>${esc(offer.origin)} → ${esc(destination(offer))}</strong>
       <small>${date(offer.completed||offer.date)} · ${esc(name)} · ${pix?'Pix por QR Code':'Pagamento por fora'}</small></span>
       ${badge(waiting?'Em análise':!balance?'Recebido':reports[0]?.status==='Recusado'?'Recusado':'Pendente')}
       <span class="cc-payment-balance">${money(balance)} <small>de saldo</small></span>
       <span class="cc-payment-chevron" aria-hidden="true">⌄</span></summary>
       <div class="cc-payment-detail">
       <div class="cc-metrics">${metric('Cobrado',money(repo.charge(request)))}${metric('Confirmado',money(paid))}${metric('Saldo a pagar',money(balance))}</div>
       ${request.servidor?resumoFinanceiro(request):''}${reportRows||'<p class="cc-muted">Nenhum pagamento informado para esta carona.</p>'}
       ${!reviewing&&balance>0&&!waiting?`<div class="cc-actions">
         ${pix?button('pix-payment','Pagar com Pix',request.id,'primary'):''}
         ${button('payment-report',reports[0]?.status==='Recusado'?'Enviar dados corrigidos':'Informar pagamento',request.id,pix?'cc-button':'primary')}</div>`:''}</div></details>`;
   }).join('');
   return `<div class="cc-payment-intro"><div><strong>${reviewing?'Conferência de recebimentos':'Pagamento ao motorista'}</strong>
     <p>${intro}</p></div><span>${pending} em análise</span></div>
     <div class="cc-payment-list">${cards||emptyState(reviewing?'Nenhum pagamento para conferir':'Nenhuma cobrança por aqui',
       reviewing?'Os pagamentos informados pelos passageiros aparecem nesta tela.':'As cobranças aparecem após a conclusão das caronas em que você esteve presente.')}</div>`;
 }
 function reportPaymentModal(id,fromPix=false){
   const request=repo.data.requests.find(r=>r.id===id&&r.user===who());
   assert(request&&repo.charge(request)>0,'Cobrança indisponível.');
   const balance=repo.charge(request)-repo.paid(id);
   assert(balance>0,'Esta cobrança está quitada.');
   const last=repo.paymentReports(id)[0];
   const rejected=last?.status==='Recusado'?last:null;
   const reference=fromPix?repo.pixCharge(who(),id).reference:rejected?.reference||'';
   modal('Informar pagamento',form('payment-report',`<p>Saldo a pagar: <strong>${money(balance)}</strong></p>
     ${input('amount','Valor pago (R$)',Math.min(balance,rejected?.amount??balance)/100,'number',`required min="0.01" max="${balance/100}" step="0.01"`)}
     ${input('date','Data do pagamento',rejected?.date||today(),'date',`required max="${today()}"`)}
     ${input('reference','Referência do pagamento',reference,'text','required minlength="3" maxlength="80" placeholder="Ex.: número do recibo"')}
     <p class="cc-muted">Informe a referência que permite ao motorista identificar o pagamento.</p>`,'Enviar para análise',id));
 }
 function pixModal(id){
   const charge=repo.pixCharge(who(),id);
   assert(typeof qrcode==='function','Não foi possível carregar o QR Code. Atualize a página.');
   const qr=qrcode(0,'M');
   qr.addData(demo?'CARCESAR DEMONSTRACAO SEM PAGAMENTO':charge.payload,'Byte');
   qr.make();
   modal('Pagar com Pix',`<section class="cc-pix-checkout">
     <div class="cc-pix-amount"><small>Valor a pagar</small><strong>${money(charge.amount)}</strong><span>Recebedor: ${esc(charge.name)}</span></div>
     <img class="cc-pix-qr" src="${qr.createDataURL(5,20)}" alt="QR Code Pix para pagar ${money(charge.amount)}">
     <p>${demo?'QR Code ilustrativo do ambiente de demonstração. Você pode simular o envio para conferência.':'Escaneie o QR Code ou copie o código no app do seu banco. Confira o recebedor e o valor antes de confirmar.'}</p>
     ${demo?'':`<label for="cc-pix-code">Pix Copia e Cola</label>
     <input id="cc-pix-code" class="cc-pix-code" value="${esc(charge.payload)}" readonly>`}
     <small>Referência: ${esc(charge.reference)}</small>
     <div class="cc-actions">${demo?'':button('copy-pix','Copiar código')}${button('pix-reported',demo?'Simular pagamento':'Já fiz o Pix',id,'primary')}</div>
     <p id="cc-pix-feedback" role="status"></p>
     <p class="cc-muted">O saldo será atualizado após o motorista conferir o recebimento.</p>
   </section>`);
 }
 function trendReport(){
   const {year, month, vehicle, direction: sense}=trendFilters;
   const trips=mine().filter(o=>o.status==='Concluída'&&(!vehicle||o.vehicle===vehicle)&&(!sense||direction(o)===sense));
   return {year,month,vehicleLabel:repo.data.vehicles.find(v=>v.id===vehicle)?.model||'Todos os veículos',
     directionLabel:directionOptions.find(([key])=>key===sense)?.[1]||'Ida e volta',
     buckets:CarCesarFinance.calculate(trips,repo,year,month)};
 }
 function trends(){
   const report=savedTrend?.report||trendReport();
   const {year,month,vehicle,direction:sense}=trendFilters;
   const monthOptions=[['0','Todos os meses'],...CarCesarFinance.months.map((label,i)=>[String(i+1),label])];
   const vehicleOptions=[['','Todos os veículos'],...repo.data.vehicles.filter(v=>v.owner===who()).map(v=>[v.id,v.model])];
   const caption=report.month?CarCesarFinance.months[report.month-1]+' de '+report.year:'Todos os meses de '+report.year;
   return link('financeiro','← Voltar ao financeiro')+
     panel('Período e recorte',form('trend-filter','<div class="cc-grid">'+
       input('year','Ano',year,'number','min="1900" max="2200" step="1" required')+
       select('month','Mês',monthOptions,month)+select('vehicle','Veículo',vehicleOptions,vehicle)+
       select('direction','Sentido',[['','Ida e volta'],...directionOptions],sense)+'</div>','Aplicar filtros'))+
     '<div class="cc-actions cc-trend-actions">'+button('trend-save',demo?'Salvar relatório de exemplo':'Salvar relatório no banco','', 'primary')+
     button('trend-load','Abrir último relatório salvo')+(savedTrend?button('trend-live','Voltar aos dados atuais'):'')+'</div>'+
     (savedTrend?'<p class="cc-callout">Relatório salvo em '+esc(new Date(savedTrend.savedAt).toLocaleString('pt-BR'))+'.</p>':'')+
     '<h2>'+esc(caption)+'</h2><p class="cc-muted">'+esc(report.vehicleLabel)+' · '+esc(report.directionLabel)+
     '. Os recebimentos são atribuídos à data da viagem. Valores sem dados suficientes aparecem na tabela de cada gráfico.</p>'+
     '<div class="cc-trend-grid">'+CarCesarFinance.metrics.map(metric=>CarCesarFinance.chart(metric,report.buckets)).join('')+'</div>';
 }
 async function trendStorage(method,report){
   if(demo){
     if(method==='GET')return repo.data.demoReport||null;
     const savedAt=new Date().toISOString();
     repo.transaction(()=>{repo.data.demoReport={savedAt,report};});
     return {savedAt};
   }
   assert(location.protocol==='http:'&&['127.0.0.1','localhost'].includes(location.hostname),
     'Para salvar ou abrir relatórios, inicie o servidor local do CarCesar.');
   const response=await fetch('/api/finance/snapshots',method==='POST'?
     {method,headers:{'Content-Type':'application/json'},body:JSON.stringify(report)}:undefined);
   assert(response.ok&&response.headers.get('content-type')?.includes('application/json'),
     'O banco de relatórios está disponível no servidor local do CarCesar.');
   return response.json();
 }
 function receiptsHub(){
   return `<section class="cc-receipt-section" aria-labelledby="conferencia-titulo">
     <h2 id="conferencia-titulo">Conferir pagamentos</h2>${payments()}
   </section><section class="cc-receipt-section" aria-labelledby="historico-recebimentos-titulo">
     <h2 id="historico-recebimentos-titulo">Histórico de recebimentos</h2>${receipts()}
   </section>`;
 }
 function receipts(){const rows=repo.data.requests.filter(r=>(r.original||repo.charge(r))>0&&mine().some(o=>o.id===r.offer));return rows.length?rows.map(r=>{const o=repo.data.offers.find(o=>o.id===r.offer),paid=repo.paid(r.id),remaining=repo.charge(r)-paid;return panel(esc(r.name||'Passageiro'),`<div class="cc-toolbar">${directionBadge(o)}<span>${date(o.completed)} · ${esc(o.origin)} → ${esc(destination(o))}</span>${badge(remaining?'Pendente':'Recebido')}</div><div class="cc-metrics">${metric('Cobrado',money(repo.charge(r)))}${metric('Recebido',money(paid))}${metric('Pendente',money(remaining))}</div>${remaining?button('receipt-form','Registrar pagamento',r.id,'primary'):''}${r.servidor?resumoFinanceiro(r):''}${r.servidor&&remaining>0?button('waive','Dispensar saldo',r.id):''}${repo.data.receipts.filter(p=>p.request===r.id).map(p=>`<div class="cc-row"><span>${date(p.date)} · ${money(p.amount)}</span><div class="cc-actions">${p.servidor?button('adjust','Ajuste ou devolução',p.id):p.paymentReport?'Confirmado na conferência':`${button('receipt-edit','Editar',p.id)}${button('receipt-delete','Excluir',p.id)}`}</div></div>`).join('')}<small class="cc-muted">Código da cobrança: ${r.id}</small>`);}).join(''):emptyState('Recebimentos organizados, contas em dia','Após concluir uma viagem, as cobranças dos passageiros presentes aparecem aqui.',link('ofertas','Ver minhas ofertas'));}
 function vehiclePage(){return `<div class="cc-card-grid">${vehicles().length?vehicles().map(v=>panel(`${esc(v.model)} <span class="cc-plate">${esc(v.plate)}</span>`,`<div class="cc-vehicle-art" aria-hidden="true">${typeof driverCar==='string'?driverCar:'↗'}</div><dl class="cc-facts"><div><dt>Cor</dt><dd>${esc(v.color)}</dd></div><div><dt>Passageiros</dt><dd>${v.capacity}</dd></div><div><dt>Consumo</dt><dd>${v.consumption} km/L</dd></div><div><dt>Combustível</dt><dd>${esc(v.fuel)}</dd></div></dl><div class="cc-actions">${button('vehicle-edit','Editar veículo',v.id)}${button('vehicle-delete','Remover',v.id,'cc-button danger')}</div>`)).join(''):emptyState('Seu veículo é o começo da próxima carona','Adicione modelo, placa e capacidade para compartilhar o caminho.',button('vehicle-new','Cadastrar veículo','','primary'))}</div><p class="cc-muted">A capacidade considera apenas passageiros. Veículos com caronas ativas não podem ser removidos.</p>`;}
 function fuelPage(){const rows=repo.data.fuel.filter(f=>f.owner===who()).sort((a,b)=>b.date.localeCompare(a.date));return `${rows.length?panel('Abastecimentos registrados',`<div class="cc-table-wrap"><table><thead><tr><th>Data</th><th>Veículo</th><th>Litros</th><th>Total</th><th>Preço / L</th><th>Ações</th></tr></thead><tbody>${rows.map(f=>`<tr><td>${date(f.date)}</td><td>${esc(repo.data.vehicles.find(v=>v.id===f.vehicle)?.model||'Veículo arquivado')}</td><td>${f.liters.toFixed(2)}</td><td>${money(f.total)}</td><td>${money(f.precoPorLitro!=null?f.precoPorLitro*100:f.total/f.liters)}</td><td>${button('fuel-edit','Editar',f.id)} ${button('fuel-delete','Excluir',f.id)}</td></tr>`).join('')}</tbody></table></div>`):emptyState('Cada abastecimento, uma referência','Registre o combustível para acompanhar compras e estimar custos.',button('fuel-new','Registrar abastecimento','','primary'))}<div class="cc-callout">Compras de combustível ficam separadas dos custos das caronas. Alterações não reescrevem viagens anteriores.</div>`;}
 function history(){const rows=(area==='driver'?mine():repo.data.offers.filter(o=>repo.data.requests.some(r=>r.offer===o.id&&r.user===who()))).filter(o=>matchesDirection(o)&&dayKey(o.completed||o.date).slice(0,7)===month&&(!day||dayKey(o.completed||o.date)===day));const [y,m]=month.split('-').map(Number),offset=new Date(y,m-1,1).getDay(),days=new Date(y,m,0).getDate();return directionFilter()+split(panel('Seu calendário',`${form('month',input('month','Mês',month,'month','required'),'Consultar')}<div class="cc-calendar"><div class="cc-week">${['D','S','T','Q','Q','S','S'].map(d=>`<span>${d}</span>`).join('')}</div><div class="cc-days">${'<span></span>'.repeat(offset)}${Array.from({length:days},(_,i)=>{const d=month+'-'+String(i+1).padStart(2,'0');return `<button data-cc="history-day" data-id="${d}" class="${day===d?'active':''}" aria-label="Ver viagens de ${date(d)}">${i+1}</button>`;}).join('')}</div></div>${button('history-day','Ver o mês inteiro','')}`),panel(day?`Viagens de ${date(day)}`:'Viagens do mês',rows.length?listOffers(rows):emptyState('Nenhuma carona neste período','Suas viagens aparecem aqui, organizadas por data.')));}
 const screens={roteiro:['Roteiro da demonstração','Abra cada funcionalidade com dados prontos para apresentar.',demoGuide],mensagens:['Mensagens','Converse com os participantes das suas caronas confirmadas.',messagesPage],notificacoes:['Notificações','As novidades do seu caminho.',notices],buscar:['Buscar caronas','O mesmo destino. Uma boa companhia.',searchPage],carona:['Detalhes da carona','Confira o caminho antes de reservar seu lugar.',detail],'minhas-caronas':['Minhas caronas','Suas idas e voltas, do pedido à chegada.',participations],ofertas:['Minhas ofertas','Abra espaço para novas conexões.',offers],criar:['Criar carona','Seu caminho pode ser o de mais alguém.',offerForm],editar:['Editar carona','Ajuste sua próxima viagem.',offerForm],gerenciar:['Gestão de caronas','Acompanhe os pedidos, o trajeto e a viagem em um só lugar.',management],viagens:['Viagens','Acompanhe as caronas prontas para sair e em andamento.',tripsPage],viagem:['Sua viagem','Acompanhe os embarques, a chegada e os pagamentos.',liveTripPage],'tendencias-financeiras':['Tendências financeiras','Compare seus resultados ao longo do ano ou detalhe um mês.',trends],financeiro:['Seu financeiro','Clareza sobre o que entra e o que você gasta.',dashboard],pagamentos:['Meus pagamentos','Acompanhe cobranças e pagamentos das suas caronas.',payments],recebimentos:['Recebimentos','Confira pagamentos e acompanhe os valores recebidos em um só lugar.',receiptsHub],veiculos:['Meus veículos','Os carros que conectam seus caminhos.',vehiclePage],abastecimentos:['Abastecimentos','Seu combustível, organizado.',fuelPage],historico:['Histórico e calendário','Os caminhos que você compartilhou.',history]};
 const menus={driver:[['viagens','↗','Viagens'],['ofertas','↗','Minhas ofertas'],['criar','+','Criar carona'],['veiculos','▱','Veículos'],['abastecimentos','◉','Abastecimentos'],['financeiro','▥','Financeiro'],['recebimentos','↙','Recebimentos'],['mensagens','✉','Mensagens']],passenger:[['viagens','↗','Viagens'],['buscar','⌕','Buscar caronas'],['minhas-caronas','↗','Minhas caronas'],['pagamentos','↗','Meus pagamentos'],['mensagens','✉','Mensagens']]};
 function render(){if(window.carcesarConta.bloqueado){abrirRestrito();return;}activeMaps.forEach(m=>m.remove());activeMaps=[];const screen=screens[view];if(!screen)return;const unread=(repo.data.messages||[]).filter(m=>m.to===who()&&!m.readAt).length;const locked=Boolean(activeTripPath());document.body.classList.toggle('cc-in-trip',locked);document.querySelector('#workspace-page').className='cc-area-theme';document.querySelector('#workspace-page').innerHTML=`<aside class="cc-sidebar"><span class="profile-kicker">ÁREA DO ${area==='driver'?'MOTORISTA':'PASSAGEIRO'}</span><nav aria-label="Menu da área">${menus[area].map(([path,icon,label])=>`<a href="#${path}" ${path===({carona:'buscar',editar:'ofertas',gerenciar:'ofertas',viagem:'ofertas'}[view]||view)?'aria-current="page"':''}><span aria-hidden="true">${icon}</span>${label}${path==='mensagens'&&unread?`<span class="cc-chat-counter" aria-label="${unread} não lidas">${unread}</span>`:''}</a>`).join('')}</nav><div class="cc-sidebar-bottom"><button type="button" class="cc-tour-launch" data-tour-area="${area}">ⓘ Guia desta tela</button><a href="#${area==='driver'?'boas-vindas-motorista':'boas-vindas-passageiro'}">ⓘ Rever o guia</a><a href="#escolher-area">⇄ Trocar de área</a><p>O caminho fica melhor<br>quando é compartilhado.</p></div></aside><section class="cc-content"><div class="cc-page-heading"><div><span class="profile-kicker">CARCESAR / ${area==='driver'?'DAR CARONA':'PEGAR CARONA'}</span><h1 tabindex="-1">${screen[0]}</h1><p>${screen[1]}</p></div>${view==='ofertas'?link('criar','Criar carona',true):view==='veiculos'?button('vehicle-new','Adicionar veículo','','primary'):view==='abastecimentos'?button('fuel-new','Novo abastecimento','','primary'):''}</div><div class="cc-toast" role="status" ${toast?'':'hidden'}>${esc(toast)}</div>${demo?`<div class="cc-demo-banner"><div><strong>Modo demonstração</strong><small>Dados de exemplo e trajetos ilustrativos.</small></div>
   <div class="cc-actions">${view==='roteiro'?'':link('roteiro','Ver roteiro')}
   <a class="cc-button" href="?demo=${demo.role==='motorista'?'passageiro#buscar':'motorista#ofertas'}">Testar como ${demo.role==='motorista'?'passageiro':'motorista'}</a>
   ${demo.role==='motorista'?'<a class="cc-button" href="previa-administracao.html?demo=1">Administração</a>':''}
   <button class="cc-button" type="button" data-cc="demo-reset">Recomeçar exemplo</button></div></div>`:''}
   ${screen[2]()}</section>`;document.title=screen[0]+' — CarCesar';initMaps();document.querySelectorAll('[data-oferta-mapa]').forEach(montarMapaOferta);document.querySelectorAll('[data-revisao-mapa]').forEach(el=>Enderecos.mapa(el,()=>({Saída:draft.originPoint,Destino:draft.destinationPoint}),null,draft.route?.geometry));if(view==='mensagens')scrollChat();window.CCTour?.screen({area,view:locked?'viagem':view});}
 function open(path){const required=activeTripPath();if(required&&path!==required){path=required;window.history.replaceState(null,'','#'+required);}const [route,id]=path.split('?')[0].split('/');const name=route==='conferir-pagamentos'?'recebimentos':route;if(!screens[name]||name==='roteiro'&&!demo)return false;const previous=view,oldId=selected;view=name;selected=id||'';if(view==='notificacoes'&&previous!==view)noticeFilter='Não lidas';if(view==='roteiro')area=demo.role==='motorista'?'driver':'passenger';if(['buscar','carona','minhas-caronas','pagamentos'].includes(view))area='passenger';else if(['ofertas','criar','editar','gerenciar','viagem','financeiro','tendencias-financeiras','recebimentos','veiculos','abastecimentos'].includes(view))area='driver';if(view==='mensagens'&&selected){const chat=repo.conversationFor(who(),selected);if(chat){area=chat.driver?'driver':'passenger';try{if(!chat.request.servidor)repo.readConversation(who(),selected);}catch{}}}const sample=new URLSearchParams(path.split('?')[1]).get('exemplo');
   const example=demo&&view==='criar'&&sample;
   if(demo&&view==='buscar'&&sample==='volta')search=demoSearch('from-campus');
   if(['criar','editar'].includes(view)&&(previous!==view||oldId!==selected||example)){
     step=0;const old=getOffer();
     draft=old?{...old,usarPublicado:true,price:old.price/100}:example?demo.offerExample(vehicles()[0]?.id):{};
   }toast='';openAreas(false,false);document.querySelector('#area-page').hidden=true;document.querySelector('#workspace-page').hidden=false;render();ordenarAoAbrir();window.scrollTo(0,0);return true;}
 async function encerrarUso(id,encerrar){
   encerrar();
   if(!window.carcesarConta.bloqueado){
     try {await Garagem.liberar(id);}
     catch {return 'Viagem encerrada. Reabra esta área com conexão para liberar o veículo na garagem.';}
   }
 }
 function message(t){toast=t;render();}
 function modal(title,body){const d=document.querySelector('#cc-dialog');d.innerHTML=`<div class="cc-modal-heading"><h2>${title}</h2><button type="button" data-cc="modal-close" aria-label="Fechar janela">×</button></div>${body}`;if(!d.open)d.showModal();}
 function confirmAction(title,text,run){modal(title,`<p>${text}</p><div class="cc-actions">${button('modal-close','Voltar')}<button id="cc-confirm" class="primary">Confirmar</button></div><p class="cc-form-error" role="alert"></p>`);document.querySelector('#cc-confirm').onclick=async()=>{const confirm=document.querySelector('#cc-confirm');confirm.disabled=true;try{if(!await conferirSessao())return;const resultado=await run();document.querySelector('#cc-dialog').close();message(typeof resultado==='string'?resultado:'Alteração realizada.');}catch(e){document.querySelector('#cc-dialog .cc-form-error').textContent=e.message;}finally{confirm.disabled=false;}};}
 function vehicleModal(id){const v=repo.data.vehicles.find(v=>v.id===id&&v.owner===who())||{};modal(id?'Editar veículo':'Adicionar veículo',form('vehicle',`<div class="cc-grid">${input('model','Modelo',v.model||'','text','required maxlength="80" placeholder="Ex.: Fiat Argo"')}${input('color','Cor',v.color||'','text','required maxlength="40"')}${input('plate','Placa',v.plate||'','text','required maxlength="8" placeholder="ABC1D23"')}${input('capacity','Capacidade de passageiros',v.capacity||4,'number','required min="1" max="20" step="1"')}${select('fuel','Combustível',[['Gasolina','Gasolina'],['Etanol','Etanol'],['Flex','Flex'],['Diesel','Diesel']],v.fuel||'Gasolina')}${input('consumption','Consumo médio (km/L)',v.consumption||'','number','required min="0.1" step="0.1"')}</div><p class="cc-muted">Não inclua o motorista na capacidade.</p>`,'Salvar veículo',id));}
 function opcoesDeCompra(id){
   const opcoes=vehicleOptions();
   const anterior=repo.data.vehicles.find(v=>v.id===id&&v.removed);
   if(anterior)opcoes.push([id,anterior.model+' · arquivado']);
   return opcoes;
 }
 function referenciaDoVeiculo(id){
   const ultimo=repo.data.fuel.filter(f=>f.vehicle===id).sort((a,b)=>b.date.localeCompare(a.date))[0];
   return ultimo?.precoPorLitro||'';
 }
 function fuelModal(id){if(!id&&!vehicles().length){message('Cadastre um veículo antes de registrar um abastecimento.');return;}const f=repo.data.fuel.find(f=>f.id===id&&f.owner===who())||{};modal(id?'Editar abastecimento':'Registrar abastecimento',form('fuel',`${select('vehicle','Veículo',opcoesDeCompra(f.vehicle),f.vehicle)}<div class="cc-grid">${input('date','Data',f.date||today(),'date',`required max="${today()}"`)}${input('liters','Litros',f.liters||'','number','required min="0.01" step="0.01"')}${input('total','Valor total (R$)',f.total?f.total/100:'','number','required min="0.01" step="0.01"')}</div>`,'Salvar abastecimento',id));}
 function receiptModal(request,id){const p=repo.data.receipts.find(p=>p.id===id),r=repo.data.requests.find(r=>r.id===(p?.request||request));if(!r)return;modal(id?'Editar recebimento':'Registrar recebimento',form('receipt',`<input type="hidden" name="request" value="${r.id}"><p>Saldo disponível: ${money(repo.charge(r)-repo.paid(r.id)+(p?.amount||0))}</p>${input('amount','Valor recebido (R$)',p?p.amount/100:'','number','required min="0.01" step="0.01"')}${input('date','Data do pagamento',p?.date||today(),'date',`required max="${today()}"`)}<p class="cc-muted">Registre pagamentos já recebidos fora do CarCesar.</p>`,'Salvar recebimento',id));}
 async function calculate(points){assert(points.length>=2&&points.every(Boolean),'Adicione a localização da origem, destino e paradas para calcular.');if(demo)return demo.simulatedRoute(points);const response=await fetch(`https://router.project-osrm.org/route/v1/driving/${points.map(p=>`${p.lon},${p.lat}`).join(';')}?overview=full&geometries=geojson`,{signal:AbortSignal.timeout(12000)});assert(response.ok,'Não foi possível consultar o serviço de rotas.');const data=await response.json();assert(data.code==='Ok'&&data.routes?.length,'Não encontramos percurso para esses pontos.');return {km:data.routes[0].distance/1000,minutes:data.routes[0].duration/60,points,geometry:data.routes[0].geometry,calculated:new Date().toISOString()};}
 async function ordenarAoAbrir(){
   const o=getOffer();
   if(view!=='gerenciar'||!o?.servidor||o.status!=='Aberta'||!repo.data.requests.some(p=>p.offer===o.id&&p.status==='Pendente'))return;
   const disponivel=()=>getOffer()===o&&view==='gerenciar'&&!document.querySelector('#cc-dialog[open]');
   try {await recommend(o);if(disponivel())render();}
   catch { return; }
 }
 async function recommend(o){
   assert(o?.owner===who()&&o.status==='Aberta','Esta oferta não recebe mais solicitações.');
   const active=()=>{
     const selected=new Set(repo.routeSelection(o).map(r=>r.id));
     return repo.data.requests.filter(r=>r.offer===o.id&&r.status==='Pendente'&&!selected.has(r.id));
   };
   const members=repo.planningMembers(o),memberIds=members.map(r=>r.id);
   const planningKey=repo.planningKey(o);
   const pending=active().map(r=>({...r}));
   const {ordenarPedidos,criteriosDePlanejamento,melhorInsercao}=CarCesarDomain;
   const referencia=direction(o)==='from-campus'?o.destinationPoint:o.originPoint;
   const points=[o.originPoint,...members.map(r=>r.point),o.destinationPoint];
   let base=repo.planningRoute(o),falha=false;
   if(!base&&points.every(Boolean)){
     try {base=await calculate(points);}catch{falha=true;}
   }
   for(const r of pending){
     delete r.detour;delete r.insertion;delete r.baseIds;
     if(!base||!r.point||!points.every(Boolean))continue;
     try{
       const melhor=await melhorInsercao(points,r.point,base.km,calculate);
       r.detour=melhor.adicional;
       r.insertion=melhor.posicao;
       r.baseIds=memberIds;
     }catch{falha=true;}
   }
   ordenarPedidos(pending,members.length?criteriosDePlanejamento.desvio:criteriosDePlanejamento.proximidade,{referencia,distancia:distance});
   const ids=new Set(pending.map(r=>r.id));
   const conferirPlanejamento=()=>{
     const current=active();
     assert(o.status==='Aberta'&&repo.data.offers.includes(o)&&planningKey===repo.planningKey(o)&&
       current.length===ids.size&&current.every(r=>ids.has(r.id)),'Os pedidos mudaram. Ordene a lista novamente.');
     return new Map(current.map(r=>[r.id,r]));
   };
   conferirPlanejamento();
   if(o.servidor&&base&&base!==repo.planningRoute(o))o.revisao=await Caronas.percurso(o,base);
   const liveById=conferirPlanejamento();
   repo.transaction(()=>{
     if(base){
       if(repo.routeSelection(o).length)o.selectionRoute={key:planningKey,route:base};
       else o.route=base;
     }
     const ordered=pending.map(r=>{
       const live=liveById.get(r.id);
       live.detour=r.detour;
       live.insertion=r.insertion;
       live.baseIds=r.baseIds;
       return live;
     });
     repo.data.requests=[...repo.data.requests.filter(r=>!ids.has(r.id)),...ordered];
   });
   if(members.length&&(!base||falha||pending.some(r=>r.detour==null)))return 'Desvio indisponível para os pedidos sem percurso. A seleção manual continua disponível.';
   return members.length?'Pedidos ordenados pelo menor desvio calculado.':
     'Pedidos ordenados pela proximidade. Sem localização, ficam ao final.';
 }
 function exportCsv(){const rows=[['cobranca','passageiro','sentido','origem','destino','data_viagem','cobrado','recebido','pendente']];repo.data.requests.filter(r=>repo.charge(r)&&mine().some(o=>o.id===r.offer&&(!filters.from||dayKey(o.completed)>=filters.from)&&(!filters.to||dayKey(o.completed)<=filters.to)&&(!filters.vehicle||o.vehicle===filters.vehicle)&&(!filters.direction||direction(o)===filters.direction))).forEach(r=>{const o=repo.data.offers.find(o=>o.id===r.offer);rows.push([r.id,r.name||'',directionName(o),o.origin,destination(o),dayKey(o.completed),(repo.charge(r)/100).toFixed(2),(repo.paid(r.id)/100).toFixed(2),((repo.charge(r)-repo.paid(r.id))/100).toFixed(2)]);});const csv='\uFEFF'+rows.map(row=>row.map(v=>'"'+String(v).replace(/^[=+@-]/,"'").replace(/"/g,'""')+'"').join(';')).join('\r\n');const url=URL.createObjectURL(new Blob([csv],{type:'text/csv;charset=utf-8'})),a=document.createElement('a');a.href=url;a.download='carcesar-recebimentos.csv';a.click();setTimeout(()=>URL.revokeObjectURL(url),1000);}
 function previewCsv(text){loteCsv=crypto.randomUUID();csvRows=parseCsv(text);modal('Revisar importação',`<p>${csvRows.length} recebimentos válidos. Confira antes de confirmar.</p><div class="cc-table-wrap"><table><thead><tr><th>Cobrança</th><th>Data</th><th>Valor</th></tr></thead><tbody>${csvRows.map(r=>`<tr><td>${esc(r.request)}</td><td>${date(r.date)}</td><td>${money(Math.round(r.amount*100))}</td></tr>`).join('')}</tbody></table></div><div class="cc-actions">${button('modal-close','Cancelar')}${button('csv-confirm','Confirmar importação','','primary')}</div><p class="cc-form-error" role="alert"></p>`);}
 function csvModal(){csvRows=[];modal('Importar recebimentos',form('csv-preview',`<p>Colunas: <strong>cobranca;valor;data</strong>. Use data AAAA-MM-DD e valor em reais. O código da cobrança está em Recebimentos.</p><div class="field"><label for="cc-csv">Arquivo CSV</label><input id="cc-csv" name="csv" type="file" accept=".csv,text/csv" required></div>`,'Validar e revisar')+(demo?`<div class="cc-actions">${button('demo-csv','Usar CSV de exemplo')}</div>`:''));}
 function parseCsv(text){const lines=text.replace(/^\uFEFF/,'').trim().split(/\r?\n/);assert(lines.shift()?.toLowerCase()==='cobranca;valor;data','Cabeçalho esperado: cobranca;valor;data');assert(lines.length>0&&lines.length<=1000,'Importe entre 1 e 1.000 linhas.');const temp=new Repository(JSON.parse(JSON.stringify(repo.data))),seen=new Set();return lines.map((line,i)=>{const cols=line.split(';');assert(cols.length===3,`Linha ${i+2}: use três colunas.`);let [request,amount,date]=cols.map(c=>c.trim());amount=amount.replace(',','.');const key=[request,Number(amount),date].join('|');assert(!seen.has(key),`Linha ${i+2}: pagamento repetido.`);assert(!repo.data.receipts.some(p=>p.request===request&&p.amount===Math.round(+amount*100)&&p.date===date),`Linha ${i+2}: pagamento já registrado.`);seen.add(key);try{assert(/^\d+(?:\.\d{1,2})?$/.test(amount),'Informe um valor com até dois decimais.');temp.receipt(who(),request,amount,date);const r=temp.data.requests.find(r=>r.id===request);if(r.servidor)r.paid+=Math.round(Number(amount)*100);}catch(e){throw Error(`Linha ${i+2}: ${e.message}`);}return {request,amount,date};});}
 function invalidateRoute(id=selected){repo.transaction(()=>{const o=repo.data.offers.find(o=>o.id===id);if(o&&['Aberta','Fechada'].includes(o.status))o.route=null;});}
 async function refreshRoute(id){const o=repo.data.offers.find(o=>o.id===id);if(!o||!['Aberta','Fechada'].includes(o.status))return false;const ids=repo.confirmed(id).map(r=>r.id);try{const route=await calculate([o.originPoint,...repo.confirmed(id).map(r=>r.point),o.destinationPoint]);if(JSON.stringify(ids)!==JSON.stringify(repo.confirmed(id).map(r=>r.id))||!['Aberta','Fechada'].includes(o.status))return false;if(o.servidor)o.revisao=await Caronas.percurso(o,route);repo.transaction(()=>o.route=route);return true;}catch{return false;}}
 async function action(a,id){await conferirOperacao(a,id);switch(a){
 case 'demo-reset':if(demo)confirmAction('Recomeçar demonstração?','As mudanças feitas nesta demonstração serão descartadas.',()=>{repo.transaction(()=>{repo.data=demo.seed();});search=demoSearch();location.hash='roteiro';});break;
 case 'demo-passenger-trip': {
   assert(demo?.role==='passageiro','Exemplo disponível no perfil do passageiro.');
   let id;
   repo.transaction(()=>{
     const owner='demo-driver',vehicle=repo.data.vehicles.find(v=>v.owner===owner&&!v.removed);
     assert(vehicle,'Recomece a demonstração para carregar o veículo.');
     const future=new Date();future.setDate(future.getDate()+1);
     const offer=repo.offer(owner,{vehicle:vehicle.id,origin:'Boa Viagem',campus:'Brum',
       date:new Intl.DateTimeFormat('sv-SE',{timeZone:'America/Fortaleza'}).format(future),
       time:'08:30',seats:3,price:12,approval:'Manual',driverName:'Marina Lima',paymentMode:'pix',
       pixRecipient:{key:'123e4567-e12b-12d1-a456-426655440000',name:'Motorista Exemplo',city:'Recife'}});
     const request=repo.request(who(),offer.id,'Pina',null,profileData.name||'Ana Silva','');
     repo.decide(owner,request.id,true);repo.transition(owner,offer.id,'Fechada');
     repo.beginTrip(owner,offer.id,{fuelPrice:6.2});
     repo.recordBoarding(owner,offer.id,request.id,true);
     offer.demoPassengerJourney=true;
     id=offer.id;
   });
   location.hash='viagem/'+id;break;
 }
 case 'demo-arrive': {
   assert(demo,'Exemplo indisponível.');
   const offer=getOffer();
   assert(offer?.id===id&&offer.demoPassengerJourney,'Viagem de exemplo indisponível.');
   repo.finishTrip(offer.owner,id,14);
   message('Chegada simulada. Escolha como pagar.');break;
 }
 case 'live-board-yes':
 case 'live-board-no': {
   let offer=getOffer();
   assert(offer,'Viagem indisponível.');
   confirmAction(a==='live-board-yes'?'Confirmar embarque?':'Registrar ausência?',
     a==='live-board-yes'?'O passageiro passará a acompanhar a viagem.':'Este passageiro não será cobrado pela viagem.',
     ()=>offer.servidor?Caronas.viagem(repo,offer,'embarques/'+id,{estado:a==='live-board-yes'?'Embarcou':'Não embarcou'},crypto.randomUUID()):repo.recordBoarding(who(),offer.id,id,a==='live-board-yes'));
   break;
 }
 case 'trip-interrupt':modal('Interromper viagem',form('trip-interrupt',input('motivo','Motivo','','text','required maxlength="600"')+'<p>Todos serão liberados e esta viagem ficará sem cobrança.</p>','Confirmar interrupção',id));break;
 case 'live-pay-later':if(pedidoRemoto(id))await Caronas.pagar(repo,id,'adiar');else repo.askPayLater(who(),id);message('Pedido enviado. Aguarde o motorista.');break;
 case 'live-later-yes':if(pedidoRemoto(id))await Caronas.pagar(repo,id,'autorizar');else repo.decidePayLater(who(),id,true);message('Pagamento posterior autorizado.');break;
 case 'live-later-no':if(pedidoRemoto(id))await Caronas.pagar(repo,id,'negar');else repo.decidePayLater(who(),id,false);message('O passageiro deverá pagar agora.');break;
 case 'filter-direction':directionFilters[view]=id;render();break;
 case 'search-direction':{if(id===direction(search))break;const f=document.querySelector('[data-form="search"]');const values=f?Object.fromEntries(new FormData(f)):{};search={direction:id,campus:values.campus||search.campus||'',date:values.date||search.date||today(),boarding:'',point:null,submitted:false};render();break;}
 case 'offer-direction':{if(id===direction(draft))break;const old=getOffer();assert(!old||!repo.data.requests.some(r=>r.offer===old.id&&['Pendente','Aceita'].includes(r.status)),'Com solicitações ativas, o sentido não pode ser alterado. Crie outra oferta.');const f=document.querySelector('[data-form="offer"]');const values=f?Object.fromEntries(new FormData(f)):{};draft={...draft,...values,direction:id,campus:'',enderecoId:null,usarPublicado:false,origin:'',destination:'',originPoint:null,destinationPoint:null,route:null};render();break;}


 case 'vehicle-new':vehicleModal();break;case 'vehicle-edit':vehicleModal(id);break;case 'vehicle-delete':confirmAction('Remover veículo?','O veículo sai das novas ofertas. Registros anteriores são preservados.',()=>Garagem.arquivar(repo,id));break;
 case 'fuel-new':fuelModal();break;case 'fuel-edit':fuelModal(id);break;case 'fuel-delete':confirmAction('Excluir abastecimento?','As referências utilizadas nas viagens serão preservadas.',()=>Garagem.excluirCompra(repo,id));break;
 case 'change-price': {
   const o=getOffer(),r=repo.data.requests.find(request=>request.id===id&&request.offer===o?.id);
   assert(o?.owner===who()&&o.status==='Aberta'&&r?.status==='Pendente','Só é possível alterar o preço de um pedido pendente.');
   const forecast=repo.tripEstimate(o,r);
   modal('Alterar preço do pedido',form('change-price',`<p>Pedido de <strong>${esc(r.name||'passageiro')}</strong>.
     O passageiro precisa concordar com o novo valor antes do aceite.</p><input type="hidden" name="versao" value="${r.priceVersion??0}">
     ${forecast.minimum!==null?`<p>Preço mínimo estimado para ter lucro: <strong>${money(forecast.minimum)}</strong>.</p>`:''}
     ${input('price','Novo preço (R$)',repo.priceFor(r,o)/100,'number','required min="0.01" step="0.01"')}`,
     'Salvar preço e avisar',id));
   break;
 }
 case 'fuel-reference': {
   const o=getOffer();
   assert(o?.owner===who()&&['Aberta','Fechada'].includes(o.status),'Esta viagem não pode mais ser alterada.');
   modal('Preço do combustível',form('fuel-reference',input('fuelPrice','Preço do litro (R$)',o.fuelPrice||'','number',
     'required min="0.01" step="0.01"'),'Atualizar estimativa',o.id));
   break;
 }
 case 'ride-review':rideReviewModal(id);break;
 case 'review-delete':confirmAction('Excluir avaliação?','A sua avaliação será removida.',()=>pedidoRemoto(id)?Caronas.avaliar(repo,id):repo.removeRideReview(who(),id));break;
 case 'payment-terms': {
   const offer=getOffer();
   assert(offer?.id===id&&offer.owner===who()&&['Aberta','Fechada'].includes(offer.status),'Oferta indisponível.');
   modal('Forma de pagamento',form('payment-terms',paymentFields(offer),'Salvar forma de pagamento',id));
   break;
 }
 case 'pix-payment':pixModal(id);break;
 case 'pix-reported':reportPaymentModal(id,true);break;
 case 'copy-pix': {
   const field=document.querySelector('#cc-pix-code'),feedback=document.querySelector('#cc-pix-feedback');
   if(!field||!feedback)break;
   try{
     await navigator.clipboard.writeText(field.value);
     feedback.textContent='Código copiado.';
   }catch{
     field.focus();field.select();
     feedback.textContent='Código selecionado. Copie para o app do seu banco.';
   }
   break;
 }
 case 'payment-report':reportPaymentModal(id);break;
 case 'payment-confirm':confirmAction('Confirmar recebimento?','Confirme apenas se o valor já foi recebido. O saldo será atualizado.',()=>repo.data.paymentReports.find(p=>p.id===id)?.servidor?Caronas.pagar(repo,repo.data.paymentReports.find(p=>p.id===id).request,'confirmar',{registro:id}):repo.reviewPayment(who(),id,true));break;
 case 'payment-reject':modal('Recusar pagamento',form('payment-reject',
   input('reason','Motivo da recusa','','text','required minlength="3" maxlength="240"'),
   'Enviar motivo',id));break;
 case 'waive':modal('Dispensar saldo restante',form('waive',input('motivo','Motivo','','text','required minlength="3" maxlength="600"')+'<p>O saldo será dispensado e registrado separadamente do dinheiro recebido.</p>','Confirmar dispensa',id));break;
 case 'adjust':modal('Registrar ajuste ou devolução',form('adjust',input('valor','Valor (R$)','','number','required min="0.01" step="0.01"')+input('motivo','Motivo','','text','required minlength="3" maxlength="600"')+'<p>O ajuste recompõe o saldo. Se a obrigação terminou, dispense o saldo correspondente.</p>','Registrar ajuste',id));break;
 case 'receipt-form':receiptModal(id);break;case 'receipt-edit':receiptModal(null,id);break;case 'receipt-delete':confirmAction('Excluir recebimento?','O valor volta a ficar pendente na cobrança.',()=>repo.remove(who(),'receipts',id));break;
 case 'modal-close':document.querySelector('#cc-dialog').close();break;case 'offer-filter':offerFilter=id;render();break;case 'notice-filter':noticeFilter=id;render();break;
 case 'notice-open': {
   const entry=repo.requestNotices(who()).find(entry=>entry.notice.id===id);
   assert(entry,'Notificação indisponível.');
   if(entry.notice.servidor){await Caronas.lerAvisos(repo,[id]);location.hash=entry.notice.route;break;}
   repo.readRequestNotices(who(),[id]);
   location.hash='gerenciar/'+entry.offer.id+'?tab=Solicita%C3%A7%C3%B5es';
   break;
 }
 case 'read':await Caronas.lerAvisos(repo,[id]);repo.readRequestNotices(who(),[id]);render();break;
 case 'read-all':await Caronas.lerAvisos(repo,filteredNotices().filter(e=>e.notice.servidor&&(!noticeRide||e.offer.id===noticeRide)).map(e=>e.notice.id));repo.readRequestNotices(who(),filteredNotices()
   .filter(entry=>!noticeRide||entry.offer.id===noticeRide).map(entry=>entry.notice.id));render();break;
 case 'history-day':day=id;render();break;case 'wizard-back':step=Math.max(0,step-1);render();break;
 case 'accept':
 case 'unselect-ride': {
   let offer=getOffer();
   assert(offer,'Oferta indisponível.');
   const include=a==='accept';
   if(offer.servidor){
     const membros=repo.planningMembers(offer).map(p=>p.id),r=pedidoRemoto(id);
     const indice=JSON.stringify(membros)===JSON.stringify(r.baseIds)?r.insertion:membros.length;
     await Caronas.planejar(repo,offer,'selecao/'+id,{revisao:offer.revisao,posicao:include?(indice??membros.length):null});
     offer=getOffer();
   }else repo.selectForRoute(who(),offer.id,id,include);
   message(include?'Passageiro adicionado à simulação.':'Passageiro removido da simulação.');
   const key=repo.planningKey(offer);
   try{
     await recommend(offer);
     if(getOffer()===offer&&repo.planningKey(offer)===key)render();
   }catch{
     if(getOffer()===offer&&repo.planningKey(offer)===key)
       message('Seleção atualizada. Confira os endereços para calcular a rota simulada.');
   }
   break;
 }
 case 'confirm-selection': {
   const offer=getOffer();
   assert(offer?.id===id,'Oferta indisponível.');
   const selected=repo.routeSelection(offer).map(r=>r.id);
   if(offer.servidor){
     await Caronas.planejar(repo,offer,'confirmacao',{revisao:offer.revisao,pedidos:selected},'POST');
     message('Aceite definitivo registrado.');break;
   }
   const count=repo.confirmRouteSelection(who(),id,selected);
   message(count===1?'Passageiro aceito definitivamente.':`${count} passageiros aceitos definitivamente.`);
   if(!offer.route){
     await refreshRoute(id);
     if(getOffer()===offer)render();
   }
   break;
 }
 case 'cancel-member':confirmAction('Cancelar participação?','A vaga voltará a ficar disponível.',()=>Caronas.finalizar(repo,pedidoRemoto(id),'cancelar'));break;
 case 'agree-price':{
   const r=pedidoRemoto(id),o=repo.data.offers.find(x=>x.id===r.offer);
   await Caronas.planejar(repo,o,'pedidos/'+id+'/concordancia',{versao:r.priceVersion});
   message('Concordância registrada para este preço.');break;
 }
 case 'reject':confirmAction('Recusar solicitação?','O estudante poderá procurar outra carona.',()=>pedidoRemoto(id)?Caronas.finalizar(repo,pedidoRemoto(id),'recusar'):repo.decide(who(),id,false));break;
 case 'withdraw':confirmAction('Desistir da carona?','Se confirmada, sua vaga será liberada.',async()=>{if(pedidoRemoto(id))return Caronas.finalizar(repo,pedidoRemoto(id),'desistir');repo.withdraw(who(),id);await refreshRoute(repo.data.requests.find(r=>r.id===id).offer);});break;
 case 'close':confirmAction('Fechar solicitações?','Pedidos pendentes serão encerrados. Confirmados permanecem na viagem.',()=>getOffer()?.servidor?Caronas.situacao(repo,id,'Fechada'):repo.transition(who(),id,'Fechada'));break;
 case 'reopen':if(getOffer()?.servidor)await Caronas.situacao(repo,id,'Aberta');else repo.transition(who(),id,'Aberta');message('Novas solicitações abertas.');break;
 case 'cancel-offer':confirmAction('Cancelar carona?','Os participantes serão informados. A oferta não poderá ser iniciada.',()=>getOffer()?.servidor?Caronas.situacao(repo,id,'Cancelada'):encerrarUso(id,()=>repo.transition(who(),id,'Cancelada')));break;
 case 'draft-route':draft.route=await calculate([draft.originPoint,draft.destinationPoint]);message('Percurso calculado. Confira os valores antes de publicar.');break;
 case 'driver-route': {
   const o=getOffer();
   assert(o?.owner===who()&&['Aberta','Fechada'].includes(o.status),'A previsão não pode ser alterada nesta etapa.');
   if(repo.routeSelection(o).length)await recommend(o);
   else assert(await refreshRoute(o.id),'Confira os endereços e tente calcular a rota novamente.');
   if(getOffer()===o)message('Percurso previsto atualizado.');
   break;
 }
 case 'passenger-route':{const o=getOffer();assert(o,'Carona indisponível.');const f=document.querySelector('[data-form="request"]');const r=repo.data.requests.find(r=>r.offer===o.id&&r.user===who()&&['Pendente','Aceita'].includes(r.status));const userPoint=f?point(Object.fromEntries(new FormData(f)),'boarding'):r?.point;assert(userPoint,'Marque seu ponto no mapa para calcular o percurso.');const base=await calculate([o.originPoint,o.destinationPoint]),added=await calculate([o.originPoint,userPoint,o.destinationPoint]);document.querySelector('#cc-passenger-route').innerHTML=`<p>Percurso individual com ${stopLabel(o).toLowerCase()}: ${added.km.toFixed(1)} km · Acréscimo de ${Math.max(0,added.km-base.km).toFixed(1)} km. A rota final depende das paradas confirmadas.</p>${map(o.originPoint,added)}`;initMaps();break;}
 case 'recommend':message(await recommend(getOffer()));break;case 'trend-save': {
   const result=await trendStorage('POST',savedTrend?.report||trendReport());
   if(view==='tendencias-financeiras')message((demo?'Relatório de exemplo salvo em ':'Relatório salvo no banco em ')+new Date(result.savedAt).toLocaleString('pt-BR')+'.');
   break;
 }
 case 'trend-load': {
   const result=await trendStorage('GET');
   assert(result,'Nenhum relatório foi salvo ainda.');
   if(view==='tendencias-financeiras'){savedTrend=result;message('Último relatório salvo aberto.');}
   break;
 }
 case 'trend-live': savedTrend=null;message('Exibindo dados atuais.');break;
 case 'export':exportCsv();break;case 'csv-open':csvModal();break;
 case 'demo-csv': {
   assert(demo,'Exemplo disponível na demonstração.');
   const request=repo.data.requests.find(r=>r.id===repo.data.demoExamples.csvRequest);
   assert(request&&repo.charge(request)>repo.paid(request.id),
     'A cobrança do CSV de exemplo já foi quitada. Recomece a demonstração para repetir.');
   const remaining=(repo.charge(request)-repo.paid(request.id))/100;
   previewCsv('cobranca;valor;data\n'+request.id+';'+remaining.toFixed(2)+';'+today());
   break;
 }
 case 'csv-confirm':{await Caronas.importar(repo,csvRows,loteCsv);csvRows=[];document.querySelector('#cc-dialog').close();message('Recebimentos importados. Saldos atualizados.');break;}
 }}
 async function submitForm(f){const data=Object.fromEntries(new FormData(f)),id=f.dataset.id;await conferirOperacao(f.dataset.form,id,data.request);switch(f.dataset.form){
 case 'trip-interrupt':await Caronas.viagem(repo,getOffer(),'encerrar',{motivo:data.motivo});document.querySelector('#cc-dialog').close();message('Viagem interrompida.');break;
 case 'live-start':confirmAction('Iniciar acompanhamento?','Registre cada embarque para avançar. O acesso ficará concentrado nesta viagem.',
   async()=>{
     const o=getOffer();
     if(!o?.servidor)return repo.beginTrip(who(),id,data);
     if(data.fuelPrice)await Caronas.planejar(repo,o,'combustivel',{revisao:o.revisao,valor:data.fuelPrice});
     return Caronas.viagem(repo,getOffer(),'iniciar');
   });break;
 case 'live-finish':confirmAction('Finalizar viagem?','O pagamento será aberto para todos os passageiros que embarcaram.',
   ()=>getOffer()?.servidor?Caronas.viagem(repo,getOffer(),'encerrar',{distancia:data.actualKm}):encerrarUso(id,()=>repo.finishTrip(who(),id,data.actualKm)));break;
 case 'search':{
   await Enderecos.carregar();
   const endereco=Enderecos.salvos.find(a=>a.id===data.enderecoId);
   if(!endereco){search.submitted=false;message('Selecione um endereço cadastrado no seu perfil.');break;}
   await Caronas.carregar(repo);
   search={direction:direction(search),date:data.date,enderecoId:endereco.id,boarding:endereco.rotulo,point:endereco.dados.ponto,submitted:true};
   render();break;
 }
 case 'request':assert(profileData.name&&profileData.phone,'Complete nome e telefone no perfil antes de solicitar.');if(getOffer()?.servidor){await Caronas.solicitar(id,data.boarding,point(data,'boarding'),f.dataset.operacao??=crypto.randomUUID());}else{repo.request(who(),id,data.boarding,point(data,'boarding'),profileData.name,profileData.phone);invalidateRoute(id);}location.hash='minhas-caronas';break;
 case 'vehicle':await Garagem.salvarVeiculo(repo,data,id,f.dataset.operacao??=crypto.randomUUID());document.querySelector('#cc-dialog').close();if(location.hash.includes('return=criar'))location.hash='criar';else message('Veículo salvo.');break;
 case 'fuel':await Garagem.salvarCompra(repo,data,id,f.dataset.operacao??=crypto.randomUUID());document.querySelector('#cc-dialog').close();message('Abastecimento salvo.');break;
 case 'change-price':if(pedidoRemoto(id)){await Caronas.planejar(repo,getOffer(),'pedidos/'+id+'/preco',{versao:Number(data.versao),centavos:Math.round(Number(data.price)*100)});}else repo.changePendingPrice(who(),id,data.price);document.querySelector('#cc-dialog').close();message('Preço atualizado. Aguardando concordância em Minhas caronas.');break;
 case 'fuel-reference':if(getOffer().servidor){const o=getOffer();await Caronas.planejar(repo,o,'combustivel',{revisao:o.revisao,valor:data.fuelPrice});}else repo.setFuelReference(who(),id,data.fuelPrice);document.querySelector('#cc-dialog').close();message('Estimativa de combustível atualizada.');break;
 case 'chat-message':
   if(pedidoRemoto(id)){await Caronas.mensagem(repo,id,data.body,f.dataset.operacao??=crypto.randomUUID());}else repo.sendMessage(who(),id,data.body);render();document.querySelector('#cc-message-body')?.focus();break;
 case 'ride-review':if(pedidoRemoto(id))await Caronas.avaliar(repo,id,{score:Number(data.score),comment:data.comment});else repo.saveRideReview(who(),id,data.score,data.comment);document.querySelector('#cc-dialog').close();message('Avaliação salva.');break;
 case 'payment-terms': {
   const terms=readPaymentTerms(data);
   if(getOffer()?.servidor)await Caronas.planejar(repo,getOffer(),"pagamento",terms);else repo.setPaymentTerms(who(),id,terms.paymentMode,terms.pixRecipient);
   document.querySelector('#cc-dialog').close();message('Forma de pagamento atualizada.');break;
 }
 case 'waive':await Caronas.pagar(repo,id,'dispensar',{motivo:data.motivo},f.dataset.operacao??=crypto.randomUUID());document.querySelector('#cc-dialog').close();message('Dispensa registrada.');break;
 case 'adjust':{const r=repo.data.receipts.find(r=>r.id===id);await Caronas.pagar(repo,r.request,'ajustar',{registro:id,valor:data.valor,motivo:data.motivo},f.dataset.operacao??=crypto.randomUUID());document.querySelector('#cc-dialog').close();message('Ajuste registrado.');break;}
 case 'payment-report':if(pedidoRemoto(id))await Caronas.pagar(repo,id,'informar',{valor:data.amount,data:data.date,referencia:data.reference},f.dataset.operacao??=crypto.randomUUID());else repo.reportPayment(who(),id,data);document.querySelector('#cc-dialog').close();message('Pagamento enviado para análise.');break;
 case 'payment-reject':{const p=repo.data.paymentReports.find(p=>p.id===id);if(p.servidor)await Caronas.pagar(repo,p.request,'recusar',{registro:id,motivo:data.reason},f.dataset.operacao??=crypto.randomUUID());else repo.reviewPayment(who(),id,false,data.reason);}document.querySelector('#cc-dialog').close();message('Pagamento recusado. O passageiro poderá corrigir os dados.');break;
 case 'receipt':if(pedidoRemoto(data.request))await Caronas.pagar(repo,data.request,'receber',{valor:data.amount,data:data.date},f.dataset.operacao??=crypto.randomUUID());else repo.receipt(who(),data.request,data.amount,data.date,id||undefined);document.querySelector('#cc-dialog').close();message('Recebimento salvo.');break;
 case 'offer':if(step===0){assert(draft.usarPublicado || (draft.enderecoId && draft.originPoint && draft.destinationPoint),'Selecione um endereço e um campus.');draft={...draft,direction:direction(draft),date:data.date,time:data.time};assert(new Date(`${draft.date}T${draft.time}`)>new Date(),'Escolha data e horário futuros.');step=1;render();}else if(step===1){const v=vehicles().find(v=>v.id===data.vehicle);assert(v,'Selecione um veículo.');assert(+data.seats<=v.capacity&&Number.isInteger(+data.seats),'As vagas devem respeitar a capacidade.');const {pixKey,pixName,pixCity,...values}=data;
   const terms=id?{}:readPaymentTerms(data);
   draft={...draft,...values,...terms,approval:'Manual'};step=2;render();}else{assert(profileData.name&&profileData.phone,'Complete nome e telefone no perfil antes de publicar.');const antigo=id&&!getOffer()?.servidor;const chave=f.dataset.operacao??=crypto.randomUUID();const destino=antigo?(await Garagem.publicar(repo,{...draft,driverName:profileData.name,driverPhone:profileData.phone},id)).id:await Caronas.publicar(draft,id,chave);location.hash='gerenciar/'+destino;}break;
 case 'start':confirmAction('Iniciar viagem?','A previsão e os parâmetros de combustível serão preservados. Novos pedidos e desistências ficam encerrados.',()=>repo.transition(who(),id,'Em andamento',data));break;
 case 'finish':{const present=new FormData(f).getAll('present');confirmAction('Concluir viagem?','Confira distância e presenças. Somente quem viajou terá cobrança.',()=>encerrarUso(id,()=>repo.transition(who(),id,'Concluída',{...data,present})));break;}
 case 'cost':repo.transaction(()=>{const o=repo.data.offers.find(o=>o.id===id&&o.owner===who());assert(o?.status==='Concluída','Viagem indisponível.');['actualKm','consumption','fuelPrice'].forEach(k=>{assert(Number.isFinite(+data[k])&&+data[k]>0,'Preencha valores positivos.');o[k]=+data[k];});});message('Estimativa atualizada. Previsão original preservada.');break;
 case 'trend-filter': {
   const year=Number(data.year), month=Number(data.month);
   assert(Number.isInteger(year)&&year>=1900&&year<=2200,'Informe um ano entre 1900 e 2200.');
   assert(Number.isInteger(month)&&month>=0&&month<=12,'Selecione um mês válido.');
   trendFilters={year,month,vehicle:data.vehicle,direction:data.direction};savedTrend=null;render();break;
 }
 case 'finance-filter':assert(!data.from||!data.to||data.from<=data.to,'A data inicial deve ser anterior à final.');filters=data;render();break;
 case 'month':month=data.month;day='';render();break;
 case 'csv-preview':{const file=f.querySelector('[type=file]').files[0];assert(file&&file.size<=1024*1024,'Selecione um CSV de até 1 MB.');previewCsv(await file.text());break;}
 }}
 document.addEventListener('change',event=>{
   if(event.target.id==='cc-notice-status'){noticeStatus=event.target.value;noticeRide='';render();return;}
   if(event.target.id==='cc-notice-ride'){noticeRide=event.target.value;render();return;}
   if(event.target.matches('[data-form="offer"] select[name="vehicle"]')){
     const campo=event.target.form.elements.fuelPrice;
     if(campo)campo.value=referenciaDoVeiculo(event.target.value);
   }
   const mode=event.target.closest('.cc-payment-settings select[name="paymentMode"]');
   if(!mode)return;
   const fields=mode.closest('.cc-payment-settings').querySelector('[data-pix-fields]');
   fields.hidden=fields.disabled=mode.value!=='pix';
 });
 document.addEventListener('click',async e=>{const b=e.target.closest('[data-cc]');if(!b)return;const label=b.textContent;b.disabled=true;if(['draft-route','driver-route','passenger-route','recommend'].includes(b.dataset.cc))b.textContent='Calculando…';try{await action(b.dataset.cc,b.dataset.id);}catch(error){const target=document.querySelector('#cc-dialog[open] .cc-form-error');const text=error.name==='TimeoutError'||error instanceof TypeError?'Serviço indisponível. Seus dados continuam disponíveis; tente novamente mais tarde.':error.message;if(target)target.textContent=text;else message(text);}finally{b.disabled=false;b.textContent=label;}});
 document.addEventListener('submit',async e=>{const f=e.target.closest('[data-form]');if(!f)return;e.preventDefault();const b=f.querySelector('[type=submit]');b.disabled=true;try{await submitForm(f);}catch(error){f.querySelector('.cc-form-error').textContent=error.name==='QuotaExceededError'?'Não foi possível salvar. Libere espaço no navegador e tente novamente.':error.message;}finally{b.disabled=false;}});
 let atualizando=false;
 setInterval(async()=>{
   if(atualizando||document.hidden||!['gerenciar','minhas-caronas','mensagens','notificacoes','viagem'].includes(view)
     ||document.querySelector('#workspace-page')?.hidden||document.querySelector('#cc-dialog[open], [data-cc]:disabled')||document.activeElement?.matches('textarea'))return;
   const destino=location.hash;
   atualizando=true;
   try{
     if(view==='mensagens'||view==='notificacoes'){
       await Caronas.comunicacao(repo);
       if(view==='mensagens'&&selected)await Caronas.lerConversa(repo,selected);
     }
     if((await Caronas.carregar(repo,true)||['mensagens','notificacoes','viagem'].includes(view))&&destino===location.hash&&!document.querySelector('#cc-dialog[open]')){
       const obrigatoria=activeTripPath();if(obrigatoria&&location.hash!=='#'+obrigatoria){location.hash=obrigatoria;}else render();await ordenarAoAbrir();
     }
   }catch{
     // Manter o painel durante falhas de conexão e tentar na próxima consulta.
   }finally{atualizando=false;}
 },10000);
 document.addEventListener('carcesar:onboarding-completed',e=>{area=e.detail.area;location.hash=area==='driver'?'ofertas':'buscar';});
 return {activeTripPath,abrirRestrito,open,repo,setArea:v=>area=v,render,parseCsv};
})();
