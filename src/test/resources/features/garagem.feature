# language: pt
Funcionalidade: Gerenciar a garagem do motorista

  Cenário: Cadastrar e arquivar veículos por proprietário
    Dado que dois motoristas acessaram suas próprias garagens
    Quando cadastram a mesma placa e o primeiro tenta repeti-la na própria garagem
    Então as placas ativas são únicas por proprietário e a edição respeita a capacidade
    E arquivar o veículo libera a placa e preserva o cadastro anterior

  Cenário: Corrigir compras e consultar a referência por litro
    Dado que dois motoristas acessaram suas próprias garagens
    Quando o primeiro registra e corrige dois abastecimentos no seu veículo
    Então o último abastecimento sugere o preço por litro e só o titular pode corrigir ou excluir
    E o histórico do veículo arquivado continua disponível para correções

  Cenário: Proteger as vagas anunciadas e liberar o veículo ao encerrar
    Dado que dois motoristas acessaram suas próprias garagens
    Quando duas ofertas utilizam o mesmo veículo com quantidades diferentes de vagas
    Então outra sessão do titular só pode reduzir a capacidade até o maior número de vagas em uso
    E somente a liberação das duas ofertas permite arquivar o veículo
