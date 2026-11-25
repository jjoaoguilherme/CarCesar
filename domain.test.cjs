const test=require('node:test');const assert=require('node:assert/strict');
const {Repository}=require('./dist/domain.js').CarCesarDomain;
const {direction,destination,stopAddress}=require('./dist/domain.js').CarCesarDomain;
const future=new Date(Date.now()+86400000*7).toISOString().slice(0,10);
function setup(){const r=new Repository();const v=r.vehicle('driver',{model:'Argo',color:'Prata',plate:'ABC1D23',capacity:2,consumption:10,fuel:'Flex'});const o=r.offer('driver',{vehicle:v.id,origin:'Origem',campus:'School',date:future,time:'12:00',seats:2,price:8,approval:'Manual'});return {r,v,o};}
test('capacity, own offer, duplicate requests and manual acceptance',()=>{const {r,o}=setup();assert.throws(()=>r.request('driver',o.id,'A',null,'D','1'));const a=r.request('a',o.id,'A',null,'Ana','1');assert.equal(r.free(o),2);assert.throws(()=>r.request('a',o.id,'A',null,'Ana','1'));const b=r.request('b',o.id,'B',null,'Bia','2'),c=r.request('c',o.id,'C',null,'Caio','3');r.decide('driver',a.id,true);r.decide('driver',b.id,true);assert.equal(r.free(o),0);assert.throws(()=>r.decide('driver',c.id,true));assert.equal(r.data.requests.find(x=>x.id===c.id).status,'Pendente');});
test('cannot remove vehicle or invalidate capacity of active offer',()=>{const {r,v}=setup();assert.throws(()=>r.removeVehicle('driver',v.id));assert.throws(()=>r.vehicle('driver',{...v,capacity:1},v.id));assert.throws(()=>r.vehicle('other',{...v},v.id));});
test('close, withdraw and reopen preserve state',()=>{const {r,o}=setup();const a=r.request('a',o.id,'A',null,'Ana','1'),b=r.request('b',o.id,'B',null,'Bia','2');r.decide('driver',a.id,true);r.transition('driver',o.id,'Fechada');assert.equal(r.data.requests.find(x=>x.id===b.id).status,'Encerrada');r.withdraw('a',a.id);assert.equal(r.data.offers[0].status,'Fechada');assert.equal(r.free(r.data.offers[0]),2);r.transition('driver',o.id,'Aberta');assert.equal(r.data.requests.find(x=>x.id===b.id).status,'Encerrada');});
test('completion charges only present riders, snapshots and partial payments',()=>{const {r,o}=setup();const a=r.request('a',o.id,'A',null,'Ana','1'),b=r.request('b',o.id,'B',null,'Bia','2');r.decide('driver',a.id,true);r.decide('driver',b.id,true);o.route={km:12};r.transition('driver',o.id,'Fechada');r.transition('driver',o.id,'Em andamento',{fuelPrice:6});assert.throws(()=>r.withdraw('a',a.id));r.transition('driver',o.id,'Concluída',{actualKm:15,present:[a.id]});const aa=r.data.requests.find(x=>x.id===a.id),bb=r.data.requests.find(x=>x.id===b.id);assert.equal(r.charge(aa),800);assert.equal(r.charge(bb),0);assert.equal(r.data.offers[0].plannedKm,12);assert.equal(r.cost(r.data.offers[0]),900);r.receipt('driver',a.id,5,'2026-01-01');assert.equal(r.paid(a.id),500);assert.throws(()=>r.receipt('driver',a.id,4,'2026-01-01'));assert.throws(()=>r.receipt('driver',b.id,1,'2026-01-01'));assert.throws(()=>r.transition('driver',o.id,'Concluída',{actualKm:15,present:[a.id]}));assert.equal(r.data.receipts.length,1);});
test('uma oferta antiga com aprovação automática recebe novos pedidos pendentes',()=>{const {r,o}=setup();o.approval='Automática';for(const aluno of ['a','b','c'])assert.equal(r.request(aluno,o.id,'Parada',null,'Pessoa','1').status,'Pendente');assert.equal(r.free(o),2);});
test('storage failures roll back mutations',()=>{const r=new Repository(undefined,()=>{throw Error('disk full');});assert.throws(()=>r.vehicle('driver',{model:'Argo',color:'Prata',plate:'ABC1D23',capacity:2,consumption:10,fuel:'Flex'}));assert.equal(r.data.vehicles.length,0);});
test('price and conditions are locked when passengers confirmed',()=>{const {r,o}=setup();const a=r.request('a',o.id,'A',null,'Ana','1');r.decide('driver',a.id,true);assert.throws(()=>r.offer('driver',{...o,price:10},o.id));assert.equal(r.data.offers[0].price,800);});

