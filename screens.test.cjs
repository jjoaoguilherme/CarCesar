const test=require('node:test'),assert=require('node:assert/strict'),vm=require('node:vm'),fs=require('node:fs');
test('return details and reservations explain shared meeting and personal dropoff',()=>{const {c,nodes}=context(),r=c.app.repo;const v=r.vehicle('other',{model:'Argo',color:'Prata',plate:'ABC1D23',capacity:2,consumption:10,fuel:'Flex'});const o=r.offer('other',{vehicle:v.id,direction:'from-campus',origin:'Portaria do campus',campus:'School',destination:'Boa Viagem',date:'2099-01-01',time:'18:00',seats:2,price:9,approval:'Manual'});c.app.open('carona/'+o.id);let html=nodes.get('#workspace-page').innerHTML;for(const text of ['Volta do campus','Encontro no campus','Ponto de desembarque','Boa Viagem'])assert.ok(html.includes(text),text);r.request('local-student',o.id,'Minha casa',null,'Pessoa','1');c.app.open('minhas-caronas');html=nodes.get('#workspace-page').innerHTML;for(const text of ['Desembarque','Minha casa','Portaria do campus','Volta do campus'])assert.ok(html.includes(text),text);assert.doesNotMatch(html,/undefined|NaN/);});
function context(){const nodes=new Map();const node=key=>{if(!nodes.has(key))nodes.set(key,{hidden:false,innerHTML:'',textContent:'',value:'',addEventListener(){},close(){},showModal(){}});return nodes.get(key);};const c={console,URLSearchParams,Date,Intl,Math,JSON,Set,Map,Number,String,Object,Array,Promise,Error,TypeError,parseFloat,crypto:require('node:crypto').webcrypto,localStorage:{getItem(){return null;},setItem(){}},document:{body:{classList:{toggle(){}}},querySelector:node,querySelectorAll(){return [];},addEventListener(){},title:''},window:{carcesarConta:{id:'local-student'},scrollTo(){},addEventListener(){}},location:{hash:''},profileData:{name:'Pessoa teste',email:'teste@cesar.school',phone:'81999999999'},openAreas(){},setInterval(){},setTimeout};vm.createContext(c);vm.runInContext(fs.readFileSync(__dirname+'/dist/enderecos.js','utf8'),c);vm.runInContext(fs.readFileSync(__dirname+'/dist/domain.js','utf8'),c);vm.runInContext(fs.readFileSync(__dirname+'/dist/live-trip.js','utf8'),c);vm.runInContext(fs.readFileSync(__dirname+'/dist/workspace.js','utf8')+'\nglobalThis.app=CC;',c);return {c,nodes};}
test('every list screen renders with empty repository',()=>{const {c,nodes}=context();for(const path of ['notificacoes','buscar','minhas-caronas','ofertas','criar','financeiro','recebimentos','veiculos','abastecimentos','historico']){c.location.hash='#'+path;assert.equal(c.app.open(path),true);const html=nodes.get('#workspace-page').innerHTML;assert.match(html,/<h1/);assert.doesNotMatch(html,/undefined|NaN/);}});
test('vehicle, offer, management tabs, trip, calendar and financial populated states render',()=>{const {c,nodes}=context(),r=c.app.repo;const v=r.vehicle('local-student',{model:'Argo',color:'Prata',plate:'ABC1D23',capacity:2,consumption:10,fuel:'Flex'});const o=r.offer('local-student',{vehicle:v.id,origin:'Origem <teste>',campus:'School',date:'2099-01-01',time:'12:00',seats:2,price:8,approval:'Manual'});const a=r.request('other',o.id,'Ponto',null,'Ana','81999999999');r.decide('local-student',a.id,true);r.fuel('local-student',{vehicle:v.id,date:'2026-01-01',liters:20,total:120});for(const path of ['veiculos','criar','editar/'+o.id,'ofertas','gerenciar/'+o.id,'gerenciar/'+o.id+'?tab=Solicita%C3%A7%C3%B5es','gerenciar/'+o.id+'?tab=Rota','gerenciar/'+o.id+'?tab=Custos','viagem/'+o.id,'abastecimentos','historico']){c.location.hash='#'+path;c.app.open(path);assert.doesNotMatch(nodes.get('#workspace-page').innerHTML,/undefined|NaN|Origem <teste>/);}r.transition('local-student',o.id,'Fechada');r.transition('local-student',o.id,'Em andamento',{fuelPrice:6});r.transition('local-student',o.id,'Concluída',{actualKm:10,present:[a.id]});r.receipt('local-student',a.id,3,'2026-01-01');for(const path of ['financeiro','recebimentos','viagem/'+o.id]){c.location.hash='#'+path;c.app.open(path);assert.doesNotMatch(nodes.get('#workspace-page').innerHTML,/undefined|NaN/);}assert.throws(()=>c.app.parseCsv('cobranca;valor;data\n'+a.id+';10;2026-01-01'));assert.equal(c.app.parseCsv('cobranca;valor;data\n'+a.id+';2;2026-01-01').length,1);assert.throws(()=>c.app.parseCsv('cobranca;valor;data\n'+a.id+';2;2026-01-01\n'+a.id+';2;2026-01-01'));});
test('passenger sees details, own requests and no contact before acceptance',()=>{const {c,nodes}=context(),r=c.app.repo;const v=r.vehicle('other',{model:'Argo',color:'Prata',plate:'ABC1D23',capacity:2,consumption:10,fuel:'Flex'});const o=r.offer('other',{vehicle:v.id,origin:'Origem',campus:'School',date:'2099-01-01',time:'12:00',seats:2,price:8,approval:'Manual',driverName:'Motorista',driverPhone:'CONTATO_PRIVADO'});c.app.open('carona/'+o.id);assert.doesNotMatch(nodes.get('#workspace-page').innerHTML,/CONTATO_PRIVADO|ABC1D23/);const a=r.request('local-student',o.id,'Embarque',null,'Pessoa','81999999999');c.app.open('minhas-caronas');assert.match(nodes.get('#workspace-page').innerHTML,/Pendente/);r.decide('other',a.id,true);c.app.open('carona/'+o.id);assert.match(nodes.get('#workspace-page').innerHTML,/CONTATO_PRIVADO/);r.withdraw('local-student',a.id);c.app.open('carona/'+o.id);assert.doesNotMatch(nodes.get('#workspace-page').innerHTML,/CONTATO_PRIVADO|ABC1D23/);});

