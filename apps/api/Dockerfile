# API de blur de rostos (FastAPI + ONNX Runtime)
FROM python:3.11-slim

# libglib2.0-0 cobre as libs nativas que o opencv-python-headless ainda usa.
# (Sem PyTorch e sem opencv completo, nao precisamos mais do libgl1.)
RUN apt-get update \
    && apt-get install -y --no-install-recommends libglib2.0-0 \
    && rm -rf /var/lib/apt/lists/*

WORKDIR /app

# Instala as dependencias (cacheado por camada)
COPY requirements.txt .
RUN pip install --no-cache-dir -r requirements.txt

# Copia o codigo e o modelo ONNX (main.py carrega models/yolov8n-face.onnx)
COPY . .

# Render injeta a porta via $PORT; default 8000 para rodar local
ENV PORT=8000
EXPOSE 8000

# Shell form para que $PORT seja expandido em runtime
CMD uvicorn main:app --host 0.0.0.0 --port $PORT
