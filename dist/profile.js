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
  Enderecos.perfil();
  document.querySelector('#avaliacoes-recebidas')?.remove();
  const secao=document.createElement('section');secao.id='avaliacoes-recebidas';
  const titulo=document.createElement('h2');titulo.textContent='Avaliações recebidas';secao.append(titulo);
  const recebidas=(CC.repo.data.rideReviews||[]).filter(r=>r.target===window.carcesarConta.id);
  if(!recebidas.length)secao.append('Nenhuma avaliação recebida.');
  for(const r of recebidas){const linha=document.createElement('p');linha.textContent=r.name+' · '+r.score+'/5 '+r.comment;secao.append(linha);}
  document.querySelector('#profile-page').append(secao);
  document.querySelector('#profile-feedback').textContent = '';
  document.querySelector('#profile-title').focus({preventScroll:true});
  window.scrollTo(0,0);
}
document.querySelector('#profile-email').readOnly = true;
document.querySelector('#profile-cancel').onclick = () => {
  fillProfile();
  document.querySelector('#avaliacoes-recebidas')?.remove();
  const secao=document.createElement('section');secao.id='avaliacoes-recebidas';
  const titulo=document.createElement('h2');titulo.textContent='Avaliações recebidas';secao.append(titulo);
  const recebidas=(CC.repo.data.rideReviews||[]).filter(r=>r.target===window.carcesarConta.id);
  if(!recebidas.length)secao.append('Nenhuma avaliação recebida.');
  for(const r of recebidas){const linha=document.createElement('p');linha.textContent=r.name+' · '+r.score+'/5 '+r.comment;secao.append(linha);}
  document.querySelector('#profile-page').append(secao);
  document.querySelector('#profile-feedback').textContent = 'Alterações descartadas.';
};
profileForm.addEventListener('submit',async event=>{
  event.preventDefault();
  const botao=profileForm.querySelector('[type=submit]');
  if(botao.disabled)return;
  const feedback=document.querySelector('#profile-feedback');
  botao.disabled=true;
  try {
    const atualizado=await apiConta('/api/perfil',{
      nome:document.querySelector('#profile-name').value,
      matricula:document.querySelector('#profile-academic').value,
      telefone:document.querySelector('#profile-phone').value
    });
    Object.assign(contaAtual,atualizado);
    Object.assign(profileData,{name:atualizado.nome,academic:atualizado.matricula,phone:atualizado.telefone});
    fillProfile(); feedback.textContent='Alterações salvas.';
  } catch(e){feedback.textContent=e.message;}
  finally{botao.disabled=false;}
});
