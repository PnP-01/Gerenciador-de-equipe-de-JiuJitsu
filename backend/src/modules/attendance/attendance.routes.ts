import { Router } from "express";
import { authenticate, authorize } from "../../middlewares/auth";
import { validate } from "../../middlewares/validate";
import { AppError } from "../../utils/AppError";
import {
  createSessionSchema,
  historyQuery,
  listSessionsQuery,
  reportQuery,
  rosterQuery,
  updateSessionSchema,
} from "./attendance.schema";
import * as service from "./attendance.service";

const router = Router();
const staff = authorize("ADMIN", "PROFESSOR");

router.use(authenticate);

router.get("/roster", staff, async (req, res) => {
  res.json(await service.roster(rosterQuery.parse(req.query).category));
});

router.get("/class-names", staff, async (_req, res) => {
  res.json(await service.classNames());
});

router.get("/sessions", staff, async (req, res) => {
  res.json(await service.listSessions(listSessionsQuery.parse(req.query)));
});

router.post("/sessions", staff, validate(createSessionSchema), async (req, res) => {
  res.status(201).json(await service.createSession(req.user!.id, req.body));
});

router.get("/sessions/:id", staff, async (req, res) => {
  res.json(await service.getSession(req.params.id));
});

router.patch("/sessions/:id", staff, validate(updateSessionSchema), async (req, res) => {
  await service.updateSession(req.user!.id, req.params.id, req.body);
  res.status(204).end();
});

router.delete("/sessions/:id", staff, async (req, res) => {
  await service.removeSession(req.user!.id, req.params.id);
  res.status(204).end();
});

router.get("/report", staff, async (req, res) => {
  res.json(await service.report(reportQuery.parse(req.query)));
});

// Equipe vê qualquer aluno; o aluno só vê a própria frequência.
router.get("/students/:id", async (req, res) => {
  if (req.user!.role === "ALUNO" && req.user!.studentId !== req.params.id) {
    throw new AppError(403, "Você não tem permissão para ver a frequência de outro aluno");
  }
  res.json(await service.studentHistory(req.params.id, historyQuery.parse(req.query)));
});

export default router;
