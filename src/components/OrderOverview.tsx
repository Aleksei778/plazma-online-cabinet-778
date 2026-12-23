import { Check, Download, FileClock } from "lucide-react";
import { stages } from "@/lib/stages";
import { money, positions } from "@/lib/format";
import type { Order } from "@/server/order";

export function InvoiceButton({ invoice }: { invoice: NonNullable<Order["invoice"]> }) {
  return (
    <div className="download">
      <a className="primary" href={invoice.url} download>
        <Download /> Скачать счёт <span>PDF</span>
      </a>
      <small>Учебный счёт, не для оплаты</small>
    </div>
  );
}

function Progress({ active }: { active: number }) {
  return (
    <ol className="progress" aria-label="Этапы обработки заявки">
      {stages.map(({ id, label }, index) => {
        const done = index < active || active === stages.length - 1;
        return (
          <li key={id} className={done ? "done" : ""} aria-current={index === active ? "step" : undefined}>
            <span className="marker">{done && <Check strokeWidth={3} />}</span>
            <span>{done && <span className="sr-only">Пройдено. </span>}<span className="full-stage">{label}</span>
              <span className="short-stage">{id === "matching" ? "Подбор" : id === "review" ? "Проверка" : label}</span>
            </span>
          </li>
        );
      })}
    </ol>
  );
}

export function OrderOverview({ order, onConfirm }: { order: Order; onConfirm: () => void }) {
  const { stage, matchedCount, items, totalKopecks, invoice } = order;
  const active = stages.findIndex(step => step.id === stage);
  const estimate = stage === "matching";
  const description = {
    received: "Мы получили список товаров. Менеджер проверит его и начнёт подбор. Пока от вас ничего не требуется.",
    matching: <>Подобрали <b>{matchedCount} из {items.length} позиций</b>. Уточняем наличие тройника DN160/110 у поставщиков. Пока от вас ничего не требуется.</>,
    review: "Сверьте товары, цены и сроки отгрузки. Тройник DN160/110 подберём отдельно.",
    confirmed: `Вы согласовали ${positions(matchedCount)}. Тройник DN160/110 подберём отдельно. Счёт учебный, оплачивать его не нужно.`,
  };

  return (
    <div className="overview">
      <section className="card status-card" aria-label="Обработка заявки">
        <div className="intro">
          <div>
            <h2>{stages[active].title}</h2>
            <p>{description[stage]}</p>
            {stage === "review" && <button className="review" onClick={onConfirm}>Подтвердить {positions(matchedCount)}</button>}
          </div>
          <img className="illustration" src="/product-selection.svg" alt="" width="260" height="154" />
        </div>
        <Progress active={active} />
      </section>
      <section className="card invoice" aria-label="Счёт и оплата">
        {invoice && totalKopecks !== null ? (
          <>
            <div className="invoice-head">
              <h2>{estimate ? "Предварительный итог" : "Сумма по счёту"}</h2>
              <span className={`payment ${invoice.paymentStatus}`}>{invoice.paymentStatus === "unpaid" ? "Не оплачено" : "Оплачено"}</span>
            </div>
            <div className="total">{money(totalKopecks)}</div>
            <p>{estimate
              ? `За ${matchedCount} из ${items.length} позиций. Сумма может измениться, когда подберём тройник.`
              : `В счёте ${positions(matchedCount)}. Тройник DN160/110 в эту сумму не входит.`}</p>
            <InvoiceButton invoice={invoice} />
          </>
        ) : (
          <div className="no-invoice">
            <FileClock size={34} />
            <h2>Счёт ещё не выставлен</h2>
            <p>Когда мы подберём товары и уточним цены, здесь появятся сумма и PDF-счёт.</p>
          </div>
        )}
      </section>
    </div>
  );
}
