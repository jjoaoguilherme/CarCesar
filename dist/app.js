const content = document.querySelector('#content');
const title = document.querySelector('#form-title');
const description = document.querySelector('#form-description');
const tabs = document.querySelector('.tabs');
let tela = 'login';
let emailDigitado = '';
let tokenRedefinicao = '';
let areaCarregada = false;
let enviando = false;
let contaAtual = null;

async function acesso(acao, dados) {
  const opcoes = dados === undefined ? {} : {
    method:'POST', headers:{'Content-Type':'application/json'}, body:JSON.stringify(dados)
  };
  const resposta = await fetch('/api/acesso/' + acao, {...opcoes, cache:'no-store'});
  if (resposta.status === 401 && acao === 'sessao') return null;
  if (!resposta.ok) {
    const erro = await resposta.json().catch(() => ({}));
    throw Error(erro.message || 'Não foi possível concluir. Tente novamente.');
  }
  return resposta.status === 204 || resposta.status === 202 ? null : resposta.json();
}

async function apiConta(caminho, dados) {
  const opcoes = dados === undefined ? {} : {method:'PUT', headers:{'Content-Type':'application/json'}, body:JSON.stringify(dados)};
  const resposta = await fetch(caminho, {cache:'no-store',...opcoes});
  if (!resposta.ok) {
    if (resposta.status===401 || resposta.status===403) await conferirSessao();
    const erro = await resposta.json().catch(()=>({}));
    throw Error(erro.message || 'Não foi possível salvar. Tente novamente.');
  }
  return resposta.json();
}
const titulos = {
  login:['Bom ter você aqui.', 'Entre na sua conta e encontre seu caminho.'],
  register:['Seu caminho começa aqui.', 'Crie sua conta com o e-mail da CESAR School.'],
  verify:['Confirme seu e-mail.', 'Digite o código que enviamos ao seu e-mail institucional.'],
  recover:['Esqueceu sua senha?', 'Informe seu e-mail institucional para recuperar o acesso.'],
  recovered:['Confira seu e-mail.', 'Se houver uma conta vinculada a esse e-mail, você receberá o link para redefinir a senha.'],
  reset:['Escolha uma nova senha.', 'Depois de salvar, entre novamente com sua nova senha.']
};
const campo = (nome, rotulo, tipo, auto, extra='') => `<div class="field"><label for="cc-auth-${nome}">${rotulo}</label>
  <div class="${tipo==='password'?'password-wrap':''}"><input id="cc-auth-${nome}" name="${nome}" type="${tipo}" autocomplete="${auto}" required ${extra}>
  ${tipo==='password'?'<button type="button" class="reveal" data-revelar aria-label="Mostrar senha">◉</button>':''}</div></div>`;
