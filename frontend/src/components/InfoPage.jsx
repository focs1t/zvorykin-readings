export default function InfoPage({ eyebrow, title, intro, children }) {
  return (
    <section className="info-page">
      <header className="info-page-hero card">
        {eyebrow ? <p className="info-page-eyebrow">{eyebrow}</p> : null}
        <h1 className="info-page-title">{title}</h1>
        {intro ? <p className="info-page-intro">{intro}</p> : null}
      </header>
      <div className="info-page-body card">{children}</div>
    </section>
  );
}
