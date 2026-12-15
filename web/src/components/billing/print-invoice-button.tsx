"use client";

import { Printer } from "lucide-react";
import { Button } from "@/components/ui/button";

export function PrintInvoiceButton() {
  return (
    <Button type="button" variant="cta" onClick={() => window.print()}>
      <Printer data-icon="inline-start" aria-hidden />
      Imprimir / Guardar PDF
    </Button>
  );
}
