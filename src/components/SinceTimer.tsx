"use client";

import { useEffect, useState } from "react";

function parseStart(date: string): number | null {
  const m = /^(\d{4})-(\d{2})-(\d{2})$/.exec(date.trim());
  if (!m) return null;
  const time = new Date(Number(m[1]), Number(m[2]) - 1, Number(m[3]), 0, 0, 0).getTime();
  return Number.isNaN(time) ? null : time;
}

function pad2(value: number): string {
  return value < 10 ? `0${value}` : String(value);
}

/**
 * Live "running since" counter, modelled on the old Hexo blog's timer:
 * 已运行 X 天 HH 小时 MM 分 SS 秒 (ticks once per second).
 */
export default function SinceTimer({ startDate }: { startDate: string }) {
  const [now, setNow] = useState<number | null>(null);

  useEffect(() => {
    setNow(Date.now());
    const timer = window.setInterval(() => setNow(Date.now()), 1000);
    return () => window.clearInterval(timer);
  }, [startDate]);

  const start = parseStart(startDate);
  let body = null;
  if (now !== null && start !== null) {
    const diff = Math.max(0, now - start);
    const totalSeconds = Math.floor(diff / 1000);
    const days = Math.floor(totalSeconds / 86400);
    const hours = Math.floor((totalSeconds % 86400) / 3600);
    const minutes = Math.floor((totalSeconds % 3600) / 60);
    const seconds = totalSeconds % 60;
    body = (
      <>
        <strong className="since-days">{days}</strong>
        <span className="since-unit">天</span>
        <strong className="since-part">{pad2(hours)}</strong>
        <span className="since-unit">小时</span>
        <strong className="since-part">{pad2(minutes)}</strong>
        <span className="since-unit">分</span>
        <strong className="since-part">{pad2(seconds)}</strong>
        <span className="since-unit">秒</span>
      </>
    );
  }

  return (
    <p className="since-timer" aria-live="off">
      <span className="since-label">本站至今已运行</span>
      {body ?? (
        <span className="since-placeholder">
          <span>载入天数...</span>
          <span>载入时分秒...</span>
        </span>
      )}
      <span className="since-start">始于 {startDate || "—"}</span>
    </p>
  );
}
