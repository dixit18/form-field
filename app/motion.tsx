"use client";
import { useEffect } from "react";

export default function Motion() {
  useEffect(() => {
    const query = matchMedia("(prefers-reduced-motion: reduce)");
    let generation = 0;
    let dispose = () => {};
    async function setup() {
      const token = ++generation;
      dispose();
      dispose = () => {};
      if (query.matches) return;
      const [{ gsap }, { ScrollTrigger }, { SplitText }, { default: Lenis }] =
        await Promise.all([
          import("gsap"),
          import("gsap/ScrollTrigger"),
          import("gsap/SplitText"),
          import("lenis"),
        ]);
      await document.fonts.ready;
      if (token !== generation) return;
      gsap.registerPlugin(ScrollTrigger, SplitText);
      const smooth = new Lenis({
        lerp: 0.13,
        anchors: true,
        stopInertiaOnNavigate: true,
      });
      smooth.on("scroll", ScrollTrigger.update);
      const tick = (seconds: number) => smooth.raf(seconds * 1000);
      gsap.ticker.add(tick);
      const context = gsap.context(() => {
        gsap.utils.toArray<HTMLElement>("[data-depth]").forEach((el) => {
          gsap.fromTo(
            el,
            { yPercent: -4 },
            {
              yPercent: 4,
              ease: "none",
              scrollTrigger: {
                trigger: el.parentElement,
                start: "top bottom",
                end: "bottom top",
                scrub: true,
              },
            },
          );
        });
        document.querySelectorAll<HTMLElement>("[data-lines]").forEach((el) => {
          if (el.getBoundingClientRect().top < innerHeight) return;
          SplitText.create(el, {
            type: "lines",
            mask: "lines",
            autoSplit: true,
            onSplit(split) {
              return gsap.from(split.lines, {
                yPercent: 105,
                duration: 0.85,
                stagger: 0.085,
                ease: "power3.out",
                scrollTrigger: { trigger: el, start: "top 94%", once: true },
              });
            },
          });
        });
      });
      dispose = () => {
        context.revert();
        gsap.ticker.remove(tick);
        smooth.destroy();
      };
    }
    setup();
    query.addEventListener("change", setup);
    return () => {
      generation++;
      query.removeEventListener("change", setup);
      dispose();
    };
  }, []);
  return null;
}
