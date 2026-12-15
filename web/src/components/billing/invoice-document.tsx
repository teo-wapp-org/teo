import Link from "next/link";
import { ArrowLeft, CheckCircle2 } from "lucide-react";
import { Badge } from "@/components/ui/badge";
import {
  BILLING_PROVIDER_LABELS,
  fallbackInvoiceNumber,
  type BillingProviderId,
} from "@/lib/billing";
import { formatDate, formatMoney, formatNumber } from "@/lib/format";
import { PrintInvoiceButton } from "./print-invoice-button";

export type InvoiceDocumentProps = {
  backHref: string;
  backLabel: string;
  supportEmail: string;
  payment: {
    id: string;
    invoice_number: string | null;
    kind: string;
    plan_id: string | null;
    plan_name: string | null;
    extra_messages: number;
    provider: string;
    amount_usd: number;
    reference: string;
    details: Record<string, unknown> | null;
    created_at: string;
    reviewed_at: string | null;
  };
  org: {
    name: string;
    slug: string;
    billing_legal_name: string | null;
    billing_tax_id: string | null;
    billing_address: string | null;
    billing_email: string | null;
  };
};

export function InvoiceDocument({ backHref, backLabel, supportEmail, payment, org }: InvoiceDocumentProps) {
  const issuedAt = payment.reviewed_at ?? payment.created_at;
  const invoiceNo = payment.invoice_number ?? fallbackInvoiceNumber(payment.id, issuedAt);
  const concept =
    payment.kind === "extra_pack"
      ? `Paquete adicional de +${formatNumber(payment.extra_messages)} mensajes de Teo`
      : `Suscripción mensual Teo — Plan ${payment.plan_name ?? payment.plan_id ?? "Comercio"} (30 días)`;

  const details = payment.details && typeof payment.details === "object" ? payment.details : null;
  const bsAmount = details?.amount_bs ? Number(details.amount_bs) : null;
  const bcvRate = details?.bcv_rate ? Number(details.bcv_rate) : null;

  return (
    <div className="mx-auto max-w-3xl space-y-6 py-4 print:max-w-none print:p-0">
      <div className="flex flex-wrap items-center justify-between gap-3 print:hidden">
        <Link href={backHref} className="inline-flex items-center gap-1.5 text-sm text-muted-foreground hover:text-foreground">
          <ArrowLeft className="size-4" aria-hidden /> {backLabel}
        </Link>
        <PrintInvoiceButton />
      </div>

      <article className="rounded-2xl border border-border bg-white p-6 text-slate-900 shadow-sm sm:p-10 print:rounded-none print:border-0 print:p-4 print:shadow-none">
        {/* Encabezado emisor + número */}
        <header className="flex flex-wrap items-start justify-between gap-6 border-b border-slate-200 pb-6">
          <div>
            <p className="font-heading text-2xl font-bold tracking-tight text-[#0E1E2E]">Teo</p>
            <p className="mt-1 text-sm text-slate-600">Plataforma SaaS de Atención y Ventas por WhatsApp</p>
            <p className="text-xs text-slate-500">https://soyteo.app · {supportEmail}</p>
          </div>
          <div className="text-left sm:text-right">
            <p className="text-xs font-semibold uppercase tracking-wider text-slate-500">Recibo / Factura comercial</p>
            <p className="mt-1 font-mono text-lg font-bold text-[#0E1E2E]">{invoiceNo}</p>
            <div className="mt-2 inline-flex items-center gap-1.5">
              <Badge className="bg-emerald-100 text-emerald-900 hover:bg-emerald-100">
                <CheckCircle2 className="mr-1 size-3.5" aria-hidden /> Pagado
              </Badge>
            </div>
          </div>
        </header>

        {/* Datos del cliente y del pago */}
        <section className="mt-6 grid gap-6 sm:grid-cols-2">
          <div>
            <h2 className="text-xs font-semibold uppercase tracking-wider text-slate-500">Facturado a</h2>
            <p className="mt-1.5 font-semibold text-slate-900">{org.billing_legal_name || org.name}</p>
            {org.billing_legal_name && org.billing_legal_name !== org.name && (
              <p className="text-xs text-slate-600">Comercio en Teo: {org.name} (/{org.slug})</p>
            )}
            {org.billing_tax_id && <p className="mt-0.5 text-sm text-slate-700">RIF / ID fiscal: {org.billing_tax_id}</p>}
            {org.billing_address && <p className="mt-0.5 text-sm text-slate-600">{org.billing_address}</p>}
            {org.billing_email && <p className="mt-0.5 text-sm text-slate-600">{org.billing_email}</p>}
          </div>

          <dl className="space-y-1.5 text-sm sm:text-right">
            <div>
              <dt className="inline text-slate-500">Fecha de emisión: </dt>
              <dd className="inline font-medium text-slate-900">{formatDate(issuedAt, { withTime: true })}</dd>
            </div>
            <div>
              <dt className="inline text-slate-500">Método de pago: </dt>
              <dd className="inline font-medium text-slate-900">
                {BILLING_PROVIDER_LABELS[payment.provider as BillingProviderId] ?? payment.provider}
              </dd>
            </div>
            <div>
              <dt className="inline text-slate-500">Referencia: </dt>
              <dd className="inline font-mono text-xs font-medium text-slate-900">{payment.reference}</dd>
            </div>
            {bsAmount != null && Number.isFinite(bsAmount) && (
              <div>
                <dt className="inline text-slate-500">Equivalente reportado: </dt>
                <dd className="inline font-medium text-slate-900">
                  Bs {bsAmount.toLocaleString("es-VE", { minimumFractionDigits: 2, maximumFractionDigits: 2 })}
                  {bcvRate ? ` (BCV ${bcvRate})` : ""}
                </dd>
              </div>
            )}
          </dl>
        </section>

        {/* Detalle de conceptos */}
        <section className="mt-8 overflow-x-auto">
          <table className="w-full border-collapse text-sm">
            <thead>
              <tr className="border-b border-slate-200 text-left text-xs uppercase tracking-wider text-slate-500">
                <th className="py-2.5 pr-4">Descripción</th>
                <th className="py-2.5 px-2 text-right">Cantidad</th>
                <th className="py-2.5 pl-4 text-right">Importe (USD)</th>
              </tr>
            </thead>
            <tbody>
              <tr className="border-b border-slate-100">
                <td className="py-4 pr-4 font-medium text-slate-900">{concept}</td>
                <td className="py-4 px-2 text-right tabular-nums text-slate-600">1</td>
                <td className="py-4 pl-4 text-right font-semibold tabular-nums text-slate-900">
                  {formatMoney(Number(payment.amount_usd))}
                </td>
              </tr>
            </tbody>
            <tfoot>
              <tr>
                <td colSpan={2} className="pt-4 pr-4 text-right text-sm font-semibold text-slate-700">
                  Total pagado (USD)
                </td>
                <td className="pt-4 pl-4 text-right font-heading text-xl font-bold tabular-nums text-[#0E1E2E]">
                  {formatMoney(Number(payment.amount_usd))}
                </td>
              </tr>
            </tfoot>
          </table>
        </section>

        {/* Nota legal y contable */}
        <footer className="mt-10 border-t border-slate-200 pt-5 text-xs leading-relaxed text-slate-500">
          <p>
            Comprobante de pago emitido electrónicamente por Teo por concepto de servicios de software en la nube (SaaS)
            prestados desde el exterior en dólares estadounidenses (USD). Este recibo no aplica retención ni IVA local;
            conserva este documento para tu control contable.
          </p>
          <p className="mt-2">
            ¿Necesitas actualizar tu razón social o RIF? Edítalo en Configuración → Mi plan o escribe a {supportEmail}.
          </p>
        </footer>
      </article>
    </div>
  );
}
