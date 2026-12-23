import { readFile } from "node:fs/promises";
import path from "node:path";
import { isStage } from "@/lib/stages";
import { getOrder, orderNumber } from "@/server/order";

export async function GET(request: Request, context: { params: Promise<{ number: string }> }) {
  const { number } = await context.params;
  const stage = new URL(request.url).searchParams.get("stage") ?? "matching";
  if (number !== orderNumber || !isStage(stage)) {
    return new Response("Заявка не найдена", { status: 404 });
  }

  const { invoice } = getOrder(stage);
  if (!invoice) return new Response("Счёт пока не выставлен", { status: 404 });

  const file = await readFile(path.join(process.cwd(), "src/data/invoice-demo.pdf"));
  return new Response(file, {
    headers: {
      "Content-Type": "application/pdf",
      "Content-Disposition": `attachment; filename="invoice-${invoice.number}.pdf"`,
      "Cache-Control": "private, no-store",
    },
  });
}
