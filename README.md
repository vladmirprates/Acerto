# Acerto
https://vladmirprates.github.io/Acerto

Aplicação web para dividir as despesas de uma casa compartilhada, seja uma república ou
uma casa de família. Cada morador registra o que pagou e o sistema calcula
quanto cada um deve e quem precisa transferir quanto para quem, usando o menor número
de transferências possível.

Projeto Integrador de Programação Web.

## O problema

Quem divide moradia costuma controlar as contas em grupo de mensagem ou em planilha.
Com o tempo fica difícil saber quem já pagou o quê, principalmente quando nem toda
despesa é de todos (o mercado de um fim de semana, por exemplo). O resultado é conta
errada, cobrança esquecida e discussão.

## Funcionalidades

- Cadastro, renomeação e remoção de moradores (quem tem lançamentos não pode ser removido)
- Lançamento de despesas com descrição, valor, data, categoria, quem pagou e entre quem dividir
- Edição e exclusão de despesas, com filtro por categoria
- Saldo de cada morador (quanto pagou, quanto consumiu, quanto tem a receber ou a pagar)
- Lista de transferências para zerar as contas, com registro de pagamento feito
- Gastos por categoria
- Resumo em texto para copiar e mandar no grupo da casa
- Pix simulado: QR Code e código copia e cola para cada transferência (ver abaixo)
- Tela inicial com instruções e dados de exemplo para demonstração
- Casa compartilhada: as contas ficam num banco de dados (Supabase) e todos os moradores
  veem e lançam pelo próprio aparelho, com atualização em tempo real
- Sem Supabase configurado, funciona só no navegador (localStorage)

## Tecnologias

- React 19
- Vite
- Supabase (PostgreSQL com Row Level Security e Realtime)
- Vitest (testes da lógica de cálculo)
- qrcode (geração da imagem do QR Code)
- CSS puro

## Como rodar

Requisitos: Node.js 20 ou mais recente.

```bash
npm install
npm run dev
```

Assim o app roda só no navegador. Para compartilhar a casa entre aparelhos:

1. Crie um projeto gratuito em https://supabase.com.
2. No SQL Editor do projeto, rode o arquivo `supabase/schema.sql`. Bancos criados com a
   primeira versão do schema precisam rodar também `supabase/migracao-01-reforco.sql`.
3. Copie `.env.example` para `.env` e preencha com a URL e a chave `anon` do projeto
   (Project Settings > API). A chave `service_role` nunca deve ser usada no app.
4. Rode `npm run dev` de novo.
5. Opcional: `npm run verificar:seguranca` tenta burlar as regras do banco com a chave
   pública e confere que todas as tentativas são bloqueadas (cria duas casas de teste).

Abra o endereço mostrado no terminal (normalmente http://localhost:5173).

Outros comandos:

```bash
npm test          # roda os 30 testes automatizados
npm run build     # gera a versão de produção em dist/
npm run preview   # serve a versão de produção localmente
```

## Publicação

O workflow `.github/workflows/pages.yml` roda os testes, gera o build e publica no GitHub
Pages a cada push na `main`. Em Settings > Pages, a fonte deve ser **GitHub Actions**, e a
URL e a chave publishable do Supabase ficam em Settings > Secrets and variables > Actions >
Variables, com os nomes `VITE_SUPABASE_URL` e `VITE_SUPABASE_ANON_KEY`.

## Estrutura

```
src/
  main.jsx              ponto de entrada
  App.jsx               composição da página
  styles.css            estilos
  components/           componentes da interface
  lib/
    dinheiro.js         formatação e leitura de valores em reais
    categorias.js       categorias de despesa
    acerto.js           divisão de valores, saldos e transferências
    estado.js           reducer com as ações da aplicação
    pix.js              montagem do código Pix (BR Code) simulado
    useEstadoSalvo.js   hook que guarda o estado no localStorage
    useCasa.js          hook da casa compartilhada (carrega, salva e sincroniza)
    repositorio.js      leitura e gravação no Supabase
    supabase.js         cliente do Supabase
supabase/
  schema.sql            tabelas, validações e políticas de segurança do banco
  migracao-01-reforco.sql  reforço para bancos criados com a primeira versão
scripts/
  verificar-seguranca.mjs  tentativas de acesso indevido usando a chave pública
```

## Decisões de implementação

- Todos os valores são guardados em centavos (números inteiros) para evitar erro de
  arredondamento com ponto flutuante. Quando uma divisão não é exata (R$ 100,00 entre 3),
  os centavos que sobram vão para os primeiros participantes e a soma bate exatamente.
- O saldo de cada morador é `pagou - parte + enviado - recebido`. Saldo positivo
  significa que ele tem a receber.
- As transferências são calculadas por um algoritmo guloso: o maior devedor paga ao
  maior credor, até todos os saldos zerarem. Com isso, o número de transferências fica
  no máximo igual ao número de moradores menos um.

## Pix simulado

O Pix deste projeto é uma demonstração e não movimenta dinheiro. Cada morador recebe uma
chave gerada pelo próprio app no formato de chave aleatória (UUID). Essa chave não existe em
nenhum banco. Na janela de cada transferência aparecem o QR Code e o código copia e cola,
montados no formato BR Code (padrão EMV com CRC16) definido pelo Banco Central. O botão
"Simular pagamento" registra o acerto, como se o Pix tivesse caído.

Uma integração real exigiria um servidor próprio e uma conta num provedor de pagamentos,
com webhook para confirmar o recebimento. Por isso ela ficou fora do escopo.

## Acesso por link (protótipo)

Esta versão não tem login. Quem cria a casa recebe um link com um código aleatório
(UUID) depois do `#`, e qualquer pessoa com esse link vê e edita as contas da casa.
É uma simplificação de protótipo: a versão final teria uma conta para cada morador,
com convite e permissões, e o link deixaria de funcionar como senha.

## Segurança

- A chave `anon` do Supabase é pública por definição. Quem protege os dados é o Row Level
  Security do PostgreSQL: cada requisição só enxerga as linhas da casa enviada no
  cabeçalho `x-casa`, não é possível listar as casas existentes nem mudar o `casa_id` de
  um registro.
- O banco valida tamanhos, valores, datas e categorias, confere que quem pagou e quem
  participou são moradores da mesma casa e limita o número de registros por casa.
- O código da casa fica no fragmento da URL (depois do `#`), que o navegador não envia
  a servidores, e a página usa `referrer` desligado.
- Todo texto digitado é exibido pelo React, que escapa o conteúdo. O código não usa
  `innerHTML` nem `dangerouslySetInnerHTML`.
- Os dados lidos do localStorage passam por validação (`normalizarEstado`). Registros com
  formato errado, ids fora do padrão, datas inválidas ou valores acima do teto são descartados.
- O build de produção inclui uma Content-Security-Policy que só permite scripts, estilos e
  fontes do próprio site, imagens `data:` para o QR Code e conexões com o projeto Supabase
  configurado.
