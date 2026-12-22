import { HomeCollections } from "./components/home-collections";
import { ArrowIcon, SiteHeader } from "./components/site-chrome";
import { SiteFooter } from "./components/site-footer";
import { getPublicIndex } from "./lib/public-api";

export const dynamic = "force-dynamic";
export default async function HomePage() {
  const { documents, error } = await getPublicIndex();
  return (
    <>
      <SiteHeader active="home" />
      <main id="main-content">
        <section className="hero-section page-shell" id="top" aria-labelledby="hero-title">
          <div className="hero-copy">
            <p className="eyebrow"><span className="eyebrow-line" />产品经理 <span className="eyebrow-divider">/</span> PRODUCT MANAGER</p>
            <h1 id="hero-title">把复杂问题，<br />做成<span>好用的产品。</span></h1>
            <p className="hero-description">
              关注复杂业务中的用户问题、工作流设计与 AI 产品实践。<br className="desktop-break" />
              这里记录项目过程、产品方法，以及持续学习的想法。
            </p>
            <div className="hero-actions">
              <a className="button button-primary" href="#work">浏览项目 <ArrowIcon /></a>
              <a className="button button-text" href="#journal">阅读文章 <ArrowIcon /></a>
            </div>
            <div className="focus-list" aria-label="关注方向">
              <span>FOCUS</span><i />产品策略<i />复杂工作流<i />AI 产品
            </div>
          </div>
          <div className="hero-globe-wrap" aria-hidden="true">
            <div className="hero-globe" />
          </div>
        </section>

        <HomeCollections initialDocuments={documents} initialError={error} />
      </main>
      <SiteFooter />
    </>
  );
}

