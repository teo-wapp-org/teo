"use client";

import { useOptimistic, useState, useTransition } from "react";
import { ArrowDown, ArrowUp, Banknote, Coins, Landmark, Link2, Loader2, Pencil, Plus, Send, Smartphone, Trash2 } from "lucide-react";
import { toast } from "sonner";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { ConfirmButton } from "@/components/forms/confirm-dialog";
import { EmptyState, Field, NativeSelect, Switch, Textarea, TextInput } from "@/components/forms/fields";
import { useFormAction } from "@/components/forms/use-form-action";
import type { ActionState } from "@/lib/action-state";
import { deletePaymentMethod, movePaymentMethod, savePaymentMethod, setPaymentMethodActive } from "../actions";

export type PaymentMethodRow = {
  id: string;
  type: "pago_movil" | "transferencia" | "zelle" | "cripto" | "efectivo" | "link" | "otro";
  label: string;
  instructions: string;
  active: boolean;
  details: Record<string, string>;
};

const TYPE_LABEL: Record<PaymentMethodRow["type"], string> = {
  pago_movil: "Pago Móvil",
  transferencia: "Transferencia",
  zelle: "Zelle",
  cripto: "Binance / USDT",
  efectivo: "Efectivo",
  link: "Link de pago",
  otro: "Otro",
};
const TYPE_ICON = {
  pago_movil: Smartphone,
  transferencia: Landmark,
  zelle: Send,
  cripto: Coins,
  efectivo: Banknote,
  link: Link2,
  otro: Banknote,
} as const;

function summary(r: PaymentMethodRow) {
  const d = r.details;
  if (r.type === "pago_movil") return [d.banco, d.telefono, d.identificacion].filter(Boolean).join(" · ");
  if (r.type === "transferencia") return [d.banco, d.tipo_cuenta && `Cuenta ${d.tipo_cuenta}`, d.numero && `N.º ${d.numero}`, d.titular].filter(Boolean).join(" · ");
  if (r.type === "zelle") return [d.email || d.telefono, d.titular].filter(Boolean).join(" · ");
  if (r.type === "cripto") return [d.binance_id && `Binance Pay: ${d.binance_id}`, d.red && `${d.red}: ${d.direccion ?? ""}`].filter(Boolean).join(" · ");
  if (r.type === "link") return d.url ?? "";
  return d.notas ?? "";
}

type Change = { id: string; active: boolean } | { id: string; move: "up" | "down" };

function applyChange(rows: PaymentMethodRow[], c: Change): PaymentMethodRow[] {
  if ("active" in c) return rows.map((r) => (r.id === c.id ? { ...r, active: c.active } : r));
  const i = rows.findIndex((r) => r.id === c.id);
  const j = c.move === "up" ? i - 1 : i + 1;
  if (i < 0 || j < 0 || j >= rows.length) return rows;
  const next = [...rows];
  [next[i], next[j]] = [next[j], next[i]];
  return next;
}

