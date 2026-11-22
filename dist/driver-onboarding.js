// Independent browser-local preference; account synchronization belongs to the future API.
const driverCompletionKey = 'carcesar.onboarding.driver.v2.'+window.carcesarConta.id;
let driverStep = 0;
let driverCompleted = false;
let driverReview = false;
try { driverCompleted = localStorage.getItem(driverCompletionKey) === 'complete'; } catch { /* In-memory fallback. */ }
const driverSteps = [
  {label:'Cadastre seu veículo', title:'Seu carro. Novas\npossibilidades de conexão.', description:'Comece cadastrando modelo, placa, combustível, consumo médio e capacidade do veículo. Essas informações ajudam a organizar suas ofertas e estimar os custos do trajeto.', tip:'Ofereça apenas as vagas disponíveis para passageiros, respeitando a capacidade do veículo.', visual:'vehicle'},
  {label:'Publique sua carona', title:'Seu caminho pode\nser o de mais alguém.', description:'Escolha ida ou volta. Na ida, informe a origem e o campus de destino. Na volta, defina o encontro no campus e seu destino final. Depois, escolha horário, veículo, vagas e preço.', tip:'Publique cada trecho separadamente: ida e volta têm horários, vagas, preços e confirmações independentes.', visual:'publish'},
  {label:'Organize os pedidos', title:'Boas conexões começam\ncom tudo combinado.', description:'Acompanhe os pedidos na sua oferta. Na aprovação manual, aceite ou recuse as solicitações e confira as paradas. Feche a oferta quando não quiser receber novos pedidos.', tip:'A confirmação respeita o limite de vagas. Desistências antes do início liberam lugar para outros passageiros.', visual:'requests'},
  {label:'Siga a rota', title:'Paradas organizadas.\nTodo mundo a caminho.', description:'Revise os embarques da ida ou os desembarques da volta, conforme as solicitações da sua oferta. A rota é recalculada quando os participantes mudam. Ao iniciar, o trajeto previsto fica registrado; ao concluir, informe a distância real percorrida.', tip:'As recomendações de paradas não aprovam passageiros por você. Confira a rota e os participantes antes de sair.', visual:'route'},
  {label:'Registre os recebimentos', title:'Compartilhe o caminho.\nOrganize as contas.', description:'Os pagamentos são combinados diretamente entre estudantes. Registre os valores recebidos, acompanhe pendências e consulte custos e resultados no financeiro.', tip:'O CarCesar organiza os registros, mas não processa pagamentos. O preço da carona é fixo e definido por você.', visual:'payments'}
];
const driverCar = '<svg viewBox="0 0 420 130" fill="none" aria-hidden="true"><path d="M10 83h400" stroke="#ded8cd" stroke-width="40"/><path d="M10 83h400" stroke="#b7ad9d" stroke-dasharray="9 12"/><rect x="137" y="46" width="144" height="72" rx="24" fill="#ff6002"/><rect x="177" y="53" width="62" height="58" rx="12" fill="#fff4e9"/><path d="M190 62h34M190 102h34" stroke="#242320" stroke-width="8"/><rect x="150" y="42" width="22" height="5" rx="2" fill="#242320"/><rect x="150" y="117" width="22" height="5" rx="2" fill="#242320"/><path d="m337 72 11 11-11 11" stroke="#ff6002" stroke-width="3"/></svg>';
function driverVisual(type) {
  if (type === 'vehicle') return `<div class="driver-car-graphic">${driverCar}</div><div class="example-card driver-vehicle-example"><span class="example-icon">↗</span><div><small>MEUS VEÍCULOS</small><strong>O início de cada carona</strong></div><span class="example-arrow">+</span><div class="example-filters"><span>Modelo e placa</span><span>Consumo</span><span>Capacidade</span></div></div>`;
  if (type === 'publish') return `<div class="lesson-map">${pinDrawing}<span class="map-caption">Ida ou volta: escolha o caminho</span></div><div class="example-card driver-publish-example"><div class="example-heading"><strong>Uma nova carona</strong><span class="pending-pill">Sua oferta</span></div><div class="driver-offer-fields"><span>◷ Data e horário</span><span>⌖ Sentido, origem e destino</span><span>+ Vagas disponíveis</span><span>R$ Preço por pessoa</span></div><div class="driver-preview-label">Rota, combustível e viabilidade conferidos <span>✓</span></div></div>`;
  if (type === 'requests') return `<div class="request-graphic"><div class="request-person">Pedido</div><span class="request-line"></span><div class="request-car">✓</div><span class="request-line"></span><div class="request-person">Vaga</div></div><div class="example-card driver-request-example"><div class="example-heading"><strong>Solicitações da oferta</strong><span class="pending-pill">Acompanhe</span></div><div class="driver-status-row"><span class="driver-avatar">01</span><span>Pedido de participação</span><span class="pending-pill">Pendente</span></div><div class="driver-status-row"><span class="driver-avatar">02</span><span>Vaga confirmada</span><span class="confirmed-pill">Aceita</span></div></div>`;
  if (type === 'route') return `<div class="lesson-map">${pinDrawing}<span class="boarding-tag"><span class="point"></span> Paradas no caminho</span></div><div class="example-card driver-route-example"><div class="example-heading"><strong>Da saída até o destino final</strong><span class="example-arrow">↗</span></div><div class="trip-track"><span class="current">Revisar paradas</span><span>Iniciar viagem</span><span>Concluir</span></div><p>Rota prevista no início · Distância real ao final</p></div>`;
  return `<div class="driver-payment-graphic"><span>R$</span><div><small>CONTAS EM DIA</small><strong>Mais clareza a cada viagem.</strong></div></div><div class="example-card driver-payment-example"><div class="example-heading"><strong>Seus recebimentos</strong><span class="example-arrow">↗</span></div><div class="driver-status-row"><span>Pagamento a acompanhar</span><span class="pending-pill">Pendente</span></div><div class="driver-status-row"><span>Pagamento registrado</span><span class="confirmed-pill">Recebido</span></div></div>`;
}

