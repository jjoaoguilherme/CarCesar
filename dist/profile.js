const profileKeys = ['name','academic','phone','email'];
const profileData = {
  name: window.carcesarConta.nome, academic: window.carcesarConta.matricula,
  phone: window.carcesarConta.telefone, email: window.carcesarConta.email
};
const profileForm = document.querySelector('#profile-form');
function fillProfile() {
  profileKeys.forEach(k => {const input = document.querySelector(`#profile-${k}`); input.value = profileData[k]; input.removeAttribute('aria-invalid'); document.querySelector(`#profile-${k}-error`).textContent = '';});
  document.querySelector('#profile-initials').textContent = profileData.name.trim().split(/\s+/).filter(Boolean).slice(0,2).map(n=>n[0]).join('').toUpperCase() || 'C';
  document.querySelector('#profile-change-status').textContent = 'Seus dados acompanham você nas duas áreas.';
}
function openProfile() {
  openAreas(false,false);
  document.querySelector('#area-page').hidden = true;
  document.querySelector('#profile-page').hidden = false;
  document.title = 'Meu perfil — CarCesar';

  fillProfile();
  document.querySelector('#profile-feedback').textContent = '';
  document.querySelector('#profile-title').focus({preventScroll:true});
  window.scrollTo(0,0);
}
profileForm.querySelectorAll('input').forEach(input => { input.readOnly = true; });
profileForm.querySelector('.profile-save').hidden = true;
profileForm.addEventListener('submit', event => event.preventDefault());
