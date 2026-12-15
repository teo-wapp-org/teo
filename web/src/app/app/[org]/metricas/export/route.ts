import { NextResponse } from "next/server";
import { requireOrg } from "@/lib/auth";
import { buildMetricsCsv, getMetricas } from "@/lib/data/metricas";
import { parseRange } from "@/lib/metricas";

export async function GET(
  request: Request,
  context: { params: Promise<{ org: string }> },
) {
  const { org: slug } = await context.params;
  const { org } = await requireOrg(slug);
  const url = new URL(request.url);
  const days = parseRange(url.searchParams.get("r") ?? undefined);
  const data = await getMetricas(org.id, days);

  const csv = buildMetricsCsv({
    orgName: org.name,
    days,
    kpis: data.kpis,
    ticketPromedio: data.ticketPromedio,
    funnel: data.funnel,
    casosPorDia: data.casosPorDia,
    ventasPorDia: data.ventasPorDia,
    topProductos: data.topProductos,
    retencion: data.retencion,
    masConsultados: data.masConsultados,
    noEncontrados: data.noEncontrados,
  });

  return new NextResponse(csv, {
    status: 200,
    headers: {
      "Content-Type": "text/csv; charset=utf-8",
      "Content-Disposition": `attachment; filename="teo-metricas-${org.slug}-${days}d.csv"`,
      "Cache-Control": "no-store",
    },
  });
}
