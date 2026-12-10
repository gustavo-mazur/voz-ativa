# Voz Ativa

Aplicativo web (PWA) para moradores de Santa Helena (PR) registrarem problemas urbanos, como buracos, falhas de iluminação pública e acúmulo de lixo, e acompanharem o andamento do atendimento. A prefeitura recebe os chamados em um painel com mapa, indicadores e relatórios em PDF.

O projeto nasceu no Projeto Integrador da UTFPR (veja [Autoria e registro](#autoria-e-registro)).

## Capturas de tela

[CONFIRMAR: adicionar capturas de tela em `docs/imagens/` e referenciá-las aqui]

| Tela                          | Imagem                                    |
| ----------------------------- | ----------------------------------------- |
| Mapa do cidadão               | [CONFIRMAR: captura do mapa público]      |
| Novo chamado (foto e GPS)     | [CONFIRMAR: captura do formulário]        |
| Acompanhamento por protocolo  | [CONFIRMAR: captura da página do chamado] |
| Painel da prefeitura          | [CONFIRMAR: captura do dashboard]         |

## O que o sistema faz

### Para o cidadão (`apps/web`)

- Cadastro e login com e-mail e senha, com recuperação de senha.
- Abertura de chamado em etapas (categoria, foto, detalhes e confirmação), com localização obtida por GPS.
- Número de protocolo para cada chamado, com página de consulta por protocolo.
- Lista dos próprios chamados e acompanhamento do status (aberto, em análise, em execução, resolvido).
- Aviso por WhatsApp quando o chamado é criado e quando o status muda.
- Mapa público dos chamados, com versão para incorporar em outros sites (`/embed/mapa`).
- Desfoque automático de rostos nas fotos, feito por um microsserviço separado (`apps/api`). Se o serviço estiver fora do ar, a foto é enviada sem desfoque.
- Instalável como aplicativo (PWA), com página offline.

### Para a prefeitura (`apps/admin`)

- Login de servidores com e-mail e senha, com papéis `OPERADOR`, `GESTOR` e `SUPERADMIN`.
- Painel com mapa, indicadores e gráficos, incluindo a divisão por secretaria.
- Histórico de chamados com filtros e tela de detalhe, onde o status é alterado.
- Priorização por urgência: uma função agrupa chamados próximos e calcula a urgência (normal, atenção ou crítica).
- Relatório em PDF por secretaria.
- Acompanhamento das notificações de WhatsApp enviadas e reenvio das que falharam.
- Cadastro de outros administradores (apenas `SUPERADMIN`).

## Tecnologias

| Parte                   | Tecnologias                                                                 |
| ----------------------- | --------------------------------------------------------------------------- |
| Aplicativo do cidadão   | Next.js 14 (Pages Router), React 18, Chakra UI, TanStack Query, Zustand, Leaflet |
| Painel da prefeitura    | Next.js 14, Chakra UI, TanStack Query, Leaflet, jsPDF                       |
| Banco, autenticação     | Supabase (Postgres com PostGIS, Auth, Edge Functions em Deno)               |
| Imagens                 | Cloudinary                                                                  |
| WhatsApp                | Evolution API (Docker), chamada pela Edge Function `whatsapp`               |
| Desfoque de rostos      | FastAPI, ONNX Runtime, OpenCV (modelo YOLOv8 para rostos)                   |
| Testes                  | Vitest (web e admin), `deno test` (Edge Functions)                          |
| Deploy                  | Vercel (web e admin), Render (API de desfoque). Veja [DEPLOY.md](DEPLOY.md) |

## Estrutura do repositório

```
apps/
  web/        PWA do cidadão (porta 3000)
  admin/      Painel da prefeitura (porta 3001)
  api/        Microsserviço de desfoque de rostos (FastAPI, porta 8000)
supabase/
  migrations/ Esquema do banco (SQL)
  functions/  Edge Functions: whatsapp e clustering
  seed.sql    Dados de desenvolvimento
  config.toml Configuração do Supabase CLI
instalador/            Execução local com Docker (web, admin, API de desfoque e nginx), veja instalador/INSTALACAO.md
docs/                  Especificações e roteiro de apresentação
apresentacao/          Apresentação (pitch) em HTML
docker-compose.yml     Evolution API (WhatsApp), Postgres e Redis locais
.env.example           Variáveis do web, admin e Edge Functions
.env.evolution.example Variáveis da Evolution API (copiar para .env na raiz)
DEPLOY.md              Guia de deploy
PRODUCT.md, DESIGN.md  Contexto de produto e diretrizes de design
```

## Como rodar localmente

### Requisitos

- Node.js 20 ou 22 (LTS) e npm. Em versões muito novas do Node (testado com a 26) o teste `cadastro.test.tsx` falha por causa do `localStorage` experimental; use `NODE_OPTIONS=--no-experimental-webstorage` ou uma versão LTS
- Docker (para o banco local do Supabase, para a Evolution API e para a API de desfoque)
- [Deno](https://deno.com) (apenas para rodar os testes das Edge Functions)

O Supabase CLI já é uma dependência de desenvolvimento do repositório e roda com `npx supabase`.

### 1. Instalar as dependências

```bash
git clone https://github.com/gustavo-mazur/voz-ativa.git
cd voz-ativa

npm install                    # ferramentas da raiz (Supabase CLI, Prettier)
npm --prefix apps/web install
npm --prefix apps/admin install
```

### 2. Subir o Supabase local

```bash
npx supabase start       # sobe o Postgres, o Auth e o Studio em containers
npx supabase db reset    # aplica as migrations e o seed.sql
npx supabase status      # mostra a URL da API e as chaves (anon e service_role)
```

O `seed.sql` cria o município de Santa Helena, categorias, chamados de exemplo e alguns usuários de desenvolvimento (e-mails de teste, sem dados reais). A senha dos administradores do seed é gerada na hora e aparece no log do `db reset`; se precisar de outra, redefina em Authentication, Users, no Studio local.

### 3. Configurar as variáveis de ambiente

Use o [.env.example](.env.example) como modelo e crie:

- `apps/web/.env.local`
- `apps/admin/.env.local` (inclui `SUPABASE_SERVICE_ROLE_KEY`, que só pode existir no servidor)
- `supabase/functions/.env`, se for rodar as Edge Functions localmente

Para o Supabase local, `NEXT_PUBLIC_SUPABASE_URL` é `http://127.0.0.1:54321` e a chave anon vem do `npx supabase status`. As variáveis do Cloudinary são necessárias para o envio de fotos no `apps/web`.

Nenhum arquivo `.env` com valores reais deve ser commitado; o `.gitignore` já ignora todos eles, exceto os `*.example`.

### 4. Rodar os aplicativos

```bash
npm --prefix apps/web run dev     # http://localhost:3000
npm --prefix apps/admin run dev   # http://localhost:3001
```

### 5. API de desfoque de rostos (opcional)

Sem ela, as fotos sobem sem desfoque. O modelo ONNX não está no repositório (cerca de 103 MB); ele é gerado a partir do `.pt` que está em `apps/api/models/`:

```bash
pip install ultralytics onnx
cd apps/api && python _export_and_test.py && cd ../..

docker build -t voz-ativa-blur apps/api
docker run -d --name voz-ativa-blur -p 8000:8000 voz-ativa-blur
```

Depois, defina `NEXT_PUBLIC_YOLO_API_URL=http://localhost:8000` em `apps/web/.env.local`. Mais detalhes em [DEPLOY.md](DEPLOY.md).

### 6. WhatsApp (opcional)

Necessário apenas para testar o envio de notificações.

```bash
cp .env.evolution.example .env   # edite e troque os valores TROQUE_*
docker compose up -d             # Evolution API em 127.0.0.1:8081
```

Observações:

- O gerenciador web da Evolution (serviço `frontend` do compose) usa a porta 3000, a mesma do `apps/web`. Suba um de cada vez ou altere a porta no `docker-compose.yml`.
- Para que o Supabase (nuvem) alcance a Evolution API local, é preciso expô-la publicamente, por exemplo com um túnel. A URL é configurada na secret `EVOLUTION_API_URL` das Edge Functions, junto com `EVOLUTION_API_KEY`, `EVOLUTION_INSTANCE` e `WEBHOOK_SECRET` (`npx supabase secrets set ...`).
- A URL da Edge Function usada pelo gatilho de banco está na migration `20260618024237_whatsapp_chamado_criado_webhook.sql` e precisa ser ajustada para o seu projeto.

## Testes

```bash
npm test                        # testes do apps/web (Vitest)
npm --prefix apps/admin test    # testes do apps/admin (Vitest)
deno test supabase/functions    # testes das Edge Functions
```

Lint: `npm --prefix apps/web run lint` e `npm --prefix apps/admin run lint`.

## Problemas comuns

- **Erro de variável de ambiente ao iniciar ou fazer build:** o arquivo `src/env.ts` de cada app valida as variáveis; alguma delas está faltando no `.env.local`.
- **Edge Function responde 401:** o `WEBHOOK_SECRET` enviado pelo webhook não bate com o configurado nas secrets (`npx supabase secrets list`).
- **Consultas bloqueadas pelo RLS:** confirme que o usuário existe na tabela `admins` com o `municipio_id` correto.

## Autoria e registro

Desenvolvido por uma equipe de cinco pessoas no Projeto Integrador da UTFPR [CONFIRMAR: campus, curso, semestre e professores orientadores].

### Equipe

- Gustavo Mazur ([@gustavo-mazur](https://github.com/gustavo-mazur)): líder técnico e desenvolvedor full-stack
- Lucas Scheffer Hundsdorfer ([@lucaschefferh](https://github.com/lucaschefferh)): desenvolvimento
- José C. Seben ([@SebenJose](https://github.com/SebenJose)): desenvolvimento
- Caio Macedo ([@maiocacedo](https://github.com/maiocacedo)): desenvolvimento
- Fernando Buligon ([@FernandoBuligon](https://github.com/FernandoBuligon)): desenvolvimento

O programa de computador Voz Ativa está registrado no INPI (processo BR512026010152-2). O titular do registro é a UTFPR (Universidade Tecnológica Federal do Paraná).

## Licença

[CONFIRMAR: licença do código]. A titularidade do software é da UTFPR, então a escolha da licença (por exemplo, uma licença de código aberto) depende de autorização da instituição. Até a definição, nenhuma licença é concedida (o `package.json` indica `UNLICENSED`).

Pontos que também precisam de confirmação antes da publicação:

- [CONFIRMAR: origem e licença dos pesos `apps/api/models/yolov8n-face.pt`. Modelos derivados do YOLOv8 costumam ter licença própria (como a AGPL-3.0 da Ultralytics), que pode impor condições ao restante do código.]
- [CONFIRMAR: uso da marca e do logotipo da UTFPR (`apps/*/public/utfpr-logo.png`)]
