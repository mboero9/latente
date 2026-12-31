#!/usr/bin/env node
// No escribe en main. Sólo avanza por fast-forward la rama de reservas del día.
import { execFileSync } from "node:child_process";
import { mkdtempSync, rmSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { diaART, reservar, unir } from "./cupo.mjs";

process.chdir(execFileSync("git", ["rev-parse", "--show-toplevel"], { encoding: "utf8" }).trim());
const [accion, idioma, slug, hecho, formato] = process.argv.slice(2);
const dia = diaART(Date.now());
const rama = "refs/heads/editorial/cupos-" + dia;
const ruta = "frontend/content/cupos/" + dia + ".json";
const registro = "reservas.json";
const tmp = mkdtempSync(join(tmpdir(), "latente-cupo-"));
function git(args, input) {
  return execFileSync("git", args, {
    input, encoding: "utf8", stdio: ["pipe", "pipe", "pipe"],
    env: { ...process.env, GIT_INDEX_FILE: join(tmp, "index"), GIT_TERMINAL_PROMPT: "0" }
  }).trim();
}
function leer(sha, archivo, requerido = false) {
  if (!requerido && !git(["ls-tree", sha, "--", archivo])) return [];
  const datos = JSON.parse(git(["show", sha + ":" + archivo]));
  if (!Array.isArray(datos) || unir(datos, []).length !== datos.length) throw Error("Registro inválido");
  return datos;
}
function remoto() {
  const lineas = git(["ls-remote", "--refs", "origin", "refs/heads/main", rama]);
  const refs = new Map(lineas.split("\n").map(l => l.split("\t").reverse()));
  const main = refs.get("refs/heads/main");
  if (!main) throw Error("No se pudo comprobar main");
  return { main, anterior: refs.get(rama) };
}
function operar() {
  if (!["estado", "reservar", "liberar", "verificar"].includes(accion))
    throw Error("Usá estado o reservar|liberar|verificar idioma slug hecho formato");
  for (let intento = 0; intento < 5; intento++) {
    if (diaART(Date.now()) !== dia) throw Error("Cambió el día ART. Repetí la operación.");
    const { main, anterior } = remoto();
    git(["fetch", "--quiet", "--no-tags", "origin", main, ...(anterior ? [anterior] : [])]);
    const publicadas = leer(main, ruta);
    const pendientes = anterior ? leer(anterior, registro, true) : [];
    const todas = unir(publicadas, pendientes);
    const vista = { dia, main, rama, ocupados: todas.length, registros: todas };
    if (accion === "estado") return vista;
    const pedido = { idioma, slug, hecho, formato };
    const fila = reservar(publicadas, pendientes, pedido);
    const publicada = publicadas.some(r => r.turno === fila.turno);
    const existe = todas.some(r => r.turno === fila.turno);
    if (accion === "verificar" || (accion === "reservar" && existe)) {
      if (!existe) throw Error("Falta la reserva");
      return { dia, main, publicada, archivo: ruta, integrar: unir(publicadas, [fila]) };
    }
    if (accion === "liberar" && (publicada || !existe)) throw Error("Sólo se libera una reserva pendiente idéntica");
    const nuevas = accion === "liberar" ? todas.filter(r => r.turno !== fila.turno) : unir(todas, [fila]);
    const padre = anterior || main;
    git(["read-tree", padre]);
    const blob = git(["hash-object", "-w", "--stdin"], JSON.stringify(nuevas, null, 2) + "\n");
    git(["update-index", "--add", "--cacheinfo", "100644," + blob + "," + registro]);
    const tree = git(["write-tree"]);
    const sha = git(["commit-tree", tree, "-p", padre, "-m", "Cupo " + dia + ": " + accion + " " + slug]);
    const actual = remoto();
    if (actual.main !== main || actual.anterior !== anterior) continue;
    try {
      // Si dos escritores parten del mismo padre, sólo uno puede avanzar la rama.
      git(["push", "--quiet", "origin", sha + ":" + rama]);
    } catch (error) {
      if (remoto().anterior !== anterior) continue;
      throw error;
    }
    if (accion === "liberar") return { dia, liberado: fila.turno };
    return { dia, main, publicada: false, archivo: ruta, integrar: unir(publicadas, [fila]) };
  }
  throw Error("Contención en la rama de reservas. Volvé a leer el estado.");
}
try { console.log(JSON.stringify(operar(), null, 2)); }
catch (e) { console.error(e.message); process.exitCode = 1; }
finally { rmSync(tmp, { recursive: true, force: true }); }
