const content = document.querySelector('#content');
const title = document.querySelector('#form-title');
const description = document.querySelector('#form-description');
const tabs = document.querySelector('.tabs');
let mode = 'login';
let email = '';
let operation = 0;
const eye = '<svg width="18" height="18" viewBox="0 0 24 24" fill="none" aria-hidden="true"><path d="M2 12s4-7 10-7 10 7 10 7-4 7-10 7-10-7-10-7z" stroke="currentColor" stroke-width="1.5"/><circle cx="12" cy="12" r="3" stroke="currentColor" stroke-width="1.5"/></svg>';
function field(id, label, type, placeholder, hint = '', autocomplete = '') {
  const password = type === 'password';
  return `<div class="field"><label for="${id}">${label}</label>${password ? '<div class="password-wrap">' : ''}<input id="${id}" name="${id}" type="${type}" placeholder="${placeholder}" autocomplete="${autocomplete}" aria-describedby="${id}-hint ${id}-error" required>${password ? `<button class="reveal" type="button" aria-label="Mostrar ${label.toLowerCase()}" data-target="${id}" aria-pressed="false">${eye}</button></div>` : ''}<small id="${id}-hint">${hint}</small><small class="error" id="${id}-error" aria-live="polite"></small></div>`;
}
const submit = label => `<button class="primary" type="submit"><span>${label}</span><span class="arrow" aria-hidden="true">↗</span></button>`;
function render(next, focus = true) {
  document.querySelector('#profile-page').hidden = true;
  document.querySelector('#workspace-page').hidden = true;
  if (next === 'done') { openAreas(); return; }
  document.querySelector('#access-page').hidden = false;
  document.querySelector('#area-page').hidden = true;
  document.querySelector('#passenger-onboarding').hidden = true;
  document.querySelector('#driver-onboarding').hidden = true;
  document.querySelector('.account-actions')?.remove();
  document.querySelector('header .school').hidden = false;
  document.body.classList.remove('choosing-area');
  mode = next; operation++;
  tabs.hidden = !['login', 'register'].includes(mode);
  document.querySelectorAll('[data-mode]').forEach(button => { const active = button.dataset.mode === mode; button.classList.toggle('active', active); button.setAttribute('aria-pressed', String(active)); });
  const copy = {login:['Bom ter você aqui.', 'Entre na sua conta e encontre seu caminho.'], register:['Seu caminho começa aqui.', 'Crie sua conta com o e-mail da CESAR School.'], recover:['Esqueceu sua senha?', 'Vamos ajudar você a recuperar seu acesso.'], verify:['Confirme seu e-mail.', 'Mais um passo para fazer parte dessa conexão.'], recovered:['Confira seu e-mail.', 'Veja as instruções para recuperar seu acesso.'], done:['Tudo certo por aqui.', 'Seu próximo caminho começa aqui.']}[mode];
  title.textContent = copy[0]; description.textContent = copy[1];
  if (mode === 'login') content.innerHTML = `<form novalidate>${field('email','E-mail institucional','email','seu.nome@cesar.school','Use seu e-mail da CESAR School.','username')}${field('password','Senha','password','Digite sua senha','','current-password')}<div class="form-options"><label class="remember"><input type="checkbox" id="remember">Lembrar meu e-mail</label><button type="button" class="text-button" data-action="recover">Esqueci minha senha</button></div>${submit('Entrar na minha conta')}</form>`;
  if (mode === 'recover') content.innerHTML = `<form novalidate>${field('email','E-mail institucional','email','seu.nome@cesar.school','Informe o e-mail associado à sua conta.','email')}${submit('Enviar link de recuperação')}<button class="text-button back" type="button" data-action="login">← Voltar para entrar</button></form>`;
  if (mode === 'recovered' || mode === 'done') content.innerHTML = `<div class="success"><div class="success-icon" aria-hidden="true">✓</div><div class="status" role="status"><strong>${mode === 'done' ? 'Tudo pronto para continuar.' : 'Confira sua caixa de entrada.'}</strong>${mode === 'done' ? 'Uma só conta para pegar ou dar carona.' : 'Se houver uma conta vinculada a esse e-mail, você receberá as instruções para redefinir sua senha.'}</div><p>${mode === 'done' ? 'Conecte-se a quem compartilha o seu destino.' : 'Não encontrou? Confira também a pasta de spam.'}</p><button class="primary" data-action="login">Voltar ao login</button></div>`;
  const mailInput = document.querySelector('#email');
  if (mailInput) mailInput.value = email;
  if (mode === 'login') content.insertAdjacentHTML('beforeend',`<div class="cc-demo-entry">
    <strong>Experimente com caronas de exemplo</strong>
    <div><a href="?demo=motorista#ofertas">Testar como motorista</a><a href="?demo=passageiro#buscar">Testar como passageiro</a><a href="?demo=motorista#roteiro">Ver roteiro da demonstração</a></div>
    </div>`);
  content.querySelector('form')?.addEventListener('submit', onSubmit);
  if (focus) { title.tabIndex = -1; title.focus({preventScroll:true}); }
}
function fail(id, message) { const input = document.getElementById(id); input.setAttribute('aria-invalid', 'true'); document.getElementById(`${id}-error`).textContent = message; }
async function onSubmit(event) {
  event.preventDefault();
  const form = event.currentTarget;
  form.querySelectorAll('input').forEach(input=>{ input.removeAttribute('aria-invalid'); const error = document.getElementById(`${input.id}-error`); if(error) error.textContent=''; });
  const mail = form.querySelector('#email');
  if (mail) {email = mail.value.trim(); if (!/^[^\s@]+@cesar\.school$/i.test(email)) fail('email','Informe um e-mail institucional válido da CESAR School.');}
  const password = form.querySelector('#password');
  if (password && !password.value) fail('password','Digite sua senha.');
  const invalid = form.querySelector('[aria-invalid=true]');
  if (invalid) {invalid.focus(); return;}
  const button = form.querySelector('[type=submit]'); button.disabled = true; button.textContent = 'Aguarde…';
  const current = mode; const token = operation;
  const retainEmail = current !== 'login' || form.querySelector('#remember').checked;
  await new Promise(resolve=>setTimeout(resolve,650));
  if (token !== operation) return;
  if (!retainEmail) email='';
  render(current === 'recover' ? 'recovered' : 'done');
}
document.addEventListener('click', event => {
  const modeButton = event.target.closest('[data-mode]');
  if (modeButton?.dataset.mode === 'register') {location.href='previa-onboarding.html?integrado=1';return;}
  if (modeButton) {email = document.querySelector('#email')?.value.trim() || email; render(modeButton.dataset.mode);}
  const reveal = event.target.closest('.reveal');
  if (reveal) {const input = document.getElementById(reveal.dataset.target); const visible = input.type === 'password'; input.type = visible ? 'text' : 'password'; reveal.setAttribute('aria-pressed', String(visible)); reveal.setAttribute('aria-label', `${visible ? 'Ocultar' : 'Mostrar'} ${input.id === 'confirm' ? 'confirmar senha' : 'senha'}`);}
  const action = event.target.closest('[data-action]');
  if (action) {email = document.querySelector('#email')?.value.trim() || email;render(action.dataset.action);}
});
// Frontend navigation only. Replace with the authenticated session when the API is available.
function openAreas(focus = true, navigate = true) {
  document.querySelector('#profile-page').hidden = true;
  document.querySelector('#workspace-page').hidden = true;
  operation++;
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
    if(window.CCDemo?.active)actions.insertAdjacentHTML('afterbegin','<a href="#roteiro">Roteiro</a>');
    document.querySelector('header').append(actions);
    actions.querySelector('button').addEventListener('click', () => {
      document.querySelector('#area-form').reset();
      updateAreaSelection();
      if(window.CCDemo?.active)location.href='index.html#entrar';
      else location.hash = 'entrar';
    });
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
document.querySelector('#area-form').addEventListener('submit', event => {
  event.preventDefault();
  const selected = document.querySelector('input[name="area"]:checked');
  if (!selected) return;
  if(window.CCDemo?.active){
    location.href=selected.value==='passenger'?'?demo=passageiro#buscar':'?demo=motorista#ofertas';
    return;
  }
  CC.setArea(selected.value);
  if (selected.value === 'passenger') { location.hash = passengerCompleted ? 'buscar' : 'boas-vindas-passageiro'; return; }
  location.hash = driverCompleted ? 'ofertas' : 'boas-vindas-motorista';
  document.dispatchEvent(new CustomEvent('carcesar:area-selected', {detail:{area:selected.value}}));
});
function route() {
  const required=CC.activeTripPath();
  if(required){CC.open(required);if(location.hash!=='#'+required)window.history.replaceState(null,'','#'+required);return;}
  document.body.classList.remove('cc-in-trip');
  if (CC.open(location.hash.slice(1))) return;
  if (location.hash === '#perfil') openProfile();
  else if (location.hash === '#escolher-area') openAreas(false);
  else if (location.hash === '#boas-vindas-passageiro') openPassengerOnboarding();
  else if (location.hash === '#boas-vindas-motorista') openDriverOnboarding();
  else { document.title = 'CarCesar — Seu caminho, em boa companhia'; render('login', false); }
}
window.addEventListener('hashchange', route);
route();