const botao = texto => `<button class="primary" type="submit">${texto}<span aria-hidden="true">↗</span></button>`;
const linkAcao = (acao,texto) => `<button type="button" class="text-button" data-acao="${acao}">${texto}</button>`;
const campoEmail = () => campo('email','E-mail institucional','email','username','maxlength="254" placeholder="seu.nome@cesar.school"');
const novaSenha = () => campo('senha','Nova senha','password','new-password','minlength="10" maxlength="128" placeholder="10 a 128 caracteres"');
function mostrarTela(modo, aviso='') {
  tela = modo;
  tabs.hidden = !['login','register'].includes(modo);
  document.querySelectorAll('[data-mode]').forEach(b => {
    b.classList.toggle('active', b.dataset.mode === modo);
    b.setAttribute('aria-pressed', String(b.dataset.mode === modo));
  });
  [title.textContent,description.textContent] = titulos[modo];
  let campos;
  switch (modo) {
    case 'login':
      campos = campoEmail()+campo('senha','Senha','password','current-password','maxlength="128"')+
        '<div class="form-options"><label class="remember"><input type="checkbox" name="lembrar">Lembrar meu e-mail</label>'+
        linkAcao('recover','Esqueci minha senha')+'</div>'+botao('Entrar na minha conta'); break;
    case 'register':
      campos = campo('nome','Nome e sobrenome','text','name','maxlength="150"')+
        campo('matricula','Matrícula','text','off','maxlength="50"')+
        campo('telefone','Telefone com DDD','tel','tel','maxlength="25"')+campoEmail()+novaSenha()+botao('Criar minha conta'); break;
    case 'verify':
      campos = campo('codigo','Código de oito dígitos','text','one-time-code','inputmode="numeric" pattern="[0-9]{8}" maxlength="8"')+
        botao('Confirmar e-mail')+linkAcao('reenvio','Reenviar código')+linkAcao('sair','Sair'); break;
    case 'recover': campos = campoEmail()+botao('Enviar link de recuperação')+linkAcao('login','Voltar para entrar'); break;
    case 'recovered': campos = linkAcao('login','Voltar ao login'); break;
    case 'reset': campos = novaSenha()+campo('repetir','Confirmar nova senha','password','new-password','maxlength="128"')+
      botao('Salvar nova senha')+linkAcao('recover','Solicitar outro link'); break;
  }
  content.innerHTML = '<form>'+campos+'<p class="error" role="status" aria-live="polite"></p></form>';
  const form = content.querySelector('form');
  if (form.elements.email) form.elements.email.value = emailDigitado;
  if (form.elements.lembrar) form.elements.lembrar.checked = Boolean(emailLembrado());
  informar(aviso);
}
function emailLembrado() {
  try {return localStorage.getItem('carcesar.email.lembrado') || '';} catch {return '';}
}
function informar(texto) {
  const aviso = content.querySelector('[role=status]');
  if (aviso) aviso.textContent = texto;
}
function notificarAbas() {
  try {localStorage.setItem('carcesar.acesso.mudou', crypto.randomUUID());} catch {}
}
async function sairDaConta() {
  try {
    await acesso('logout',{});
    notificarAbas();
    history.replaceState(null, '', location.pathname+'#entrar');
    location.reload();
  } catch {alert('Não foi possível sair. Confira sua conexão e tente novamente.');}
}
function carregarScript(nome) {
  return new Promise((ok,falha) => {
    const script = document.createElement('script');
    script.src = nome+'.js'; script.onload = ok;
    script.onerror = () => falha(Error('Não foi possível abrir a área. Recarregue a página.'));
    document.head.append(script);
  });
}
async function entrarNaArea(conta) {
  contaAtual = conta;
  if (!conta.confirmado && !conta.bloqueado) {mostrarTela('verify');return;}
  window.carcesarConta = conta;
  await carregarScript('guias');
  for (const nome of ['onboarding','driver-onboarding','enderecos','profile','domain','garagem','caronas','finance-trends','vendor/qrcode','live-trip','workspace','tour'])
    await carregarScript(nome);
  if (!conta.bloqueado) {
    await Caronas.viagens(CC.repo);
    if(!CC.repo.restrita)await carregarGuias();
  }
  areaCarregada = true;
  route();
}
content.addEventListener('submit', async evento => {
  evento.preventDefault();
  if (enviando) return;
  enviando = true;
  const form = evento.target;
  const dados = Object.fromEntries(new FormData(form));
  if (dados.email) emailDigitado = dados.email.trim();
  const bot = form.querySelector('[type=submit]');
  if (bot) bot.disabled = true;
  informar('');
  try {
    if (tela === 'login' || tela === 'register') {
      const login = tela === 'login';
      const conta = await acesso(login?'login':'cadastro',dados);
      if (login) {
        try {
          if (dados.lembrar) localStorage.setItem('carcesar.email.lembrado', conta.email);
          else localStorage.removeItem('carcesar.email.lembrado');
        } catch {}
      }
      notificarAbas();
      await entrarNaArea(conta);
    } else if (tela === 'verify') {
      const conta = await acesso('confirmacao',dados);
      notificarAbas();
      await entrarNaArea(conta);
    } else if (tela === 'recover') {
      await acesso('recuperacao',dados); mostrarTela('recovered');
    } else if (tela === 'reset') {
      if (dados.senha !== dados.repetir) throw Error('As senhas precisam ser iguais.');
      await acesso('redefinicao',{token:tokenRedefinicao,senha:dados.senha});
      tokenRedefinicao = ''; notificarAbas(); mostrarTela('login','Senha atualizada. Entre com sua nova senha.');
    }
  } catch (erro) {informar(erro.message);}
  finally {enviando = false; if (bot) bot.disabled = false;}
});
document.addEventListener('click', async evento => {
  const btn = evento.target.closest('button');
  if (!btn || enviando) return;
  if (btn.hasAttribute('data-revelar')) {
    const senha = btn.previousElementSibling;
    senha.type = senha.type === 'password'?'text':'password';
    btn.setAttribute('aria-label',senha.type==='password'?'Mostrar senha':'Ocultar senha');
    return;
  }
  const acao = btn.dataset.mode || btn.dataset.acao;
  if (!acao) return;
  if (acao === 'sair') {await sairDaConta();return;}
  if (acao === 'reenvio') {
    btn.disabled = true;
    try {await acesso('reenvio',{}); informar('Enviamos um novo código.');}
    catch (erro) {informar(erro.message);}
    finally {btn.disabled=false;}
    return;
  }
  emailDigitado = content.querySelector('[name=email]')?.value.trim() || emailDigitado;
  mostrarTela(acao);
});
window.addEventListener('hashchange', async () => {
  if (areaCarregada && await conferirSessao()) route();
});
window.addEventListener('storage', e => {if (e.key==='carcesar.acesso.mudou' && tela!=='reset') location.reload();});
async function conferirSessao() {
  if (!contaAtual) return false;
  try {
    const atual = await acesso('sessao');
    if (atual && atual.id === contaAtual.id && atual.confirmado === contaAtual.confirmado &&
        atual.bloqueado === contaAtual.bloqueado && atual.administrador === contaAtual.administrador) return true;
    location.reload();
  } catch {
    if (areaCarregada) document.querySelector('#area-feedback').textContent = 'Não foi possível consultar a sessão. Confira sua conexão.';
  }
  return false;
}
window.addEventListener('focus', conferirSessao);
window.addEventListener('pageshow', evento => {if (evento.persisted) location.reload();});
async function iniciarAcesso() {
  emailDigitado = emailLembrado();
  if (location.hash.startsWith('#redefinir/')) {
    tokenRedefinicao = location.hash.slice('#redefinir/'.length);
    history.replaceState(null,'',location.pathname+'#redefinir');
    mostrarTela('reset'); return;
  }
  try {
    const conta = await acesso('sessao');
    if (conta) await entrarNaArea(conta);
    else mostrarTela('login');
  } catch (erro) {mostrarTela('login',erro.message);}
}
iniciarAcesso();
function openAreas(focus = true, navigate = true) {
  document.querySelector('#profile-page').hidden = true;
  document.querySelector('#workspace-page').hidden = true;

  document.querySelectorAll('#access-page input[type="password"], #access-page input[name="password"], #access-page input[name="confirm"]').forEach(input => { input.value = ''; });
  document.querySelector('#access-page').hidden = true;
  document.querySelector('#area-page').hidden = false;
  document.querySelector('#passenger-onboarding').hidden = true;
  document.querySelector('#driver-onboarding').hidden = true;
  document.querySelector('header .school').hidden = true;
  document.body.classList.add('choosing-area');
  if (!document.querySelector('.account-actions')) {
    const actions = document.createElement('div');
    actions.className = 'account-actions';
    actions.innerHTML = '<a href="#notificacoes" aria-label="Notificações">Notificações</a><a class="cc-header-switch" href="#escolher-area">Trocar área</a><a class="account-label" href="#perfil" aria-label="Abrir meu perfil"><span class="account-avatar" aria-hidden="true">C</span> Meu perfil</a><button type="button" id="sign-out">Sair <span aria-hidden="true">↗</span></button>';
    if (contaAtual.administrador && !contaAtual.bloqueado)
      actions.insertAdjacentHTML('afterbegin','<a href="administracao.html">Administração</a>');
    if (contaAtual.bloqueado) actions.querySelectorAll('a').forEach(a=>a.remove());
    document.querySelector('header').append(actions);
    actions.querySelector('#sign-out').addEventListener('click', sairDaConta);
  }
  if (navigate && location.hash !== '#escolher-area') location.hash = 'escolher-area';
  document.title = 'Escolha sua área — CarCesar';
  if (focus) { document.querySelector('#area-title').focus({preventScroll:true}); window.scrollTo(0,0); }
}
function updateAreaSelection() {
  const selected = document.querySelector('input[name="area"]:checked');
  const button = document.querySelector('#area-continue');
  button.disabled = !selected;
  button.innerHTML = `${selected ? `Continuar como ${selected.value === 'passenger' ? 'passageiro' : 'motorista'}` : 'Escolha uma opção'} <span aria-hidden="true">↗</span>`;
  document.querySelector('#area-feedback').textContent = '';
}
document.querySelector('#area-form').addEventListener('change', updateAreaSelection);
document.querySelector('#area-form').addEventListener('submit', async event => {
  event.preventDefault();
  const selected = document.querySelector('input[name="area"]:checked');
  if (!selected) return;
  try {await carregarGuias();} catch(e) {document.querySelector('#area-feedback').textContent=e.message;return;}
  CC.setArea(selected.value);
  if (selected.value === 'passenger') { location.hash = guiaEncerrado('PASSAGEIRO') ? 'buscar' : 'boas-vindas-passageiro'; return; }
  location.hash = guiaEncerrado('MOTORISTA') ? 'ofertas' : 'boas-vindas-motorista';
  document.dispatchEvent(new CustomEvent('carcesar:area-selected', {detail:{area:selected.value}}));
});
async function route() {
  if(contaAtual.bloqueado){ CC.abrirRestrito(); return; }
  await Caronas.viagens(CC.repo);
  if(CC.repo.restrita){
    await Caronas.carregar(CC.repo);await Caronas.comunicacao(CC.repo);
    const caminho='viagem/'+CC.repo.restrita;
    CC.open(caminho);window.history.replaceState(null,'','#'+caminho);return;
  }
  await Caronas.avaliacoes(CC.repo);
  const rota = location.hash;
  const telaGaragem = ['veiculos','abastecimentos','criar','editar','ofertas','financeiro','tendencias-financeiras'];
  const destino=rota.slice(1).split(/[/?]/)[0];
  const usaGaragem=telaGaragem.includes(destino);
  const usaCaronas=['financeiro','tendencias-financeiras','criar','editar','ofertas','gerenciar','buscar','carona','minhas-caronas','viagens','viagem','mensagens','notificacoes','pagamentos','recebimentos'].includes(destino);
  if (usaGaragem||usaCaronas) {
    try {
      if(["criar","editar","buscar"].includes(destino)) await Enderecos.carregar();
      if(usaGaragem)await Garagem.carregar(CC.repo);
      if(usaCaronas){
        await Caronas.carregar(CC.repo);
        await Caronas.comunicacao(CC.repo);
        if(destino==='mensagens'&&rota.split('/')[1])await Caronas.lerConversa(CC.repo,rota.split('/')[1]);
      }
    }
    catch (erro) {
      if (location.hash !== rota) return;
      openAreas(false,false);
      document.querySelector('#area-feedback').textContent = erro.message+' Recarregue para tentar novamente.';
      return;
    }
    if (location.hash !== rota) return;
  }
  await Caronas.viagens(CC.repo);
  if(CC.repo.restrita)await Caronas.carregar(CC.repo);
  const required=CC.activeTripPath();
  if(required){CC.open(required);if(location.hash!=='#'+required)window.history.replaceState(null,'','#'+required);return;}
  document.body.classList.remove('cc-in-trip');
  if (CC.open(location.hash.slice(1))) return;
  if (location.hash === '#perfil') openProfile();
  else if (location.hash === '#escolher-area') openAreas(false);
  else if (location.hash === '#boas-vindas-passageiro') openPassengerOnboarding();
  else if (location.hash === '#boas-vindas-motorista') openDriverOnboarding();
  else openAreas(false);
}
