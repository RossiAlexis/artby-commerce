import Link from "next/link";
import { SiteFooter } from "@/components/homepage/site-footer";
import { SiteHeader } from "@/components/homepage/site-header";

export default function NotFound() {
  return (
    <div className="flex flex-1 flex-col">
      <SiteHeader />
      <main className="flex flex-1 flex-col items-center justify-center gap-4 px-6 py-24 text-center">
        <h1 className="font-serif text-3xl font-medium">
          No encontramos esta página
        </h1>
        <p className="text-muted-foreground">
          Puede que el enlace haya cambiado o que la obra ya no esté publicada.
        </p>
        <Link href="/galeria" className="text-primary font-medium">
          Ver galería
        </Link>
      </main>
      <SiteFooter />
    </div>
  );
}
