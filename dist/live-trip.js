(function(root){
  'use strict';
  function render({repo,user,id,esc,money,date,button,link,form,input,demo,reviewButton,restrito=false}){
    const offer=repo.data.offers.find(o=>o.id===id);
    const passengers=offer?repo.confirmed(id):[];
    const driver=offer?.owner===user;
    const own=passengers.find(r=>r.user===user);
    if(!offer||!driver&&!own)return '<p>Viagem indisponível.</p>';
    const phase=offer.liveTrip&&offer.status==='Concluída'&&passengers.some(r=>repo.unsettledTripPassenger(r))?
      'Encerramento e pagamentos':offer.status;
    const estado=offer.tripStatus||phase;
    const heading=`<div class="cc-live-banner"><span>${esc(estado)}</span>
      <h2>${esc(offer.origin)} → ${esc(offer.destination||offer.campus)}</h2>
      <p>${date(offer.date)} · ${esc(offer.time)} · ${esc(offer.driverName||'Motorista')}</p></div>`;
    if(!offer.liveTrip&&!(restrito&&offer.status==='Concluída')){
      return heading+(driver?`<p>O acompanhamento registra os embarques em sequência e mantém os participantes na viagem até resolver os pagamentos.</p>
        ${form('live-start',input('fuelPrice','Preço do litro (R$)',offer.fuelPrice||'','number','min="0.01" step="0.01"'),
          offer.status==='Em andamento'?'Ativar acompanhamento':'Iniciar viagem',offer.id)}`:'<p>Aguarde o motorista iniciar o acompanhamento da viagem.</p>');
    }
    if(offer.status==='Em andamento'){
      const next=passengers.find(r=>r.boardingState==='Aguardando');
      const list=`<ol class="cc-live-passengers">${passengers.map(r=>`<li>
        <strong>${esc(r.name||'Passageiro')}</strong><span>${esc(offer.direction==='from-campus'?offer.origin:r.boarding)}</span>
        <small>${esc(r.boardingState||'Aguardando')}</small>${driver&&offer.servidor&&r.boardingState!=='Aguardando'?button(r.boardingState==='Embarcou'?'live-board-no':'live-board-yes','Corrigir presença',r.id):''}</li>`).join('')}</ol>`;
      if(!driver)return heading+`<p class="cc-callout">${own.boardingState==='Embarcou'?
        'Você embarcou. Acompanhe a viagem e aguarde a chegada para pagar.':own.boardingState==='Não embarcou'?
          'O motorista registrou que você não embarcou.':'Aguarde o motorista confirmar seu embarque.'}</p>`+
        (own.boardingState==='Embarcou'?'':link('minhas-caronas','Voltar às minhas caronas'));
      return heading+list+(offer.servidor?button('trip-interrupt','Interromper viagem',offer.id):'')+(next?`<section class="cc-panel"><h3>Próximo embarque</h3><h2>${esc(next.name||'Passageiro')}</h2>
        <p>${esc(next.boarding)}</p><div class="cc-actions">${button('live-board-yes','Embarcou',next.id,'primary')}
        ${button('live-board-no','Não embarcou',next.id)}</div></section>`:
        form('live-finish',`<p>Todos os embarques foram registrados. Ao chegar, finalize para abrir o pagamento dos passageiros presentes.</p>
          ${input('actualKm','Distância percorrida (km)',offer.route?.km?.toFixed(1)||'','number','required min="0.1" step="0.1"')}`,
          'Finalizar viagem',offer.id));
    }
    if(offer.status!=='Concluída')return heading+'<p>Esta viagem foi encerrada.</p>';
    const payLabel=offer.paymentMode==='pix'?'Pix com QR Code':'Pagamento por fora';
    const payment=r=>{
      const balance=repo.charge(r)-repo.paid(r.id);
      const report=repo.paymentReports(r.id).find(row=>row.status==='Em análise');
      const released=!repo.unsettledTripPassenger(r);
      const ownPayment=r.user===user;
      return `<section class="cc-panel cc-live-payment"><h3>${esc(driver?r.name||'Passageiro':'Seu pagamento')}</h3>
        ${r.servidor?'<p>Valor original '+money(r.original)+' · Dispensado '+money(r.dispensado)+'</p>':''}<p>${payLabel} · Cobrado <strong>${money(repo.charge(r))}</strong> · Saldo <strong>${money(balance)}</strong></p>
        ${balance===0?'<p class="cc-callout">Pagamento confirmado. Acesso liberado.</p>':
          r.payLater==='Aceito'?'<p class="cc-callout">Pagamento posterior autorizado. O saldo continua em Meus pagamentos.</p>':''}
        ${report?`<p>Pagamento de ${money(report.amount)} em análise · ${date(report.date)} · ${esc(report.reference)}</p>
          ${driver?`<div class="cc-actions">${button('payment-confirm','Confirmar recebimento',report.id,'primary')}
          ${button('payment-reject','Recusar pagamento',report.id)}</div>`:'<p>Aguarde o motorista conferir o recebimento.</p>'}`:''}
        ${!released&&r.payLater==='Aguardando'?`<p class="cc-callout">Pedido para pagar depois aguardando o motorista.</p>
          ${driver?`<div class="cc-actions">${button('live-later-yes','Autorizar pagar depois',r.id,'primary')}
            ${button('live-later-no','Pedir pagamento agora',r.id)}</div>`:''}`:''}
        ${!released&&r.payLater==='Recusado'?'<p>O motorista solicitou o pagamento agora.</p>':''}
        ${ownPayment&&balance>0&&!report&&r.payLater!=='Aguardando'?`<div class="cc-actions">
          ${offer.paymentMode==='pix'?button('pix-payment','Pagar agora com Pix',r.id,'primary'):button('payment-report','Informar pagamento',r.id,'primary')}
          ${!released?button('live-pay-later','Pagar depois',r.id):''}</div>`:''}
        ${driver&&!report&&balance>0?button('receipt-form','Registrar pagamento recebido',r.id):''}${driver&&r.servidor&&balance>0?button('waive','Dispensar saldo',r.id):''}
        ${released&&!restrito&&!r.servidor?`<div class="cc-live-review"><h4>${driver?'Avaliar este passageiro':'Como foi sua carona?'}</h4>
          <p>${driver?'Conte como foi viajar com este passageiro.':'Avalie o motorista e a experiência da viagem.'} A avaliação é opcional.</p>
          ${reviewButton(r)}</div>`:''}
        ${ownPayment&&!released&&offer.paymentMode==='pix'&&!report&&r.payLater!=='Aguardando'?
          `<div class="cc-live-qr">${qr(repo,user,r.id,demo,esc)}</div>`:''}
      </section>`;
    };
    const relevant=driver?passengers.filter(r=>r.present):own?.present?[own]:[];
    const pending=driver?relevant.filter(r=>repo.unsettledTripPassenger(r)).length:repo.unsettledTripPassenger(own)?1:0;
    return heading+`<p class="cc-callout">${pending?
      driver?`Aguardando resolver ${pending} pagamento(s). Confira os recebimentos ou autorize pagar depois.`:
        'A viagem terminou. Pague agora ou peça autorização ao motorista para pagar depois.':
      restrito?'Viagem finalizada. Consulte o saldo abaixo.':'Viagem finalizada. Você já pode continuar usando o CarCesar.'}</p>`+
      relevant.filter(r=>!restrito||repo.charge(r)>repo.paid(r.id)).map(payment).join('')+(pending?'':link(driver?'ofertas':'minhas-caronas','Voltar ao site',true));
  }
  function qr(repo,user,id,demo,esc){
    try{
      const charge=repo.pixCharge(user,id);
      if(typeof qrcode!=='function')return '<p>Abra Pagar agora com Pix para tentar novamente.</p>';
      const code=qrcode(0,'M');
      code.addData(demo?'CARCESAR DEMONSTRACAO SEM PAGAMENTO':charge.payload,'Byte');
      code.make();
      return `<img class="cc-pix-qr" src="${code.createDataURL(4,16)}" alt="QR Code Pix da carona">
        <p>${demo?'QR Code ilustrativo da demonstração.':'Abra seu banco e escaneie o QR Code para pagar.'}</p>
        ${demo?'':`<label>Pix Copia e Cola<input readonly class="cc-pix-code" value="${esc(charge.payload)}"></label>`}`;
    }catch{return '';}
  }
  root.CarCesarLiveTrip={render};
})(globalThis);
