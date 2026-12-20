import { execSync } from "node:child_process";
import { readFileSync } from "node:fs";
import { defineConfig } from "vite";

// The version shown in the app's menu: package.json's version plus the short
// commit it was built from, so a bug report from the table names an exact build.
const pkgVersion = JSON.parse(readFileSync(new URL("./package.json", import.meta.url))).version;
const buildStamp = (() => {
  try {
    const sha = execSync("git rev-parse --short HEAD").toString().trim();
    const dirty = execSync("git status --porcelain").toString().trim() ? "-dev" : "";
    return `${sha}${dirty}`;
  } catch {
    return "nogit";
  }
})();

export default defineConfig({
  // Relative base: the same build works at <user>.github.io/nohardfeelings/,
  // at ampactor.dev/nohardfeelings/ and at the root of a custom domain.
  base: "./",
  define: {
    __APP_VERSION__: JSON.stringify(pkgVersion),
    __BUILD__: JSON.stringify(buildStamp),
  },
  build: { target: "es2020" },
});
