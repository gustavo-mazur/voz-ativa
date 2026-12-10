# Voz Ativa — Instalação (Windows / Linux / macOS)

O Voz Ativa é um sistema web. Este instalador sobe os três serviços na sua
máquina usando Docker, o que o torna multiplataforma sem depender de Node,
Python ou qualquer outra ferramenta instalada.

## Pré-requisito

- **Docker Desktop** (Windows/macOS) ou **Docker Engine + Compose** (Linux)
  https://www.docker.com/products/docker-desktop/
- Conexão com a internet (o banco de dados e a autenticação ficam no Supabase, em nuvem)

## Instalar e iniciar

| Sistema        | Comando                                      |
|----------------|----------------------------------------------|
| Windows        | dê dois cliques em `instalador\instalar.bat` |
| Linux / macOS  | `sh instalador/instalar.sh`                  |

Ou, manualmente, dentro da pasta `instalador/`:

```
docker compose --env-file instalador.env up --build -d
```

A primeira execução baixa as imagens base e compila os apps (3 a 8 minutos,
dependendo da conexão). Nas próximas, sobe em segundos.

## Acessar

| Serviço                 | Endereço                |
|-------------------------|-------------------------|
| App do cidadão (PWA)    | http://localhost:3000   |
| Painel da prefeitura    | http://localhost:3001   |
| API de blur de rostos   | http://localhost:8000   |

Administrador de demonstração: a senha é gerada aleatoriamente pelo `supabase/seed.sql` e exibida uma única vez no log da execução.

## Parar

| Sistema        | Comando                      |
|----------------|------------------------------|
| Windows        | `instalador\parar.bat`       |
| Linux / macOS  | `sh instalador/parar.sh`     |

## Configuração

Antes de subir, preencha `instalador/instalador.env` com os valores do seu
projeto (URL e chave anon do Supabase, Cloudinary). Os campos seguem o mesmo
formato do `.env.example` da raiz. Nunca envie esse arquivo preenchido para o
repositório.

Três valores são segredos e podem ficar de fora para uma avaliação básica:

- `CLOUDINARY_API_KEY` / `CLOUDINARY_API_SECRET` — só usados para excluir
  uma foto já enviada.
- `SUPABASE_SERVICE_ROLE_KEY` — só usado para cadastrar novos administradores
  pelo painel.

A API de blur precisa do modelo ONNX, que não está no repositório. Gere-o a
partir do `.pt` conforme as instruções do `README.md` da raiz antes de subir.

## Problemas comuns

- **"Docker não encontrado"** — instale o Docker Desktop e abra-o antes de rodar.
- **Porta em uso (3000/3001/8000)** — feche o programa que ocupa a porta ou
  altere o lado esquerdo do mapeamento em `docker-compose.yml`
  (ex.: `'3100:3000'`).
- **Tela de erro de conexão** — verifique a internet; o Supabase precisa
  estar acessível.