export function PaymentMethods({ slug, rows: serverRows, canEdit }: { slug: string; rows: PaymentMethodRow[]; canEdit: boolean }) {
  const [editing, setEditing] = useState<PaymentMethodRow | "new" | null>(null);
  const [busy, start] = useTransition();
  const [rows, addChange] = useOptimistic(serverRows, applyChange);

  const run = (change: Change, action: () => Promise<ActionState>) =>
    start(async () => {
      addChange(change);
      const r = await action();
      if (r.ok && r.message) toast.success(r.message);
      else if (!r.ok && r.error) toast.error(r.error);
    });

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h2 className="text-lg font-semibold">Formas de pago</h2>
          <p className="text-sm text-muted-foreground">Teo las comparte con tus clientes cuando están listos para pagar.</p>
        </div>
        {canEdit && rows.length > 0 && (
          <Button variant="cta" onClick={() => setEditing("new")}>
            <Plus aria-hidden data-icon="inline-start" /> Agregar forma de pago
          </Button>
        )}
      </div>

      {rows.length === 0 ? (
        <EmptyState
          title="Aún no tienes formas de pago"
          action={
            canEdit && (
              <Button variant="cta" onClick={() => setEditing("new")}>
                <Plus aria-hidden data-icon="inline-start" /> Agregar forma de pago
              </Button>
            )
          }
        >
          Agrega Pago Móvil, transferencia bancaria, Zelle, Binance/USDT o efectivo. Teo se los enviará a tus clientes.
        </EmptyState>
      ) : (
        <ul className="space-y-3" aria-label="Formas de pago" aria-busy={busy}>
          {rows.map((r, i) => {
            const Icon = TYPE_ICON[r.type] ?? Banknote;
            return (
              <li key={r.id} className="flex flex-col gap-3 rounded-2xl border border-border bg-card p-4 sm:flex-row sm:items-center">
                <div className="flex min-w-0 flex-1 items-start gap-3">
                  <span className="grid size-10 shrink-0 place-items-center rounded-xl bg-secondary text-secondary-foreground">
                    <Icon className="size-5" aria-hidden />
                  </span>
                  <div className="min-w-0">
                    <div className="flex flex-wrap items-center gap-2">
                      <h3 className="font-semibold">{r.label}</h3>
                      <Badge variant="outline">{TYPE_LABEL[r.type] ?? r.type}</Badge>
                      {!r.active && <Badge variant="secondary">Inactiva</Badge>}
                    </div>
                    <p className="truncate text-sm text-muted-foreground">{summary(r) || "Sin detalles"}</p>
                  </div>
                </div>
                {canEdit && (
                  <div className="flex flex-wrap items-center gap-1">
                    <label className="mr-2 flex cursor-pointer items-center gap-2 text-sm">
                      <input
                        type="checkbox"
                        role="switch"
                        className="size-4 accent-primary"
                        checked={r.active}
                        onChange={(e) => {
                          const active = e.target.checked;
                          run({ id: r.id, active }, () => setPaymentMethodActive(slug, r.id, active));
                        }}
                        aria-label={`Activa: ${r.label}`}
                      />
                      Activa
                    </label>
                    <Button variant="ghost" size="icon" disabled={busy || i === 0} onClick={() => run({ id: r.id, move: "up" }, () => movePaymentMethod(slug, r.id, "up"))} aria-label={`Subir ${r.label}`}>
                      <ArrowUp aria-hidden />
                    </Button>
                    <Button variant="ghost" size="icon" disabled={busy || i === rows.length - 1} onClick={() => run({ id: r.id, move: "down" }, () => movePaymentMethod(slug, r.id, "down"))} aria-label={`Bajar ${r.label}`}>
                      <ArrowDown aria-hidden />
                    </Button>
                    <Button variant="ghost" size="icon" onClick={() => setEditing(r)} aria-label={`Editar ${r.label}`}>
                      <Pencil aria-hidden />
                    </Button>
                    <ConfirmButton
                      trigger={
                        <Button variant="ghost" size="icon" aria-label={`Eliminar ${r.label}`}>
                          <Trash2 aria-hidden />
                        </Button>
                      }
                      title={`¿Eliminar “${r.label}”?`}
                      description="Teo dejará de ofrecerla a tus clientes."
                      onConfirm={async () => {
                        const res = await deletePaymentMethod(slug, r.id);
                        if (res.ok) toast.success(res.message);
                        else toast.error(res.error);
                        return res.ok;
                      }}
                    />
                  </div>
                )}
              </li>
            );
          })}
        </ul>
      )}

      <Dialog open={editing !== null} onOpenChange={(o) => !o && setEditing(null)}>
        <DialogContent className="max-h-[90dvh] overflow-y-auto sm:max-w-lg">
          <DialogHeader>
            <DialogTitle>{editing === "new" ? "Nueva forma de pago" : "Editar forma de pago"}</DialogTitle>
            <DialogDescription>Revisa bien los datos: Teo los enviará tal cual a tus clientes.</DialogDescription>
          </DialogHeader>
          {editing !== null && (
            <PaymentForm key={editing === "new" ? "new" : editing.id} slug={slug} row={editing === "new" ? null : editing} onDone={() => setEditing(null)} />
          )}
        </DialogContent>
      </Dialog>
    </div>
  );
}

