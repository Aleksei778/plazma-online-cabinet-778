import { test } from "node:test";
import assert from "node:assert/strict";
import { getOrder } from "../src/server/order.ts";
import { isStage, stages, stageUrl } from "../src/lib/stages.ts";
import { money, positions } from "../src/lib/format.ts";
import source from "../src/data/order.json" with { type: "json" };

test("На старте виден только исходный запрос без цен и счёта", () => {
  const order = getOrder("received");
  assert.equal(order.number, "853933");
  assert.deepEqual(order.payer, source.payer);
  assert.equal(order.matchedCount, 0);
  assert.equal(order.items.length, 10);
  assert.ok(order.items.every(item => !item.offer && item.status === "pending"));
  assert.equal(order.totalKopecks, null);
  assert.equal(order.invoice, null);
});

test("По заявке № 853933 подобрано 9 из 10 позиций на 131 786 ₽", () => {
  const order = getOrder("matching");
  assert.equal(order.matchedCount, 9);
  assert.equal(order.totalKopecks, 13_178_600);
  assert.equal(order.invoice.number, "DEMO-853933");
  assert.equal(order.invoice.paymentStatus, "unpaid");
  assert.equal(order.currency, "RUB");
  for (const [i, item] of order.items.entries()) {
    const original = source.items[i];
    const { supplierName, supplierSku, unitPriceKopecks, lineTotalKopecks, shippingEta, ...request } = original;
    const offer = original.status === "matched"
      ? { supplierName, supplierSku, unitPriceKopecks, lineTotalKopecks, shippingEta }
      : null;
    assert.deepEqual(item, { ...request, offer });
    if (offer) assert.equal(offer.lineTotalKopecks, item.quantity * offer.unitPriceKopecks);
  }
  assert.deepEqual(order.items.at(-1), {
    id: 10, clientName: "Тройник DN160/110 45°", quantity: 4, unit: "шт.", status: "pending", offer: null,
  });
});

test("Согласование девяти товаров не меняет состав счёта и статус оплаты", () => {
  const original = getOrder("matching");
  for (const stage of ["review", "confirmed"]) {
    const order = getOrder(stage);
    assert.deepEqual(order.items, original.items);
    assert.equal(order.totalKopecks, original.totalKopecks);
    assert.equal(order.invoice.paymentStatus, "unpaid");
    assert.equal(order.invoice.url, `/api/orders/853933/invoice?stage=${stage}`);
  }
});

test("Этапы открываются по прямым ссылкам", () => {
  for (const { id } of stages) {
    const url = new URL(stageUrl(id), "https://example.com");
    const stage = url.searchParams.get("stage") ?? "matching";
    assert.ok(isStage(stage));
    assert.equal(id, stage);
  }
  assert.equal(isStage("paid"), false);
  assert.equal(isStage(["received", "matching"]), false);
});

test("Формат суммы и склонение количества позиций", () => {
  assert.equal(money(13_178_600).replace(/\s/g, " "), "131 786 ₽");
  assert.equal(money(90_501).replace(/\s/g, " "), "905,01 ₽");
  assert.equal(positions(1), "1 позиция");
  assert.equal(positions(4), "4 позиции");
  assert.equal(positions(11), "11 позиций");
});
