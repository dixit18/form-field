import { notFound } from "next/navigation";
import { projects, url, photo, number } from "../../data";
import { Header, Arrow, Cover } from "../../ui";

type Props = { params: Promise<{ slug: string }> };
export function generateStaticParams() {
  return projects.map(({ slug }) => ({ slug }));
}
export async function generateMetadata({ params }: Props) {
  const { slug } = await params;
  const p = projects.find((p) => p.slug === slug);
  return { title: p?.name, description: p?.idea };
}
export default async function ProjectPage({ params }: Props) {
  const { slug } = await params;
  const i = projects.findIndex((p) => p.slug === slug);
  if (i < 0) notFound();
  const p = projects[i],
    next = projects[(i + 1) % projects.length];
  return (
    <>
      <div className="hero project">
        <Cover slug={slug} alt={p.exterior} priority />
        <Header />
        <div className="dock">
          <div>
            <p className="label">
              {number(i)} / 04 &nbsp; — &nbsp; {p.type}
            </p>
            <h1>{p.name}</h1>
          </div>
          <a href="#content" className="circle" aria-label="Read project story">
            <Arrow angle={90} />
          </a>
        </div>
      </div>
      <main id="content" className="section">
        <div className="rule label flex justify-between">
          <span>{p.place}</span>
          <span>{p.year}</span>
        </div>
        <h2 data-lines>{p.idea}</h2>
        <div className="essay grid md:grid-cols-2 items-center">
          <div className="copy">
            <p>{p.text}</p>
            <p>{p.detail}</p>
          </div>
          <div className="crop">
            <img
              data-depth
              loading="lazy"
              src={photo(slug + "-in")}
              alt={p.interior}
              width="762"
              height="506"
            />
          </div>
        </div>
        <a href={url(next)} className="next flex items-center justify-between">
          <span className="label">Next project</span>
          <span className="flex items-center gap-4">
            {next.name}
            <Arrow />
          </span>
        </a>
      </main>
    </>
  );
}
