const elemento = id => document.getElementById(id);
let contas = [];
let selecionada;
let titular;
const dialogo = elemento('account-dialog');
const status = conta => conta.bloqueado ? 'Bloqueado' : conta.confirmado ? 'Ativo' : 'E-mail pendente';
function criar(tag, texto, classe) {
  const no = document.createElement(tag);
  if (texto) no.textContent = texto;
  if (classe) no.className = classe;
  return no;
}
async function api(caminho, opcoes) {
  const res = await fetch(caminho,{cache:'no-store',...opcoes});
  if ([401,403].includes(res.status)) {
    document.querySelector('main').hidden = true;
    location.replace('/'); throw Error('Acesso restrito.');
  }
  if (!res.ok) throw Error((await res.json().catch(()=>({}))).message || 'Não foi possível consultar o servidor.');
  return res.status === 204 ? null : res.json();
}
function desenhar() {
  const busca = elemento('query').value.trim().toLocaleLowerCase('pt-BR');
  const situacao = elemento('filter').value;
  const lista = elemento('accounts');
  lista.replaceChildren();
  elemento('total').textContent = contas.length;
  elemento('pending').textContent = contas.filter(c=>!c.confirmado && !c.bloqueado).length;
  elemento('blocked').textContent = contas.filter(c=>c.bloqueado).length;
  for (const conta of contas) {
    if (situacao && situacao !== status(conta)) continue;
    if (![conta.nome,conta.email].some(v=>v.toLocaleLowerCase('pt-BR').includes(busca))) continue;
    const detalhes = criar('details');
    const resumo = criar('summary', '', 'account');
    const pessoa = criar('span');
    pessoa.append(criar('strong',conta.nome),criar('span',conta.email,'account-email'));
    resumo.append(pessoa, criar('span',status(conta),'status '+(conta.bloqueado?'blocked':conta.confirmado?'active':'pending')),criar('span','⌄'));
    const dados = criar('div','','account-data');
    dados.append(criar('p',conta.confirmado?'E-mail confirmado':'Aguardando confirmação de e-mail'));
    if (conta.id !== titular.id) {
      const botao = criar('button',conta.bloqueado?'Reativar acesso':'Bloquear acesso');
      botao.onclick = () => {
        selecionada = conta;
        elemento('dialog-title').textContent = botao.textContent;
        elemento('dialog-info').textContent = conta.nome+' · '+conta.email;
        elemento('erro-decisao').textContent = '';
        elemento('decisao').reset();
        dialogo.showModal();
        elemento('motivo').focus();
      };
      dados.append(botao);
    }
    dados.append(criar('p',conta.perfilCompleto?'Perfil completo':'Perfil incompleto'));
    const guias = criar('div');
    const historico = criar('div','','account-history');
    detalhes.addEventListener('toggle',async () => {
      if (!detalhes.open) return;
      historico.textContent = 'Carregando histórico…';
      try {
        const base = '/api/admin/contas/'+conta.id;
        const [progresso,acoes] = await Promise.all([api(base+'/guias'),api(base+'/historico')]);
        guias.replaceChildren(...['PASSAGEIRO','MOTORISTA'].map(area=>{
          const guia = progresso[area];
          const situacao = !guia?'Pendente':guia.situacao==='CONCLUIDO'?'Concluído':
            guia.situacao==='DISPENSADO'?'Dispensado':'Em andamento, passo '+(guia.passo+1);
          return criar('p','Guia do '+area.toLowerCase()+' · '+situacao);
        }));
        historico.replaceChildren(...acoes.map(a=>criar('p',
          new Date(a.instante).toLocaleString('pt-BR')+' · '+a.autor+' · '+(a.bloqueado?'Bloqueio':'Reativação')+' · '+a.motivo)));
        if (!acoes.length) historico.textContent = 'Nenhuma alteração de acesso registrada.';
      } catch (erro) {historico.textContent = erro.message;}
    });
    dados.append(guias,historico); detalhes.append(resumo,dados); lista.append(detalhes);
  }
  if (!lista.children.length) lista.append(criar('p','Nenhuma conta corresponde à busca.','empty'));
}
async function atualizar() {
  contas = await api('/api/admin/contas');
  desenhar();
}
elemento('query').oninput = desenhar;
elemento('filter').onchange = desenhar;
elemento('voltar').onclick = () => dialogo.close();
elemento('decisao').onsubmit = async e => {
  e.preventDefault();
  elemento('confirm').disabled = true;
  try {
    await api('/api/admin/contas/'+selecionada.id+'/situacao',{method:'PUT',headers:{'Content-Type':'application/json'},
      body:JSON.stringify({bloqueado:!selecionada.bloqueado,motivo:elemento('motivo').value})});
    await atualizar();
    dialogo.close();
    elemento('announcement').textContent = 'Acesso atualizado para '+selecionada.nome+'.';
  } catch (erro) {elemento('erro-decisao').textContent=erro.message;}
  finally {elemento('confirm').disabled=false;}
};
elemento('sair').onclick = async () => {
  try {await api('/api/acesso/logout',{method:'POST'}); location.replace('/');}
  catch (erro) {elemento('announcement').textContent=erro.message;}
};
async function iniciar() {
  try {
    titular = await api('/api/acesso/sessao');
    if (!titular.administrador || titular.bloqueado || !titular.confirmado) {location.replace('/');return;}
    await atualizar();
    document.querySelector('main').hidden=false;
  } catch (erro) {
    if (erro.message !== 'Acesso restrito.') {
      document.querySelector('main').hidden=false;
      elemento('announcement').textContent=erro.message+' Recarregue a página para tentar novamente.';
    }
  }
}
window.addEventListener('focus', () => {if (titular) iniciar();});
window.addEventListener('pageshow', e => {if(e.persisted) location.reload();});
iniciar();
