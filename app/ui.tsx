import { base, photo } from "./data";

export function Arrow({ angle = 0 }: { angle?: number }) {
  return (
    <svg
      aria-hidden="true"
      viewBox="0 0 24 24"
      width="24"
      height="24"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.45"
      style={{ transform: "rotate(" + angle + "deg)" }}
    >
      <path d="M2 12h19m-8-8 8 8-8 8" />
    </svg>
  );
}

export function Header({ home = false }: { home?: boolean }) {
  const root = home ? "" : base + "/";
  return (
    <header className="flex items-center justify-between">
      <a
        href={root + "#top"}
        className="brand flex items-center"
        aria-label="Architecture &amp; Interiors — Form Field home"
      >
        <svg
          width="54"
          height="38"
          viewBox="0 0 54 38"
          fill="currentColor"
          aria-hidden="true"
        >
          {[0, 23].map((x) => (
            <path
              key={x}
              transform={"translate(" + x + " 0)"}
              d="M0 37 10 1H31L29 8H16L14 15H26L24 22H12L8 37Z"
            />
          ))}
        </svg>
        <span>
          Architecture
          <br />
          &amp; Interiors
        </span>
      </a>
      <nav className="flex items-center">
        <a href={root + "#projects"}>Projects</a>
        <a href={root + "#studio"}>Studio</a>
        <a href="#contact">
          Contact <Arrow angle={-45} />
        </a>
      </nav>
    </header>
  );
}

export function Cover({
  slug,
  alt,
  priority = false,
}: {
  slug: string;
  alt: string;
  priority?: boolean;
}) {
  return (
    <picture>
      <source
        media="(max-width: 640px) and (orientation: portrait)"
        srcSet={photo(slug + "-portrait")}
      />
      <img
        src={photo(slug)}
        alt={alt}
        fetchPriority={priority ? "high" : "auto"}
        loading={priority ? "eager" : "lazy"}
        width="1600"
        height="900"
      />
    </picture>
  );
}

export function Footer() {
  return (
    <footer id="contact">
      <div className="flex justify-between items-center">
        <span className="label">Contact the developer</span>
        <a className="inline-flex items-center gap-2" href="#top">
          Back to top <Arrow angle={-90} />
        </a>
      </div>
      <a className="contact" href="https://x.com/dixitp18">
        Dixit Parmar <Arrow angle={-45} />
      </a>
      <div className="credits flex justify-between gap-5 flex-wrap">
        <span>FORM / FIELD © 2026</span>
        <p>
          Independent portfolio concept. Fictional studio and projects.
          <br />
          AI-generated architectural imagery. No client commission.
        </p>
      </div>
    </footer>
  );
}
