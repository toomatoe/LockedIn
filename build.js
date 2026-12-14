import { build } from "esbuild";
import fs from "node:fs";
const read = (f) => fs.readFileSync(f, "utf8");
const out = await build({
  entryPoints: ["game/main.js"],
  bundle: true,
  minify: true,
  write: false,
  format: "iife",
  legalComments: "inline",
  define: { DEBUG_GAME: process.argv.includes("--test") ? "true" : "false" },
});
let css = read("game/style.css");
const licenses = ["node_modules/three/LICENSE"];
for (const name of ["barlow-condensed", "space-grotesk"]) {
  const dir = "node_modules/@fontsource/" + name;
  licenses.push(dir + "/LICENSE");
  const font = fs
    .readFileSync(dir + "/files/" + name + "-latin-700-normal.woff2")
    .toString("base64");
  css = css.replace(name + ".woff2", "data:font/woff2;base64," + font);
}
const html = read("game/shell.html")
  .replace("/*STYLE*/", () => css)
  .replace("/*GAME*/", () =>
    out.outputFiles[0].text.replaceAll("</script", "<\\/script"),
  )
  .replace(
    "<!--LICENSES-->",
    () =>
      "<template>" +
      licenses
        .map((f) => read(f).replaceAll("&", "&amp;").replaceAll("<", "&lt;"))
        .join("\n") +
      "</template>",
  );
fs.mkdirSync("dist", { recursive: true });
fs.writeFileSync("dist/Meridian.html", html);
