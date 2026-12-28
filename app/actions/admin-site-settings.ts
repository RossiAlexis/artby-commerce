"use server";
import { del, put } from "@vercel/blob";
import { revalidatePath } from "next/cache";
import z from "zod";
import { requireAdminAction } from "@/lib/auth/require-admin";
import { getSiteSettings, updateSiteSettings } from "@/lib/db/site-settings";
import {
  CENTERED,
  coverFramingSchema,
  framingToColumns,
  type CoverFraming,
} from "@/lib/cover-framing";
import { imageUploadError } from "@/lib/images/upload-limits";

const siteSettingsFieldsSchema = z.object({
  announcementBar: z.string().trim(),
  heroTagline: z.string().trim().min(1),
  aboutTitle: z.string().trim().min(1),
  aboutDescription: z.string().trim().min(1),
  postPurchaseMessage: z.string().trim(),
  instagramUrl: z.string().trim(),
  contactEmail: z.string().trim(),
});

export type SiteSettingsFormInput = z.infer<typeof siteSettingsFieldsSchema>;

export type SiteSettingsFormResult =
  { success: true } | { success: false; error: string };

export async function updateSiteSettingsAction(
  input: SiteSettingsFormInput,
): Promise<SiteSettingsFormResult> {
  await requireAdminAction();
  const parsed = siteSettingsFieldsSchema.safeParse(input);
  if (!parsed.success) {
    return {
      success: false,
      error: "Revisá los campos: falta completar alguno.",
    };
  }

  const { data } = parsed;
  await updateSiteSettings({
    announcementBar: data.announcementBar || null,
    heroTagline: data.heroTagline,
    aboutTitle: data.aboutTitle,
    aboutDescription: data.aboutDescription,
    postPurchaseMessage: data.postPurchaseMessage || null,
    // Only "instagram" and "email" are surfaced in the admin form today, so
    // saving replaces the whole map with just these two known keys.
    socialLinks: data.instagramUrl ? { instagram: data.instagramUrl } : {},
    contactInfo: data.contactEmail ? { email: data.contactEmail } : {},
  });

  revalidatePath("/admin/site-settings");
  revalidatePath("/");
  return { success: true };
}

export async function updateCoverFramingAction(
  framing: CoverFraming,
): Promise<SiteSettingsFormResult> {
  await requireAdminAction();
  const parsed = coverFramingSchema.safeParse(framing);
  if (!parsed.success) {
    return { success: false, error: "Ese encuadre no es válido." };
  }

  await updateSiteSettings(framingToColumns(parsed.data));
  revalidatePath("/admin/site-settings");
  revalidatePath("/");
  return { success: true };
}

export type SiteSettingsImageField = "cover" | "about";

export type UploadSiteSettingsImageResult =
  { success: true; url: string } | { success: false; error: string };

export async function uploadSiteSettingsImageAction(
  field: SiteSettingsImageField,
  formData: FormData,
  coverFraming: CoverFraming = { desktop: CENTERED, mobile: CENTERED },
): Promise<UploadSiteSettingsImageResult> {
  await requireAdminAction();

  const file = formData.get("file");
  if (!(file instanceof File)) {
    return { success: false, error: "No recibimos ningún archivo." };
  }
  const invalid = imageUploadError(file);
  if (invalid) return { success: false, error: invalid };
  const framing = coverFramingSchema.safeParse(coverFraming);
  if (!framing.success) {
    return { success: false, error: "Ese encuadre no es válido." };
  }

  const current = await getSiteSettings();
  const columnKey = field === "cover" ? "coverImageUrl" : "aboutImageUrl";

  const blob = await put(
    `site-settings/${field}/${crypto.randomUUID()}`,
    file,
    {
      access: "public",
      contentType: file.type,
      oidcToken: process.env.VERCEL_OIDC_TOKEN,
      storeId: process.env.BLOB_STORE_ID,
    },
  );

  await updateSiteSettings({
    [columnKey]: blob.url,
    ...(field === "cover" && framingToColumns(framing.data)),
  });

  const previousUrl = current?.[columnKey];
  // Seeded images live in /public, not in Blob storage.
  if (previousUrl?.startsWith("https://")) {
    // The new image is already live, so a failed cleanup must not be reported
    // as a failed upload.
    await del(previousUrl, {
      oidcToken: process.env.VERCEL_OIDC_TOKEN,
      storeId: process.env.BLOB_STORE_ID,
    }).catch((error) => {
      console.error(`Could not delete the replaced ${field} image:`, error);
    });
  }

  revalidatePath("/admin/site-settings");
  revalidatePath("/");
  return { success: true, url: blob.url };
}
