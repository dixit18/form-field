// One meridian advances through one interval. The last sample is omitted
// so the first frame of the next loop completes the turn without a hold.
import sharp from "sharp";
import { spawn } from "node:child_process";
import { once } from "node:events";
const encoder = spawn(
  "ffmpeg",
  "-loglevel error -y -f rawvideo -pixel_format rgba -video_size 320x320 -framerate 24 -i - -pix_fmt yuva420p -c:v libvpx-vp9 -auto-alt-ref 0 -crf 32 -b:v 0 -an public/orbit.webm".split(
    " ",
  ),
  { stdio: ["pipe", "inherit", "inherit"] },
);
for (let f = 0; f < 36; f++) {
  let lines = "";
  for (let i = 0; i < 10; i++)
    lines +=
      '<ellipse rx="' +
      Math.max(0.1, Math.abs(Math.sin(((i + f / 36) * Math.PI) / 10)) * 114) +
      '" ry="114"/>';
  for (let y = -90; y <= 90; y += 30) {
    const x = Math.sqrt(114 ** 2 - y * y);
    lines += '<path d="M-' + x + " " + y + "H" + x + '"/>';
  }
  const svg =
    '<svg width="320" height="320" xmlns="http://www.w3.org/2000/svg"><g transform="translate(160 160) rotate(-24)" fill="none" stroke="#fff8ea" stroke-width="4"><circle r="114"/>' +
    lines +
    '<ellipse rx="156" ry="25" stroke-width="6"/></g></svg>';
  if (!f)
    await sharp(Buffer.from(svg))
      .webp({ lossless: true })
      .toFile("public/orbit.webp");
  const frame = await sharp(Buffer.from(svg)).ensureAlpha().raw().toBuffer();
  if (!encoder.stdin.write(frame)) await once(encoder.stdin, "drain");
}
encoder.stdin.end();
if ((await once(encoder, "close"))[0]) throw Error("Video encoding failed");