test('revising one pending price preserves confirmed fares in notices and final charges',()=>{
 const {r,o}=setup();
 const a=r.request('a',o.id,'A',null,'Ana','1');
 const b=r.request('b',o.id,'B',null,'Bia','2');
 r.decide('driver',a.id,true);
 r.changePendingPrice('driver',b.id,10.25);
 assert.equal(r.priceFor(a,o),800);
 assert.equal(r.priceFor(b,o),1025);
 assert.match(r.data.notifications.find(n=>n.user==='b').text,/8,00.*10,25/);
 assert.equal(r.data.notifications.filter(n=>n.user==='a').length,2);
 assert.throws(()=>r.changePendingPrice('driver',a.id,12),/pendente/);
 r.decide('driver',b.id,true);
 r.transition('driver',o.id,'Fechada');
 r.transition('driver',o.id,'Em andamento');
 r.transition('driver',o.id,'Concluída',{actualKm:10,present:[a.id,b.id]});
 const requests=r.data.requests.filter(q=>q.offer===o.id);
 assert.deepEqual(requests.map(q=>r.charge(q)),[800,1025]);
});

test('route simulation keeps requests pending until the selected group is confirmed',()=>{
 const {r,o}=setup();
 const a=r.request('a',o.id,'A',null,'Ana','1');
 const b=r.request('b',o.id,'B',null,'Bia','2');
 const c=r.request('c',o.id,'C',null,'Caio','3');
 const before=r.data.notifications.length;
 r.selectForRoute('driver',o.id,a.id,true);
 r.selectForRoute('driver',o.id,b.id,true);
 assert.equal(r.confirmed(o.id).length,0);
 assert.equal(r.free(o),2);
 assert.equal(r.data.notifications.length,before);
 assert.throws(()=>r.selectForRoute('driver',o.id,c.id,true),/vagas/);
 r.selectForRoute('driver',o.id,b.id,false);
 assert.throws(()=>r.confirmRouteSelection('driver',o.id,[a.id,b.id]),/seleção mudou/);
 r.selectForRoute('driver',o.id,c.id,true);
 const offer=r.data.offers.find(row=>row.id===o.id);
 assert.equal(r.confirmRouteSelection('driver',o.id,[a.id,c.id]),2);
 assert.deepEqual(r.confirmed(o.id).map(row=>row.id),[a.id,c.id]);
 assert.equal(r.routeSelection(offer).length,0);
 assert.equal(r.data.notifications.length,before+2);
 assert.equal(r.data.requests.find(row=>row.id===b.id).status,'Pendente');
});

test('Pix is available only to the charged passenger and encodes the remaining balance',()=>{
 const {r,o}=setup();
 const a=r.request('a',o.id,'A',null,'Ana','1');
 const key='123e4567-e12b-12d1-a456-426655440000';
 r.setPaymentTerms('driver',o.id,'pix',{key,name:'Motorista Exemplo',city:'Recife'});
 assert.throws(()=>r.pixCharge('a',a.id),/indisponível/);
 r.decide('driver',a.id,true);
 r.transition('driver',o.id,'Fechada');
 r.transition('driver',o.id,'Em andamento');
 r.transition('driver',o.id,'Concluída',{actualKm:10,present:[a.id]});
 r.receipt('driver',a.id,3.25,'2026-01-01');
 const pix=r.pixCharge('a',a.id);
 assert.equal(pix.amount,475);
 assert.match(pix.payload,/54044\.755802BR/);
 assert.ok(pix.payload.includes(key));
 assert.throws(()=>r.pixCharge('outro',a.id),/indisponível/);
 assert.throws(()=>r.setPaymentTerms('driver',o.id,'external'),/partida/);
 assert.equal(r.paid(a.id),325);
});

