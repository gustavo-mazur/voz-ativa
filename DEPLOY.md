# Guia de Deploy — Voz Ativa

Este projeto tem 3 peças que sobem em lugares diferentes:

| Peça        | Onde         | Por quê |
|-------------|--------------|---------|
| `apps/web`  | Vercel       | App dos cidadãos (Next.js) |
| `apps/admin`| Vercel       | Painel admin (Next.js) |
| `apps/api`  | **Docker local** (MVP) ou Render.com | Blur de rostos (ONNX Runtime + FastAPI) |

> O `apps/web` e o `apps/admin` viram **dois projetos Vercel separados**, ambos
> apontando para o mesmo repositório, com **Root Directory** diferente.

---

## 0. apps/api → Docker LOCAL (MVP — demo na própria máquina)

> **Cenário MVP:** `apps/web` via `npm run dev` + API no Docker, ambos rodando
> localmente. `NEXT_PUBLIC_YOLO_API_URL=http://localhost:8000`.
>
> ⚠️ **Limitação:** A API local só funciona na própria máquina. O site público da
> Vercel **não** consegue chamar `localhost` dos visitantes. Para produção, veja
> a seção 1 (Render) ou use túnel (ngrok/cloudflared).

### Pré-requisitos

- Docker instalado e rodando
- Modelo `apps/api/models/yolov8n-face.onnx` gerado (ver abaixo — **não está no git**, 103MB)

### Gerar o modelo ONNX (uma única vez)

```bash
# Em um ambiente Python com ultralytics instalado (pode ser venv temporário):
pip install ultralytics onnx
cd apps/api
python _export_and_test.py
# Gera: apps/api/models/yolov8n-face.onnx (~103MB, fp32)
```

### Build da imagem Docker (se ainda não buildada)

```bash
docker build -t voz-ativa-blur:local apps/api/
# Primeira vez: ~2-3 min (baixa python:3.11-slim + deps)
```

### Subir o container

```bash
docker rm -f voz-ativa-blur 2>/dev/null
docker run -d --name voz-ativa-blur -p 8000:8000 voz-ativa-blur:local
```

### Verificar

```bash
curl http://localhost:8000/          # {"status":"ok"}
# Teste de blur com uma foto de rosto:
curl -X POST -F "file=@/caminho/para/foto.jpg" -o blur_out.jpg http://localhost:8000/blur
```

### Apontar o apps/web para a API local

Em `apps/web/.env.local`, garantir:

```
NEXT_PUBLIC_YOLO_API_URL=http://localhost:8000
```

Reiniciar `npm run dev` após alterar (variáveis `NEXT_PUBLIC_*` são lidas no start).

---

## 1. apps/api → Render.com

O microsserviço de blur usa YOLOv8 + OpenCV, que são pesados demais para o
Vercel (limite de 50 MB serverless). Vai para o Render como container Docker.

### Passos

1. Acesse <https://dashboard.render.com> → **New** → **Blueprint**.
2. Conecte o repositório `gustavo-mazur/voz-ativa`.
3. O Render lê o `render.yaml` da raiz e cria o serviço `voz-ativa-blur-api`
   automaticamente (plano free, Docker, root `apps/api`).
4. Clique em **Apply**. O primeiro build demora alguns minutos (baixa o
   PyTorch/ultralytics).
5. Quando subir, copie a URL pública (ex.: `https://SEU-SERVICO.onrender.com`)
   e teste abrindo no navegador — deve responder `{"status":"ok"}`.

> ⚠️ **Plano free dorme após inatividade.** A primeira foto enviada depois de um
> tempo ocioso pode levar ~30s (cold start). Se isso for um problema, suba para
> um plano pago no Render. O `apps/web` tem fallback: se a API não responder, a
> foto sobe **sem** blur em vez de quebrar.

---

## 2. apps/web → Vercel

### Configuração do projeto

1. Acesse <https://vercel.com> → **Add New** → **Project** → importe o repo.
2. Em **Root Directory**, selecione **`apps/web`**.
3. Framework: **Next.js** (detectado automaticamente).

### Variáveis de ambiente (Settings → Environment Variables)

