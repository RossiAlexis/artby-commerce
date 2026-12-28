import type { ReactElement } from "react";
import { emailFrom, resend } from "./client";

export async function sendEmail({
  to,
  subject,
  template,
  replyTo,
}: {
  to: string;
  subject: string;
  template: ReactElement;
  replyTo?: string;
}) {
  const { data, error } = await resend.emails.send({
    from: emailFrom,
    to,
    subject,
    react: template,
    replyTo,
  });

  if (error) {
    throw new Error(error.message);
  }

  return data;
}
