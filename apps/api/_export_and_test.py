"""
Script ONE-OFF (nao vai pro deploy): exporta yolov8n-face.pt -> .onnx e testa
a inferencia ONNX contra uma imagem de rosto, salvando o resultado borrado.

Uso: python _export_and_test.py <imagem_teste.jpg>
"""
import sys
import os
from pathlib import Path

import cv2

HERE = Path(__file__).parent
PT = HERE / "models" / "yolov8n-face.pt"
ONNX = HERE / "models" / "yolov8n-face.onnx"


def export() -> None:
    if ONNX.exists():
        print(f"[export] {ONNX.name} ja existe, pulando export")
        return
    from ultralytics import YOLO
    print(f"[export] carregando {PT.name} e exportando para ONNX (imgsz=640)...")
    model = YOLO(str(PT))
    model.export(format="onnx", imgsz=640, opset=12, simplify=True, dynamic=False)
    # ultralytics salva ao lado do .pt com mesmo nome
    produced = PT.with_suffix(".onnx")
    if produced != ONNX and produced.exists():
        produced.rename(ONNX)
    print(f"[export] OK -> {ONNX} ({ONNX.stat().st_size // 1024} KB)")


def test(img_path: str) -> None:
    from blur_core import FaceBlurrer
    print(f"[test] carregando ONNX e rodando em {img_path}")
    blurrer = FaceBlurrer(str(ONNX))
    print(f"[test] input do modelo: {blurrer.in_w}x{blurrer.in_h}")
    img = cv2.imread(img_path)
    assert img is not None, f"nao consegui ler {img_path}"
    out, n = blurrer.blur_faces(img)
    out_path = "/tmp/blur_onnx_result.jpg"
    cv2.imwrite(out_path, out)
    print(f"[test] rostos detectados: {n}")
    print(f"[test] resultado salvo em {out_path}")
    if n == 0:
        print("[test] ATENCAO: nenhum rosto detectado - verificar threshold/export")


if __name__ == "__main__":
    export()
    img = sys.argv[1] if len(sys.argv) > 1 else "/tmp/face_test.jpg"
    test(img)