test('ride messages stay private and require a confirmed seat',()=>{
 const {r,o}=setup();
 const a=r.request('a',o.id,'A',null,'Ana','1');
 assert.equal(r.conversationFor('a',a.id),null);
 assert.throws(()=>r.sendMessage('a',a.id,'Oi'),/não está disponível/);
 r.decide('driver',a.id,true);
 r.sendMessage('a',a.id,'Encontro você na portaria.');
 r.sendMessage('a',a.id,'Às 8h.');
 assert.equal(r.conversationFor('outro',a.id),null);
 assert.equal(r.data.notifications.filter(n=>n.user==='driver'&&n.route==='mensagens/'+a.id).length,1);
 r.readConversation('driver',a.id);
 assert.ok(r.conversationFor('driver',a.id).messages.every(m=>m.readAt));
 r.transition('driver',o.id,'Fechada');
 r.transition('driver',o.id,'Em andamento');
 r.transition('driver',o.id,'Concluída',{actualKm:10,present:[a.id]});
 assert.equal(r.conversationFor('a',a.id).open,false);
 assert.equal(r.conversationFor('a',a.id).messages.length,2);
 assert.throws(()=>r.sendMessage('driver',a.id,'Oi'),/não está disponível/);
});

test('live trip locks participants until payment or authorized deferral',()=>{
 const {r,o}=setup();
 const a=r.request('a',o.id,'A',null,'Ana','1');
 const b=r.request('b',o.id,'B',null,'Bia','2');
 r.decide('driver',a.id,true);r.decide('driver',b.id,true);
 r.transition('driver',o.id,'Fechada');
 r.beginTrip('driver',o.id);
 assert.equal(r.activeTrip('driver').id,o.id);
 assert.equal(r.activeTrip('a'),null);
 assert.throws(()=>r.recordBoarding('driver',o.id,b.id,true),/embarque atual/);
 r.recordBoarding('driver',o.id,a.id,true);
 assert.equal(r.activeTrip('a').id,o.id);
 assert.throws(()=>r.finishTrip('driver',o.id,10),/embarques/);
 r.recordBoarding('driver',o.id,b.id,false);
 r.finishTrip('driver',o.id,10);
 assert.equal(r.charge(r.data.requests.find(row=>row.id===b.id)),0);
 r.askPayLater('a',a.id);
 assert.equal(r.activeTrip('a').id,o.id);
 r.decidePayLater('driver',a.id,false);
 assert.equal(r.activeTrip('a').id,o.id);
 r.receipt('driver',a.id,4,'2026-01-01');
 assert.equal(r.activeTrip('driver').id,o.id);
 r.askPayLater('a',a.id);
 r.decidePayLater('driver',a.id,true);
 assert.equal(r.activeTrip('driver'),null);
 assert.equal(r.activeTrip('a'),null);
 assert.equal(r.charge(r.data.requests.find(row=>row.id===a.id))-r.paid(a.id),400);
});

test('recommendation insertion preserves confirmed passengers and route invalidates',()=>{const {r,o}=setup();o.seats=3;const a=r.request('a',o.id,'A',null,'Ana','1'),b=r.request('b',o.id,'B',null,'Bia','2');r.decide('driver',a.id,true);b.baseIds=[a.id];b.insertion=0;o.route={km:20};r.decide('driver',b.id,true);assert.deepEqual(r.confirmed(o.id).map(x=>x.id),[b.id,a.id]);assert.equal(o.route,null);});
test('invalid calendar dates and sub-cent prices are rejected',()=>{const {r,o}=setup();assert.throws(()=>r.offer('driver',{...o,price:0.001},o.id));assert.throws(()=>r.fuel('driver',{vehicle:o.vehicle,date:'2026-02-31',liters:20,total:120}));});

