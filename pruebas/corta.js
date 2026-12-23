// Prueba corta (menos de un minuto) para cambios de texto, colores o adornos: la app abre en el celular y en la PC,
// se ve la grilla, abren las ventanas principales y no hay errores de JavaScript. Deja dos capturas para mirar.
// Uso (desde la carpeta de la app):  node pruebas/corta.js [carpeta para las capturas]
const fs = require("fs"), os = require("os"), path = require("path");
const { chromium } = require("playwright");
const servir = require("./servir");
const crearBackend = require("./backend");
const ROOT = path.join(__dirname, "..");
const html = fs.readFileSync(path.join(ROOT, "index.html"), "utf8");
const saca = re => (html.match(re) || [])[1];
const APP = saca(/PED_COLLECTION = "pedidos_(\w+)"/), YOKEY = saca(/localStorage\.getItem\("(\w+Yo)"\)/), TURNOS = saca(/const TURNOS_COLLECTION = "(\w+)"/);
const PORT = 8900 + Math.floor(Math.random() * 90), URL = "http://localhost:" + PORT + "/";
const SALIDA = process.argv[2] || fs.mkdtempSync(path.join(os.tmpdir(), "corta-"));
let mal = 0;
const chequear = (n, ok, d) => { if (!ok) mal++; console.log((ok ? "  ✓ " : "  ✗ ") + n + (ok || d === undefined ? "" : "  →  " + JSON.stringify(d))); };
(async () => {
  const srv = await servir(ROOT, PORT), browser = await chromium.launch(), errores = [];
  try {
    const be = crearBackend(APP, TURNOS), gente = be.mesDePrueba(0).people;
    await Promise.all([["celular", 400, 820, { tactil: true }], ["PC", 1300, 800, {}]].map(async ([donde, width, height, op], i) => {
      const pg = await be.celular(browser, URL, "uCorta" + i, null, errores, op);
      await pg.setViewportSize({ width, height });
      await pg.evaluate(([k, v]) => localStorage.setItem(k, v), [YOKEY, gente[i].id]);
      await pg.reload(); await pg.waitForTimeout(4000);
      const r = await pg.evaluate(ids => {
        document.querySelectorAll(".palette-overlay.open").forEach(o => o.classList.remove("open"));
        const abre = (id, f) => { f(); const o = document.getElementById(id), si = !!o && o.classList.contains("open"); if (o) o.classList.remove("open"); return si; };
        const pi = people.findIndex(p => String(p.id) === String(miLegajo));
        return { gente: people.filter(p => ids.includes(String(p.id))).length, celdas: document.querySelectorAll("#groupCards td").length,
          cambios: abre("bancoOverlay", () => document.getElementById("btnPedidos").click()), almanaque: abre("personOverlay", () => openPersonCalendar(pi)) };
      }, gente.map(p => p.id));
      chequear(donde + ": abre y se ve la grilla", r.gente === gente.length && r.celdas > 100, r);
      chequear(donde + ": abren Cambios y el almanaque", r.cambios && r.almanaque, r);
      await pg.waitForTimeout(500);
      await pg.screenshot({ path: path.join(SALIDA, donde + ".png") });
    }));
    chequear("sin errores de JavaScript", !errores.length, errores);
  } catch (e) { mal++; console.log("✗ La prueba se cortó: " + (e && e.message)); }
  await browser.close(); srv.close();
  console.log("\nCapturas en " + SALIDA + "\n" + (mal ? "✗ Falló" : "✓ Todo bien"));
  process.exit(mal ? 1 : 0);
})();
