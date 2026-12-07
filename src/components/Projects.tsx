import { useEffect, useRef, useState } from "react";
import { projects } from "../data/content";
import { caseHref } from "./CaseStudy";
import { useScene } from "../hooks";

type Filter = "all" | "client" | "personal";

// The client / personal filter only matters when both kinds are listed.
const MIXED = new Set(projects.map((p) => p.type)).size > 1;

const FILTERS: { id: Filter; label: string }[] = [
  { id: "all", label: "All" },
  { id: "client", label: "Client" },
  { id: "personal", label: "Personal" },
];

/**
 * The project's screen as a flat picture, for the static version and while
 * 3D loads. Drawn only once the section is near the viewport, straight onto
 * a canvas (no image encoding), with the drawing code loaded on demand.
 */
function ProjectStill({ mock, name }: { mock: string; name: string }) {
  const ref = useRef<HTMLCanvasElement | null>(null);
  const [near, setNear] = useState(false);
  useEffect(() => {
    const el = ref.current;
    if (!el || near) return;
    const io = new IntersectionObserver(
      ([e]) => {
        if (e.isIntersecting) {
          io.disconnect();
          setNear(true);
        }
      },
      { rootMargin: "400px 0px" }
    );
    io.observe(el);
    return () => io.disconnect();
  }, [near]);
  useEffect(() => {
    if (!near) return;
    let live = true;
    import("../lib/drawings")
      .then(({ drawProject }) => {
        const el = ref.current;
        const ctx = el?.getContext("2d");
        if (!live || !el || !ctx) return;
        ctx.clearRect(0, 0, el.width, el.height);
        ctx.drawImage(drawProject(mock), 0, 0, el.width, el.height);
      })
      .catch(() => {});
    return () => {
      live = false;
    };
  }, [near, mock]);
  return <canvas ref={ref} className="projects__still" width={1024} height={720} role="img" aria-label={`Interface of ${name}`} />;
}

export default function Projects() {
  const [index, setIndex] = useState(0);
  const [filter, setFilter] = useState<Filter>("all");
  const [ref, scene, state] = useScene(() =>
    import("../three/projectsScene").then(({ createProjectsScene }) => (el: HTMLElement) =>
      createProjectsScene(el, { projects, onSelect: setIndex })
    )
  );
  const p = projects[index];
  // Which way the details slide when the project changes.
  const lastIndex = useRef(index);
  const dir = index === lastIndex.current ? 0 : index > lastIndex.current ? 1 : -1;
  useEffect(() => {
    lastIndex.current = index;
  }, [index]);

  const visible = projects.map((x, i) => ({ ...x, i })).filter((x) => filter === "all" || x.type === filter);

  const select = (i: number) => {
    setIndex(i);
    scene.current?.setIndex(i, false);
  };
  const step = (dir: number) => {
    const pos = visible.findIndex((x) => x.i === index);
    const next = visible[(((pos < 0 ? 0 : pos) + dir) % visible.length + visible.length) % visible.length];
    select(next.i);
  };
  const pickFilter = (f: Filter) => {
    setFilter(f);
    const first = projects.findIndex((x) => f === "all" || x.type === f);
    if (first >= 0 && f !== "all" && projects[index].type !== f) select(first);
  };

  const pos = visible.findIndex((x) => x.i === index);

  return (
    <section className="section projects" id="projects" aria-labelledby="projects-title">
      <div className="wrap projects__head">
        <h2 id="projects-title" className="kicker" data-reveal>
          Projects
        </h2>
        <div className="projects__side">
          <p className="projects__lead">
            Two systems I designed, built and run on my own: an exchange-style order matching engine and
            Expensly, a live budgeting app. My client work is under confidentiality, so it's summarised in
            Experience. Spin the turntable or use the list.
          </p>
          {MIXED && (
          <div className="segmented" role="group" aria-label="Filter projects">
            {FILTERS.map((f) => (
              <button key={f.id} aria-pressed={filter === f.id} onClick={() => pickFilter(f.id)}>
                {f.label}
                <span>{f.id === "all" ? projects.length : projects.filter((x) => x.type === f.id).length}</span>
              </button>
            ))}
          </div>
          )}
        </div>
      </div>

      <div className="projects__grid wrap">
        <div className={`projects__canvas ${state === "lite" ? "is-lite" : ""} ${state === "ready" ? "is-ready" : ""}`} ref={ref}>
          {state !== "ready" && <ProjectStill mock={p.mock} name={p.name} />}
          <span className={`projects__status projects__status--${p.status.replace(/\s/g, "").toLowerCase()}`}>
            {p.status}
          </span>
        </div>

        <article className="project" aria-live="polite">
          <div className="project__inner" key={p.id} data-dir={dir}>
          <p className="project__kind">
            {p.type === "client" ? `Client work at ${p.client}` : "Personal project"}
          </p>
          <h3 className="project__name">{p.name}</h3>
          <p className="project__result">{p.result}</p>
          <dl className="project__meta">
            <div>
              <dt>My role</dt>
              <dd>{p.role}</dd>
            </div>
          </dl>
          <p className="project__summary">{p.summary}</p>
          <ul className="project__highlights">
            {p.highlights.map((h) => (
              <li key={h}>{h}</li>
            ))}
          </ul>
          <ul className="chips" aria-label="Built with">
            {p.stack.map((s) => (
              <li key={s}>{s}</li>
            ))}
          </ul>
          <div className="project__actions">
            {p.caseStudy && (
              <a className="btn btn--primary project__case" href={caseHref(p.id)}>
                Read the case study
                <svg viewBox="0 0 24 24" aria-hidden="true">
                  <path d="M5 12h14m-5-5l5 5-5 5" />
                </svg>
              </a>
            )}
            {p.link || p.repo ? (
              <div className="project__links">
                {p.link && (
                  <a className="btn" href={p.link} target="_blank" rel="noreferrer" data-magnetic>
                    Open live app
                  </a>
                )}
                {p.repo && (
                  <a className="btn" href={p.repo} target="_blank" rel="noreferrer">
                    View code
                  </a>
                )}
              </div>
            ) : (
              <span className="project__private">
                {p.note || "Client code is private. Happy to walk through it in an interview."}
              </span>
            )}
            {p.linkNote && (p.link || p.repo) && <p className="project__link-note">{p.linkNote}</p>}
            <div className="stepper">
              <button className="icon-btn" onClick={() => step(-1)} aria-label="Previous project">
                <svg viewBox="0 0 24 24" aria-hidden="true">
                  <path d="M15 5l-7 7 7 7" />
                </svg>
              </button>
              <span className="stepper__count">
                {pos + 1} of {visible.length}
              </span>
              <button className="icon-btn" onClick={() => step(1)} aria-label="Next project">
                <svg viewBox="0 0 24 24" aria-hidden="true">
                  <path d="M9 5l7 7-7 7" />
                </svg>
              </button>
            </div>
          </div>
          </div>
        </article>
      </div>

      <div className="wrap">
        <ul className="project-list" aria-label="Projects">
          {visible.map((x) => (
            <li key={x.id}>
              <button className={x.i === index ? "is-active" : ""} aria-pressed={x.i === index} onClick={() => select(x.i)}>
                <span className="project-list__name">{x.name}</span>
                <span className="project-list__result">{x.result}</span>
              </button>
            </li>
          ))}
        </ul>
      </div>
    </section>
  );
}
