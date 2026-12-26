"use client";
import { useEffect, useRef, useState } from "react";
import {
  artists,
  base,
  sets,
  slot,
  clock,
  date,
  overlap,
  calendar,
  type Slot,
} from "./program";
import Motion from "./motion";

function Arrow({ angle = -45 }: { angle?: number }) {
  return (
    <svg
      aria-hidden="true"
      viewBox="0 0 24 24"
      width="22"
      height="22"
      fill="none"
      stroke="currentColor"
      strokeWidth="2"
      style={{ transform: "rotate(" + angle + "deg)" }}
    >
      <path d="M2 12h19m-9-9 9 9-9 9" />
    </svg>
  );
}
const key = "phase-shift:2027:v1";
function fromStore() {
  const a = JSON.parse(localStorage.getItem(key) || "[]");
  return sets
    .filter((s) => Array.isArray(a) && a.includes(s.id))
    .map((s) => s.id);
}
export default function Home() {
  const [saved, save] = useState<number[]>([]);
  const [day, change] = useState(12);
  const [panel, view] = useState<number | "plan">("plan");
  const [local, persist] = useState(true);
  const [pause, setPause] = useState(false);
  const [animate, enable] = useState(false);
  const dialog = useRef<HTMLDialogElement>(null);
  const vid = useRef<HTMLVideoElement>(null);
  const plan = sets.filter((s) => saved.includes(s.id));
  useEffect(() => {
    function sync() {
      try {
        save(fromStore());
      } catch {
        persist(false);
      }
    }
    sync();
    window.addEventListener("storage", sync);
    const motion = matchMedia("(prefers-reduced-motion: reduce)");
    const update = () =>
      enable(
        !motion.matches &&
          !!document
            .createElement("video")
            .canPlayType('video/webm; codecs="vp9"') &&
          !/^((?!chrome|android).)*safari/i.test(navigator.userAgent),
      );
    update();
    motion.addEventListener("change", update);
    return () => {
      window.removeEventListener("storage", sync);
      motion.removeEventListener("change", update);
    };
  }, []);
  useEffect(() => {
    if (!vid.current) return;
    if (pause) vid.current.pause();
    else vid.current.play().catch(() => setPause(true));
  }, [pause, animate]);
  const open = (id: number | "plan") => {
    view(id);
    dialog.current?.showModal();
    dialog.current!.scrollTop = 0;
  };
  function toggle(id: number) {
    const next = saved.includes(id)
      ? saved.filter((n) => n !== id)
      : [...saved, id];
    save(next);
    try {
      localStorage.setItem(key, JSON.stringify(next));
      persist(true);
    } catch {
      persist(false);
    }
  }
  function exportPlan() {
    const a = document.createElement("a");
    a.download = "phase-shift.ics";
    a.href = URL.createObjectURL(
      new Blob([calendar(plan)], { type: "text/calendar;charset=utf-8" }),
    );
    document.body.append(a);
    a.click();
    a.remove();
    setTimeout(() => URL.revokeObjectURL(a.href), 30000);
  }
  function clash(s: Slot) {
    const match = plan.find((t) => overlap(t, s));
    return match ? (
      <span className="warning">Overlaps {artists[match.id][0]}</span>
    ) : null;
  }
  function add(s: Slot, long = false) {
    const has = saved.includes(s.id),
      title = has ? "Remove from plan" : "Add to plan";
    return (
      <button
        className={long ? "action" : "plus"}
        aria-pressed={has}
        aria-label={title + " — " + artists[s.id][0]}
        onClick={() => toggle(s.id)}
      >
        {long && title}
        <span aria-hidden="true">{has ? "−" : "+"}</span>
      </button>
    );
  }
  function row(s: Slot, inPlan = false) {
    const name = artists[s.id][0];
    return (
      <div key={s.id} className="row">
        <div className="mono">
          {inPlan && <div>{date(s.day)}</div>}
          {clock(s.start)} – {clock(s.end)}
        </div>
        <div>
          {inPlan ? (
            <h3>{name}</h3>
          ) : (
            <button className="performer" onClick={() => open(s.id)}>
              {name}
              <Arrow />
            </button>
          )}
          {clash(s)}
        </div>
        <span className="mono">{s.stage} stage</span>
        {add(s)}
      </div>
    );
  }
  return (
    <>
      <a href="#lineup" className="skip">
        Skip to lineup
      </a>
      <header className="flex items-center justify-between">
        <a className="brand" href="#top" aria-label="Phase Shift home">
          <img src={base + "/mark.svg"} width="38" height="32" alt="" />
          <span>Phase Shift</span>
        </a>
        <nav className="flex items-center">
          <a href="#lineup">Lineup</a>
          <a href="#schedule">Schedule</a>
          <a href="#info">Info</a>
        </nav>
        <button className="plan" onClick={() => open("plan")}>
          <svg
            width="16"
            height="19"
            viewBox="0 0 16 20"
            fill="none"
            stroke="currentColor"
            strokeWidth="1.6"
            aria-hidden="true"
          >
            <path d="M2 2h12v16l-6-4-6 4Z" />
          </svg>
          My plan <span aria-live="polite">{plan.length}</span>
        </button>
      </header>
      <main id="top">
        <section className="poster">
          <picture>
            <source media="(max-width:700px)" srcSet={base + "/phone.webp"} />
            <img
              fetchPriority="high"
              className="face"
              src={base + "/hero.webp"}
              width="1672"
              height="941"
              alt="Nara Vale in wraparound sunglasses, lit in vermilion"
            />
          </picture>
          <div className="intro">
            <div className="mono kicker">
              <b /> Electronic music festival
            </div>
            <h1>
              Phase
              <br />
              Shift
              <span className="orbit" aria-hidden="true">
                {animate ? (
                  <video
                    muted
                    playsInline
                    loop
                    ref={vid}
                    poster={base + "/orbit.webp"}
                    src={base + "/orbit.webm"}
                    onError={() => enable(false)}
                  />
                ) : (
                  <img alt="" src={base + "/orbit.webp"} />
                )}
              </span>
            </h1>
            <div className="details">
              <span>12–13 Feb 2027</span>
              <i />
              Bengaluru, IN
            </div>
            <a className="action" href="#lineup">
              Explore lineup <Arrow angle={90} />
            </a>
          </div>
          <button className="focus mono" onClick={() => open(0)}>
            <span>In focus</span> Nara Vale <Arrow />
          </button>
        </section>
        <div className={"strip " + (pause ? "paused" : "")}>
          <div aria-hidden="true" className="tape">
            {[0, 1, 2, 3].map((k) => (
              <div key={k}>
                {artists.map((a) => (
                  <span key={a[0]}>
                    {a[0]}
                    <b>
                      <svg
                        width="1em"
                        height="1em"
                        viewBox="0 0 32 32"
                        stroke="currentColor"
                        strokeWidth="4"
                      >
                        <path d="M16 0v32M0 16h32M5 5l22 22M27 5 5 27" />
                      </svg>
                    </b>
                  </span>
                ))}
              </div>
            ))}
          </div>
          <button
            className="stop"
            onClick={() => setPause(!pause)}
            aria-label={pause ? "Play motion" : "Pause motion"}
          >
            {pause ? (
              <svg width="18" height="18">
                <path d="M3 1 17 9 3 17Z" />
              </svg>
            ) : (
              <svg width="18" height="18">
                <path d="M3 2h4v14H3zm8 0h4v14h-4Z" />
              </svg>
            )}
          </button>
        </div>
        <section className="blockpad" id="lineup">
          <div className="heading">
            <h2>Lineup</h2>
            <span className="mono">06 artists / 02 stages</span>
          </div>
          <div className="portraits grid grid-cols-2 md:grid-cols-3">
            {artists.map(([name, genre], id) => (
              <button
                className="artist text-left"
                key={name}
                onClick={() => open(id)}
              >
                <div>
                  <img
                    loading="lazy"
                    src={base + "/" + id + ".webp"}
                    alt=""
                    width="414"
                    height="623"
                  />
                </div>
                <h3>
                  {name} <Arrow />
                </h3>
                <span className="mono">{genre}</span>
              </button>
            ))}
          </div>
        </section>
        <section className="blockpad" id="schedule">
          <div className="heading">
            <h2>Schedule</h2>
            <span className="mono">Local time / IST</span>
          </div>
          <div className="dates flex flex-wrap gap-2">
            {[12, 13].map((d) => (
              <button
                key={d}
                onClick={() => change(d)}
                aria-pressed={day === d}
              >
                {date(d)}
              </button>
            ))}
          </div>
          <div aria-live="polite">
            {sets.filter((s) => s.day === day).map((s) => row(s))}
          </div>
          <button className="action" onClick={() => open("plan")}>
            My plan ({plan.length}) <Arrow />
          </button>
        </section>
        <section className="blockpad" id="info">
          <h2>Festival info</h2>
          {[
            [
              "Where and when?",
              "The fictional festival takes place in Bengaluru, India on Friday 12 and Saturday 13 February 2027. Both stages open at 18:00 IST and finish at 22:00.",
            ],
            [
              "How do I build a plan?",
              "Choose an artist or use the + button in Schedule. Overlapping performances are flagged so you can decide which to keep. My plan downloads an .ics file for your calendar. Your choices stay in this browser when local storage is available.",
            ],
            [
              "Can I buy a pass?",
              "Phase Shift is an independent portfolio concept by Dixit Parmar. The artists, portraits and festival are fictional. No tickets are sold and calendar entries are marked tentative.",
            ],
          ].map(([q, a]) => (
            <details key={q}>
              <summary>{q}</summary>
              <p>{a}</p>
            </details>
          ))}
        </section>
      </main>
      <footer className="flex justify-between flex-wrap gap-5">
        <p>
          Independent portfolio concept ·{" "}
          <a href="https://x.com/dixitp18">Dixit Parmar ↗</a>
          <br />
          Fictional festival. No client commission.
        </p>
        <a href="#top">Back to top ↑</a>
      </footer>
      <dialog
        ref={dialog}
        aria-labelledby="dialog-title"
        data-lenis-prevent
        onClick={(e) => {
          if (e.target === dialog.current) dialog.current.close();
        }}
      >
        <div className="sheet">
          <button
            className="close"
            aria-label="Close"
            onClick={() => dialog.current?.close()}
          >
            ×
          </button>
          {panel === "plan" ? (
            <>
              <h2 id="dialog-title">My plan</h2>
              <p className="mono">12–13 Feb 2027 / IST</p>
              {plan.length ? (
                <>
                  {plan.map((s) => row(s, true))}
                  <button className="action" onClick={exportPlan}>
                    Export calendar <Arrow angle={90} />
                  </button>
                  <p>Fictional event · Tentative calendar entries</p>
                </>
              ) : (
                <>
                  <p>Choose a set to start your personal schedule.</p>
                  <a
                    className="action"
                    href="#schedule"
                    onClick={() => dialog.current?.close()}
                  >
                    See schedule <Arrow angle={90} />
                  </a>
                </>
              )}
            </>
          ) : (
            <>
              <img
                className="bio"
                src={base + "/" + panel + ".webp"}
                width="414"
                height="623"
                alt=""
              />
              <p className="mono">
                {artists[panel][1]} / {artists[panel][2]}
              </p>
              <h2 id="dialog-title">{artists[panel][0]}</h2>
              <p>{artists[panel][3]}</p>
              <p className="mono">
                {date(slot(panel).day)} / {clock(slot(panel).start)} –{" "}
                {clock(slot(panel).end)} IST / {slot(panel).stage}
              </p>
              {clash(slot(panel))}
              {add(slot(panel), true)}
            </>
          )}
          {!local && (
            <p role="status">
              Storage unavailable. Changes last until you reload.
            </p>
          )}
        </div>
      </dialog>
      <Motion />
    </>
  );
}
