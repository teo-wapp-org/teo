"use client";

import { useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { toast } from "sonner";
import { Download, ShieldAlert, Trash2 } from "lucide-react";
import { Button, buttonVariants } from "@/components/ui/button";
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { anonymizeContactAction } from "@/app/app/[org]/clientes/[id]/actions";
import { cn } from "@/lib/utils";

export function ContactPrivacyPanel({
  slug,
  contactId,
  contactName,
  canDelete,
}: {
  slug: string;
  contactId: string;
  contactName: string;
  canDelete: boolean;
}) {
  const router = useRouter();
  const [open, setOpen] = useState(false);
  const [confirmText, setConfirmText] = useState("");
  const [pending, startTransition] = useTransition();

  const exportBase = `/app/${slug}/clientes/${contactId}/export`;

  function handleDelete() {
    if (confirmText.trim().toUpperCase() !== "ELIMINAR") return;
    startTransition(async () => {
      const res = await anonymizeContactAction(slug, contactId);
      if (!res.ok) {
        toast.error(res.error);
        return;
      }
      setOpen(false);
      setConfirmText("");
      toast.success(`Datos eliminados (${res.messagesCleaned} mensajes limpiados, ${res.mediaRemoved} archivos borrados).`);
      router.refresh();
    });
  }

  return (
    <div className="space-y-4">
      <p className="text-xs leading-relaxed text-muted-foreground">
        Cumplimiento LOPDP y políticas de Meta: descarga los datos del cliente o elimínalos de forma irreversible dejando registro en auditoría.
      </p>

      <div className="flex flex-wrap gap-2">
        <a href={`${exportBase}?format=json`} download className={cn(buttonVariants({ variant: "outline", size: "sm" }))}>
          <Download className="size-3.5" aria-hidden /> Exportar JSON
        </a>
        <a href={`${exportBase}?format=csv`} download className={cn(buttonVariants({ variant: "outline", size: "sm" }))}>
          <Download className="size-3.5" aria-hidden /> Exportar CSV
        </a>
      </div>

      {canDelete && (
        <div className="border-t border-border pt-3">
          <Button
            type="button"
            variant="destructive"
            size="sm"
            className="cursor-pointer"
            onClick={() => setOpen(true)}
          >
            <Trash2 className="size-3.5" aria-hidden /> Eliminar datos del cliente
          </Button>
        </div>
      )}

      <Dialog open={open} onOpenChange={setOpen}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle className="flex items-center gap-2 text-destructive-foreground">
              <ShieldAlert className="size-5" aria-hidden /> Eliminar datos personales (LOPDP)
            </DialogTitle>
            <DialogDescription>
              Esta acción anonimizará a <strong>{contactName}</strong>, borrará el contenido de sus mensajes, sus archivos
              adjuntos y comprobantes en Storage, y quedará registrada en la auditoría. No se puede deshacer.
            </DialogDescription>
          </DialogHeader>

          <div className="space-y-2">
            <Label htmlFor="lopdp-confirm">Escribe ELIMINAR para confirmar</Label>
            <Input
              id="lopdp-confirm"
              value={confirmText}
              onChange={(e) => setConfirmText(e.target.value)}
              placeholder="ELIMINAR"
              autoComplete="off"
            />
          </div>

          <DialogFooter>
            <Button type="button" variant="outline" onClick={() => setOpen(false)} disabled={pending}>
              Cancelar
            </Button>
            <Button
              type="button"
              variant="destructive"
              onClick={handleDelete}
              disabled={pending || confirmText.trim().toUpperCase() !== "ELIMINAR"}
            >
              {pending ? "Eliminando…" : "Confirmar eliminación"}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
}
