import { Router } from "express";
import { authenticate, authorize } from "../../middlewares/auth";
import { validate } from "../../middlewares/validate";
import { AppError } from "../../utils/AppError";
import { markSchema, monthSchema, settingsSchema } from "./payments.schema";
import * as service from "./payments.service";

const router = Router();
const staff = authorize("ADMIN", "PROFESSOR");

router.use(authenticate);

router.get("/settings", staff, async (_req, res) => {
  res.json(await service.getSettings());
});

// Só o administrador altera o valor e o dia de vencimento.
router.put("/settings", authorize("ADMIN"), validate(settingsSchema), async (req, res) => {
  res.json(await service.saveSettings(req.user!.id, req.body));
});

router.get("/month/:month", staff, async (req, res) => {
  res.json(await service.monthOverview(monthSchema.parse(req.params.month)));
});

router.put("/month/:month/students/:studentId", staff, validate(markSchema), async (req, res) => {
  const month = monthSchema.parse(req.params.month);
  res.json(await service.mark(req.user!.id, month, req.params.studentId, req.body));
});

// Equipe vê qualquer aluno; o aluno só vê as próprias mensalidades.
router.get("/students/:id", async (req, res) => {
  if (req.user!.role === "ALUNO" && req.user!.studentId !== req.params.id) {
    throw new AppError(403, "Você não tem permissão para ver as mensalidades de outro aluno");
  }
  res.json(await service.studentPayments(req.params.id));
});

export default router;
