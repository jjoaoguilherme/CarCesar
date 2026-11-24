const Garagem = (() => {
  const dono = window.carcesarConta.id;
  const chavePendente = 'carcesar.vinculo-pendente.' + dono;
  const bloqueio = 'carcesar.garagem.' + dono;
  const exclusivos = operacao => navigator.locks.request(bloqueio, operacao);
  async function api(caminho = '', metodo = 'GET', dados, operacao) {
    const opcoes = {method:metodo, cache:'no-store'};
    if (dados !== undefined) {
      opcoes.headers = {'Content-Type':'application/json'};
      if (operacao) opcoes.headers['Idempotency-Key'] = operacao;
      opcoes.body = JSON.stringify(dados);
    }
    const resposta = await fetch('/api/garagem'+caminho,opcoes);
    if (!resposta.ok) {
      if ([401,403].includes(resposta.status)) await conferirSessao();
      const erro = Error((await resposta.json().catch(()=>({}))).message || 'Não foi possível consultar a garagem.');
      erro.status = resposta.status;
      throw erro;
    }
    return resposta.status === 204 ? null : resposta.json();
  }
  const veiculo = v => ({id:v.id,owner:dono,model:v.modelo,color:v.cor,plate:v.placa,
    capacity:v.capacidade,consumption:v.consumo,fuel:v.combustivel,removed:v.arquivado});
  const compra = a => ({id:a.id,owner:dono,vehicle:a.veiculo,date:a.data,liters:a.litros,
    total:a.centavos,precoPorLitro:a.precoPorLitro});
  function substituir(lista, item) {
    const indice = lista.findIndex(v=>v.id===item.id);
    if (indice < 0) lista.unshift(item);
    else lista[indice] = item;
  }
  async function confirmarPublicacao(repo, oferta) {
    try {
      await api('/vinculos/'+oferta.id,'PUT',{veiculo:oferta.vehicle,vagas:oferta.seats});
    } catch (erro) {
      if ([400,404,409].includes(erro.status)) localStorage.removeItem(chavePendente);
      throw erro;
    }
    repo.transaction(()=>substituir(repo.data.offers,oferta));
    localStorage.removeItem(chavePendente);
  }
  async function carregar(repo) {
    await exclusivos(async ()=>{
      const pendente = localStorage.getItem(chavePendente);
      if (pendente) await confirmarPublicacao(repo,JSON.parse(pendente));
      const dados = await api();
      repo.data.vehicles = dados.veiculos.map(veiculo);
      repo.data.fuel = dados.abastecimentos.map(compra);
      const encerradas = new Set(repo.data.offers.filter(o=>o.owner===dono &&
        ['Concluída','Cancelada'].includes(o.status)).map(o=>o.id));
      for (const oferta of dados.ofertasVinculadas.filter(id=>encerradas.has(id))) await liberar(oferta);
    });
  }
  async function publicar(repo, dados, id) {
    return exclusivos(async ()=>{
      const pendente = localStorage.getItem(chavePendente);
      if (pendente) {
        const oferta = JSON.parse(pendente);
        await confirmarPublicacao(repo,oferta);
        return oferta;
      }
      const rascunho = new CarCesarDomain.Repository(structuredClone(repo.data));
      const oferta = rascunho.offer(dono,dados,id);
      localStorage.setItem(chavePendente,JSON.stringify(oferta));
      await confirmarPublicacao(repo,oferta);
      return oferta;
    });
  }
  async function salvarVeiculo(repo, dados, id, operacao) {
    const entrada = {modelo:dados.model,cor:dados.color,placa:dados.plate,capacidade:dados.capacity,
      combustivel:dados.fuel,consumo:dados.consumption};
    const salvo = await api('/veiculos'+(id?'/'+id:''),id?'PUT':'POST',entrada,operacao);
    substituir(repo.data.vehicles,veiculo(salvo));
  }
  async function salvarCompra(repo, dados, id, operacao) {
    const entrada = {veiculo:dados.vehicle,data:dados.date,litros:dados.liters,total:dados.total};
    const salvo = await api('/abastecimentos'+(id?'/'+id:''),id?'PUT':'POST',entrada,operacao);
    substituir(repo.data.fuel,compra(salvo));
  }
  async function arquivar(repo,id) {
    await api('/veiculos/'+id,'DELETE');
    repo.data.vehicles.find(v=>v.id===id).removed=true;
  }
  async function excluirCompra(repo,id) {
    await api('/abastecimentos/'+id,'DELETE');
    repo.data.fuel=repo.data.fuel.filter(f=>f.id!==id);
  }
  const liberar = id => api('/vinculos/'+id,'DELETE');
  return {carregar,publicar,liberar,salvarVeiculo,salvarCompra,arquivar,excluirCompra};
})();
