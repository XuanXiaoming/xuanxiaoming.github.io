import Link from "next/link";

export default function NotFound() {
  return (
    <>
      <header className="page-head">
        <p className="page-kicker">404 · Missing Plate</p>
        <h1 className="page-title">这一版，没有排上字</h1>
        <p className="page-lead">你要找的页面可能已经撤下，或者从未刊印过。回到首页，重新翻一翻吧。</p>
      </header>
      <div className="empty-state">
        <p>没有找到对应的内容。</p>
        <Link className="btn" href="/">
          回到首页
        </Link>
      </div>
    </>
  );
}
