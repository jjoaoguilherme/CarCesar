// This flow demonstrates the screens. Institutional email delivery and account storage belong to the authenticated server.
const integrated = new URLSearchParams(location.search).get('integrado') === '1';
if(new URLSearchParams(location.search).has('demo')){
  document.querySelector('.brand').href='index.html?demo=motorista#roteiro';
  document.querySelector('#done a[href$="#boas-vindas-passageiro"]').href='index.html?demo=passageiro#boas-vindas-passageiro';
  document.querySelector('#done a[href$="#boas-vindas-motorista"]').href='index.html?demo=motorista#boas-vindas-motorista';
}
const byId = id => document.getElementById(id);
const register = byId('register');
const verify = byId('verify');
const profile = byId('profile');
const stages = [...document.querySelectorAll('.progress li')];
const panels = [...document.querySelectorAll('[data-step]')];
const institutional = /^[^\s@]+@cesar\.school$/i;
let name = '';
let email = '';
let code = '';
let expires = 0;

function show(step) {
  panels.forEach((panel, i) => { panel.hidden = i !== step; });
  stages.forEach((stage, i) => {
    stage.classList.toggle('done', i < step);
    if (i === step) stage.setAttribute('aria-current', 'step');
    else stage.removeAttribute('aria-current');
  });
  const heading = panels[step].querySelector('h2');
  heading.tabIndex = -1;
  heading.focus({ preventScroll: true });
}

function generateCode() {
  const random = crypto.getRandomValues(new Uint32Array(1))[0];
  const next = String(100000 + random % 900000);
  code = next === code ? String(next === '999999' ? 100000 : Number(next) + 1) : next;
  expires = Date.now() + 10 * 60 * 1000;
  byId('sample-code').textContent = code;
  verify.elements.code.value = '';
  byId('verify-error').textContent = '';
}

register.addEventListener('submit', event => {
  event.preventDefault();
  const candidate = register.elements.email.value.trim().toLowerCase();
  if (!institutional.test(candidate)) {
    byId('register-error').textContent = 'Use um endereço com domínio @cesar.school.';
    register.elements.email.focus();
    return;
  }
  byId('register-error').textContent = '';
  name = register.elements.name.value.trim();
  email = candidate;
  register.elements.password.value = '';
  byId('target-email').textContent = email;
  generateCode();
  show(1);
});

verify.addEventListener('submit', event => {
  event.preventDefault();
  const error = byId('verify-error');
  if (Date.now() > expires) {
    error.textContent = 'O código expirou. Gere outro para continuar.';
    return;
  }
  if (!code || verify.elements.code.value !== code) {
    error.textContent = 'Código incorreto. Confira os seis dígitos.';
    verify.elements.code.focus();
    return;
  }
  code = '';
  profile.elements.name.value = name;
  profile.elements.email.value = email;
  show(2);
});

byId('resend').addEventListener('click', () => {
  generateCode();
  verify.elements.code.focus();
});
byId('edit-email').addEventListener('click', () => {
  code = '';
  show(0);
  register.elements.email.focus();
});

profile.addEventListener('submit', event => {
  event.preventDefault();
  const phone = profile.elements.phone.value;
  if (!/^[+\d\s().-]+$/.test(phone) || !/^(?:55)?\d{10,11}$/.test(phone.replace(/\D/g, ''))) {
    byId('profile-error').textContent = 'Informe um telefone válido com DDD.';
    profile.elements.phone.focus();
    return;
  }
  if (integrated) {
    try {
      localStorage.setItem('carcesar.profile.v1', JSON.stringify({
        name: profile.elements.name.value.trim(),
        email,
        academic: profile.elements.academic.value.trim(),
        phone
      }));
      localStorage.setItem('carcesar.profile.emailVerification','demo-confirmed');
    } catch {
      byId('profile-error').textContent = 'Não foi possível salvar o perfil neste navegador.';
      return;
    }
  }
  byId('profile-error').textContent = '';
  show(3);
});
