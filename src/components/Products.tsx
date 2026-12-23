import { useState } from "react";
import { ArrowRight, Clock3, Search, SearchX, Truck, X } from "lucide-react";
import { money, positions } from "@/lib/format";
import type { Item, Order } from "@/server/order";

type Filter = "all" | Item["status"];

const thumbnails: Record<number, string> = {
  1: "pipe", 2: "pipe-short", 3: "elbow", 4: "bend", 5: "tee",
  6: "coupling", 7: "cap", 8: "pipe-wide", 9: "valve", 10: "tee",
};

function productName(name: string) {
  return name.replace(/(\d) (мм|м)$/u, "$1\u00a0$2");
}

function matchText(item: Item, query: string) {
  const values = [item.clientName, item.offer?.supplierName, item.offer?.supplierSku];
  const text = values.join(" ").toLowerCase();
  return query.toLowerCase().trim().split(/\s+/).every(word => text.includes(word));
}

function Shipping({ eta }: { eta: string | null }) {
  if (!eta) return <span className="unknown">Уточняем</span>;
  const [time, condition] = eta.replace(/(\d)-(\d)/, "$1–$2").split(" после ");
  return <div className="eta"><Truck /><span>{time}{condition && <small>после {condition}</small>}</span></div>;
}

function Product({ item }: { item: Item }) {
  const { id, clientName, quantity, unit, offer } = item;
  return (
    <tr>
      <td className="request">
        <div className="request-inner">
          <span className="index">{id}</span>
          <img width="54" height="54" src={`/items/${thumbnails[id]}.webp`} alt="" />
          <span><span className="mobile-label">Ваша заявка</span>{productName(clientName)}</span>
        </div>
      </td>
      <td className="offer">
        <div className="offer-inner">
          <ArrowRight />
          <div>
            <span className="mobile-label">Предложение поставщика</span>
            {offer ? <>{productName(offer.supplierName)}<small>Арт. {offer.supplierSku}</small></> :
              <span className="pending"><Clock3 /> Ожидает подбора</span>}
          </div>
        </div>
      </td>
      <td className="number quantity"><span className="mobile-label">Кол-во</span>{quantity} {unit}</td>
      <td className="number price"><span className="mobile-label">Цена за ед.</span>
        {offer ? money(offer.unitPriceKopecks) : <span className="unknown">Уточняем</span>}
      </td>
      <td className="number sum"><span className="mobile-label">Сумма</span>
        {offer ? money(offer.lineTotalKopecks) : <span className="unknown">Не учтено</span>}
      </td>
      <td className="shipping"><span className="mobile-label">Отгрузка</span>
        <Shipping eta={offer?.shippingEta ?? null} />
      </td>
    </tr>
  );
}

export function Products({ order }: { order: Order }) {
  const [filter, setFilter] = useState<Filter>("all");
  const [search, setSearch] = useState("");
  const { items, matchedCount, totalKopecks } = order;
  const filters = [
    { id: "all", text: "Все", count: items.length },
    { id: "matched", text: "Подобраны", count: matchedCount },
    { id: "pending", text: "В подборе", count: items.length - matchedCount },
  ] as const;
  const rows = items.filter(item => (filter === "all" || item.status === filter) && matchText(item, search));

  return (
    <section className="card products" aria-labelledby="products-heading">
      <div className="tools">
        <h2 id="products-heading">Состав заявки</h2>
        <div className="filters" role="group" aria-label="Статус позиций">
          {filters.map(({ id, text, count }) => (
            <button key={id} aria-pressed={filter === id} onClick={() => setFilter(id)} disabled={!count}>
              {id === "pending" && <span className="amber-dot" />}{text} <span>{count}</span>
            </button>
          ))}
        </div>
        <label className="search">
          <Search />
          <input type="search" aria-label="Поиск по названию или артикулу"
            value={search} onChange={event => setSearch(event.target.value)} placeholder="Поиск по товарам" />
          {search && <button aria-label="Очистить поиск" onClick={() => setSearch("")}><X /></button>}
        </label>
      </div>
      <span className="sr-only" role="status">Показано {positions(rows.length)}</span>
      {rows.length ? (
        <table aria-label="Сопоставление заявленных товаров и предложений поставщика">
          <thead>
            <tr>
              <th scope="col" className="request"><span className="index">№</span>Ваша заявка</th>
              <th scope="col" className="offer">Предложение поставщика</th>
              <th scope="col" className="quantity">Кол-во</th>
              <th scope="col" className="price">Цена за ед.</th>
              <th scope="col" className="sum">Сумма</th>
              <th scope="col" className="shipping">Отгрузка</th>
            </tr>
          </thead>
          <tbody>{rows.map(item => <Product key={item.id} item={item} />)}</tbody>
        </table>
      ) : (
        <div className="empty">
          <SearchX /><h3>Товары не найдены</h3>
          <button onClick={() => {setSearch(""); setFilter("all");}}>Сбросить поиск и фильтр</button>
        </div>
      )}
      {totalKopecks !== null && (
        <div className="table-total">
          <span>Итого по заявке <small>В расчёте {matchedCount} из {items.length} позиций</small></span>
          <b>{money(totalKopecks)}</b>
        </div>
      )}
    </section>
  );
}
