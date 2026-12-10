import test from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

const projectRoot = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const www = path.join(projectRoot, "www");

function read(relativePath) {
  return fs.readFileSync(path.join(projectRoot, relativePath), "utf8");
}

test("el punto de entrada carga el orquestador modular", () => {
  const html = read("www/index.html");
  assert.match(html, /type="module"\s+src="js\/app\.js"/);
  assert.ok(fs.existsSync(path.join(www, "js/app.js")));
  assert.ok(fs.existsSync(path.join(www, "sections/home.html")));
});

test("todas las pantallas registradas en section-loader existen", () => {
  const loader = read("www/js/core/section-loader.js");
  const files = [...loader.matchAll(/"([a-z-]+\.html)"/g)].map(match => match[1]);
  assert.ok(files.length >= 9);
  for (const file of files) assert.ok(fs.existsSync(path.join(www, "sections", file)), `Falta sections/${file}`);
  assert.ok(fs.existsSync(path.join(www, "sections/consent-dialog.html")));
});

test("todas las importaciones relativas de JavaScript resuelven", () => {
  const jsRoot = path.join(www, "js");
  const files = [];
  const walk = directory => {
    for (const entry of fs.readdirSync(directory, { withFileTypes: true })) {
      const fullPath = path.join(directory, entry.name);
      if (entry.isDirectory()) walk(fullPath);
      else if (entry.name.endsWith(".js")) files.push(fullPath);
    }
  };
  walk(jsRoot);
  for (const file of files) {
    const source = fs.readFileSync(file, "utf8");
    for (const match of source.matchAll(/from\s+["'](\.[^"']+)["']/g)) {
      const resolved = path.resolve(path.dirname(file), match[1]);
      assert.ok(fs.existsSync(resolved), `Importación inexistente en ${path.relative(projectRoot, file)}: ${match[1]}`);
    }
  }
});

test("los estilos importados y los recursos del service worker existen", () => {
  const styles = read("www/styles.css");
  for (const match of styles.matchAll(/url\(["']?([^"')]+)["']?\)/g)) {
    const value = match[1];
    if (!value.startsWith("css/")) continue;
    assert.ok(fs.existsSync(path.join(www, value)), `Falta hoja CSS: ${value}`);
  }
  const serviceWorker = read("www/sw.js");
  for (const match of serviceWorker.matchAll(/^\s*"\.\/([^\"]+)"/gm)) {
    assert.ok(fs.existsSync(path.join(www, match[1])), `Falta recurso en caché: ${match[1]}`);
  }
});

// Evita que vuelva a quedar una copia monolítica que confunda al editar.
test("no quedan las antiguas copias monolíticas de app.js o catálogos", () => {
  assert.equal(fs.existsSync(path.join(www, "app.js")), false);
  assert.equal(fs.existsSync(path.join(www, "data")), false);
});

test("las pantallas tienen identificadores únicos y los enlaces data-page apuntan a una vista", () => {
  const htmlFiles = [path.join(www, "index.html"), ...fs.readdirSync(path.join(www, "sections"))
    .filter(name => name.endsWith(".html"))
    .map(name => path.join(www, "sections", name))];
  const ids = [];
  const pageLinks = [];
  for (const file of htmlFiles) {
    const markup = fs.readFileSync(file, "utf8");
    for (const match of markup.matchAll(/\bid=["']([^"']+)["']/g)) ids.push(match[1]);
    for (const match of markup.matchAll(/\bdata-page=["']([^"']+)["']/g)) pageLinks.push(match[1]);
  }
  assert.equal(ids.length, new Set(ids).size, "Hay IDs HTML duplicados entre el shell y las pantallas.");
  const screenIds = new Set(htmlFiles.flatMap(file => {
    const markup = fs.readFileSync(file, "utf8");
    return [...markup.matchAll(/<section\b[^>]*\bid=["']([^"']+)["']/g)].map(match => match[1]);
  }));
  for (const target of pageLinks) assert.ok(screenIds.has(target), `data-page apunta a una pantalla inexistente: ${target}`);
});
