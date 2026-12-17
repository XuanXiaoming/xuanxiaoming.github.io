"use client";

export default function ErrorPage({ reset }: { error: Error & { digest?: string }; reset: () => void }) {
  return (
    <>
      <header className="page-head">
        <p className="page-kicker">Error · 排字出错</p>
        <h1 className="page-title">这一版没排好</h1>
        <p className="page-lead">页面加载的时候出了点问题，可以重试一次；如果还是不行，稍后再来看看。</p>
      </header>
      <div className="empty-state auth-state">
        <button type="button" className="btn" onClick={reset}>
          重新加载
        </button>
      </div>
    </>
  );
}
