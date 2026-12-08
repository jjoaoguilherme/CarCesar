const Enderecos = (() => {
  let salvos = [], campi = [];
  const base = '/api/perfil/enderecos';
  async function api(path = '', method = 'GET', body) {
    const r = await fetch(base + path, {method, cache:'no-store',
      headers: body ? {'Content-Type':'application/json'} : {}, body: JSON.stringify(body)});
    if (!r.ok) throw Error((await r.json().catch(()=>({}))).message || 'Não foi possível consultar os endereços.');
    if (r.status !== 204) return r.json();
  }
  async function carregar() { [salvos,campi] = await Promise.all([api(),api('/campi')]); }

  // Cada posição tem um nome estável para que os dois marcadores possam ser ajustados separadamente.
  function mapa(el, pontos, aoClicar, geometria) {
    let instancia, camada;
    function atualizar() {
      if (!el.isConnected) return;
      if (!instancia && window.L) {
        el.replaceChildren();
        instancia = L.map(el,{fadeAnimation:false,zoomAnimation:false,markerZoomAnimation:false}).setView([-8.055,-34.89],12);
        L.tileLayer('https://tile.openstreetmap.org/{z}/{x}/{y}.png',{maxZoom:19,attribution:'© OpenStreetMap contributors'}).addTo(instancia);
        camada=L.layerGroup().addTo(instancia);
        if (aoClicar) instancia.on('click',e=>aoClicar({lat:e.latlng.lat,lon:e.latlng.lng}));
      }
      if (!camada) return;
      camada.clearLayers();
      if(geometria) L.geoJSON(geometria,{style:{color:"#bc4700"}}).addTo(camada);
      const limites=[];
      for (const [nome,p] of Object.entries(pontos())) {
        if (!p) continue;
        const xy=[p.lat,p.lon];
        L.circleMarker(xy,{radius:8,color:nome==='Destino'?'#176657':'#bc4700',fillOpacity:1})
          .bindTooltip(nome,{permanent:true,direction:'top'}).addTo(camada);
        limites.push(xy);
      }
      if (limites.length) instancia.fitBounds(geometria?L.geoJSON(geometria).getBounds():limites,{animate:false,padding:[38,38],maxZoom:17});
    }
    if (!window.L) window.addEventListener('carcesar:maps-ready',atualizar,{once:true});
    atualizar();
    const observar=new MutationObserver(()=>{
      if(el.isConnected)return;
      observar.disconnect(); instancia?.remove();
      window.removeEventListener('carcesar:maps-ready',atualizar);
    });
    observar.observe(document.body,{childList:true,subtree:true});
    return atualizar;
  }

  const campos = [
    ['rua','Rua ou avenida',100],['numero','Número',12],['bairro','Bairro',55],
    ['cidade','Cidade',55],['estado','UF',2],['cep','CEP',9],['complemento','Complemento (opcional)',120]
  ];
  function botao(texto,acao) {
    const b=document.createElement('button'); b.type='button'; b.className='cc-button'; b.textContent=texto; b.onclick=acao; return b;
  }
  async function perfil() {
    document.querySelector('#meus-enderecos')?.remove();
    const sec=document.createElement('section'); sec.id='meus-enderecos'; sec.className='profile-section';
    document.querySelector('#profile-form').after(sec);
    sec.innerHTML='<h3>Meus endereços</h3><div data-lista></div><div data-editor></div><p role="status"></p>';
    const status=sec.querySelector('[role=status]'), lista=sec.querySelector('[data-lista]'), editor=sec.querySelector('[data-editor]');
    function listar() {
      lista.replaceChildren();
      for (const item of salvos) {
        const linha=document.createElement('div'); linha.className='cc-actions';
        const titulo=document.createElement('p'); titulo.textContent=[item.rotulo,item.dados.complemento].filter(Boolean).join(' · ');
        linha.append(titulo,botao('Editar',()=>editar(item)),botao('Excluir',async()=>{
          if (!confirm('Excluir este endereço do perfil?')) return;
          try { await api('/'+item.id,'DELETE'); salvos=salvos.filter(a=>a.id!==item.id); editor.replaceChildren(); listar(); status.textContent='Endereço excluído.'; }
          catch(e){status.textContent=e.message;}
        })); lista.append(linha);
      }
      lista.append(botao('Cadastrar endereço',()=>editar()));
      if (perfil.retorno) {
        const link=document.createElement('a'); link.href=perfil.retorno; link.className='cc-button'; link.textContent=perfil.retorno==='#buscar'?'Voltar à busca':'Voltar à oferta';
        lista.append(link);
      }
    }
    function editar(item) {
      status.textContent='';
      const form=document.createElement('form'); editor.replaceChildren(form);
      form.innerHTML='<div class="profile-grid"></div><p>Rua, número, bairro, cidade, UF e CEP são consultados no mapa. Confira o ponto ou clique para ajustar.</p><div data-candidatos></div><div class="cc-map-canvas" data-endereco-mapa>Carregando mapa…</div><div class="cc-actions"><button type="submit" class="primary">Salvar endereço</button></div>';
      const grade=form.querySelector('.profile-grid'), candidatos=form.querySelector('[data-candidatos]');
      let ponto=item?.dados.ponto, previa=null, versao=0, ultima='', pendente, timer;
      const atualizar=mapa(form.querySelector('[data-endereco-mapa]'),()=>ponto?{Endereço:ponto}:{'Possível localização':previa},p=>{
        clearTimeout(timer); versao++; ponto=p; previa=null; atualizar(); candidatos.replaceChildren(); status.textContent='Local ajustado no mapa.';
      });
      function dados(){return Object.fromEntries(new FormData(form));}
      function chave(){const {complemento,...busca}=dados();return JSON.stringify(busca);}
      function localizar() {
        clearTimeout(timer);
        if (!form.isConnected || !form.checkValidity() || ponto) return;
        if (ultima===chave()) return pendente;
        ultima=chave();
        pendente=buscar(++versao);
        return pendente;
      }
      async function buscar(consulta) {
        status.textContent='Localizando endereço…';
        try {
          const opcoes=await api('/localizar','POST',dados());
          if (consulta!==versao || !form.isConnected) return;
          const exatos=opcoes.filter(o=>o.exato);
          if(exatos.length===1) {ponto=exatos[0].ponto; atualizar(); status.textContent='Endereço localizado. Confira o marcador.'; return;}
          if(opcoes.length===1) {
            previa=opcoes[0].ponto; atualizar();
            status.textContent='Localização aproximada. Confira a bolinha e clique em Salvar endereço ou ajuste no mapa.';
            return;
          }
          previa=opcoes[0]?.ponto; atualizar();
          status.textContent=opcoes.length?'A bolinha indica a primeira sugestão. Selecione um dos locais ou clique no mapa para confirmar.':'Endereço não encontrado. Clique no mapa para marcar o local.';
          for(const o of opcoes) candidatos.append(botao(o.local,()=>{ponto=o.ponto; previa=null; atualizar(); candidatos.replaceChildren();status.textContent='Ponto selecionado.';}));
        } catch(e){if(consulta===versao && form.isConnected){ultima='';status.textContent='Busca indisponível. Clique no mapa para marcar o endereço.';}}
      }
      for(const [nome,rotulo,max] of campos) {
        const label=document.createElement('label'); label.className='field'; label.textContent=rotulo;
        const campo=document.createElement('input'); campo.name=nome; campo.maxLength=max;
        campo.required=nome!=='complemento'; campo.value=item?.dados[nome]||'';
        if(nome==='cep') campo.pattern='[0-9]{5}-?[0-9]{3}';
        if(nome==='estado') campo.pattern='[a-zA-Z]{2}';
        if(campo.required) {
          campo.oninput=()=>{
            clearTimeout(timer); versao++; ultima=''; ponto=null; previa=null;
            candidatos.replaceChildren(); atualizar(); status.textContent='';
            if(form.checkValidity()) timer=setTimeout(localizar,450);
          };
          campo.onchange=localizar;
        }
        label.append(campo); grade.append(label);
      }
      if(item) ultima=chave();
      form.onsubmit=async e=>{
        e.preventDefault();
        const salvar=form.querySelector('[type=submit]'); if(salvar.disabled)return; salvar.disabled=true;
        const confirmada=ponto || (candidatos.childElementCount===0 && previa);
        const enderecoInicial=chave();
        try {
          if(!confirmada) await localizar();
          if(!form.isConnected || chave()!==enderecoInicial)return;
          // Um resultado aproximado precisa estar visível antes de ser confirmado.
          if(!ponto && !confirmada)return;
          salvar.textContent='Salvando…';
          const resultado=await api(item?'/'+item.id:'',item?'PUT':'POST',{...dados(),ponto:ponto||confirmada});
          salvos=[...salvos.filter(a=>a.id!==resultado.id),resultado]; editor.replaceChildren(); listar(); status.textContent='Endereço salvo.';
        } catch(e){status.textContent=e.message;} finally {salvar.disabled=false; salvar.textContent='Salvar endereço';}
      };
      form.elements.rua.focus();
    }
    try {await carregar(); if(sec.isConnected) listar();} catch(e){status.textContent=e.message;}
  }
  return {carregar,perfil,mapa,get salvos(){return salvos;},get campi(){return campi;}};
})();
