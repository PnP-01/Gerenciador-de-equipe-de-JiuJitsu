import { Router } from "express";
import { z } from "zod";
import { authenticate, authorize } from "../../middlewares/auth";
import * as service from "./approvals.service";

const router = Router();

// Somente administrador e professor analisam as solicitações dos alunos.
router.use(authenticate, authorize("ADMIN", "PROFESSOR"));

const query = z.object({ status: z.enum(["PENDENTE", "APROVADA", "REJEITADA", "TODAS"]).default("PENDENTE") });

router.get("/", async (req, res) => {
  res.json(await service.list(query.parse(req.query).status));
});

router.post("/:id/approve", async (req, res) => {
  await service.review(req.user!.id, req.params.id, "APROVADA");
  res.status(204).end();
});

router.post("/:id/reject", async (req, res) => {
  await service.review(req.user!.id, req.params.id, "REJEITADA");
  res.status(204).end();
});

export default router;
