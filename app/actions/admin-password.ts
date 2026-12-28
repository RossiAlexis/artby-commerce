"use server";
import z from "zod";
import { requireAdminAction } from "@/lib/auth/require-admin";
import { changePassword } from "@/lib/db/users";

const changePasswordSchema = z
  .object({
    currentPassword: z.string(),
    newPassword: z
      .string()
      .min(8, "La contraseña nueva necesita al menos 8 caracteres.")
      // bcrypt ignores everything after 72 bytes.
      .refine((password) => new TextEncoder().encode(password).length <= 72, {
        message: "La contraseña nueva es demasiado larga.",
      }),
    repeatedPassword: z.string(),
  })
  .refine((input) => input.newPassword === input.repeatedPassword, {
    message: "Las contraseñas nuevas no coinciden.",
  })
  .refine((input) => input.newPassword !== input.currentPassword, {
    message: "Elegí una contraseña distinta de la actual.",
  });

export type ChangeAdminPasswordResult =
  { success: true; email: string } | { success: false; error: string };

/** Ends every admin session, this one included: sign in again after it. */
export async function changeAdminPasswordAction(
  input: z.infer<typeof changePasswordSchema>,
): Promise<ChangeAdminPasswordResult> {
  const { user } = await requireAdminAction();
  const parsed = changePasswordSchema.safeParse(input);
  if (!parsed.success) {
    return { success: false, error: parsed.error.issues[0].message };
  }

  const changed = await changePassword({ userId: user.id!, ...parsed.data });
  if (!changed) {
    return { success: false, error: "La contraseña actual no es correcta." };
  }
  return { success: true, email: user.email! };
}
