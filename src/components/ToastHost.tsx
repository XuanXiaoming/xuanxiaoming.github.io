"use client";

import Link from "next/link";
import { useEffect, useRef, useState } from "react";
import { CheckIcon, CloseIcon } from "./Icons";

export interface ToastDetail {
  message: string;
  tone?: "ok" | "err";
  action?: { label: string; href: string };
  duration?: number;
}

export function showToast(detail: ToastDetail) {
  window.dispatchEvent(new CustomEvent<ToastDetail>("lp-toast", { detail }));
}

interface ToastItem extends ToastDetail {
  id: number;
  leaving?: boolean;
}

export default function ToastHost() {
  const [items, setItems] = useState<ToastItem[]>([]);
  const seq = useRef(0);
  const timers = useRef(new Map<number, number>());

  useEffect(() => {
    const onToast = (event: Event) => {
      const detail = (event as CustomEvent<ToastDetail>).detail;
      if (!detail?.message) return;
      const id = ++seq.current;
      setItems((prev) => [...prev.slice(-2), { ...detail, id }]);
      const duration = detail.duration ?? (detail.action ? 5200 : 3400);
      const t1 = window.setTimeout(() => {
        setItems((prev) => prev.map((it) => (it.id === id ? { ...it, leaving: true } : it)));
        const t2 = window.setTimeout(() => {
          setItems((prev) => prev.filter((it) => it.id !== id));
          timers.current.delete(id);
        }, 320);
        timers.current.set(-id, t2);
      }, duration);
      timers.current.set(id, t1);
    };
    window.addEventListener("lp-toast", onToast);
    const map = timers.current;
    return () => {
      window.removeEventListener("lp-toast", onToast);
      map.forEach((t) => window.clearTimeout(t));
      map.clear();
    };
  }, []);

  const dismiss = (id: number) => {
    window.clearTimeout(timers.current.get(id));
    setItems((prev) => prev.map((it) => (it.id === id ? { ...it, leaving: true } : it)));
    window.setTimeout(() => setItems((prev) => prev.filter((it) => it.id !== id)), 320);
  };

  return (
    <div className="toast-host" aria-live="polite" aria-atomic="false">
      {items.map((item) => (
        <div key={item.id} className={`toast${item.leaving ? " is-leaving" : ""}`} data-tone={item.tone ?? "ok"} role="status">
          <span className="toast-seal" aria-hidden="true">
            {item.tone === "err" ? "!" : <CheckIcon />}
          </span>
          <p className="toast-msg">{item.message}</p>
          {item.action ? (
            <Link className="toast-action" href={item.action.href} onClick={() => dismiss(item.id)}>
              {item.action.label}
            </Link>
          ) : null}
          <button className="toast-close" type="button" aria-label="关闭提示" onClick={() => dismiss(item.id)}>
            <CloseIcon />
          </button>
        </div>
      ))}
    </div>
  );
}
