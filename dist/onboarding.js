// Browser-local onboarding preference; replace with per-account API state on integration.
const passengerCompletionKey = 'carcesar.onboarding.passenger.v2.'+window.carcesarConta.id;
let passengerStep = 0;
let passengerCompleted = false;
let passengerReview = false;
try { passengerCompleted = localStorage.getItem(passengerCompletionKey) === 'complete'; } catch { /* Continue in memory when browser storage is unavailable. */ }
const passengerSteps = [
  {label:'Encontre seu caminho', title:'Uma carona que combina\ncom a sua rotina.', description:'Escolha ida ao campus ou volta do campus, informe a data e o campus. Na ida, indique seu embarque; na volta, diga onde quer desembarcar. Compare as caronas disponíveis.', tip:'Ida e volta são reservadas separadamente. A proximidade ordena as opções sem esconder caronas mais distantes.', visual:'search'},
  {label:'Escolha sua parada', title:'O encontro começa\nno lugar certo.', description:'Confira trajeto, horário, valor e vagas. Na ida, marque seu embarque. Na volta, encontre o motorista no campus e marque onde deseja descer.', tip:'Confira o ponto de encontro e o sentido da carona antes de solicitar sua vaga.', visual:'pin'},
  {label:'Solicite seu lugar', title:'Seu próximo passo?\nGarantir um lugar.', description:'Solicite uma vaga na carona escolhida. A confirmação pode ser automática ou depender da aprovação do motorista, conforme a oferta.', tip:'Solicitação pendente ainda não é vaga confirmada. Acompanhe a resposta em Minhas caronas.', visual:'request'},
  {label:'Acompanhe e embarque', title:'Tudo combinado.\nAgora é compartilhar.', description:'Em Minhas caronas, acompanhe a confirmação e a situação da viagem. Após a confirmação, você poderá consultar o contato do motorista e os dados do veículo.', tip:'Mudou de planos? Você pode desistir antes do início da viagem e liberar a vaga para outra pessoa.', visual:'confirmed'}
];
const pinDrawing = '<svg viewBox="0 0 420 210" fill="none" aria-hidden="true"><path d="M-20 155H150Q200 155 200 105V95Q200 55 245 55H450" stroke="#e2ddd4" stroke-width="42"/><path d="M-20 155H150Q200 155 200 105V95Q200 55 245 55H450" stroke="#b5aea2" stroke-dasharray="8 10"/><path d="M65 155H150Q200 155 200 105V95Q200 55 245 55H335" stroke="#ff6002" stroke-width="4"/><circle cx="65" cy="155" r="9" fill="#ff6002" stroke="#fff" stroke-width="4"/><path d="M335 15c-15 0-26 11-26 26 0 18 26 40 26 40s26-22 26-40c0-15-11-26-26-26z" fill="#ff6002"/><circle cx="335" cy="40" r="8" fill="#fff"/></svg>';
function passengerVisual(type) {
  if (type === 'search') return `<div class="lesson-map">${pinDrawing}<span class="map-caption">Seu caminho, na ida e na volta</span></div><div class="example-card search-example"><span class="example-icon">⌕</span><div><small>IDA OU VOLTA DO CAMPUS?</small><strong>Escolha seu sentido</strong></div><span class="example-arrow">↗</span><div class="example-filters"><span>◷ &nbsp; Data da carona</span><span>⌖ &nbsp; Seu campus</span></div></div>`;
  if (type === 'pin') return `<div class="lesson-map">${pinDrawing}<span class="boarding-tag"><span class="point"></span> Sua parada</span></div><div class="example-card boarding-example"><span class="example-icon">⌖</span><div><small>ANTES DE SOLICITAR</small><strong>Confira sua parada</strong><p>Encontro · Desembarque · Horário</p></div><span class="example-arrow">✓</span></div>`;
  if (type === 'request') return `<div class="request-graphic"><div class="request-person">Você</div><span class="request-line"></span><div class="request-car">↗</div><span class="request-line"></span><div class="request-person">Motorista</div></div><div class="example-card request-example"><div class="example-heading"><strong>Sua solicitação</strong><span class="pending-pill">Aguardando</span></div><div class="request-track"><span class="track-dot complete"></span><span>Pedido enviado</span><span class="track-dot"></span><span>Confirmação</span></div><p>Aprovação automática ou manual,<br>de acordo com a oferta.</p></div>`;
  return `<div class="confirmed-graphic"><span>✓</span><i></i><i></i><i></i></div><div class="example-card confirmed-example"><div class="example-heading"><strong>Carona confirmada</strong><span class="confirmed-pill">✓ Tudo certo</span></div><div class="example-driver"><span class="driver-avatar">↗</span><div><strong>Hora de combinar o encontro</strong><p>Contato e veículo disponíveis</p></div></div><div class="trip-track"><span class="current">Confirmada</span><span>Em andamento</span><span>Concluída</span></div></div>`;
}
function openPassengerOnboarding() {
  openAreas(false, false);
  document.querySelector('#area-page').hidden = true;
  document.querySelector('#passenger-onboarding').hidden = false;
  document.title = 'Boas-vindas, passageiro — CarCesar';
  passengerStep = 0;
  passengerReview = false;
  drawPassengerLesson();
  window.scrollTo(0, 0);
}
function drawPassengerLesson(focus = true) {
  const lesson = passengerSteps[passengerStep];
  const finished = passengerCompleted && !passengerReview;
  document.querySelector('#lesson-content').hidden = finished;
  document.querySelector('#lesson-complete').hidden = !finished;
  document.querySelectorAll('[data-passenger-step]').forEach((button, index) => {
    if (!finished && index === passengerStep) button.setAttribute('aria-current','step'); else button.removeAttribute('aria-current');
    button.classList.toggle('step-complete', finished || index < passengerStep);
  });
  document.querySelector('#lesson-step-count').textContent = finished ? 'TUDO PRONTO' : `PASSO ${String(passengerStep+1).padStart(2,'0')} DE 04`;
  document.querySelector('#lesson-progress').style.width = `${finished ? 100 : (passengerStep+1)*25}%`;
  if (!finished) {
    document.querySelector('#lesson-title').textContent = lesson.title;
    document.querySelector('#lesson-description').textContent = lesson.description;
    document.querySelector('#lesson-tip').textContent = lesson.tip;
    document.querySelector('#lesson-visual').innerHTML = passengerVisual(lesson.visual);
    document.querySelector('#lesson-back').disabled = passengerStep === 0;
    document.querySelector('#lesson-next').innerHTML = `${passengerStep === 3 ? 'Concluir' : 'Próximo passo'} <span aria-hidden="true">↗</span>`;
  }
  if (focus) {document.querySelector(finished ? '#lesson-complete-title' : '#lesson-title').focus({preventScroll:true});}
}
function finishPassengerLesson() {
  passengerCompleted = true;
  passengerReview = false;
  try {if(!window.CCDemo?.active)localStorage.setItem(passengerCompletionKey,'complete');} catch { /* In-memory preference remains active. */ }
  drawPassengerLesson();
  document.dispatchEvent(new CustomEvent('carcesar:onboarding-completed',{detail:{area:'passenger'}}));
}
document.querySelectorAll('[data-passenger-step]').forEach(button => button.addEventListener('click',()=>{
  // Revisiting a lesson does not erase the saved completion preference.
  passengerReview = true;
  passengerStep = Number(button.dataset.passengerStep);
  drawPassengerLesson();
}));
document.querySelector('#lesson-next').addEventListener('click',()=>{if(passengerStep===3) finishPassengerLesson(); else {passengerStep++;drawPassengerLesson();}});
document.querySelector('#lesson-back').addEventListener('click',()=>{if(passengerStep>0){passengerStep--;drawPassengerLesson();}});
document.querySelector('#review-passenger').addEventListener('click',()=>{passengerReview=true;passengerStep=0;drawPassengerLesson();});
