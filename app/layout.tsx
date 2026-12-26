import localFont from "next/font/local";
import "./style.css";
import Motion from "./motion";
import { Footer } from "./ui";
import { base } from "./data";

const inter = localFont({
  src: "../node_modules/@fontsource-variable/inter/files/inter-latin-wght-normal.woff2",
  weight: "100 900",
  display: "swap",
});
export const metadata = {
  title: {
    default: "FORM / FIELD — Architecture & Interiors",
    template: "%s — FORM / FIELD",
  },
  description:
    "Four studies in architecture and interiors. An independent portfolio concept by Dixit Parmar for a fictional studio.",
  icons: { icon: base + "/mark.svg" },
};
export default function Layout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en">
      <head>
        <style>
          {
            "@view-transition { navigation: auto; } @media (prefers-reduced-motion: reduce) { @view-transition { navigation: none; } }"
          }
        </style>
      </head>
      <body id="top" className={inter.className}>
        <a href="#content" className="skip">
          Skip to content
        </a>
        {children}
        <Footer />
        <Motion />
      </body>
    </html>
  );
}
