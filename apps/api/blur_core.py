"""
Nucleo de deteccao + blur de rostos usando ONNX Runtime (sem PyTorch).

Mantido separado do main.py para poder testar a logica isoladamente.
O modelo yolov8n-face e' exportado para ONNX (models/yolov8n-face.onnx) e
roda com onnxruntime, que usa ~150MB de RAM (vs ~450MB do PyTorch) -> cabe
no plano free do Render (512MB).
"""
from __future__ import annotations

import cv2
import numpy as np
import onnxruntime as ort

CONF_THRESHOLD = 0.5   # confianca minima para considerar um rosto
IOU_THRESHOLD = 0.45   # NMS


class FaceBlurrer:
    def __init__(self, model_path: str) -> None:
        # CPUExecutionProvider: o Render so tem CPU. Limitar threads reduz
        # o overhead de memoria.
        opts = ort.SessionOptions()
        opts.intra_op_num_threads = 1
        opts.inter_op_num_threads = 1
        self.session = ort.InferenceSession(
            model_path, sess_options=opts, providers=["CPUExecutionProvider"]
        )
        inp = self.session.get_inputs()[0]
        self.input_name = inp.name
        # shape esperado: [1, 3, H, W]. Se dinamico, assume 640.
        _, _, h, w = inp.shape
        self.in_h = int(h) if isinstance(h, int) else 640
        self.in_w = int(w) if isinstance(w, int) else 640

    def _letterbox(self, img: np.ndarray) -> tuple[np.ndarray, float, int, int]:
        """Redimensiona mantendo proporcao e preenche para (in_w, in_h)."""
        ih, iw = img.shape[:2]
        r = min(self.in_h / ih, self.in_w / iw)
        nh, nw = int(round(ih * r)), int(round(iw * r))
        resized = cv2.resize(img, (nw, nh), interpolation=cv2.INTER_LINEAR)
        canvas = np.full((self.in_h, self.in_w, 3), 114, dtype=np.uint8)
        pad_x = (self.in_w - nw) // 2
        pad_y = (self.in_h - nh) // 2
        canvas[pad_y:pad_y + nh, pad_x:pad_x + nw] = resized
        return canvas, r, pad_x, pad_y

    def _preprocess(self, img: np.ndarray):
        canvas, r, pad_x, pad_y = self._letterbox(img)
        blob = cv2.cvtColor(canvas, cv2.COLOR_BGR2RGB).astype(np.float32) / 255.0
        blob = np.transpose(blob, (2, 0, 1))[np.newaxis, ...]  # NCHW
        return np.ascontiguousarray(blob), r, pad_x, pad_y

    def _postprocess(self, output: np.ndarray, r: float, pad_x: int, pad_y: int):
        """
        YOLOv8 detection: saida [1, 4+nc, N] (ex.: [1, 5, 8400] p/ 1 classe).
        Normaliza para [N, 4+nc] e extrai boxes acima do threshold.
        """
        out = output[0]                      # [4+nc, N] ou [N, 4+nc]
        if out.shape[0] < out.shape[1]:      # [4+nc, N] -> transpoe
            out = out.T                      # [N, 4+nc]
        boxes_cxcywh = out[:, :4]
        scores = out[:, 4:].max(axis=1)      # melhor score entre as classes
        keep = scores >= CONF_THRESHOLD
        boxes_cxcywh = boxes_cxcywh[keep]
        scores = scores[keep]
        if len(boxes_cxcywh) == 0:
            return []

        # cxcywh (coords do input do modelo) -> xyxy na imagem original
        cx, cy, bw, bh = boxes_cxcywh.T
        x1 = (cx - bw / 2 - pad_x) / r
        y1 = (cy - bh / 2 - pad_y) / r
        x2 = (cx + bw / 2 - pad_x) / r
        y2 = (cy + bh / 2 - pad_y) / r

        boxes_xywh = np.stack([x1, y1, x2 - x1, y2 - y1], axis=1).tolist()
        idxs = cv2.dnn.NMSBoxes(
            boxes_xywh, scores.tolist(), CONF_THRESHOLD, IOU_THRESHOLD
        )
        if len(idxs) == 0:
            return []
        idxs = np.array(idxs).flatten()
        return [(int(x1[i]), int(y1[i]), int(x2[i]), int(y2[i])) for i in idxs]

    @staticmethod
    def _blur_region(img: np.ndarray, x1: int, y1: int, x2: int, y2: int) -> None:
        """Blur forte e BARATO: encolhe a regiao e amplia de volta.

        Evita o GaussianBlur com kernel gigante (custava ~60s+ e estourava
        memoria). O downscale->upscale da o mesmo efeito de anonimizacao por
        uma fracao do custo.
        """
        h, w = img.shape[:2]
        # padding de 15% como na versao anterior
        pw, ph = int((x2 - x1) * 0.15), int((y2 - y1) * 0.15)
        fx1, fy1 = max(0, x1 - pw), max(0, y1 - ph)
        fx2, fy2 = min(w, x2 + pw), min(h, y2 + ph)
        face = img[fy1:fy2, fx1:fx2]
        if face.size == 0:
            return
        fh, fw = face.shape[:2]
        # Reduz o rosto para no maximo ~14px no maior lado (absoluto, nao
        # relativo): garante que nenhum traco facial sobreviva, seja o rosto
        # grande ou pequeno. Depois amplia de volta e suaviza.
        target = 14
        scale = target / max(fw, fh)
        sw, sh = max(1, int(fw * scale)), max(1, int(fh * scale))
        small = cv2.resize(face, (sw, sh), interpolation=cv2.INTER_LINEAR)
        blurred = cv2.resize(small, (fw, fh), interpolation=cv2.INTER_LINEAR)
        # kernel impar proporcional ao rosto, limitado para nao custar caro
        k = max(15, (min(fw, fh) // 5) | 1)
        k = min(k, 51)
        blurred = cv2.GaussianBlur(blurred, (k, k), 0)
        img[fy1:fy2, fx1:fx2] = blurred

    def blur_faces(self, img: np.ndarray) -> tuple[np.ndarray, int]:
        blob, r, pad_x, pad_y = self._preprocess(img)
        output = self.session.run(None, {self.input_name: blob})[0]
        boxes = self._postprocess(output, r, pad_x, pad_y)
        for (x1, y1, x2, y2) in boxes:
            self._blur_region(img, x1, y1, x2, y2)
        return img, len(boxes)