test('conta bloqueada acompanha a própria viagem em andamento e deixa de vê-la após a quitação', () => {
  const {c,nodes}=context();
  const repo=c.app.repo;
  const motorista='outro-motorista', passageiro='local-student';
  const preparar=(origem,usuario,dono=motorista)=>{
    const carro=repo.vehicle(dono,{model:'Argo',color:'Prata',plate:dono===motorista?'ABC1D23':'DEF4G56',capacity:2,consumption:10,fuel:'Flex'});
    const oferta=repo.offer(dono,{vehicle:carro.id,origin:origem,campus:'School',date:'2099-01-01',time:'12:00',seats:2,price:8,approval:'Manual'});
    const pedido=repo.request(usuario,oferta.id,'Parada',null,'Pessoa','81999999999');
    repo.decide(dono,pedido.id,true);
    repo.transition(dono,oferta.id,'Fechada');
    repo.beginTrip(dono,oferta.id,{fuelPrice:6});
    repo.recordBoarding(dono,oferta.id,pedido.id,true);
    return {oferta,pedido};
  };
  const tela=()=>{
    c.app.abrirRestrito();
    return nodes.get('#workspace-page').innerHTML;
  };
  c.window.carcesarConta.bloqueado=true;
  const alheia=preparar('Origem de terceiros','outra-conta','motorista-terceiro');
  repo.finishTrip(alheia.oferta.owner,alheia.oferta.id,10);
  assert.doesNotMatch(tela(),/Origem de terceiros|<nav/);
  const propria=preparar('Origem do titular',passageiro);
  assert.match(tela(),/Origem do titular/);
  assert.doesNotMatch(tela(),/Origem de terceiros|<nav/);
  repo.finishTrip(motorista,propria.oferta.id,10);
  assert.match(tela(),/Seu pagamento/);
  assert.doesNotMatch(tela(),/Avaliar|Origem de terceiros/);
  repo.receipt(motorista,propria.pedido.id,8,'2026-01-01');
  assert.match(tela(),/As atividades da conta estão suspensas/);
  assert.doesNotMatch(tela(),/Seu pagamento|Origem do titular/);
});
