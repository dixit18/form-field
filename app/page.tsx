import Hero from "./hero";
import { projects, url, photo, number } from "./data";
import { Arrow } from "./ui";

export default function Home() {
  return (
    <>
      <Hero />
      <main id="content">
        <section id="projects" className="section">
          <div className="rule label flex justify-between">
            <span>01 / Project index</span>
            <span>2022 — 2025</span>
          </div>
          <h2 data-lines>Selected work</h2>
          <div className="works grid md:grid-cols-2">
            {projects.map((p, i) => (
              <a href={url(p)} key={p.slug}>
                <div className="crop">
                  <img
                    data-depth
                    loading="lazy"
                    width="960"
                    height="720"
                    src={photo(p.slug + "-index")}
                    alt={p.exterior}
                    srcSet={
                      photo(p.slug + "-small") +
                      " 560w, " +
                      photo(p.slug + "-index") +
                      " 960w"
                    }
                    sizes="(max-width: 767px) 90vw, 45vw"
                  />
                </div>
                <div className="legend flex items-center gap-4">
                  <span className="label">{number(i)}</span>
                  <h3>{p.name}</h3>
                  <Arrow angle={-45} />
                </div>
                <p>
                  {p.place} · {p.type}
                </p>
              </a>
            ))}
          </div>
        </section>
        <section id="studio" className="section">
          <div className="rule label">02 / Studio</div>
          <h2 data-lines>
            We begin with what’s
            <br /> already there.
          </h2>
          <div className="essay grid md:grid-cols-2 items-center">
            <div className="crop">
              <img
                data-depth
                width="762"
                height="506"
                loading="lazy"
                src={photo("studio")}
                alt="Scale models and material samples on a studio worktable"
              />
            </div>
            <div className="copy">
              <p>
                FORM / FIELD is an architecture and interiors studio based in
                Lisbon. We design houses, places to gather and rooms for art.
              </p>
              <p>
                Our first drawings record the site. A path worn into the ground,
                the length of a winter shadow, a tree that should stay. These
                small observations give each project its shape.
              </p>
            </div>
          </div>
        </section>
      </main>
    </>
  );
}
