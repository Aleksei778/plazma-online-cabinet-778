import source from "../data/order.json" with { type: "json" };
import type { Stage } from "../lib/stages";

type SourceItem = (typeof source.items)[number];

function getItem(item: SourceItem, stage: Stage) {
  const { id, clientName, quantity, unit, supplierName, supplierSku, unitPriceKopecks, shippingEta } = item;
  const request = { id, clientName, quantity, unit };

  if (stage === "received" || item.status === "pending") {
    return { ...request, status: "pending" as const, offer: null };
  }

  if (!supplierName || unitPriceKopecks == null || !Number.isSafeInteger(unitPriceKopecks)) {
    throw new Error(`Неполное предложение для позиции ${id}`);
  }
  const lineTotalKopecks = quantity * unitPriceKopecks;
  if (lineTotalKopecks !== item.lineTotalKopecks) {
    throw new Error(`Проверьте сумму по позиции ${id}`);
  }

  return {
    ...request,
    status: "matched" as const,
    offer: { supplierName, supplierSku, unitPriceKopecks, lineTotalKopecks, shippingEta },
  };
}

export const orderNumber = source.number;

/** Этапы демо — независимые представления одной учебной заявки. */
export function getOrder(stage: Stage) {
  const items = source.items.map(item => getItem(item, stage));
  const matched = items.filter(item => item.offer !== null);
  const total = matched.reduce((sum, item) => sum + item.offer.lineTotalKopecks, 0);

  if (items.length !== source.totalCount || (stage !== "received" &&
    (matched.length !== source.processedCount || total !== source.totalKopecks))) {
    throw new Error("Состав заявки не совпадает с контрольными значениями счёта");
  }

  return {
    number: orderNumber,
    stage,
    payer: source.payer,
    currency: source.currency,
    items,
    matchedCount: matched.length,
    totalKopecks: matched.length ? total : null,
    invoice: matched.length ? {
      number: source.invoice.number,
      paymentStatus: source.paymentStatus,
      url: `/api/orders/${orderNumber}/invoice?stage=${stage}`,
    } : null,
  };
}

export type Order = ReturnType<typeof getOrder>;
export type Item = Order["items"][number];
