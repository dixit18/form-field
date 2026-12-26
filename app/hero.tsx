"use client";
import { useRef, useState } from "react";
import { number, projects, photo, url } from "./data";
import { Arrow, Cover, Header } from "./ui";

export default function Hero() {
  const [active, setActive] = useState(0);
  const [error, setError] = useState(false);
  const requested = useRef(0);
  const sequence = useRef(0);
  const stage = useRef<HTMLDivElement>(null);
  const start = useRef([0, 0]);
  const item = projects[active];
  async function select(index: number) {
    const id = ++sequence.current;
    const i = (requested.current = (index + projects.length) % projects.length);
    setError(false);
    if (i === active) return;
    // Decode offscreen. Only the newest intent may commit a caption and image.
    const frame = stage.current!.children[i] as HTMLElement;
    const img = frame.querySelector("img")!;
    frame.dataset.ready = "";
    img.loading = "eager";
    try {
      await img.decode();
    } catch {
      if (id === sequence.current) {
        setError(true);
        requested.current = active;
      }
      return;
    }
    if (id !== sequence.current) return;
    setActive(i);
  }
  return (
    <section
      className="hero"
      aria-label="Featured projects"
      aria-roledescription="carousel"
      onKeyDown={(e) => {
        if (e.key === "ArrowLeft" || e.key === "ArrowRight") {
          e.preventDefault();
          select(requested.current + (e.key === "ArrowLeft" ? -1 : 1));
        }
      }}
      onTouchStart={(e) => {
        start.current = [e.touches[0].clientX, e.touches[0].clientY];
      }}
      onTouchEnd={(e) => {
        const dx = e.changedTouches[0].clientX - start.current[0];
        if (
          Math.abs(dx) > 55 &&
          Math.abs(dx) >
            Math.abs(e.changedTouches[0].clientY - start.current[1]) * 2
        )
          select(requested.current - Math.sign(dx));
      }}
    >
      <div className="stage" ref={stage}>
        {projects.map((p, i) => (
          <div
            className={active === i ? "frame current" : "frame"}
            key={p.slug}
            aria-hidden={i !== active}
          >
            <Cover slug={p.slug} alt={p.exterior} priority={i === 0} />
          </div>
        ))}
      </div>
      <Header home />
      <h1 className="wordmark">
        FORM <span>/</span> FIELD
      </h1>
      <p className="discipline">Architecture &amp; Interiors</p>
      <div className="dock">
        <div aria-live="polite" aria-atomic="true">
          <div className="count label flex items-center gap-3">
            {number(active)} <span /> 04
          </div>
          <a href={url(item)} className="caption">
            <span key={item.slug}>
              {item.name} <Arrow angle={-45} />
            </span>
            <small>
              {item.place} <i /> {item.year}
            </small>
          </a>
          {error && <p>Image unavailable. Try again.</p>}
        </div>
        <a className="scroll label" href="#projects">
          <Arrow angle={90} /> Scroll to explore
        </a>
        <div className="controls flex items-center">
          <div className="thumbs flex">
            {projects.map((p, i) => (
              <button
                key={p.slug}
                aria-label={"Show " + p.name}
                aria-pressed={i === active}
                onClick={() => select(i)}
              >
                <img
                  width="88"
                  height="60"
                  src={photo(p.slug + "-thumb")}
                  alt=""
                />
              </button>
            ))}
          </div>
          {[-1, 1].map((dir) => (
            <button
              key={dir}
              className="circle"
              aria-label={dir < 0 ? "Previous project" : "Next project"}
              onClick={() => select(requested.current + dir)}
            >
              <Arrow angle={dir < 0 ? 180 : 0} />
            </button>
          ))}
        </div>
      </div>
    </section>
  );
}
