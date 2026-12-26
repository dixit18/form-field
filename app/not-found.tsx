import { base } from "./data";
export default function Missing() {
  return (
    <main id="content" className="section">
      <h1 className="label">404 / Page unavailable</h1>
      <h2>
        <a href={base + "/"}>Return home ↗</a>
      </h2>
    </main>
  );
}
