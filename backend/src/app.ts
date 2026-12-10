import cookieParser from "cookie-parser";
import cors from "cors";
import express from "express";
import helmet from "helmet";
import { env } from "./config/env";
import { errorHandler, notFound } from "./middlewares/errorHandler";
import accountRoutes from "./modules/account/account.routes";
import approvalsRoutes from "./modules/approvals/approvals.routes";
import attendanceRoutes from "./modules/attendance/attendance.routes";
import authRoutes from "./modules/auth/auth.routes";
import graduationsRoutes from "./modules/graduations/graduations.routes";
import paymentsRoutes from "./modules/payments/payments.routes";
import studentsRoutes from "./modules/students/students.routes";
import usersRoutes from "./modules/users/users.routes";

export const app = express();

app.use(helmet());
app.use(cors({ origin: env.CORS_ORIGIN, credentials: true }));
app.use(express.json({ limit: "1mb" }));
app.use(cookieParser());

app.get("/api/health", (_req, res) => {
  res.json({ status: "ok" });
});

app.use("/api/auth", authRoutes);
app.use("/api/account", accountRoutes);
app.use("/api/approvals", approvalsRoutes);
app.use("/api/attendance", attendanceRoutes);
app.use("/api/graduations", graduationsRoutes);
app.use("/api/payments", paymentsRoutes);
app.use("/api/students", studentsRoutes);
app.use("/api/users", usersRoutes);

app.use(notFound);
app.use(errorHandler);
