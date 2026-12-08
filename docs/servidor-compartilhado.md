# Contas e caronas entre computadores

Todos devem abrir a mesma URL. Apenas um computador executa o servidor Java e mantém o banco; os demais usam o navegador. Baixar o código e iniciar servidores separados continua criando bases independentes.

## Usar o computador atual como servidor na mesma rede

1. Pare o servidor antigo (Ctrl+C). Mantenha a pasta `data` atual: ela contém as contas, senhas protegidas e caronas existentes. Não a publique no GitHub.
2. Configure o JDK 21 e gere a versão atual com `.\mvnw.cmd verify`.
3. Consulte o IPv4 da conexão de rede com `ipconfig`. Por exemplo, se for `192.168.1.10`, inicie na raiz do projeto:

```powershell
.\scripts\Iniciar-Servidor.ps1 -Url 'http://192.168.1.10:4174'
```

4. Se o firewall bloquear, permita a porta TCP 4174 somente na rede privada usada pela equipe. Todos devem estar na mesma rede, sem isolamento entre clientes.
5. Nos demais computadores, abra `http://192.168.1.10:4174`. Entre com as contas que já existem no servidor. Não é preciso instalar Java nem baixar o projeto nesses computadores.

O servidor precisa permanecer ligado. Seu IP deve permanecer estável (reserva DHCP no roteador). SMTP continua necessário para confirmar novos cadastros e recuperar senhas; configure as variáveis descritas no README no computador servidor.

## Quem baixar o projeto

Crie `servidor.txt` na raiz contendo apenas a URL real do servidor. Esse arquivo pode acompanhar a entrega, pois contém somente um endereço público, sem senha. Ao abrir `Abrir CarCesar.cmd`, o iniciador abre essa URL e não inicia outro banco. Também é possível definir `CARCESAR_SERVIDOR_URL` no ambiente; essa variável tem prioridade sobre o arquivo. Sem ambos, a execução permanece local.

## Acesso pela internet

Use uma hospedagem com Java 21, uma instância da aplicação, volume persistente e HTTPS por proxy reverso. Configure:

```text
CARCESAR_BIND=0.0.0.0
CARCESAR_PORT=4174
CARCESAR_URL=https://SEU-DOMINIO
CARCESAR_COOKIE_SECURE=true
CARCESAR_DB_URL=jdbc:h2:file:/dados/carcesar
SPRING_PROFILES_ACTIVE=prod
```

`/dados` deve ser um volume persistente. O proxy deve encaminhar a URL pública para a porta da aplicação. Configure também as variáveis SMTP no ambiente privado da hospedagem. Não use o perfil `dev` com contas reais. A URL configurada é a origem autorizada para login e alterações; não configure caminhos como `/app`.

Para levar os cadastros atuais, desligue o servidor local, faça uma cópia de segurança e transfira `data/carcesar.mv.db` para o volume como `/dados/carcesar.mv.db` antes da primeira inicialização. Transfira por canal privado. Não copie o banco enquanto estiver em uso e não mantenha duas instâncias escrevendo nesse arquivo. O banco não deve ficar em disco temporário da hospedagem. Faça backups com o servidor parado. A migração preserva contas e caronas do banco, mas não transfere sessões abertas nem registros legados que existam apenas no navegador.

## Conferir o compartilhamento

Entre no mesmo endereço em dois dispositivos com contas distintas. Publique uma oferta futura com o motorista e procure-a com o passageiro. Faça um pedido e confira-o no motorista. Reinicie o servidor e confirme que contas e oferta continuam disponíveis. Nenhum dispositivo cliente deve executar seu próprio JAR.

O código prepara o acesso compartilhado; a publicação exige uma hospedagem e URL reais. Apenas baixar uma nova versão não conecta instalações existentes automaticamente.
