import { execFileSync } from "node:child_process";
import { mkdirSync, readFileSync, rmSync } from "node:fs";
import { join } from "node:path";
import { fileURLToPath } from "node:url";

const root = fileURLToPath(new URL("..", import.meta.url));
const manifest = JSON.parse(readFileSync(join(root, "manifest.json"), "utf8"));
const outDir = join(root, "dist");
const outFile = join(outDir, `cursor-usage-viewer-${manifest.version}.zip`);

mkdirSync(outDir, { recursive: true });
rmSync(outFile, { force: true });

execFileSync(
  "zip",
  [
    "-r",
    outFile,
    "manifest.json",
    "popup.html",
    "popup.js",
    "src",
    "assets/icons",
    "-x",
    "*.DS_Store"
  ],
  { cwd: root, stdio: "inherit" }
);

console.log(`Created ${outFile}`);
