# language: pt
Funcionalidade: Acesso institucional ao CarCesar
  Cenário: Completar cadastro e encerrar a sessão
    Dado que cadastrei uma conta institucional
    Então o cadastro exige domínio institucional e e-mail único
    E a conta pendente só acessa a confirmação
    Quando confirmo o código recebido
    Então acesso minha conta em uma sessão e posso sair

  Cenário: Código vencido, reenvio e limite de tentativas
    Dado que cadastrei uma conta institucional
    Quando o código vence
    Então consigo solicitar outro após o intervalo e há um limite de erros

  Cenário: Recuperar senha e revogar sessões anteriores
    Dado que cadastrei uma conta institucional
    E confirmo o código recebido
    Quando solicito recuperação para endereços cadastrados e desconhecidos
    Então a resposta é genérica e o link válido muda a senha uma única vez

  Cenário: Link de recuperação expirado
    Dado que cadastrei uma conta institucional
    Quando solicito recuperação e o link vence
    Então preciso de outro link para redefinir a senha
