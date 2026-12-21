// Browser entry: fonts, styles, the MQTT client and the QR drawer, then boot.
import "@fontsource/bagel-fat-one/latin-400.css";
import "@fontsource/atkinson-hyperlegible-next/latin-400.css";
import "@fontsource/atkinson-hyperlegible-next/latin-700.css";
import "@fontsource/atkinson-hyperlegible-mono/latin-400.css";
import "@fontsource/atkinson-hyperlegible-mono/latin-700.css";
import "./style.css";
import mqtt from "mqtt";
import qrcode from "qrcode-generator";
import { boot } from "./app.js";

function qr(text) {
  const q = qrcode(0, "M");
  q.addData(text);
  q.make();
  return q.createSvgTag({ cellSize: 4, margin: 2, scalable: true });
}

// Two switches in the address, for rehearsing alone on one computer:
//   ?p=2      a separate pretend phone in another tab (its own identity)
//   ?speed=10 the host's clocks run ten times faster
const params = new URLSearchParams(location.search);
const speed = Math.min(60, Math.max(1, Number(params.get("speed")) || 1));
const t0 = Date.now();

boot({
  root: document.getElementById("app"),
  connect: mqtt.connect,
  qr,
  ns: (params.get("p") || "").replace(/[^a-z0-9]/gi, "").slice(0, 8),
  now: speed > 1 ? () => t0 + (Date.now() - t0) * speed : undefined,
  build: `${typeof __APP_VERSION__ !== "undefined" ? __APP_VERSION__ : "dev"} (${typeof __BUILD__ !== "undefined" ? __BUILD__ : "local"})`,
});
