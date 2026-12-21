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

boot({
  root: document.getElementById("app"),
  connect: mqtt.connect,
  qr,
  build: `${typeof __APP_VERSION__ !== "undefined" ? __APP_VERSION__ : "dev"} (${typeof __BUILD__ !== "undefined" ? __BUILD__ : "local"})`,
});
