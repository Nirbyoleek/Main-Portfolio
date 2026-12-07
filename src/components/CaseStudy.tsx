import { useCallback, useEffect, useRef, useState, type CSSProperties } from "react";
import { projects } from "../data/content";

const PREFIX = "#case/";

/** Address of a project's case study, e.g. #case/matching-engine. Shareable. */
export const caseHref = (id: string) => `${PREFIX}${id}`;

function fromHash(): string | null {
  const h = window.location.hash;
  if (!h.startsWith(PREFIX)) return null;
  const id = decodeURIComponent(h.slice(PREFIX.length));
  return projects.some((p) => p.id === id && p.caseStudy) ? id : null;
}

/**
 * A project's write-up in a modal dialog. It opens whenever the address is
 * #case/<id>, so a case study can be linked to directly (e.g. in an email to
 * a recruiter), and closes back to the Projects section.
 */
export default function CaseStudy() {
  const [id, setId] = useState<string | null>(() => fromHash());
  const dialog = useRef<HTMLDialogElement | null>(null);
  // Opened straight from a shared link, rather than from the page.
  const direct = useRef(id !== null);

  useEffect(() => {
    const onHash = () => setId(fromHash());
    window.addEventListener("hashchange", onHash);
    return () => window.removeEventListener("hashchange", onHash);
  }, []);

  useEffect(() => {
    const d = dialog.current;
    if (!d) return;
    if (id && !d.open) {
      d.showModal();
      d.scrollTop = 0;
    } else if (!id && d.open) d.close();
  }, [id]);

  const close = useCallback(() => {
    // Leave the address on Projects without jumping the page around.
    history.replaceState(null, "", `${location.pathname}${location.search}#projects`);
    dialog.current?.close();
    setId(null);
    if (direct.current) {
      direct.current = false;
      // After the dialog has closed and the page can scroll again.
      requestAnimationFrame(() => document.getElementById("projects")?.scrollIntoView({ behavior: "instant" }));
    }
  }, []);

  const p = projects.find((x) => x.id === id);
  const c = p?.caseStudy;

  return (
    <dialog
      ref={dialog}
      className="case"
      aria-labelledby="case-title"
      onCancel={(e) => {
        e.preventDefault();
        close();
      }}
      onClick={(e) => {
        // A click on the backdrop (the dialog element itself) closes it.
        if (e.target === e.currentTarget) close();
      }}
    >
      {p && c && (
        <article className="case__body">
          <header className="case__head">
            <p className="case__kind">{p.type === "client" ? `Client work at ${p.client}` : "Personal project"} · case study</p>
            <h2 id="case-title" className="case__title">
              {p.name}
            </h2>
            <p className="case__role">
              <strong>My role:</strong> {p.role}
            </p>
            <button className="case__close icon-btn" onClick={close} aria-label="Close case study" autoFocus>
              <svg viewBox="0 0 24 24" aria-hidden="true">
                <path d="M6 6l12 12M18 6L6 18" />
              </svg>
            </button>
          </header>

          <dl className="case__results" style={{ "--cols": c.results.length % 3 === 0 ? 3 : Math.min(c.results.length, 4) } as CSSProperties}>
            {c.results.map((r) => (
              <div key={r.label}>
                <dt>{r.label}</dt>
                <dd>{r.value}</dd>
              </div>
            ))}
          </dl>

          <section className="case__section">
            <h3>The problem</h3>
            <p>{c.problem}</p>
          </section>

          <section className="case__section">
            <h3>What I built</h3>
            <ul>
              {c.built.map((b) => (
                <li key={b}>{b}</li>
              ))}
            </ul>
          </section>

          {c.decisions && c.decisions.length > 0 && (
            <section className="case__section">
              <h3>Decisions that mattered</h3>
              <ol className="case__decisions">
                {c.decisions.map((d) => (
                  <li key={d.title}>
                    <h4>{d.title}</h4>
                    <p>{d.body}</p>
                  </li>
                ))}
              </ol>
            </section>
          )}

          {c.honest && (
            <section className="case__section case__honest">
              <h3>What isn't solved yet</h3>
              <p>{c.honest}</p>
            </section>
          )}

          <footer className="case__foot">
            <ul className="chips" aria-label="Built with">
              {p.stack.map((s) => (
                <li key={s}>{s}</li>
              ))}
            </ul>
            <div className="case__actions">
              {p.link && (
                <a className="btn btn--primary" href={p.link} target="_blank" rel="noreferrer">
                  Open live app
                </a>
              )}
              {p.repo && (
                <a className="btn" href={p.repo} target="_blank" rel="noreferrer">
                  View code
                </a>
              )}
              {!p.link && !p.repo && <span className="case__private">Client code is private. Happy to walk through it in an interview.</span>}
            </div>
            {p.linkNote && p.link && <p className="case__note">{p.linkNote}</p>}
          </footer>
        </article>
      )}
    </dialog>
  );
}
