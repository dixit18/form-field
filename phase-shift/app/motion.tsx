"use client";
import { useEffect } from "react";
export default function Motion() {
  useEffect(() => {
    const media = matchMedia(
      "(prefers-reduced-motion: reduce), (max-width: 700px)",
    );
    let dispose = () => {},
      version = 0;
    async function init() {
      const token = ++version;
      dispose();
      dispose = () => {};
      if (media.matches) return;
      const [{ gsap }, { ScrollTrigger }, { default: Lenis }] =
        await Promise.all([
          import("gsap"),
          import("gsap/ScrollTrigger"),
          import("lenis"),
        ]);
      if (token !== version) return;
      gsap.registerPlugin(ScrollTrigger);
      const smooth = new Lenis({ anchors: true, lerp: 0.16 });
      smooth.on("scroll", ScrollTrigger.update);
      const tick = (n: number) => smooth.raf(n * 1000);
      gsap.ticker.add(tick);
      const ctx = gsap.context(() => {
        gsap.to(".face", {
          yPercent: 8,
          ease: "none",
          scrollTrigger: {
            trigger: ".poster",
            start: "top top",
            end: "bottom top",
            scrub: true,
          },
        });
        gsap.utils.toArray<HTMLElement>(".artist").forEach((el) => {
          if (el.getBoundingClientRect().top > innerHeight)
            gsap.from(el, {
              y: 35,
              duration: 0.65,
              ease: "power3.out",
              scrollTrigger: { trigger: el, start: "top 99%", once: true },
            });
        });
      });
      dispose = () => {
        ctx.revert();
        gsap.ticker.remove(tick);
        smooth.destroy();
      };
    }
    init();
    media.addEventListener("change", init);
    return () => {
      version++;
      dispose();
      media.removeEventListener("change", init);
    };
  }, []);
  return null;
}
