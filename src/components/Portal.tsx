"use client";

import { useEffect, useRef, useState } from "react";
import Link from "next/link";
import {
  Building2, Check, ChevronDown, ChevronRight, ClipboardList, Copy, FileText,
  SlidersHorizontal, X,
} from "lucide-react";
import { stages, stageUrl, type Stage } from "@/lib/stages";
import { money, positions } from "@/lib/format";
import type { Order } from "@/server/order";
import { InvoiceButton, OrderOverview } from "./OrderOverview";
import { Products } from "./Products";

const panels = {
  buyer: "Покупатель и плательщик",
  orders: "Мои заявки",
  documents: "Документы",
  confirm: "Подтвердить предложение?",
};

type Panel = keyof typeof panels;

function CopyNumber({ number }: { number: string }) {
  const [message, setMessage] = useState("");
  useEffect(() => {
    if (!message) return;
    const timer = setTimeout(() => setMessage(""), 2200);
    return () => clearTimeout(timer);
  }, [message]);

  async function copy() {
    try {
      await navigator.clipboard.writeText(number);
      setMessage("Номер скопирован");
    } catch {
      setMessage("Выделите номер и скопируйте вручную");
    }
  }

  return (
    <button className="copy" aria-label="Скопировать номер заявки" title="Скопировать номер заявки" onClick={copy}>
      {message === "Номер скопирован" ? <Check /> : <Copy />}
      <span role="status">{message}</span>
    </button>
  );
}

function DemoMenu({ stage }: { stage: Stage }) {
  const menu = useRef<HTMLDetailsElement>(null);
  useEffect(() => {
    function close(e: Event) {
      if (e.target instanceof Node && menu.current && !menu.current.contains(e.target)) {
        menu.current.open = false;
      }
    }
    document.addEventListener("pointerdown", close);
    document.addEventListener("focusin", close);
    return () => {
      document.removeEventListener("pointerdown", close);
      document.removeEventListener("focusin", close);
    };
  }, []);

  return (
    <details ref={menu} className="demo" onKeyDown={e => {
      if (e.key === "Escape" && menu.current) {
        menu.current.open = false;
        menu.current.querySelector("summary")?.focus();
      }
    }}>
      <summary title="Посмотреть другие этапы заявки">
        <SlidersHorizontal /> <span>Демо<span className="long">-режим</span></span> <ChevronDown />
      </summary>
      <div className="choices">
        <strong>Этап заявки</strong>
        {stages.map(({ id, label }) => (
          <Link key={id} href={stageUrl(id)} aria-current={stage === id ? "step" : undefined}
            onClick={() => { if (menu.current) menu.current.open = false; }}>
            {label} {stage === id && <Check />}
          </Link>
        ))}
      </div>
    </details>
  );
}

function BuyerDetails({ payer }: { payer: Order["payer"] }) {
  return (
    <>
      <h3>{payer.name}</h3>
      <dl className="requisites">
        <dt>ИНН</dt><dd>{payer.inn}</dd>
        <dt>КПП</dt><dd>{payer.kpp}</dd>
        <dt>Адрес</dt><dd>{payer.address}</dd>
        <dt>Эл. почта</dt><dd>{payer.email}</dd>
      </dl>
      <p className="note">{payer.note}</p>
    </>
  );
}

export function Portal({ order }: { order: Order }) {
  const [panel, setPanel] = useState<Panel>("buyer");
  const modal = useRef<HTMLDialogElement>(null);
  const stage = stages.find(step => step.id === order.stage)!;
  const close = () => modal.current?.close();

  function open(panel: Panel) {
    setPanel(panel);
    modal.current?.showModal();
  }

  return (
    <>
      <header className="top">
        <div className="wrap header-inner">
          <div className="logo"><img src="/plazma-online.svg" alt="Плазма Онлайн — расходники для резки и сварки" width="192" height="36" /></div>
          <nav aria-label="Кабинет покупателя">
            <button aria-current="page" onClick={() => open("orders")}><ClipboardList />Мои заявки</button>
            <button onClick={() => open("documents")}><FileText />Документы</button>
          </nav>
          <button className="profile" onClick={() => open("buyer")} aria-label={`Реквизиты — ${order.payer.name}`}>
            <span className="company-icon"><Building2 /></span>
            <span>{order.payer.name}</span><ChevronDown />
          </button>
        </div>
      </header>

      <main className="wrap">
        <div className="page-title">
          <h1>Заявка № {order.number}</h1>
          <CopyNumber number={order.number} />
          <DemoMenu stage={order.stage} />
        </div>
        <OrderOverview order={order} onConfirm={() => open("confirm")} />
        <Products order={order} />
        <details className="card company">
          <summary><Building2 /> Покупатель и плательщик <span>{order.payer.name}</span><ChevronDown /></summary>
          <div><BuyerDetails payer={order.payer} /></div>
        </details>
      </main>

      <dialog ref={modal} aria-labelledby="modal-heading" onClick={e => { if (e.target === e.currentTarget) close(); }}>
        <div className="modal-body">
          <div className="modal-title">
            <h2 id="modal-heading">{panels[panel]}</h2>
            <button aria-label="Закрыть" onClick={close}><X /></button>
          </div>
          {panel === "buyer" && <BuyerDetails payer={order.payer} />}
          {panel === "orders" && (
            <button className="order-link" onClick={close}>
              <span><b>Заявка № {order.number}</b><small>{stage.label} · {positions(order.items.length)}</small></span>
              <ChevronRight />
            </button>
          )}
          {panel === "documents" && (order.invoice ? (
            <>
              <h3>Счёт № {order.invoice.number}</h3>
              <p>Заявка № {order.number} · {positions(order.matchedCount)} на сумму {money(order.totalKopecks!)}</p>
              <InvoiceButton invoice={order.invoice} />
            </>
          ) : <p>Счёт появится здесь, когда мы подберём товары и уточним цены.</p>)}
          {panel === "confirm" && order.totalKopecks !== null && (
            <>
              <p>Вы согласуете {positions(order.matchedCount)} на сумму <b>{money(order.totalKopecks)}</b>. Тройник DN160/110 подберём отдельно.</p>
              <p className="note">Это демонстрация. Подтверждение не создаёт заказ и не списывает деньги.</p>
              <div className="actions">
                <button className="secondary" onClick={close}>Отмена</button>
                <Link className="primary" href={stageUrl("confirmed")} onClick={close}>Подтвердить</Link>
              </div>
            </>
          )}
        </div>
      </dialog>
    </>
  );
}
