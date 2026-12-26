import { createServer } from "node:http";
import sirv from "sirv";
const port = Number(process.env.PORT || 3000);
createServer(sirv("out", { dev: true })).listen(port, "127.0.0.1", () =>
  console.log("http://127.0.0.1:" + port),
);
