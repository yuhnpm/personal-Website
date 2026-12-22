import Link from "next/link";

export type ActiveSection = "home" | "posts" | "projects";

export function ArrowIcon({ diagonal = false }: { diagonal?: boolean }) {
  return diagonal ? (
    <svg aria-hidden="true" viewBox="0 0 16 16" fill="none" className="arrow-icon">
      <path d="M4 12 12 4M5 4h7v7" stroke="currentColor" strokeWidth="1.5" />
    </svg>
  ) : (
    <svg aria-hidden="true" viewBox="0 0 16 16" fill="none" className="arrow-icon">
      <path d="M2.5 8h10m-4-4 4 4-4 4" stroke="currentColor" strokeWidth="1.5" />
    </svg>
  );
}

export function SiteHeader({ active }: { active: ActiveSection }) {
  return (
    <>
      <a className="skip-link" href="#main-content">跳到主要内容</a>
      <header className="site-header">
        <div className="header-inner page-shell">
          <Link className="brand" href="/#top" aria-label="产品手记首页">
            <span className="brand-mark" aria-hidden="true" />
            <span className="brand-name">产品手记<span>PRODUCT NOTES</span></span>
          </Link>
          <nav className="main-nav" aria-label="主导航">
            <Link className={`nav-link${active === "home" ? " nav-link-active" : ""}`} href="/#top" aria-current={active === "home" ? "page" : undefined}>首页</Link>
            <Link className={`nav-link${active === "posts" ? " nav-link-active" : ""}`} href="/posts" aria-current={active === "posts" ? "page" : undefined}>文章</Link>
            <Link className={`nav-link${active === "projects" ? " nav-link-active" : ""}`} href="/projects" aria-current={active === "projects" ? "page" : undefined}>项目</Link>
          </nav>
          <span className="header-status"><span className="contact-dot" />持续更新</span>
        </div>
      </header>
    </>
  );
}

