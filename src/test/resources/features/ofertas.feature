# language: pt
Funcionalidade: Oferecer e pedir carona em contas independentes
  Cenário: Ida e volta têm pedidos, horários e preços independentes
    Dado que um motorista publicou uma ida e uma volta com uma vaga cada
    Quando dois passageiros pedem a mesma vaga de ida
    Então ambos ficam pendentes e cada passageiro só consulta seu próprio pedido
    E desistir, fechar e reabrir preservam o histórico e a oferta de volta
    E o horário vencido encerra pendências e o cancelamento libera o veículo
