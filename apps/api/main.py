from fastapi import FastAPI, UploadFile, File
from fastapi.responses import Response
from fastapi.middleware.cors import CORSMiddleware
import cv2
import numpy as np

from blur_core import FaceBlurrer

app = FastAPI()

app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

# Deteccao + blur com ONNX Runtime (sem PyTorch). O modelo .onnx e' gerado a
# partir do .pt pelo _export_and_test.py. Carregado uma vez no startup.
blurrer = FaceBlurrer("models/yolov8n-face.onnx")


@app.get("/")
async def health():
    # Endpoint de health check
    return {"status": "ok"}


@app.post("/blur")
async def blur_faces(file: UploadFile = File(...)):
    # Ler a imagem enviada
    contents = await file.read()
    nparr = np.frombuffer(contents, np.uint8)
    img = cv2.imdecode(nparr, cv2.IMREAD_COLOR)

    if img is None:
        return Response(status_code=400, content="Invalid image format")

    # Detecta rostos e borra cada um (downscale forte -> upscale -> suavizada)
    result, _ = blurrer.blur_faces(img)

    _, buffer = cv2.imencode(".jpg", result, [int(cv2.IMWRITE_JPEG_QUALITY), 90])
    return Response(content=buffer.tobytes(), media_type="image/jpeg")
