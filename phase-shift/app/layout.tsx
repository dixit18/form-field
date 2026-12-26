import localFont from "next/font/local";
import "./styles.css";

const display = localFont({
  src: "../node_modules/@fontsource/anton/files/anton-latin-400-normal.woff2",
  variable: "--display",
});
const mono = localFont({
  src: "../node_modules/@fontsource/ibm-plex-mono/files/ibm-plex-mono-latin-400-normal.woff2",
  variable: "--mono",
});
const sans = localFont({
  src: "../node_modules/@fontsource-variable/inter/files/inter-latin-wght-normal.woff2",
  variable: "--sans",
  weight: "100 900",
});
export const metadata = {
  title: "PHASE SHIFT — Bengaluru • 12–13 February 2027",
  description:
    "Explore six electronic artists across two stages and build a personal festival schedule. Independent frontend concept by Dixit Parmar.",
  icons: { icon: (process.env.NEXT_PUBLIC_BASE_PATH || "") + "/mark.svg" },
};
export default function Layout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en">
      <head>
        <link
          rel="preload"
          as="image"
          href={(process.env.NEXT_PUBLIC_BASE_PATH || "") + "/phone.webp"}
          media="(max-width:700px)"
          fetchPriority="high"
        />
      </head>
      <body
        className={[display.variable, mono.variable, sans.variable].join(" ")}
      >
        {children}
      </body>
    </html>
  );
}