test('legacy rides remain outbound and return requires an explicit destination',()=>{const {r,o}=setup();assert.equal(direction({campus:'School'}),'to-campus');assert.equal(destination({campus:'School'}),'School');assert.equal(o.destination,'School');assert.throws(()=>r.offer('driver',{...o,price:8,direction:'invalid'}));assert.throws(()=>r.offer('driver',{...o,price:8,direction:'from-campus',destination:''}));});

test('return reservations use shared campus pickup and independent passenger dropoffs',()=>{const {r,o}=setup();const back=r.offer('driver',{...o,price:9,direction:'from-campus',origin:'Portaria School',destination:'Boa Viagem',time:'18:00'});const outward=r.request('a',o.id,'Casa',null,'Ana','1');const point={lat:-8.1,lon:-34.9};const home=r.request('a',back.id,'Minha casa',point,'Ana','1');assert.equal(home.boarding,'Portaria School');assert.equal(home.dropoff,'Minha casa');assert.equal(home.stopKind,'dropoff');assert.equal(stopAddress(home),'Minha casa');assert.deepEqual(home.point,point);assert.equal(outward.stopKind,'pickup');r.decide('driver',home.id,true);assert.equal(r.free(back),1);assert.equal(r.free(o),2);r.transition('driver',back.id,'Fechada');r.transition('driver',back.id,'Em andamento',{fuelPrice:6});r.transition('driver',back.id,'Concluída',{actualKm:10,present:[home.id]});assert.equal(r.charge(home),900);assert.equal(r.charge(outward),0);assert.equal(o.status,'Aberta');});

test('active requests prevent changing the direction of an existing ride',()=>{const {r,o}=setup();r.request('a',o.id,'Casa',null,'Ana','1');assert.throws(()=>r.offer('driver',{...o,price:8,direction:'from-campus',destination:'Casa'},o.id),/sentido/);assert.equal(direction(r.data.offers[0]),'to-campus');});

test('alterar a garagem e a última compra preserva os parâmetros de uma viagem iniciada',()=>{
  const {r,v,o}=setup();
  const compra=r.fuel('driver',{vehicle:v.id,date:'2020-01-03',liters:10,total:60});
  r.transition('driver',o.id,'Fechada');
  r.beginTrip('driver',o.id,{fuelPrice:compra.total/100/compra.liters});
  r.fuel('driver',{vehicle:v.id,date:'2020-01-03',liters:10,total:70},compra.id);
  r.vehicle('driver',{...v,model:'Modelo editado',consumption:14},v.id);
  assert.equal(o.vehicleSnapshot.model,'Argo');
  assert.equal(o.consumption,10);
  assert.equal(o.fuelPrice,6);
});

test('planejamento troca de critério e mantém candidatos sem localização',async()=>{
 const {criteriosDePlanejamento,ordenarPedidos,melhorInsercao}=require('./dist/domain.js').CarCesarDomain;
 const pedidos=[{id:'c'},{id:'b',point:10,detour:1},{id:'a',point:2,detour:4}].map(p=>({...p,created:'2026-01-01'}));
 const ids=()=>pedidos.map(p=>p.id);
 ordenarPedidos(pedidos,criteriosDePlanejamento.proximidade,{referencia:1,distancia:(a,b)=>Math.abs(a-b)});
 assert.deepEqual(ids(),['a','b','c']);
 ordenarPedidos(pedidos,criteriosDePlanejamento.desvio,{});
 assert.deepEqual(ids(),['b','a','c']);
 const tentativas=[],pontos=['origem','Ana','Bia','destino'];
 const melhor=await melhorInsercao(pontos,'Caio',10,async paradas=>{
   tentativas.push(paradas);
   return {km:[18,12,15][tentativas.length-1]};
 });
 assert.deepEqual(melhor,{adicional:2,posicao:1});
 assert.ok(tentativas.every(rota=>JSON.stringify(rota.filter(p=>p!=='Caio'))===JSON.stringify(pontos)));
 await assert.rejects(melhorInsercao(pontos,'Caio',10,async()=>{throw Error('Sem rota');}),/Sem rota/);
});
