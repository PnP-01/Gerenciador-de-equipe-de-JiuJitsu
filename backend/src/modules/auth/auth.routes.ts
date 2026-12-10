import { Router } from "express";
import rateLimit from "express-rate-limit";
import { env } from "../../config/env";
import { authenticateAllowingPasswordChange, COOKIE_NAME } from "../../middlewares/auth";
import { validate } from "../../middlewares/validate";
import { changePasswordSchema, loginSchema } from "./auth.schema";
import * as service from "./auth.service";

const router = Router();

const loginLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  limit: 20,
  standardHeaders: true,
  legacyHeaders: false,
  message: { message: "Muitas tentativas de login. Tente novamente em alguns minutos." },
});

const cookieBase = {
  httpOnly: true,
  sameSite: "lax" as const,
  secure: env.NODE_ENV === "production",
  path: "/",
};

router.post("/login", loginLimiter, validate(loginSchema), async (req, res) => {
  const { token, user } = await service.login(req.body.email, req.body.password);
  res.cookie(COOKIE_NAME, token, { ...cookieBase, maxAge: service.TOKEN_TTL_SECONDS * 1000 });
  res.json({ user });
});

router.post("/logout", (_req, res) => {
  res.clearCookie(COOKIE_NAME, cookieBase);
  res.status(204).end();
});

router.get("/me", authenticateAllowingPasswordChange, (req, res) => {
  res.json({ user: req.user });
});

router.post("/change-password", authenticateAllowingPasswordChange, validate(changePasswordSchema), async (req, res) => {
  await service.changePassword(req.user!.id, req.body.currentPassword, req.body.newPassword);
  res.status(204).end();
});

export default router;
