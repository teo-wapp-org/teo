"use client";

import { useRef, useTransition } from "react";
import { Copy, Loader2, Mail, MessageCircle, Trash2, UserPlus } from "lucide-react";
import { toast } from "sonner";
import { Badge } from "@/components/ui/badge";
import { Button, buttonVariants } from "@/components/ui/button";
import { ConfirmButton } from "@/components/forms/confirm-dialog";
import { Field, NativeSelect, Section, TextInput } from "@/components/forms/fields";
import { useFormAction } from "@/components/forms/use-form-action";
import type { OrgRole } from "@/lib/auth";
import { ROLE_LABELS } from "@/lib/schemas/contexto";
import { changeMemberRole, inviteMember, removeMember, resendInvitation, revokeInvitation } from "../actions";

export type Member = { userId: string; role: OrgRole; name: string; email: string };
export type Invitation = { id: string; email: string; role: OrgRole; link: string; expiresAt: string; emailSent: boolean };

const daysLeft = (iso: string) => Math.max(0, Math.ceil((Date.parse(iso) - Date.now()) / 86_400_000));

const ROLE_HELP: Record<OrgRole, string> = {
  owner: "Todo, incluido el plan y el equipo.",
  admin: "Configura el negocio, Teo, tiendas y catálogo.",
  operador: "Atiende conversaciones y confirma pagos.",
};

