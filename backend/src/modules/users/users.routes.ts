import { Router } from "express";
import { authenticate, authorize } from "../../middlewares/auth";
import { validate } from "../../middlewares/validate";
import { createUserSchema, updateUserSchema } from "./users.schema";
import * as service from "./users.service";

const router = Router();

// Somente administradores gerenciam usuários.
router.use(authenticate, authorize("ADMIN"));

router.get("/", async (_req, res) => {
  res.json(await service.list());
});

router.post("/", validate(createUserSchema), async (req, res) => {
  res.status(201).json(await service.create(req.user!.id, req.body));
});

router.patch("/:id", validate(updateUserSchema), async (req, res) => {
  res.json(await service.update(req.user!.id, req.params.id, req.body));
});

router.delete("/:id", async (req, res) => {
  await service.remove(req.user!.id, req.params.id);
  res.status(204).end();
});

export default router;
