let progressoGuias = {};
async function carregarGuias() {
  progressoGuias = await apiConta('/api/perfil/guias');
}
function guiaEncerrado(guia) {
  return ['CONCLUIDO','DISPENSADO'].includes(progressoGuias[guia]?.situacao);
}
async function salvarGuia(guia, passo, situacao) {
  progressoGuias[guia] = await apiConta('/api/perfil/guias/'+guia, {passo,situacao});
}
function ligarLicao(guia, area, prefixo, total, passoAtual, desenhar) {
  const raiz = document.querySelector('#'+area+'-onboarding');
  const aviso = raiz.querySelector('[data-feedback-guia]');
  let salvando = false;
  async function registrar(passo, situacao) {
    if (salvando) return;
    salvando = true;
    aviso.textContent = '';
    try {
      await salvarGuia(guia,passo,situacao);
      if (raiz.hidden) return;
      if (situacao === 'EM_ANDAMENTO') desenhar(passo);
      else document.dispatchEvent(new CustomEvent('carcesar:onboarding-completed',{detail:{area}}));
    } catch (e) {aviso.textContent = e.message;}
    finally {salvando = false;}
  }
  raiz.querySelectorAll('[data-'+area+'-step]').forEach(botao => {
    botao.onclick = () => registrar(Number(botao.getAttribute('data-'+area+'-step')),'EM_ANDAMENTO');
  });
  raiz.querySelector('#'+prefixo+'lesson-next').onclick = () => {
    const passo = passoAtual();
    return passo === total-1 ? registrar(passo,'CONCLUIDO') : registrar(passo+1,'EM_ANDAMENTO');
  };
  raiz.querySelector('#'+prefixo+'lesson-back').onclick = () => registrar(Math.max(0,passoAtual()-1),'EM_ANDAMENTO');
  raiz.querySelector('[data-pular]').onclick = () => registrar(passoAtual(),'DISPENSADO');
  raiz.querySelector('#review-'+area).onclick = () => desenhar(0);
}