export function Team({
  slug,
  members,
  meId,
  myRole,
  canEdit,
  maxUsers,
  planName,
  invitations = [],
}: {
  slug: string;
  members: Member[];
  meId: string;
  myRole: OrgRole | null;
  canEdit: boolean;
  maxUsers: number | null;
  planName: string;
  invitations?: Invitation[];
}) {
  const [busy, start] = useTransition();
  const formRef = useRef<HTMLFormElement>(null);
  const { pending, onSubmit, errors, field } = useFormAction(inviteMember, { onSuccess: () => formRef.current?.reset(), idPrefix: "inv-" });
  const owners = members.filter((m) => m.role === "owner").length;
  const pendingCount = invitations.filter((i) => daysLeft(i.expiresAt) > 0).length;
  const full = maxUsers != null && members.length + pendingCount >= maxUsers;
  const copy = async (inv: Invitation) => {
    try {
      await navigator.clipboard.writeText(inv.link);
      toast.success("Enlace copiado. Pégalo en WhatsApp o en un correo.");
    } catch {
      toast.error("No pudimos copiar. Selecciona el enlace y cópialo a mano.");
    }
  };
  const roleOptions = (Object.keys(ROLE_LABELS) as OrgRole[]).filter((r) => r !== "owner" || myRole === "owner");

  return (
    <div className="space-y-6">
      <Section
        title="Tu equipo"
        description={
          maxUsers != null
            ? `${members.length + pendingCount} de ${maxUsers} usuarios en tu plan ${planName}${pendingCount ? ` (incluye ${pendingCount} ${pendingCount === 1 ? "invitación pendiente" : "invitaciones pendientes"})` : ""}.`
            : `${members.length} usuarios.`
        }
      >
        <ul className="divide-y divide-border rounded-xl border border-border" aria-label="Miembros del equipo">
          {members.map((m) => {
            const isMe = m.userId === meId;
            const lastOwner = m.role === "owner" && owners <= 1;
            const canTouch = canEdit && !lastOwner && (m.role !== "owner" || myRole === "owner");
            return (
              <li key={m.userId} className="flex flex-col gap-3 p-3 sm:flex-row sm:items-center">
                <div className="min-w-0 flex-1">
                  <p className="truncate font-medium">
                    {m.name || m.email.split("@")[0]} {isMe && <span className="text-muted-foreground">(tú)</span>}
                  </p>
                  <p className="truncate text-sm text-muted-foreground">{m.email}</p>
                </div>
                <div className="flex items-center gap-2">
                  {canTouch ? (
                    <>
                      <label className="sr-only" htmlFor={`role-${m.userId}`}>{`Rol de ${m.email}`}</label>
                      <NativeSelect
                        id={`role-${m.userId}`}
                        className="h-9 w-40"
                        value={m.role}
                        disabled={busy}
                        onChange={(e) =>
                          start(async () => {
                            const r = await changeMemberRole(slug, m.userId, e.target.value);
                            if (r.ok && r.message) toast.success(r.message);
                            else if (!r.ok) toast.error(r.error);
                          })
                        }
                      >
                        {roleOptions.map((r) => (
                          <option key={r} value={r}>
                            {ROLE_LABELS[r]}
                          </option>
                        ))}
                      </NativeSelect>
                      <ConfirmButton
                        trigger={
                          <Button variant="ghost" size="icon" aria-label={`Quitar a ${m.email}`}>
                            <Trash2 aria-hidden />
                          </Button>
                        }
                        title={isMe ? "¿Salir de este comercio?" : `¿Quitar a ${m.name || m.email}?`}
                        description={isMe ? "Perderás el acceso a este panel." : "Ya no podrá entrar al panel de este comercio."}
                        confirmLabel={isMe ? "Salir" : "Quitar"}
                        onConfirm={async () => {
                          const r = await removeMember(slug, m.userId);
                          if (r?.ok) toast.success(r.message);
                          else if (r) toast.error(r.error);
                          return r?.ok;
                        }}
                      />
                    </>
                  ) : (
                    <Badge variant={m.role === "owner" ? "default" : "secondary"}>{ROLE_LABELS[m.role]}</Badge>
                  )}
                </div>
              </li>
            );
          })}
        </ul>
        <dl className="grid gap-2 text-xs text-muted-foreground sm:grid-cols-3">
          {(Object.keys(ROLE_HELP) as OrgRole[]).map((r) => (
            <div key={r}>
              <dt className="font-semibold text-foreground">{ROLE_LABELS[r]}</dt>
              <dd>{ROLE_HELP[r]}</dd>
            </div>
          ))}
        </dl>
      </Section>

      {canEdit && invitations.length > 0 && (
        <Section title="Invitaciones pendientes" description="Cuando la persona cree su cuenta con ese correo y acepte, aparecerá en tu equipo.">
          <ul className="divide-y divide-border rounded-xl border border-border" aria-label="Invitaciones pendientes">
            {invitations.map((inv) => {
              const left = daysLeft(inv.expiresAt);
              const wa = `https://wa.me/?text=${encodeURIComponent(`Te invité a mi equipo en Teo. Entra aquí para unirte: ${inv.link}`)}`;
              return (
                <li key={inv.id} className="flex flex-col gap-3 p-3 sm:flex-row sm:items-center" data-invitation={inv.email}>
                  <div className="min-w-0 flex-1">
                    <p className="truncate font-medium">{inv.email}</p>
                    <p className="text-sm text-muted-foreground">
                      {ROLE_LABELS[inv.role]} · {left > 0 ? `vence en ${left === 1 ? "1 día" : `${left} días`}` : "vencida"}
                      {inv.emailSent ? " · correo enviado" : ""}
                    </p>
                    <label className="sr-only" htmlFor={`link-${inv.id}`}>{`Enlace de invitación para ${inv.email}`}</label>
                    <input
                      id={`link-${inv.id}`}
                      readOnly
                      value={inv.link}
                      onFocus={(e) => e.currentTarget.select()}
                      className="mt-1 w-full truncate rounded-md bg-muted px-2 py-1 font-mono text-xs text-muted-foreground"
                    />
                  </div>
                  <div className="flex flex-wrap items-center gap-1">
                    <Button variant="outline" size="sm" onClick={() => copy(inv)} aria-label={`Copiar enlace de ${inv.email}`}>
                      <Copy aria-hidden data-icon="inline-start" /> Copiar
                    </Button>
                    <a href={wa} target="_blank" rel="noopener noreferrer" className={buttonVariants({ variant: "outline", size: "sm" })} aria-label={`Compartir por WhatsApp la invitación de ${inv.email}`}>
                      <MessageCircle aria-hidden data-icon="inline-start" /> WhatsApp
                    </a>
                    <Button
                      variant="ghost"
                      size="icon"
                      disabled={busy}
                      aria-label={`Reenviar correo a ${inv.email}`}
                      onClick={() =>
                        start(async () => {
                          const r = await resendInvitation(slug, inv.id);
                          if (r.ok) toast.success(r.message);
                          else toast.error(r.error);
                        })
                      }
                    >
                      <Mail aria-hidden />
                    </Button>
                    <ConfirmButton
                      trigger={
                        <Button variant="ghost" size="icon" aria-label={`Anular invitación de ${inv.email}`}>
                          <Trash2 aria-hidden />
                        </Button>
                      }
                      title={`¿Anular la invitación de ${inv.email}?`}
                      description="El enlace dejará de funcionar."
                      confirmLabel="Anular"
                      onConfirm={async () => {
                        const r = await revokeInvitation(slug, inv.id);
                        if (r.ok) toast.success(r.message);
                        else toast.error(r.error);
                        return r.ok;
                      }}
                    />
                  </div>
                </li>
              );
            })}
          </ul>
        </Section>
      )}

      {canEdit && (
        <Section title="Invitar a alguien" description="Si ya tiene cuenta en Teo, entra de inmediato. Si no, le llega una invitación para crear su cuenta (o compártele el enlace por WhatsApp).">
          {full ? (
            <p role="status" className="rounded-xl bg-warning/15 px-4 py-3 text-sm">
              Llegaste al límite de {maxUsers} usuarios de tu plan {planName} (contando invitaciones pendientes). Anula una invitación o sube de plan para sumar más personas.
            </p>
          ) : (
            <form ref={formRef} onSubmit={onSubmit} noValidate className="flex flex-col gap-3 sm:flex-row sm:items-start" aria-label="Invitar al equipo">
              <input type="hidden" name="slug" value={slug} />
              <Field htmlFor="inv-email" label="Correo" error={errors.email} className="flex-1">
                <TextInput {...field("email")} type="email" autoComplete="off" placeholder="nombre@correo.com" required />
              </Field>
              <Field htmlFor="inv-role" label="Rol" error={errors.role} className="sm:w-44">
                <NativeSelect {...field("role")} defaultValue="operador">
                  {roleOptions.map((r) => (
                    <option key={r} value={r}>
                      {ROLE_LABELS[r]}
                    </option>
                  ))}
                </NativeSelect>
              </Field>
              <Button type="submit" variant="cta" className="h-10 sm:mt-6" disabled={pending}>
                {pending ? <Loader2 className="animate-spin" data-icon="inline-start" /> : <UserPlus aria-hidden data-icon="inline-start" />}
                Invitar
              </Button>
            </form>
          )}
        </Section>
      )}
    </div>
  );
}
