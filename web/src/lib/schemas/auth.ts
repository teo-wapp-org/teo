import { z } from "zod";

export const NewPasswordSchema = z
  .object({
    password: z.string().min(8, "La contraseña debe tener al menos 8 caracteres").max(72, "Máximo 72 caracteres"),
    confirm: z.string(),
  })
  .refine((v) => v.password === v.confirm, { message: "Las contraseñas no coinciden", path: ["confirm"] });

export const ChangePasswordSchema = z
  .object({ current: z.string().min(1, "Ingresa tu contraseña actual") })
  .and(NewPasswordSchema)
  .refine((v) => v.current !== v.password, { message: "Usa una contraseña distinta a la actual", path: ["password"] });
