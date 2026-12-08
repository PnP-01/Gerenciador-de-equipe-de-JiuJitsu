import { Router } from "express";
import { authenticate, authorize } from "../../middlewares/auth";
import { validate } from "../../middlewares/validate";
import { accessSchema, createStudentSchema, listQuerySchema, updateStudentSchema } from "./students.schema";
import * as service from "./students.service";

const router = Router();
const staff = authorize("ADMIN", "PROFESSOR");

router.use(authenticate);

// O aluno só enxerga o próprio cadastro. Esta rota vem antes de "/:id".
router.get("/me", authorize("ALUNO"), async (req, res) => {
  res.json(await service.getMine(req.user!.studentId));
});

router.get("/", staff, async (req, res) => {
  res.json(await service.list(listQuerySchema.parse(req.query)));
});

router.post("/", staff, validate(createStudentSchema), async (req, res) => {
  res.status(201).json(await service.create(req.user!.id, req.body));
});

router.get("/:id", staff, async (req, res) => {
  res.json(await service.getById(req.params.id));
});

router.patch("/:id", staff, validate(updateStudentSchema), async (req, res) => {
  res.json(await service.update(req.user!.id, req.params.id, req.body));
});

router.post("/:id/access", staff, validate(accessSchema), async (req, res) => {
  res.status(201).json(await service.createAccess(req.user!.id, req.params.id, req.body));
});

// Somente o administrador remove alunos.
router.delete("/:id", authorize("ADMIN"), async (req, res) => {
  await service.remove(req.user!.id, req.params.id);
  res.status(204).end();
});

export default router;