function openDriverOnboarding() {
  openAreas(false, false);
  document.querySelector('#area-page').hidden = true;
  document.querySelector('#driver-onboarding').hidden = false;
  document.title = 'Boas-vindas, motorista — CarCesar';
  driverStep = 0;
  driverReview = false;
  drawDriverLesson();
  window.scrollTo(0, 0);
}
function drawDriverLesson(focus = true) {
  const lesson = driverSteps[driverStep];
  const finished = driverCompleted && !driverReview;
  document.querySelector('#driver-lesson-content').hidden = finished;
  document.querySelector('#driver-lesson-complete').hidden = !finished;
  document.querySelectorAll('[data-driver-step]').forEach((button, index) => {
    if (!finished && index === driverStep) button.setAttribute('aria-current','step'); else button.removeAttribute('aria-current');
    button.classList.toggle('step-complete', finished || index < driverStep);
  });
  document.querySelector('#driver-lesson-step-count').textContent = finished ? 'TUDO PRONTO' : `PASSO ${String(driverStep+1).padStart(2,'0')} DE 05`;
  document.querySelector('#driver-lesson-progress').style.width = `${finished ? 100 : (driverStep+1)*20}%`;
  if (!finished) {
    document.querySelector('#driver-lesson-title').textContent = lesson.title;
    document.querySelector('#driver-lesson-description').textContent = lesson.description;
    document.querySelector('#driver-lesson-tip').textContent = lesson.tip;
    document.querySelector('#driver-lesson-visual').innerHTML = driverVisual(lesson.visual);
    document.querySelector('#driver-lesson-back').disabled = driverStep === 0;
    document.querySelector('#driver-lesson-next').innerHTML = `${driverStep === 4 ? 'Concluir' : 'Próximo passo'} <span aria-hidden="true">↗</span>`;
  }
  if (focus) {document.querySelector(finished ? '#driver-lesson-complete-title' : '#driver-lesson-title').focus({preventScroll:true});}
}
function finishDriverLesson() {
  driverCompleted = true;
  driverReview = false;
  try {if(!window.CCDemo?.active)localStorage.setItem(driverCompletionKey,'complete');} catch { /* In-memory preference remains active. */ }
  drawDriverLesson();
  document.dispatchEvent(new CustomEvent('carcesar:onboarding-completed',{detail:{area:'driver'}}));
}
document.querySelectorAll('[data-driver-step]').forEach(button => button.addEventListener('click',()=>{
  // Revisiting a lesson does not erase the saved completion preference.
  driverReview = true;
  driverStep = Number(button.dataset.driverStep);
  drawDriverLesson();
}));
document.querySelector('#driver-lesson-next').addEventListener('click',()=>{if(driverStep===4) finishDriverLesson(); else {driverStep++;drawDriverLesson();}});
document.querySelector('#driver-lesson-back').addEventListener('click',()=>{if(driverStep>0){driverStep--;drawDriverLesson();}});
document.querySelector('#review-driver').addEventListener('click',()=>{driverReview=true;driverStep=0;drawDriverLesson();});
