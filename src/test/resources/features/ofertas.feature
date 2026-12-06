# language: pt
Funcionalidade: Oferecer e pedir carona em contas independentes
  Cenário: Ida e volta têm pedidos, horários e preços independentes
    Dado que um motorista publicou uma ida e uma volta com uma vaga cada
    Quando dois passageiros pedem a mesma vaga de ida
    Então ambos ficam pendentes e cada passageiro só consulta seu próprio pedido
    E desistir, fechar e reabrir preservam o histórico e a oferta de volta
    E o horário vencido encerra pendências e o cancelamento libera o veículo

  Cenário: Aceitar em grupo depois da revisão de preço
    Dado que um motorista publicou uma ida e uma volta com uma vaga cada
    Quando o motorista seleciona dois pedidos e revisa o preço do segundo duas vezes
    Então a confirmação é atômica e exige concordância com o último valor

  Cenário: Concorrência com uma vaga e dois passageiros
    Dado que um motorista publicou uma ida e uma volta com uma vaga cada
    Quando dois passageiros pedem a mesma vaga de ida
    Então somente uma seleção vence a disputa pela última vaga e a desistência prevalece

  Cenário: Embarque sequencial e interrupção liberam as contas
    Dado que um motorista publicou uma ida e uma volta com uma vaga cada
    Quando dois passageiros pedem a mesma vaga de ida
    Então a viagem exige horário, registra correções e permite interrupção

  Cenário: Pagamento parcial, conferência, dispensa e ajuste preservam o saldo
    Dado que um motorista publicou uma ida e uma volta com uma vaga cada
    Quando dois passageiros pedem a mesma vaga de ida
    Então o encerramento cobra somente presentes e a conferência libera cada participante

  Cenário: Endereços particulares e percurso preservado
    Dado que um motorista publicou uma ida e uma volta com uma vaga cada
    Então somente o titular gerencia seus endereços e as ofertas preservam o trajeto publicado
