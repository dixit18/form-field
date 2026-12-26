export const base = process.env.NEXT_PUBLIC_BASE_PATH || "";
export const artists = [
  [
    "Nara Vale",
    "Industrial techno",
    "London, UK",
    "Nara builds a wall of sound from a single breath. Her live set pushes chopped vocal samples through tape delay, with a kick drum that lands just behind the beat.",
  ],
  [
    "Rivan",
    "Breakbeat",
    "Pune, IN",
    "Field recordings from Pune’s commuter trains become the percussion in Rivan’s live set. Listen for the squeal of brakes as the tempo doubles.",
  ],
  [
    "Mio Kuro",
    "Ambient club",
    "Osaka, JP",
    "Mio stretches the metallic sound of a prepared piano into a soft, continuous wash. The first drum arrives ten minutes into the set.",
  ],
  [
    "Twin Static",
    "Live electronics",
    "Berlin, DE",
    "Two musicians face each other across a table of wired machines. They trade control of the pulse, pulling their drum patterns in and out of sync.",
  ],
  [
    "Asha Noor",
    "Leftfield bass",
    "Bengaluru, IN",
    "Asha opens with a recording of rain on a tin roof. By the end, each drop has found a place inside a rolling bass rhythm.",
  ],
  [
    "Zero Index",
    "Dub techno",
    "Detroit, US",
    "A deep closing set built around negative space. A short chord decays for bars while the bassline moves beneath it.",
  ],
];
export const sets = [
  { id: 4, day: 12, stage: "Pulse", start: 1080, end: 1170 },
  { id: 3, day: 12, stage: "Echo", start: 1140, end: 1230 },
  { id: 0, day: 12, stage: "Pulse", start: 1230, end: 1320 },
  { id: 2, day: 13, stage: "Echo", start: 1080, end: 1170 },
  { id: 1, day: 13, stage: "Pulse", start: 1140, end: 1260 },
  { id: 5, day: 13, stage: "Echo", start: 1260, end: 1320 },
];
export type Slot = (typeof sets)[number];
export const slot = (id: number) => sets.find((s) => s.id === id)!;
export const clock = (n: number) =>
  String(Math.floor(n / 60)).padStart(2, "0") +
  ":" +
  String(n % 60).padStart(2, "0");
export const date = (day: number) => (day === 12 ? "Fri 12 Feb" : "Sat 13 Feb");
export function overlap(a: Slot, b: Slot) {
  return a.day === b.day && a.id !== b.id && a.start < b.end && b.start < a.end;
}
export function calendar(plan: Slot[]) {
  const lines = [
    "BEGIN:VCALENDAR",
    "VERSION:2.0",
    "PRODID:-//Phase Shift//Concept 2027//EN",
  ];
  const stamp =
    new Date().toISOString().replace(/[-:]/g, "").slice(0, 15) + "Z";
  for (const s of plan) {
    // All performances start after 05:30 IST, so UTC stays on the same calendar date.
    const utc = (m: number) =>
      "202702" + s.day + "T" + clock(m - 330).replace(":", "") + "00Z";
    lines.push(
      "BEGIN:VEVENT",
      "UID:ps2027-" + s.id + "@phase-shift.example",
      "DTSTAMP:" + stamp,
      "DTSTART:" + utc(s.start),
      "DTEND:" + utc(s.end),
      "SUMMARY:" + artists[s.id][0] + " - Phase Shift (concept)",
      "LOCATION:" + s.stage + " stage - Bengaluru",
      "STATUS:TENTATIVE",
      "END:VEVENT",
    );
  }
  return [...lines, "END:VCALENDAR", ""].join("\r\n");
}
