import type { Metadata } from "next";
import { isGoogleSignInEnabled } from "@/lib/auth/google";
import { SignInForm } from "@/components/account/sign-in-form";

export const metadata: Metadata = {
  title: "Ingresar — Art by Vero Miller",
};

// Only relative, same-origin paths are safe to redirect to after sign-in —
// an absolute or protocol-relative URL here would let `?callbackUrl=` send
// the user off-site right after they authenticate (CWE-601 open redirect).
function sanitizeCallbackUrl(callbackUrl: string | undefined) {
  // Resolved the way a browser would, since it also reads "/\\evil.com" as an
  // absolute URL.
  const base = "http://same-origin.invalid";
  if (callbackUrl?.startsWith("/") && URL.canParse(callbackUrl, base)) {
    const url = new URL(callbackUrl, base);
    // "/.//evil.com" keeps the origin but leaves "//evil.com" as its path.
    if (url.origin === base && !url.pathname.startsWith("//")) {
      return url.pathname + url.search + url.hash;
    }
  }
  return "/cuenta";
}

export default async function IngresarPage(props: {
  searchParams?: Promise<{ callbackUrl?: string }>;
}) {
  const searchParams = await props.searchParams;
  const callbackUrl = sanitizeCallbackUrl(searchParams?.callbackUrl);

  return (
    <div className="flex justify-center px-6 py-14 md:px-10 lg:py-16">
      <SignInForm
        callbackUrl={callbackUrl}
        withGoogle={isGoogleSignInEnabled}
      />
    </div>
  );
}
