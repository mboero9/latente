import test from "node:test";
import assert from "node:assert/strict";
import { GRAFICAS, validar } from "../scripts/notas/modelo.mjs";
import { grafica } from "../scripts/notas/graficas.mjs";
const placa = { clase: "placa", tipo: "grafica", archivo: "edicion-01.jpg", titulo: "Previa del encuentro", datos: "Agenda", alt: "Dos equipos y su horario de juego" };

test("Una placa interior sólo admite un JPEG local y texto alternativo", () => {
  assert.equal(GRAFICAS.placa(placa), true);
  for (const archivo of ["../externo.jpg", "https://otra.web/foto.jpg", "x.svg", "", null]) {
    assert.equal(GRAFICAS.placa({ ...placa, archivo }), false);
  }
  assert.equal(GRAFICAS.placa({ ...placa, alt: "" }), false);
  const html = grafica({ ...placa, alt: 'Una "foto" & dos clubes' }, "es");
  assert.ok(html.includes('src="/images/notas/fotos/edicion-01.jpg"'));
  assert.ok(html.includes('alt="Una &quot;foto&quot; &amp; dos clubes"'));
  assert.ok(validar({idioma:"es", cuerpo:[placa],slug:"caso-de-prueba"}).some(e => e.startsWith("placa:")));
});
