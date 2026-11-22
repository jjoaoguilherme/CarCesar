# language: pt
Funcionalidade: Gerenciar o perfil, os guias e o acesso às contas
  Cenário: Retomar perfil e guias em outra sessão
    Dado que dois estudantes confirmados entraram em sessões independentes
    Quando um estudante altera o perfil e avança nos guias
    Então outra sessão da mesma conta recupera seus dados e o passo salvo
    E a outra conta conserva os próprios dados e guias

  Cenário: Bloquear e reativar uma conta com auditoria
    Dado que dois estudantes confirmados entraram em sessões independentes
    E o primeiro estudante foi designado administrador pela equipe
    Quando a administração bloqueia a segunda conta por um motivo
    Então a sessão já aberta perde o acesso normal e pode sair
    Quando a administração reativa a segunda conta
    Então o acesso retorna e o histórico identifica autor, datas e motivos sem duplicação

  Cenário: Preservar a verificação de e-mail após a reativação
    Dado que há um administrador confirmado e um estudante com e-mail pendente
    Quando a administração bloqueia e reativa o estudante pendente
    Então ele ainda precisa confirmar o e-mail

  Cenário: Reverter a mudança se a auditoria falhar
    Dado que dois estudantes confirmados entraram em sessões independentes
    E o primeiro estudante foi designado administrador pela equipe
    Quando a gravação da auditoria falha durante um bloqueio
    Então a conta continua ativa e o histórico não registra o bloqueio
