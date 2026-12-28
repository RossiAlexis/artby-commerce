"use client";

import { signIn } from "next-auth/react";
import { useState, useTransition } from "react";
import { toast } from "sonner";
import { changeAdminPasswordAction } from "@/app/actions/admin-password";
import { SectionHeading } from "@/components/admin/section-heading";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { keepFields } from "@/lib/keep-fields";

const FIELDS = [
  {
    name: "currentPassword",
    label: "Contraseña actual",
    autoComplete: "current-password",
  },
  {
    name: "newPassword",
    label: "Contraseña nueva",
    autoComplete: "new-password",
  },
  {
    name: "repeatedPassword",
    label: "Repetí la contraseña nueva",
    autoComplete: "new-password",
  },
] as const;

export function PasswordForm() {
  // Keys the form, so a successful change starts it over empty.
  const [changes, setChanges] = useState(0);
  const [error, setError] = useState<string | null>(null);
  const [isPending, startTransition] = useTransition();

  function handleSubmit(formData: FormData) {
    setError(null);
    const newPassword = String(formData.get("newPassword") ?? "");

    startTransition(async () => {
      const result = await changeAdminPasswordAction({
        currentPassword: String(formData.get("currentPassword") ?? ""),
        newPassword,
        repeatedPassword: String(formData.get("repeatedPassword") ?? ""),
      });
      if (!result.success) {
        setError(result.error);
        return;
      }

      // The change ended this session too, so start a new one.
      const signedIn = await signIn("credentials", {
        email: result.email,
        password: newPassword,
        redirect: false,
      });
      if (!signedIn || signedIn.error) {
        window.location.assign("/admin/settings");
        return;
      }
      setChanges((count) => count + 1);
      toast.success("Contraseña actualizada.");
    });
  }

  return (
    <form
      key={changes}
      onSubmit={keepFields(handleSubmit)}
      className="flex max-w-[508px] flex-col gap-6"
    >
      <SectionHeading>Contraseña</SectionHeading>
      <p className="text-[12px] text-[#7c756f]">
        Al cambiarla se cierra la sesión en todos los demás dispositivos. Usá al
        menos 8 caracteres.
      </p>
      {FIELDS.map(({ name, label, autoComplete }) => (
        <div key={name} className="flex flex-col gap-2">
          <Label
            htmlFor={name}
            className="text-[13px] font-medium text-[#1c1917]"
          >
            {label}
          </Label>
          <Input
            id={name}
            name={name}
            type="password"
            autoComplete={autoComplete}
            required
            disabled={isPending}
            className="h-[42px] rounded-[6px] border-[#e2d8ce] bg-white px-[13px] text-sm text-[#1c1917]"
          />
        </div>
      ))}
      {error && <p className="text-destructive text-sm">{error}</p>}
      <Button
        type="submit"
        disabled={isPending}
        className="bg-primary hover:bg-primary-hover h-auto self-end rounded-[4px] px-[19px] py-[14px] text-sm text-white"
      >
        {isPending ? "Cambiando…" : "Cambiar contraseña"}
      </Button>
    </form>
  );
}
