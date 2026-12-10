import type { Role } from "@prisma/client";

declare global {
  namespace Express {
    interface Request {
      user?: {
        id: string;
        name: string;
        email: string;
        role: Role;
        studentId: string | null;
        mustChangePassword: boolean;
        photoUrl: string | null;
      };
    }
  }
}

export {};
