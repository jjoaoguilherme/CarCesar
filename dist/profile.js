const profileKeys = ['name','academic','phone','email'];
const demoProfile=window.CCDemo?.active?window.CCDemo:null;
const profileStorage=demoProfile?sessionStorage:localStorage;
const profileKey=demoProfile?'carcesar.demo.profile.'+demoProfile.user:'carcesar.profile.v1';
let profileData = demoProfile?{...demoProfile.profile}:{name:'',academic:'',phone:'',email:''};
try { const saved = JSON.parse(profileStorage.getItem(profileKey)); if(saved && typeof saved === 'object') profileKeys.forEach(k => {if(typeof saved[k] === 'string') profileData[k] = saved[k];}); } catch {}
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
  if(!profileData.email && email) profileData.email = email;
  fillProfile();
  document.querySelector('#profile-feedback').textContent = '';
  document.querySelector('#profile-title').focus({preventScroll:true});
  window.scrollTo(0,0);
}
profileForm.addEventListener('input',()=>{document.querySelector('#profile-change-status').textContent='Você tem alterações não salvas.';document.querySelector('#profile-feedback').textContent='';});
document.querySelector('#profile-cancel').addEventListener('click',()=>{fillProfile();document.querySelector('#profile-feedback').textContent='Alterações descartadas.';});
profileForm.addEventListener('submit',event=>{
  event.preventDefault();
  const next = Object.fromEntries(profileKeys.map(k=>[k,document.querySelector(`#profile-${k}`).value.trim()]));
  const errors = {};
  if(next.name.split(/\s+/).length<2 || next.name.length<3) errors.name='Informe seu nome e sobrenome.';
  if(!next.academic) errors.academic='Informe sua identificação acadêmica.';
  if(!/^[+\d\s().-]+$/.test(next.phone) || !/^(?:55)?\d{10,11}$/.test(next.phone.replace(/\D/g,''))) errors.phone='Informe um telefone válido com DDD.';
  if(!/^[^\s@]+@cesar\.school$/i.test(next.email)) errors.email='Use seu e-mail com o domínio @cesar.school.';
  profileKeys.forEach(k=>{document.querySelector(`#profile-${k}-error`).textContent=errors[k] || '';document.querySelector(`#profile-${k}`).setAttribute('aria-invalid',String(Boolean(errors[k])));});
  if(Object.keys(errors).length){document.querySelector('#profile-feedback').textContent='Revise os campos indicados.';document.querySelector(`#profile-${Object.keys(errors)[0]}`).focus();return;}
  const emailChanged = next.email.toLowerCase() !== profileData.email.toLowerCase();
  profileData=next;
  let persisted=true;
  try {profileStorage.setItem(profileKey,JSON.stringify(profileData)); if(emailChanged&&!demoProfile) profileStorage.setItem('carcesar.profile.emailVerification','pending');} catch {persisted=false;}
  fillProfile();
  document.querySelector('#profile-feedback').textContent=(persisted?'Alterações salvas.':'Alterações mantidas nesta sessão. Não foi possível salvar neste navegador.')+(emailChanged?' Seu e-mail está pendente de confirmação.':'');
});