**Forma rápida:** abra o arquivo **`apps/web/.env.local`**, copie todo o
conteúdo e cole na caixa de Environment Variables da Vercel (ela aceita colar
o `.env` inteiro de uma vez e separa cada variável automaticamente).

| Variável | Valor |
|----------|-------|
| `NEXT_PUBLIC_SUPABASE_URL` | `https://SEU_PROJECT_REF.supabase.co` |
| `NEXT_PUBLIC_SUPABASE_ANON_KEY` | (chave anon publicável do Supabase) |
| `NEXT_PUBLIC_MUNICIPIO_SLUG` | `santahelena` (ou o slug correto em produção) |
| `NEXT_PUBLIC_CLOUDINARY_CLOUD_NAME` | `seu-cloud-name` |
| `NEXT_PUBLIC_CLOUDINARY_UPLOAD_PRESET` | `seu-upload-preset` |
| `CLOUDINARY_API_KEY` | (sua API key do Cloudinary) |
| `CLOUDINARY_API_SECRET` | (seu API secret do Cloudinary) |
| `NEXT_PUBLIC_YOLO_API_URL` | **URL do serviço no Render** (passo 1) — NÃO use `localhost` |
| `NEXT_PUBLIC_SENTRY_DSN` | (opcional — deixe em branco se não usar) |

> ⚠️ **Única linha que muda do `.env.local` local para a Vercel:**
> `NEXT_PUBLIC_YOLO_API_URL`. No seu arquivo está `http://localhost:8000`
> (para o `npm run dev`). Na Vercel, troque pela URL do Render — ou deixe em
> branco para subir a foto **sem** blur (fallback, não quebra). `localhost`
> em produção aponta para a máquina do visitante e não funciona.

---

## 3. apps/admin → Vercel

Repita o processo num **novo projeto Vercel** (mesmo repo):

1. **Add New** → **Project** → mesmo repositório.
2. **Root Directory**: **`apps/admin`**.

### Variáveis de ambiente

**Forma rápida:** copie todo o conteúdo de **`apps/admin/.env.local`** e cole
na caixa de Environment Variables da Vercel. Este arquivo já está pronto —
sobe **exatamente como está** (nenhuma linha precisa mudar).

| Variável | Valor |
|----------|-------|
| `NEXT_PUBLIC_SUPABASE_URL` | `https://SEU_PROJECT_REF.supabase.co` |
| `NEXT_PUBLIC_SUPABASE_ANON_KEY` | (chave anon publicável do Supabase) |
| `NEXT_PUBLIC_MUNICIPIO_SLUG` | `santahelena` (mesmo slug do web) |
| `SUPABASE_SERVICE_ROLE_KEY` | (chave **service role** — só server-side, nunca no web!) |

---

## Importante: domínio e `NEXT_PUBLIC_*`

**1. Variáveis `NEXT_PUBLIC_*` são fixadas no build.** O Next.js "assa" essas
variáveis no bundle durante o build. Se você mudar qualquer `NEXT_PUBLIC_*` no
painel da Vercel depois, precisa fazer **Redeploy** — só salvar não basta.

**2. Slug do município no domínio grátis `.vercel.app`.** O `middleware.ts`
resolve o município pelo subdomínio em domínio próprio
(ex.: `santahelena.vozativa.com.br` → `santahelena`). Em `*.vercel.app` e em
localhost ele usa a env var `NEXT_PUBLIC_MUNICIPIO_SLUG` — por isso essa
variável precisa estar correta nos dois projetos. Quando você plugar um
domínio customizado com subdomínio por município, o slug vem do subdomínio
automaticamente.

---

## Ordem recomendada

1. Suba o **Render** primeiro e pegue a URL da API.
2. Suba o **apps/web** no Vercel já com `NEXT_PUBLIC_YOLO_API_URL` preenchida.
3. Suba o **apps/admin** no Vercel.

## Rodando localmente (referência)

Terminal 1 — API:
```bash
cd apps/api
pip install -r requirements.txt
uvicorn main:app --host 0.0.0.0 --port 8000 --reload
```

Terminal 2 — Web:
```bash
cd apps/web
npm install
npm run dev
```
