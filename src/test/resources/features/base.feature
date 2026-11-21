# language: pt
Funcionalidade: Executar a base web do CarCesar
  Cenário: Abrir a página de acesso
    Quando abro a página inicial
    Então encontro o formulário de acesso do CarCesar

  Cenário: Reabrir um relatório salvo pela interface original
    Dado que ainda não salvei um relatório nesta base de teste
    Quando salvo um relatório anual com os valores exibidos na interface
    Então posso reabrir o mesmo relatório com a data de gravação

  Cenário: Rejeitar relatório enviado por outra origem
    Quando envio um relatório a partir de outra origem
    Então a gravação é recusada com status 403

  Cenário: Rejeitar um relatório incompleto
    Quando envio um relatório sem os períodos esperados
    Então a gravação é recusada com status 400