const PLACEHOLDERS: Record<string, string> = {
  pago_movil: "Ej. Pago Móvil Banesco",
  transferencia: "Ej. Transferencia Mercantil",
  zelle: "Ej. Zelle en dólares",
  cripto: "Ej. Binance Pay / USDT",
  efectivo: "Ej. Efectivo en divisas contra entrega",
  link: "Ej. Enlace de pago con tarjeta",
};

function PaymentForm({ slug, row, onDone }: { slug: string; row: PaymentMethodRow | null; onDone: () => void }) {
  const { pending, onSubmit, errors, field } = useFormAction(savePaymentMethod, { onSuccess: onDone, idPrefix: "pm-" });
  const [type, setType] = useState<PaymentMethodRow["type"]>(row?.type ?? "pago_movil");
  const d = row?.details ?? {};

  return (
    <form onSubmit={onSubmit} noValidate className="space-y-4" aria-label="Forma de pago">
      <input type="hidden" name="slug" value={slug} />
      <input type="hidden" name="id" value={row?.id ?? ""} />
      <fieldset disabled={pending} className="space-y-4">
        <Field htmlFor="pm-type" label="Tipo" error={errors.type}>
          <NativeSelect {...field("type")} value={type} onChange={(e) => setType(e.target.value as PaymentMethodRow["type"])}>
            <option value="pago_movil">Pago Móvil</option>
            <option value="transferencia">Transferencia bancaria</option>
            <option value="zelle">Zelle</option>
            <option value="cripto">Binance Pay / USDT (Cripto)</option>
            <option value="efectivo">Efectivo</option>
            <option value="link">Link de pago</option>
          </NativeSelect>
        </Field>
        <Field htmlFor="pm-label" label="Nombre" hint="Así la verán tus clientes." error={errors.label}>
          <TextInput {...field("label")} defaultValue={row?.label} maxLength={80} placeholder={PLACEHOLDERS[type] ?? "Ej. Pago Móvil"} />
        </Field>

        {type === "pago_movil" && (
          <div className="grid gap-4 sm:grid-cols-2">
            <Field htmlFor="pm-banco" label="Banco" error={errors.banco}>
              <TextInput {...field("banco")} defaultValue={d.banco} maxLength={80} placeholder="Ej. Banesco, Mercantil, BDV" />
            </Field>
            <Field htmlFor="pm-telefono" label="Teléfono" error={errors.telefono}>
              <TextInput {...field("telefono")} type="tel" defaultValue={d.telefono} maxLength={30} placeholder="0414-1234567" />
            </Field>
            <Field htmlFor="pm-identificacion" label="Cédula o RIF" error={errors.identificacion}>
              <TextInput {...field("identificacion")} defaultValue={d.identificacion} maxLength={25} placeholder="V-12345678 o J-12345678-9" />
            </Field>
            <Field htmlFor="pm-titular" label="Titular (opcional)" error={errors.titular}>
              <TextInput {...field("titular")} defaultValue={d.titular} maxLength={120} />
            </Field>
          </div>
        )}

        {type === "transferencia" && (
          <div className="grid gap-4 sm:grid-cols-2">
            <Field htmlFor="pm-banco" label="Banco" error={errors.banco}>
              <TextInput {...field("banco")} defaultValue={d.banco} maxLength={80} placeholder="Ej. Banesco, Mercantil" />
            </Field>
            <Field htmlFor="pm-tipo_cuenta" label="Tipo de cuenta" error={errors.tipo_cuenta}>
              <NativeSelect {...field("tipo_cuenta")} defaultValue={d.tipo_cuenta ?? "corriente"}>
                <option value="corriente">Corriente</option>
                <option value="ahorros">Ahorros</option>
              </NativeSelect>
            </Field>
            <Field htmlFor="pm-numero" label="Número de cuenta (20 dígitos)" error={errors.numero}>
              <TextInput {...field("numero")} defaultValue={d.numero} inputMode="numeric" maxLength={40} placeholder="01340000000000000000" />
            </Field>
            <Field htmlFor="pm-titular" label="Titular" error={errors.titular}>
              <TextInput {...field("titular")} defaultValue={d.titular} maxLength={120} />
            </Field>
            <Field htmlFor="pm-identificacion" label="Cédula o RIF" error={errors.identificacion}>
              <TextInput {...field("identificacion")} defaultValue={d.identificacion} maxLength={25} placeholder="V-12345678 o J-12345678-9" />
            </Field>
            <Field htmlFor="pm-email" label="Correo (opcional)" error={errors.email}>
              <TextInput {...field("email")} type="email" defaultValue={d.email} maxLength={120} />
            </Field>
          </div>
        )}

        {type === "zelle" && (
          <div className="grid gap-4 sm:grid-cols-2">
            <Field htmlFor="pm-titular" label="Titular de la cuenta" error={errors.titular}>
              <TextInput {...field("titular")} defaultValue={d.titular} maxLength={120} placeholder="Nombre o empresa titular" />
            </Field>
            <Field htmlFor="pm-email" label="Correo de Zelle" error={errors.email}>
              <TextInput {...field("email")} type="email" defaultValue={d.email} maxLength={120} placeholder="pagos@tucomercio.com" />
            </Field>
            <Field htmlFor="pm-telefono" label="Teléfono de Zelle (si no usa correo)" error={errors.telefono}>
              <TextInput {...field("telefono")} type="tel" defaultValue={d.telefono} maxLength={30} placeholder="+1 (305) 000-0000" />
            </Field>
          </div>
        )}

        {type === "cripto" && (
          <div className="grid gap-4 sm:grid-cols-2">
            <Field htmlFor="pm-binance_id" label="Binance Pay ID o correo" error={errors.binance_id}>
              <TextInput {...field("binance_id")} defaultValue={d.binance_id} maxLength={120} placeholder="Ej. Pay ID 123456789" />
            </Field>
            <Field htmlFor="pm-red" label="Red (si usas wallet)" error={errors.red}>
              <TextInput {...field("red")} defaultValue={d.red} maxLength={60} placeholder="Ej. TRC20, BEP20" />
            </Field>
            <div className="sm:col-span-2">
              <Field htmlFor="pm-direccion" label="Dirección de wallet (opcional si usas Binance Pay)" error={errors.direccion}>
                <TextInput {...field("direccion")} defaultValue={d.direccion} maxLength={200} placeholder="T..." spellCheck={false} />
              </Field>
            </div>
          </div>
        )}

        {type === "efectivo" && (
          <Field htmlFor="pm-notas" label="Notas" hint="Ej. Divisas en efectivo al recibir en Caracas. Ten el monto exacto." error={errors.notas}>
            <Textarea {...field("notas")} defaultValue={d.notas} maxLength={500} />
          </Field>
        )}

        {type === "link" && (
          <Field htmlFor="pm-url" label="Enlace de pago" error={errors.url}>
            <TextInput {...field("url")} type="url" defaultValue={d.url} placeholder="https://" />
          </Field>
        )}

        <Field htmlFor="pm-instructions" label="Instrucciones para el cliente" hint="Ej. Envía captura del Pago Móvil o el número de referencia por este chat." error={errors.instructions}>
          <Textarea {...field("instructions")} defaultValue={row?.instructions} maxLength={1000} rows={2} />
        </Field>
        <Switch id="pm-active" name="active" defaultChecked={row?.active ?? true} label="Activa" description="Si la desactivas, Teo no la ofrece." />
      </fieldset>
      <div className="flex justify-end gap-2">
        <Button type="button" variant="outline" onClick={onDone}>
          Cancelar
        </Button>
        <Button type="submit" variant="cta" disabled={pending}>
          {pending && <Loader2 className="animate-spin" data-icon="inline-start" />}
          Guardar
        </Button>
      </div>
    </form>
  );
}
