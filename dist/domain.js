/* Local repository and business rules. Replace persistence/auth with server APIs in production. */
(function(root){
'use strict';
const money=n=>Math.round(Number(n)*100);
const brl=new Intl.NumberFormat('pt-BR',{style:'currency',currency:'BRL'});
const assert=(ok,message)=>{if(!ok)throw Error(message);};
const positive=(v,label)=>{assert(Number.isFinite(Number(v))&&Number(v)>0,`${label} deve ser maior que zero.`);return Number(v);};
const validDate=s=>/^\d{4}-\d{2}-\d{2}$/.test(s)&&Number.isFinite(new Date(s+'T12:00:00Z').getTime())&&new Date(s+'T12:00:00Z').toISOString().slice(0,10)===s;
const uid=()=>globalThis.crypto?.randomUUID?.() || `${Date.now()}-${Math.random().toString(36).slice(2)}`;
const direction=o=>o.direction||'to-campus';
const destination=o=>o.destination||(direction(o)==='to-campus'?o.campus:'');
const stopAddress=r=>r.stopKind==='dropoff'?r.dropoff:r.boarding;
const empty=()=>({version:1,vehicles:[],offers:[],requests:[],fuel:[],receipts:[],notifications:[]});
const pixText=value=>String(value??'').normalize('NFD').replace(/[\u0300-\u036f]/g,'')
 .toUpperCase().replace(/[^A-Z0-9 ]/g,' ').trim().replace(/\s+/g,' ');
function paymentTerms(mode='external',recipient){
 assert(['external','pix'].includes(mode),'Selecione uma forma de pagamento.');
 if(mode==='external')return {paymentMode:mode,pixRecipient:null};
 const key=String(recipient?.key??'').trim().toLowerCase();
 const name=pixText(recipient?.name),city=pixText(recipient?.city);
 assert(/^[0-9a-f]{8}(?:-[0-9a-f]{4}){3}-[0-9a-f]{12}$/.test(key),'Informe uma chave Pix aleatória válida.');
 assert(name&&name.length<=25,'Informe o nome do recebedor com até 25 caracteres.');
 assert(city&&city.length<=15,'Informe a cidade com até 15 caracteres.');
 return {paymentMode:mode,pixRecipient:{key,name,city}};
}
const tlv=(id,value)=>id+String(value.length).padStart(2,'0')+value;
function pixPayload(recipient,cents,reference){
 assert(Number.isSafeInteger(cents)&&cents>0&&cents<=999999999999,'Valor indisponível para Pix.');
 assert(/^(?:[A-Z0-9]{1,25}|\*\*\*)$/.test(reference),'Referência Pix inválida.');
 const {key,name,city}=paymentTerms('pix',recipient).pixRecipient;
 const amount=String(Math.floor(cents/100))+'.'+String(cents%100).padStart(2,'0');
 const data=tlv('00','01')+tlv('26',tlv('00','br.gov.bcb.pix')+tlv('01',key))+
  tlv('52','0000')+tlv('53','986')+tlv('54',amount)+tlv('58','BR')+tlv('59',name)+tlv('60',city)+
  tlv('62',tlv('05',reference))+'6304';
 let crc=0xffff;
 for(const character of data){
  crc^=character.charCodeAt(0)<<8;
  for(let i=0;i<8;i++)crc=((crc<<1)^((crc&0x8000)?0x1021:0))&0xffff;
 }
 return data+crc.toString(16).toUpperCase().padStart(4,'0');
}
class Repository {
 constructor(data=empty(),persist=()=>{}){this.data=data;this.persist=persist;}
 transaction(fn){const before=JSON.stringify(this.data);try{const result=fn();this.persist(this.data);return result;}catch(error){this.data=JSON.parse(before);throw error;}}
 notify(user,text,route,details={}){this.data.notifications.unshift({...details,id:uid(),user,text,route,read:false,at:new Date().toISOString()});}
 requestNotices(user){
  return this.data.notifications.flatMap(notice=>{
   if(notice.user!==user)return [];
   const legacy=!notice.type&&notice.text.endsWith(' solicitou uma vaga.')&&notice.route.startsWith('gerenciar/');
   if(!notice.servidor&&notice.type!=='pending-request'&&!legacy)return [];
   const offerId=notice.offer||(legacy?notice.route.slice('gerenciar/'.length).split('?')[0]:'');
   const offer=this.data.offers.find(row=>row.id===offerId&&(notice.servidor||row.owner===user));
   return offer?[{notice,offer}]:[];
  });
 }
 readRequestNotices(user,ids){
  this.transaction(()=>{
   const allowed=new Set(this.requestNotices(user).map(entry=>entry.notice.id));
   const selected=new Set(ids);
   for(const notice of this.data.notifications)
    if(allowed.has(notice.id)&&selected.has(notice.id))notice.read=true;
  });
 }
 vehicle(user,values,id){return this.transaction(()=>{const capacity=positive(values.capacity,'Capacidade');assert(Number.isInteger(capacity)&&capacity<=20,'Informe uma capacidade inteira de até 20 passageiros.');const consumption=positive(values.consumption,'Consumo');const plate=values.plate.replace(/[^a-z0-9]/gi,'').toUpperCase();assert(/^[A-Z]{3}[0-9][A-Z0-9][0-9]{2}$/.test(plate),'Informe uma placa brasileira válida.');assert(values.model.trim()&&values.color.trim()&&values.fuel,'Preencha modelo, cor e combustível.');assert(!this.data.vehicles.some(v=>v.owner===user&&v.id!==id&&v.plate===plate&&!v.removed),'Esta placa já está cadastrada.');const previous=this.data.vehicles.find(v=>v.id===id);if(id)assert(previous?.owner===user,'Veículo indisponível.');assert(!this.data.offers.some(o=>o.vehicle===id&&!['Concluída','Cancelada'].includes(o.status)&&o.seats>capacity),'A capacidade não pode invalidar vagas de caronas ativas.');const v={...previous,...values,capacity,consumption,plate,owner:user,id:id||uid()};if(previous)Object.assign(previous,v);else this.data.vehicles.push(v);return v;});}
 removeVehicle(user,id){this.transaction(()=>{const v=this.data.vehicles.find(v=>v.id===id&&v.owner===user);assert(v,'Veículo não encontrado.');assert(!this.data.offers.some(o=>o.vehicle===id&&!['Concluída','Cancelada'].includes(o.status)),'Este veículo está vinculado a uma carona ativa.');v.removed=true;});}
 offer(user,values,id){return this.transaction(()=>{const v=this.data.vehicles.find(v=>v.id===values.vehicle&&v.owner===user&&!v.removed);assert(v,'Cadastre e selecione um veículo.');const tripDirection=values.direction||'to-campus';assert(['to-campus','from-campus'].includes(tripDirection),'Escolha ida ao campus ou volta do campus.');const finalDestination=tripDirection==='to-campus'?values.campus:values.destination;assert(typeof finalDestination==='string'&&finalDestination.trim(),'Informe o destino final da volta.');const seats=positive(values.seats,'Vagas');assert(Number.isInteger(seats)&&seats<=v.capacity,'As vagas devem respeitar a capacidade do veículo.');assert(values.origin.trim()&&values.campus.trim(),'Informe origem e campus.');assert(validDate(values.date)&&/^\d{2}:\d{2}$/.test(values.time),'Informe data e horário válidos.');assert(new Date(`${values.date}T${values.time}`).getTime()>Date.now(),'Escolha uma data e um horário futuros.');const price=money(positive(values.price,'Preço'));assert(Number.isSafeInteger(price)&&price>0,'Informe um preço válido de pelo menos R$ 0,01.');const old=this.data.offers.find(o=>o.id===id);if(id)assert(old?.owner===user&&['Aberta','Fechada'].includes(old.status),'Esta oferta não pode ser editada.');if(old&&direction(old)!==tripDirection)assert(!this.data.requests.some(r=>r.offer===id&&['Pendente','Aceita'].includes(r.status)),'Com solicitações ativas, não é possível mudar o sentido. Crie uma nova oferta.');if(old&&price!==old.price)assert(!this.data.requests.some(r=>r.offer===id&&['Pendente','Aceita'].includes(r.status)),'Com pedidos ativos, use Alterar preço no pedido pendente.');if(old&&this.confirmed(id).length){assert(direction(old)===tripDirection&&destination(old)===finalDestination&&old.origin===values.origin&&old.campus===values.campus&&old.date===values.date&&old.time===values.time&&old.price===price&&old.vehicle===values.vehicle&&JSON.stringify(old.originPoint)===JSON.stringify(values.originPoint)&&JSON.stringify(old.destinationPoint)===JSON.stringify(values.destinationPoint),'Com passageiros confirmados, mantenha sentido, trajeto, data, horário, preço e veículo.');assert(seats>=this.confirmed(id).length,'Há mais passageiros confirmados do que vagas.');}
 const terms=old?paymentTerms(old.paymentMode,old.pixRecipient):paymentTerms(values.paymentMode,values.pixRecipient);
 const offer={...old,...values,...terms,approval:'Manual',direction:tripDirection,destination:finalDestination,seats,price,id:id||uid(),owner:user,status:old?.status||'Aberta',vehicleSnapshot:{...v},created:old?.created||new Date().toISOString()};if(old&&this.confirmed(id).length)offer.route=old.route;if(old)Object.assign(old,offer);else this.data.offers.push(offer);return offer;});}
 confirmed(id){return this.data.requests.filter(r=>r.offer===id&&r.status==='Aceita').sort((a,b)=>(a.order??1e9)-(b.order??1e9)||a.created.localeCompare(b.created)||a.id.localeCompare(b.id));}
 free(o){return o.freeSeats??(o.seats-this.confirmed(o.id).length);}
 unsettledTripPassenger(r){
  return r.present&&!r.tripReleased&&this.charge(r)>this.paid(r.id)&&r.payLater!=='Aceito';
 }
 activeTrip(user){
  return this.data.offers.find(o=>o.liveTrip&&(
   (o.owner===user&&(o.status==='Em andamento'||o.status==='Concluída'&&
     this.confirmed(o.id).some(r=>this.unsettledTripPassenger(r))))||
   this.confirmed(o.id).some(r=>r.user===user&&r.boardingState==='Embarcou'&&
     (o.status==='Em andamento'||o.status==='Concluída'&&this.unsettledTripPassenger(r)))
  ))||null;
 }
 beginTrip(user,id,values={}){
  this.transaction(()=>{
   const o=this.data.offers.find(row=>row.id===id&&row.owner===user);
   assert(o&&['Fechada','Em andamento'].includes(o.status),'Feche as solicitações para iniciar.');
   assert(!this.activeTrip(user),'Conclua sua viagem atual antes de iniciar outra.');
   assert(this.confirmed(id).every(r=>!this.activeTrip(r.user)),'Um passageiro está em outra viagem.');
   if(o.status==='Fechada')this.transition(user,id,'Em andamento',values);
   o.liveTrip=true;
   for(const r of this.confirmed(id)){
    r.boardingState='Aguardando';
    r.tripReleased=false;
    r.payLater=null;
   }
  });
 }
 recordBoarding(user,id,requestId,present){
  this.transaction(()=>{
   const o=this.data.offers.find(row=>row.id===id&&row.owner===user&&row.liveTrip);
   assert(o?.status==='Em andamento','Viagem indisponível.');
   const next=this.confirmed(id).find(r=>r.boardingState==='Aguardando');
   assert(next?.id===requestId,'Confirme o embarque atual antes do próximo.');
   assert(typeof present==='boolean','Informe a presença.');
   next.boardingState=present?'Embarcou':'Não embarcou';
   next.boardingAt=new Date().toISOString();
  });
 }
 finishTrip(user,id,actualKm){
  this.transaction(()=>{
   const o=this.data.offers.find(row=>row.id===id&&row.owner===user&&row.liveTrip);
   assert(o?.status==='Em andamento','Viagem indisponível.');
   const passengers=this.confirmed(id);
   assert(passengers.every(r=>r.boardingState!=='Aguardando'),'Registre todos os embarques antes de finalizar.');
   this.transition(user,id,'Concluída',{actualKm,present:passengers.filter(r=>r.boardingState==='Embarcou').map(r=>r.id)});
   for(const r of passengers.filter(r=>r.present))
    this.notify(r.user,'A viagem terminou. Abra o pagamento da sua carona.',`viagem/${id}`,{type:'trip-payment',offer:id});
  });
 }
 askPayLater(user,id){
  this.transaction(()=>{
   const r=this.data.requests.find(row=>row.id===id&&row.user===user);
   const o=this.data.offers.find(row=>row.id===r?.offer&&row.liveTrip);
   assert(o?.status==='Concluída'&&this.unsettledTripPassenger(r),'Cobrança indisponível.');
   assert(r.payLater!=='Aguardando','O pedido já foi enviado.');
   assert(!this.paymentReports(id).some(row=>row.status==='Em análise'),'Aguarde a conferência do pagamento.');
   r.payLater='Aguardando';
  });
 }
 decidePayLater(user,id,approve){
  this.transaction(()=>{
   const r=this.data.requests.find(row=>row.id===id);
   const o=this.data.offers.find(row=>row.id===r?.offer&&row.owner===user&&row.liveTrip);
   assert(o?.status==='Concluída'&&r.payLater==='Aguardando','Pedido indisponível.');
   r.payLater=approve?'Aceito':'Recusado';
   if(approve)r.tripReleased=true;
   this.notify(r.user,approve?'O motorista autorizou pagar depois.':'O motorista pediu que você pague agora.','pagamentos');
  });
 }
 planningMembers(o){
  const confirmed=this.confirmed(o.id);
  if(o.status!=='Aberta'||!o.selectionOrder?.length)return confirmed;
  const pending=this.data.requests.filter(r=>r.offer===o.id&&r.status==='Pendente');
  const byId=new Map([...confirmed,...pending].map(r=>[r.id,r]));
  const order=o.selectionOrder.map(id=>byId.get(id)).filter(Boolean);
  const included=new Set(order.map(r=>r.id));
  return [...order,...confirmed.filter(r=>!included.has(r.id))];
 }
 routeSelection(o){return this.planningMembers(o).filter(r=>r.status==='Pendente');}
 planningKey(o){
  return JSON.stringify([o.originPoint,o.destinationPoint,this.planningMembers(o).map(r=>[r.id,r.point])]);
 }
 planningRoute(o){
  if(!this.routeSelection(o).length)return o.route;
  return o.selectionRoute?.key===this.planningKey(o)?o.selectionRoute.route:null;
 }
 selectForRoute(user,offerId,id,include){
  this.transaction(()=>{
   const o=this.data.offers.find(offer=>offer.id===offerId&&offer.owner===user);
   const r=this.data.requests.find(request=>request.id===id&&request.offer===offerId);
   assert(o?.status==='Aberta'&&r?.status==='Pendente','Só pedidos pendentes podem entrar na simulação.');
   const members=this.planningMembers(o);
   const index=members.findIndex(request=>request.id===id);
   if(include){
    assert(index===-1,'Este pedido já está na simulação.');
    assert(this.routeSelection(o).length<this.free(o),'A simulação já usa todas as vagas disponíveis.');
    const ids=members.map(request=>request.id);
    const at=JSON.stringify(r.baseIds)===JSON.stringify(ids)?Math.min(r.insertion??ids.length,ids.length):ids.length;
    members.splice(at,0,r);
   }else{
    assert(index!==-1,'Este pedido não está na simulação.');
    members.splice(index,1);
   }
   o.selectionOrder=members.some(request=>request.status==='Pendente')?members.map(request=>request.id):[];
   o.selectionRoute=null;
  });
 }
 confirmRouteSelection(user,offerId,expectedIds){
  return this.transaction(()=>{
   const o=this.data.offers.find(offer=>offer.id===offerId&&offer.owner===user);
   assert(o?.status==='Aberta','A oferta não está aberta para confirmar passageiros.');
   const members=this.planningMembers(o),selected=members.filter(r=>r.status==='Pendente');
   assert(selected.length&&JSON.stringify(selected.map(r=>r.id))===JSON.stringify(expectedIds),
     'A seleção mudou. Confira os pedidos e tente novamente.');
   assert(selected.length<=this.free(o),'Já não há vagas para todos os selecionados.');
   o.route=this.planningRoute(o)||null;
   members.forEach((r,index)=>{
    r.order=index;
    if(r.status==='Pendente'){
     r.quotedPrice=this.priceFor(r,o);
     r.status='Aceita';
     this.notify(r.user,'Sua vaga foi confirmada.','minhas-caronas');
    }
   });
   for(const r of this.data.requests.filter(request=>request.offer===offerId)){
    delete r.detour;delete r.insertion;delete r.baseIds;
   }
   o.selectionOrder=[];
   o.selectionRoute=null;
   return selected.length;
  });
 }
 request(user,id,boarding,point,name,phone){return this.transaction(()=>{const o=this.data.offers.find(o=>o.id===id);assert(o&&o.status==='Aberta'&&new Date(`${o.date}T${o.time}`)>new Date(),'Esta oferta não está disponível.');assert(o.owner!==user,'Você não pode solicitar sua própria carona.');assert(this.free(o)>0,'Não há mais vagas disponíveis.');assert(!this.data.requests.some(r=>r.offer===id&&r.user===user&&['Pendente','Aceita'].includes(r.status)),'Você já tem uma solicitação ativa nesta carona.');assert(boarding.trim(),direction(o)==='from-campus'?'Informe seu ponto de desembarque.':'Informe seu ponto de embarque.');const r={id:uid(),offer:id,user,boarding,point,name,phone,status:'Pendente',created:new Date().toISOString()};r.quotedPrice=o.price;r.stopKind=direction(o)==='from-campus'?'dropoff':'pickup';if(r.stopKind==='dropoff'){r.dropoff=boarding;r.boarding=o.origin;}r.order=this.confirmed(id).length;this.data.requests.push(r);if(r.status==='Aceita')o.route=null;if(r.status==='Pendente')this.notify(o.owner,`${name||'Um estudante'} solicitou uma vaga.`,`gerenciar/${id}`,{type:'pending-request',offer:id,request:r.id});this.notify(user,r.status==='Aceita'?'Sua vaga foi confirmada.':'Sua solicitação foi enviada.','minhas-caronas');return r;});}
 decide(user,id,accept){this.transaction(()=>{const r=this.data.requests.find(r=>r.id===id);const o=this.data.offers.find(o=>o.id===r?.offer);assert(o?.owner===user&&o.status==='Aberta'&&r.status==='Pendente','Este pedido não pode mais ser alterado.');if(accept)assert(this.free(o)>0,'Não há vagas disponíveis.');const confirmed=this.confirmed(o.id);r.status=accept?'Aceita':'Recusada';if(accept){r.quotedPrice=this.priceFor(r,o);const at=JSON.stringify(r.baseIds)===JSON.stringify(confirmed.map(x=>x.id))?Math.min(r.insertion??confirmed.length,confirmed.length):confirmed.length;confirmed.splice(at,0,r);confirmed.forEach((x,i)=>x.order=i);o.route=null;this.data.requests.filter(x=>x.offer===o.id&&x.status==='Pendente').forEach(x=>{delete x.detour;delete x.insertion;delete x.baseIds;});}this.notify(r.user,accept?'Sua vaga foi confirmada.':'Sua solicitação não foi aceita.','minhas-caronas');});}
 withdraw(user,id){this.transaction(()=>{const r=this.data.requests.find(r=>r.id===id&&r.user===user);const o=this.data.offers.find(o=>o.id===r?.offer);assert(r&&['Pendente','Aceita'].includes(r.status)&&['Aberta','Fechada'].includes(o.status),'Não é possível desistir desta participação.');r.status='Cancelada';o.route=null;this.data.requests.filter(x=>x.offer===o.id&&x.status==='Pendente').forEach(x=>{delete x.detour;delete x.insertion;delete x.baseIds;});this.notify(o.owner,'Um passageiro desistiu da carona.',`gerenciar/${o.id}`);});}
 transition(user,id,next,extra={}){this.transaction(()=>{const o=this.data.offers.find(o=>o.id===id&&o.owner===user);assert(o,'Oferta não encontrada.');const allowed={Aberta:['Fechada','Cancelada'],Fechada:['Aberta','Em andamento','Cancelada'],'Em andamento':['Concluída']};assert(allowed[o.status]?.includes(next),'Esta ação não está disponível para a viagem.');if(next==='Aberta')assert(this.free(o)>0,'Não há vagas para reabrir.');if(next==='Fechada')assert(!this.routeSelection(o).length,'Confirme ou remova os passageiros da simulação antes de fechar.');if(next==='Cancelada'){o.selectionOrder=[];o.selectionRoute=null;}if(['Fechada','Cancelada'].includes(next))this.data.requests.filter(r=>r.offer===id&&(r.status==='Pendente'||next==='Cancelada'&&r.status==='Aceita')).forEach(r=>{r.status=next==='Cancelada'?'Cancelada':'Encerrada';this.notify(r.user,next==='Cancelada'?'A carona foi cancelada.':'As solicitações desta carona foram encerradas.','minhas-caronas');});if(next==='Em andamento'){o.started=new Date().toISOString();o.plannedKm=o.route?.km||null;o.routeSnapshot=o.route?JSON.parse(JSON.stringify(o.route)):null;o.consumption=o.vehicleSnapshot.consumption;o.fuelPrice=Number(extra.fuelPrice)||null;}
 if(next==='Concluída'){if(o.liveTrip){assert(this.confirmed(id).every(r=>r.boardingState!=='Aguardando'),'Registre todos os embarques.');extra={...extra,present:this.confirmed(id).filter(r=>r.boardingState==='Embarcou').map(r=>r.id)};}o.completed=new Date().toISOString();o.actualKm=positive(extra.actualKm,'Distância realizada');this.confirmed(id).forEach(r=>{r.present=Boolean(extra.present?.includes(r.id));});}o.status=next;this.confirmed(id).forEach(r=>this.notify(r.user,`Sua carona está ${next.toLowerCase()}.`,'minhas-caronas'));});}
 fuel(user,values,id){return this.transaction(()=>{assert(this.data.vehicles.some(v=>v.id===values.vehicle&&v.owner===user&&!v.removed),'Selecione um veículo.');assert(validDate(values.date)&&new Date(values.date)<=new Date(),'Informe uma data válida, não futura.');const liters=positive(values.liters,'Litros'),total=money(positive(values.total,'Valor total'));const old=this.data.fuel.find(f=>f.id===id);if(id)assert(old?.owner===user,'Registro indisponível.');const f={...values,liters,total,id:id||uid(),owner:user};if(old)Object.assign(old,f);else this.data.fuel.push(f);return f;});}
 priceFor(r,o){return r?.quotedPrice??o.price;}
 conversationFor(user,id){
  const request=this.data.requests.find(r=>r.id===id);
  const offer=this.data.offers.find(o=>o.id===request?.offer);
  if(!offer||![offer.owner,request.user].includes(user))return null;
  const messages=(this.data.messages||[]).filter(m=>m.request===id);
  if(request.status!=='Aceita'&&!messages.length)return null;
  const driver=user===offer.owner;
  return {request,offer,messages,driver,
   recipient:driver?request.user:offer.owner,
   name:driver?request.name||'Passageiro':offer.driverName||'Motorista',
   open:request.status==='Aceita'&&(['Aberta','Fechada','Em andamento'].includes(offer.status)||request.balance>0)};
 }
 conversations(user){
  const offerIds=new Set(this.data.offers.filter(o=>o.owner===user).map(o=>o.id));
  return this.data.requests.filter(r=>r.user===user||offerIds.has(r.offer))
   .map(r=>this.conversationFor(user,r.id)).filter(chat=>chat&&(chat.open||chat.messages.length))
   .sort((a,b)=>(b.messages.at(-1)?.at||'').localeCompare(a.messages.at(-1)?.at||''));
 }
 sendMessage(user,id,value){
  return this.transaction(()=>{
   const chat=this.conversationFor(user,id);
   assert(chat?.open,'Esta conversa não está disponível para novas mensagens.');
   const body=String(value??'').trim();
   assert(body.length>0&&body.length<=600,'Escreva uma mensagem de até 600 caracteres.');
   const message={id:uid(),request:id,from:user,to:chat.recipient,body,at:new Date().toISOString()};
   (this.data.messages??=[]).push(message);
   const route=`mensagens/${id}`;
   if(!this.data.notifications.some(n=>n.user===chat.recipient&&n.route===route&&!n.read))
    this.notify(chat.recipient,'Você tem uma nova mensagem sobre sua carona.',route);
   return message;
  });
 }
 readConversation(user,id){
  const chat=this.conversationFor(user,id);
  if(!chat)return;
  const unread=chat.messages.filter(m=>m.to===user&&!m.readAt);
  const notices=this.data.notifications.filter(n=>n.user===user&&n.route===`mensagens/${id}`&&!n.read);
  if(!unread.length&&!notices.length)return;
  this.transaction(()=>{
   const now=new Date().toISOString();
   unread.forEach(m=>{m.readAt=now;});
   notices.forEach(n=>{n.read=true;});
  });
 }
 reviewTarget(user,id){
  const request=this.data.requests.find(r=>r.id===id&&r.present);
  const offer=this.data.offers.find(o=>o.id===request?.offer&&o.status==='Concluída');
  if(!offer||![offer.owner,request.user].includes(user))return null;
  return {offer,request,name:user===offer.owner?request.name||'Passageiro':offer.driverName||'Motorista'};
 }
 rideReview(user,id){
  return (this.data.rideReviews||[]).find(r=>r.author===user&&r.request===id);
 }
 saveRideReview(user,id,rating,comment){
  this.transaction(()=>{
   assert(this.reviewTarget(user,id),'Somente participantes presentes podem avaliar esta viagem.');
   const score=Number(rating),text=String(comment??'').trim();
   assert(Number.isInteger(score)&&score>=1&&score<=5,'Escolha uma nota de 1 a 5.');
   assert(text.length<=300,'Use até 300 caracteres no comentário.');
   const previous=this.rideReview(user,id);
   const details={score,comment:text,updated:new Date().toISOString()};
   if(previous)Object.assign(previous,details);
   else (this.data.rideReviews??=[]).push({author:user,request:id,...details});
  });
 }
 removeRideReview(user,id){
  this.transaction(()=>{
   assert(this.reviewTarget(user,id)&&this.rideReview(user,id),'Avaliação indisponível.');
   this.data.rideReviews=this.data.rideReviews.filter(r=>r.author!==user||r.request!==id);
  });
 }
 setPaymentTerms(user,id,mode,recipient){
  return this.transaction(()=>{
   const offer=this.data.offers.find(o=>o.id===id&&o.owner===user);
   assert(offer&&['Aberta','Fechada'].includes(offer.status),'A forma de pagamento fica fixa após a partida.');
   const terms=paymentTerms(mode,recipient);
   if(JSON.stringify(terms)===JSON.stringify(paymentTerms(offer.paymentMode,offer.pixRecipient)))return;
   Object.assign(offer,terms);
   const label=mode==='pix'?'Pix por QR Code no CarCesar':'pagamento combinado por fora';
   for(const r of this.data.requests.filter(r=>r.offer===id&&['Pendente','Aceita'].includes(r.status)))
    this.notify(r.user,`A forma de pagamento da sua carona mudou para ${label}.`,`carona/${id}`);
  });
 }
 pixCharge(user,id){
  const request=this.data.requests.find(r=>r.id===id&&r.user===user);
  const offer=this.data.offers.find(o=>o.id===request?.offer);
  assert(request&&offer?.paymentMode==='pix'&&this.charge(request)>0,'Pix indisponível para esta carona.');
  assert(!this.paymentReports(id).some(r=>r.status==='Em análise'),'Aguarde a conferência do pagamento informado.');
  const amount=this.charge(request)-this.paid(id);
  const reference='CC'+id.replace(/[^a-z0-9]/gi,'').toUpperCase().slice(0,15)+amount.toString(36).toUpperCase();
  return {amount,reference,name:offer.pixRecipient.name,payload:pixPayload(offer.pixRecipient,amount,reference)};
 }
 setFuelReference(user,id,value){
  this.transaction(()=>{
   const o=this.data.offers.find(offer=>offer.id===id&&offer.owner===user);
   assert(o&&['Aberta','Fechada'].includes(o.status),'Esta viagem não pode mais ser alterada.');
   const rate=money(positive(value,'Preço do litro'));
   assert(Number.isSafeInteger(rate)&&rate>0,'Informe um preço por litro válido.');
   o.fuelPrice=rate/100;
  });
 }
 changePendingPrice(user,id,value){
  return this.transaction(()=>{
   const r=this.data.requests.find(request=>request.id===id);
   const o=this.data.offers.find(offer=>offer.id===r?.offer);
   assert(o?.owner===user&&o.status==='Aberta'&&r.status==='Pendente',
     'Só é possível alterar o preço de um pedido pendente.');
   const price=money(positive(value,'Preço'));
   assert(Number.isSafeInteger(price)&&price>0,'Informe um preço válido de pelo menos R$ 0,01.');
   const oldPrice=this.priceFor(r,o);
   assert(price!==oldPrice,'Informe um valor diferente do atual.');
   r.quotedPrice=price;
   this.notify(r.user,`O preço do seu pedido mudou de ${brl.format(oldPrice/100)} para ${brl.format(price/100)}.`,`carona/${o.id}`);
   return price;
  });
 }
 tripEstimate(o,candidate){
  const members=this.planningMembers(o);
  const revenue=members.reduce((sum,r)=>sum+this.priceFor(r,o),0);
  const base=this.planningRoute(o)?.km;
  const rate=Number(o.fuelPrice),consumption=Number(o.vehicleSnapshot?.consumption);
  const km=candidate?(Number.isFinite(base)&&Number.isFinite(candidate.detour)&&
   JSON.stringify(candidate.baseIds)===JSON.stringify(members.map(r=>r.id))?base+candidate.detour:null):base;
  const cost=km>0&&rate>0&&consumption>0&&[km,rate,consumption].every(Number.isFinite)?Math.round(km/consumption*rate*100):null;
  const totalRevenue=revenue+(candidate?this.priceFor(candidate,o):0);
  return {revenue:totalRevenue,cost,km,
   result:cost===null?null:totalRevenue-cost,
   minimum:candidate&&cost!==null?Math.max(1,cost-revenue+1):null};
 }
 charge(r){if(r.servidor)return r.original==null?0:r.original-r.dispensado;const o=this.data.offers.find(o=>o.id===r.offer);return o?.status==='Concluída'&&r.present?this.priceFor(r,o):0;}
 paid(id){const remoto=this.data.requests.find(r=>r.id===id&&r.servidor);if(remoto)return remoto.paid||0;return this.data.receipts.filter(p=>p.request===id).reduce((n,p)=>n+p.amount,0);}
 paymentReports(request){
  return (this.data.paymentReports||[]).filter(report=>report.request===request);
 }
 reportPayment(user,request,values){
  return this.transaction(()=>{
   const r=this.data.requests.find(r=>r.id===request&&r.user===user);
   assert(r&&this.charge(r)>0,'Cobrança indisponível.');
   const offer=this.data.offers.find(o=>o.id===r.offer);
   const amount=this.#paymentAmount(r,values.amount,values.date);
   const reference=String(values.reference??'').trim();
   assert(reference.length>=3&&reference.length<=80,'Informe uma referência de 3 a 80 caracteres.');
   const previous=this.paymentReports(request);
   assert(!previous.some(report=>report.status==='Em análise'),'Já existe um pagamento em análise para esta carona.');
   assert(!previous.some(report=>report.status==='Confirmado'&&report.reference.toLowerCase()===reference.toLowerCase()),'Esta referência já foi confirmada nesta cobrança.');
   const report={id:uid(),request,amount,date:values.date,reference,status:'Em análise',created:new Date().toISOString()};
   (this.data.paymentReports??=[]).unshift(report);
   this.notify(offer.owner,'Um passageiro informou um pagamento.','recebimentos');
   return report;
  });
 }
 reviewPayment(user,id,approve,reason=''){
  return this.transaction(()=>{
   const report=(this.data.paymentReports||[]).find(report=>report.id===id);
   const r=this.data.requests.find(r=>r.id===report?.request);
   const offer=this.data.offers.find(o=>o.id===r?.offer);
   assert(offer?.owner===user&&report?.status==='Em análise'&&this.charge(r)>0,'Pagamento indisponível para análise.');
   if(approve){
    const receipt=this.#writeReceipt(user,r,report.amount/100,report.date);
    receipt.paymentReport=id;
    report.status='Confirmado';
   }else{
    reason=String(reason).trim();
    assert(reason.length>=3&&reason.length<=240,'Informe um motivo de 3 a 240 caracteres.');
    report.reason=reason;
    report.status='Recusado';
   }
   report.reviewed=new Date().toISOString();
   this.notify(r.user,approve?'Seu pagamento foi confirmado.':'Seu pagamento precisa de correção.','pagamentos');
   return report;
  });
 }
 #paymentAmount(r,amount,date,credit=0){
  const cents=money(positive(amount,'Valor'));
  assert(Number.isSafeInteger(cents)&&cents>0,'Informe um valor válido de pelo menos R$ 0,01.');
  assert(cents<=this.charge(r)-this.paid(r.id)+credit,'O recebimento não pode ultrapassar o saldo devido.');
  assert(validDate(date)&&new Date(date)<=new Date(),'Informe uma data válida, não futura.');
  return cents;
 }
 #writeReceipt(user,r,amount,date,previous){
  const cents=this.#paymentAmount(r,amount,date,previous?.amount||0);
  const record={id:previous?.id||uid(),owner:user,request:r.id,amount:cents,date,updated:new Date().toISOString()};
  if(previous)Object.assign(previous,record);else this.data.receipts.push(record);
  if(this.paid(r.id)>=this.charge(r))r.tripReleased=true;
  return record;
 }
 receipt(user,request,amount,date,id){
  return this.transaction(()=>{
   const r=this.data.requests.find(r=>r.id===request);
   const o=this.data.offers.find(o=>o.id===r?.offer);
   assert(o?.owner===user&&this.charge(r)>0,'Cobrança indisponível.');
   const previous=this.data.receipts.find(p=>p.id===id);
   if(id)assert(previous?.owner===user&&previous.request===request,'Recebimento indisponível.');
   assert(!previous?.paymentReport,'Um pagamento confirmado na análise não pode ser editado aqui.');
   return this.#writeReceipt(user,r,amount,date,previous);
  });
 }
 remove(user,collection,id){
  this.transaction(()=>{
   assert(['fuel','receipts'].includes(collection),'Operação inválida.');
   const record=this.data[collection].find(x=>x.id===id&&x.owner===user);
   assert(record,'Registro indisponível.');
   assert(!record.paymentReport,'Um pagamento confirmado na análise não pode ser excluído aqui.');
   this.data[collection]=this.data[collection].filter(x=>x.id!==id);
  });
 }
 cost(o){const distance=o.actualKm||o.plannedKm;return distance>0&&o.consumption>0&&o.fuelPrice>0?Math.round(distance/o.consumption*o.fuelPrice*100):null;}
}
// Os dois critérios usam a mesma ordenação estável, inclusive para pedidos sem coordenadas.
const criteriosDePlanejamento={
 proximidade:(pedido,contexto)=>pedido.point&&contexto.referencia?contexto.distancia(pedido.point,contexto.referencia):Infinity,
 desvio:pedido=>pedido.detour??Infinity
};
function ordenarPedidos(pedidos,criterio,contexto){
 return pedidos.sort((a,b)=>criterio(a,contexto)-criterio(b,contexto)||a.created.localeCompare(b.created)||a.id.localeCompare(b.id));
}
async function melhorInsercao(pontos,parada,kmBase,calcular){
 let melhor=null;
 for(let i=1;i<pontos.length;i++){
  const rota=await calcular([...pontos.slice(0,i),parada,...pontos.slice(i)]);
  const adicional=rota.km-kmBase;
  if(!melhor||adicional<melhor.adicional)melhor={adicional,posicao:i-1};
 }
 return melhor;
}
root.CarCesarDomain={criteriosDePlanejamento,ordenarPedidos,melhorInsercao,Repository,empty,uid,money,assert,direction,destination,stopAddress,paymentTerms,pixPayload};
})(typeof module==='object'?module.exports:globalThis);
