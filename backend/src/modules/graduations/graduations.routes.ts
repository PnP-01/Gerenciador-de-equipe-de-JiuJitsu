import { Router, type Request, type Response } from "express";
import { authenticate, authorize } from "../../middlewares/auth";
import { validate } from "../../middlewares/validate";
import { AppError } from "../../utils/AppError";
import { certificateFilename, streamCertificate, type CertificateData } from "./certificate";
import { criterionSchema, registerSchema } from "./graduations.schema";
import * as service from "./graduations.service";

const router = Router();
const staff = authorize("ADMIN", "PROFESSOR");

router.use(authenticate);

// Equipe vê qualquer aluno; o aluno só vê (e emite certificado) do próprio cadastro.
function assertCanView(req: Request, studentId: string) {
  if (req.user!.role === "ALUNO" && req.user!.studentId !== studentId) {
    throw new AppError(403, "Você não tem permissão para ver os dados de outro aluno");
  }
}

function sendCertificate(res: Response, data: CertificateData) {
  res.setHeader("Content-Type", "application/pdf");
  res.setHeader("Content-Disposition", `attachment; filename="${certificateFilename(data)}"`);
  streamCertificate(data, res);
}

router.get("/criteria", staff, async (_req, res) => {
  res.json(await service.listCriteria());
});

router.put("/criteria", staff, validate(criterionSchema), async (req, res) => {
  res.json(await service.saveCriterion(req.user!.id, req.body));
});

router.get("/overview", staff, async (_req, res) => {
  res.json(await service.overview());
});

router.get("/students/:id", async (req, res) => {
  assertCanView(req, req.params.id);
  res.json(await service.detail(req.params.id, req.user!.role === "ALUNO"));
});

router.post("/students/:id", staff, validate(registerSchema), async (req, res) => {
  res.status(201).json(await service.register(req.user!.id, req.params.id, req.body));
});

router.get("/students/:id/certificate", async (req, res) => {
  assertCanView(req, req.params.id);
  sendCertificate(res, await service.certificateForStudent(req.params.id));
});

router.get("/history/:historyId/certificate", async (req, res) => {
  const data = await service.certificateForHistory(req.params.historyId);
  assertCanView(req, data.studentId);
  sendCertificate(res, data);
});

export default router;
