import express, { Router } from "express";
import { authenticate, authorize } from "../../middlewares/auth";
import { AppError } from "../../utils/AppError";
import { detectImageType } from "../../utils/photo";
import { staffUpdateSchema, studentUpdateSchema } from "./account.schema";
import * as service from "./account.service";

const router = Router();

router.use(authenticate);

router.get("/", async (req, res) => {
  res.json(await service.getProfile(req.user!.id));
});

router.patch("/", async (req, res) => {
  const user = req.user!;
  const { requested } =
    user.role === "ALUNO"
      ? await service.updateStudent(user.id, studentUpdateSchema.parse(req.body ?? {}))
      : await service.updateStaff(user.id, staffUpdateSchema.parse(req.body ?? {}));
  res.json({ requested, profile: await service.getProfile(user.id) });
});

router.delete("/requests/:id", authorize("ALUNO"), async (req, res) => {
  await service.cancelRequest(req.user!.id, req.params.id);
  res.status(204).end();
});

// Foto de perfil: o navegador envia a imagem crua (até 1 MB). O tipo é conferido pelos bytes.
const rawImage = express.raw({ type: ["image/png", "image/jpeg", "image/webp"], limit: "1mb" });

router.put("/photo", rawImage, async (req, res) => {
  const body = req.body;
  if (!Buffer.isBuffer(body) || body.length === 0) {
    throw new AppError(415, "Envie uma imagem PNG, JPEG ou WebP de até 1 MB");
  }
  const mime = detectImageType(body);
  if (!mime) throw new AppError(415, "O arquivo não é uma imagem PNG, JPEG ou WebP válida");
  await service.savePhoto(req.user!.id, body, mime);
  res.status(204).end();
});

router.delete("/photo", async (req, res) => {
  await service.removePhoto(req.user!.id);
  res.status(204).end();
});

// Cada um vê a própria foto; a equipe vê a de qualquer usuário.
router.get("/photo/:userId", async (req, res) => {
  const me = req.user!;
  if (me.id !== req.params.userId && me.role === "ALUNO") {
    throw new AppError(403, "Você não tem permissão para ver esta foto");
  }
  const photo = await service.getPhoto(req.params.userId);
  if (!photo) throw new AppError(404, "Foto não encontrada");
  res.setHeader("Content-Type", photo.mimeType);
  res.setHeader("Cache-Control", "private, max-age=3600");
  res.send(Buffer.from(photo.data));
});

export default router;
