"use client";

import { Button } from "@/components/ui/button";

export default function ErrorPage({
  unstable_retry,
}: {
  unstable_retry: () => void;
}) {
  return (
    <main className="flex flex-1 flex-col items-center justify-center gap-4 px-6 py-24 text-center">
      <h1 className="font-serif text-3xl font-medium">Algo salió mal</h1>
      <p className="text-muted-foreground">
        No pudimos completar lo que pediste. Intentá de nuevo en un momento.
      </p>
      <Button onClick={() => unstable_retry()}>Intentar de nuevo</Button>
    </main>
  );
}
