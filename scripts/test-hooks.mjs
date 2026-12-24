// Lets Node's built-in test runner resolve "@/..." and extensionless TypeScript imports.
import { existsSync, statSync } from "node:fs";
import { registerHooks } from "node:module";
import { fileURLToPath } from "node:url";

const SRC = new URL("../src/", import.meta.url);
const SUFFIXES = ["", ".ts", "/index.ts"];

function findFile(base) {
  return SUFFIXES.map((suffix) => new URL(base.href + suffix)).find((url) => {
    const path = fileURLToPath(url);
    return existsSync(path) && statSync(path).isFile();
  });
}

registerHooks({
  resolve(specifier, context, nextResolve) {
    const isAlias = specifier.startsWith("@/");
    if (isAlias || specifier.startsWith(".")) {
      const base = isAlias ? new URL(specifier.slice(2), SRC) : new URL(specifier, context.parentURL);
      const file = base.protocol === "file:" && !base.pathname.includes("/node_modules/") && findFile(base);
      if (file) return nextResolve(file.href, context);
    }
    return nextResolve(specifier, context);
  },
});
