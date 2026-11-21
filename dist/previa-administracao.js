// Example accounts for the approval preview. The production administrator will use authenticated account records.
const accounts = [
  { name: 'Ana Silva', email: 'ana.silva@cesar.school', verified: true, profile: true, onboarding: true },
  { name: 'Bruno Costa', email: 'bruno.costa@cesar.school', verified: false, profile: false, onboarding: false },
  { name: 'Camila Rocha', email: 'camila.rocha@cesar.school', verified: true, profile: true, onboarding: false },
  { name: 'Daniel Melo', email: 'daniel.melo@cesar.school', verified: true, profile: true, onboarding: true, blocked: true },
  { name: 'Marina Lima', email: 'marina.lima@cesar.school', verified: true, profile: false, onboarding: false }
];

if(new URLSearchParams(location.search).has('demo')){
  document.querySelector('.brand').href='index.html?demo=motorista#roteiro';
  document.querySelector('.brand').setAttribute('aria-label','Voltar à demonstração do CarCesar');
}

const byId = id => document.getElementById(id);
const state = account => account.blocked ? 'Bloqueado' : account.verified ? 'Ativo' : 'E-mail pendente';
const classes = { Ativo: 'active', Bloqueado: 'blocked', 'E-mail pendente': 'pending' };
const dialog = byId('account-dialog');
let selected;

function render() {
  const query = byId('query').value.trim().toLocaleLowerCase('pt-BR');
  const filter = byId('filter').value;
  const rows = accounts.filter(account => (!filter || state(account) === filter) &&
    [account.name, account.email].some(value => value.toLocaleLowerCase('pt-BR').includes(query)));
  byId('total').textContent = accounts.length;
  byId('pending').textContent = accounts.filter(account => state(account) === 'E-mail pendente').length;
  byId('blocked').textContent = accounts.filter(account => account.blocked).length;
  byId('accounts').innerHTML = rows.map(account => {
    const status = state(account);
    return `<details name="account-list"><summary class="account"><span><strong>${account.name}</strong>
      <span class="account-email">${account.email}</span></span><span class="status ${classes[status]}">${status}</span><span aria-hidden="true">⌄</span></summary>
      <div class="account-data"><p>E-mail institucional: <strong>${account.verified ? 'Confirmado' : 'Aguardando confirmação'}</strong></p>
      <p>Perfil: <strong>${account.profile ? 'Completo' : 'Incompleto'}</strong></p>
      <p>Guia inicial: <strong>${account.onboarding ? 'Concluído' : 'Pendente'}</strong></p>
      ${account.history ? `<p class="account-history">Última ação nesta prévia: ${account.history}</p>` : ''}
      <button data-account="${accounts.indexOf(account)}">${account.blocked ? 'Reativar acesso' : 'Bloquear acesso'}</button></div></details>`;
  }).join('') || '<p class="empty">Nenhuma conta corresponde à busca.</p>';
}

byId('query').addEventListener('input', render);
byId('filter').addEventListener('change', render);
byId('accounts').addEventListener('click', event => {
  const button = event.target.closest('button[data-account]');
  if (!button) return;
  selected = accounts[Number(button.dataset.account)];
  const action = selected.blocked ? 'Reativar acesso' : 'Bloquear acesso';
  byId('dialog-title').textContent = action;
  byId('dialog-info').textContent = `Confirme a alteração para ${selected.name}.`;
  byId('confirm').textContent = action;
  dialog.showModal();
});
dialog.addEventListener('close', () => {
  if (dialog.returnValue === 'confirm' && selected) {
    selected.blocked = !selected.blocked;
    selected.history = selected.blocked ? 'Acesso bloqueado' : 'Acesso reativado';
    byId('announcement').textContent = selected.history + ' para ' + selected.name + '.';
    render();
  }
  selected = null;
  dialog.returnValue = '';
});
render();
