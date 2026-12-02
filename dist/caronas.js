const Caronas = (()=>{
  async function api(caminho='', metodo='GET', dados, chave) {
    const headers={};
    if(chave)headers['Idempotency-Key']=chave;
    if(dados)headers['Content-Type']='application/json';
    const r=await fetch('/api/caronas'+caminho,{method:metodo,cache:'no-store',headers,body:dados?JSON.stringify(dados):undefined});
    if(!r.ok){
      if(r.status===401||r.status===403)await conferirSessao();
      throw Error((await r.json().catch(()=>({}))).message||'Não foi possível concluir a operação.');
    }
    if(r.status!==204)return r.json().catch(()=>null);
  }
  function oferta(o){
    const v=o.veiculo;
    return {...o.detalhes,id:o.id,owner:o.dono,driverName:o.nome,status:o.situacao,price:o.centavos,
      direction:o.sentido,origin:o.origem,campus:o.campus,destination:o.destino,date:o.data,time:o.hora.slice(0,5),
      freeSeats:o.livres,revisao:o.revisao,route:o.percurso,fuelPrice:o.referencia,driverPhone:o.telefone,seats:o.vagas,originPoint:o.origemPonto,destinationPoint:o.destinoPonto,paymentMode:o.pagamento,approval:'Manual',
      vehicleSnapshot:v?{model:v.modelo,color:v.cor,plate:v.placa,consumption:v.consumo}:null,servidor:true};
  }
  let consulta=0, ultimoPainel='';
  async function carregar(repo,apenasMudancas=false){
    const vez=++consulta;
    const [painel,percursos,financeiro]=await Promise.all([api(),api("/viagens"),api("/pagamentos")]);
    if(vez!==consulta)return;
    const assinatura=JSON.stringify([painel,percursos,financeiro]);
    if(apenasMudancas&&assinatura===ultimoPainel)return false;
    ultimoPainel=assinatura;
    const ofertas=painel.ofertas.map(oferta);
    const porId=new Map(ofertas.map(o=>[o.id,o]));
    const pedidos=painel.pedidos.map(p=>{
      const o=porId.get(p.offer),volta=o.direction==='from-campus';
      return {...p,phone:painel.contatos[p.id],boarding:volta?o.origin:p.parada,dropoff:volta?p.parada:null,stopKind:volta?'dropoff':'pickup',servidor:true};
    });
    for(const o of ofertas){
      const membros=pedidos.filter(p=>p.offer===o.id&&p.order!=null).sort((a,b)=>a.order-b.order);
      o.selectionOrder=membros.map(p=>p.id);
      if(membros.some(p=>p.status==='Pendente')){
        o.selectionRoute={key:JSON.stringify([o.originPoint,o.destinationPoint,membros.map(p=>[p.id,p.point])]),route:o.route};
        o.route=null;
      }
    }
    repo.data.offers=[...repo.data.offers.filter(o=>!o.servidor),...ofertas];
    repo.data.requests=[...repo.data.requests.filter(r=>!r.servidor),...pedidos];
    await viagens(repo,percursos);
    await pagamentos(repo,financeiro);
    return true;
  }
  async function publicar(dados,id,chave){
    const pontos=[dados.originPoint,dados.destinationPoint];
    const rota=dados.route;
    const mesmaRota=rota?.points?.length===2&&pontos.every((p,i)=>p&&p.lat===rota.points[i]?.lat&&p.lon===rota.points[i]?.lon);
    const entrada={...dados,route:mesmaRota?rota:null,fuelPrice:dados.fuelPrice||null};
    return api(id?'/'+id:'',id?'PUT':'POST',entrada,chave);
  }
  async function situacao(repo,id,estado){
    await api('/'+id+'/situacao/'+estado,'PUT');
    await carregar(repo);
  }
  async function finalizar(repo,pedido,acao){
    await api('/'+pedido.offer+'/pedidos/'+pedido.id+'/'+acao,'PUT');
    await carregar(repo);
  }
  const solicitar=(id,parada,ponto,chave)=>api('/'+id+'/pedidos','POST',{parada,ponto},chave);
  async function planejar(repo,o,caminho,dados,metodo='PUT'){
    try {await api('/'+o.id+'/'+caminho,metodo,dados);}
    finally {await carregar(repo);}
  }
  const percurso=(o,rota)=>api('/'+o.id+'/percurso','PUT',{revisao:o.revisao,rota});
  async function pagamentos(repo,p){
    p??=await api('/pagamentos');
    for(const c of p.cobrancas){
      const r=repo.data.requests.find(r=>r.id===c.PEDIDO);if(!r)continue;
      Object.assign(r,{original:c.ORIGINAL,dispensado:c.DISPENSADO,paid:c.RECEBIDO,balance:c.SALDO,payLater:c.ADIAMENTO,waiverReason:c.MOTIVO});
    }
    repo.data.paymentReports=p.envios.map(e=>({id:e.ID,request:e.PEDIDO,amount:e.VALOR,date:e.DATA,reference:e.REFERENCIA,status:e.ESTADO,reason:e.MOTIVO,created:e.CRIADO,servidor:true}));
    repo.data.receipts=p.recebimentos.map(r=>({id:r.ID,request:r.PEDIDO,amount:r.VALOR,date:r.DATA,paymentReport:r.ENVIO,servidor:true}));
    repo.data.adjustments=p.ajustes.map(a=>({id:a.ID,receipt:a.RECEBIMENTO,amount:a.VALOR,reason:a.MOTIVO,at:a.CRIADO}));
  }
  async function pagar(repo,pedido,acao,dados={},chave=crypto.randomUUID()){
    await api('/pagamentos/'+pedido+'/'+acao,'POST',dados,chave);
    await carregar(repo);await comunicacao(repo);
  }
  async function viagens(repo,painel){
    painel??=await api('/viagens');repo.restrita=painel.restrita;
    for(const v of painel.viagens){
      const o=repo.data.offers.find(o=>o.id===v.OFERTA);if(!o)continue;
      Object.assign(o,{liveTrip:true,tripStatus:v.ESTADO,started:v.INICIADA,completed:v.ENCERRADA,actualKm:v.DISTANCIA,consumption:o.vehicleSnapshot?.consumption,plannedKm:o.route?.km});
    }
    for(const e of painel.embarques){
      const r=repo.data.requests.find(r=>r.id===e.PEDIDO);if(!r)continue;
      Object.assign(r,{boardingState:e.ESTADO,present:e.ESTADO==='Embarcou',tripReleased:e.LIBERADO});
    }
  }
  async function viagem(repo,o,acao,dados,chave){
    await api('/'+o.id+'/viagem/'+acao,acao.startsWith('embarques/')?'PUT':'POST',dados,chave);
    await carregar(repo);await comunicacao(repo);
  }
  async function comunicacao(repo){
    const dados=await api('/comunicacao');
    repo.data.notifications=[...repo.data.notifications.filter(n=>!n.servidor),...dados.avisos];
    repo.data.messages=[...(repo.data.messages||[]).filter(m=>!m.servidor),...dados.mensagens];
  }
  async function lerAvisos(repo,ids){await api('/avisos/lidos','PUT',ids);await comunicacao(repo);}
  async function lerConversa(repo,id){await api('/conversas/'+id+'/leitura','PUT');await comunicacao(repo);}
  async function mensagem(repo,id,texto,chave){await api('/conversas/'+id,'POST',{texto},chave);await comunicacao(repo);}
  async function avaliacoes(repo){
    repo.data.rideReviews=(await api('/avaliacoes')).map(r=>({...r,servidor:true}));
  }
  async function avaliar(repo,id,dados){
    await api('/avaliacoes/'+id,dados?'PUT':'DELETE',dados);await avaliacoes(repo);
  }
  async function importar(repo,linhas,lote){
    await api('/importacao','POST',linhas,lote);await carregar(repo);
  }
  return {importar,avaliar,avaliacoes,pagar,pagamentos,viagem,viagens,comunicacao,lerAvisos,lerConversa,mensagem,planejar,percurso,carregar,publicar,situacao,solicitar,finalizar};
})();
