import test from "node:test";
import assert from "node:assert/strict";
import { mkdtempSync, mkdirSync, rmSync, writeFileSync } from "node:fs";
import { execFile, execFileSync } from "node:child_process";
import { promisify } from "node:util";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { fileURLToPath } from "node:url";
import { diaART, reservar, unir, comprobarDia, validarCupo, FORMATOS } from "../scripts/notas/cupo.mjs";

const fila = i => ({ idioma: "es", slug: "nota-del-dia-" + i, hecho: "partido-" + i, formato: FORMATOS[i-1], turno: i });
const tres = [1, 2, 3].map(fila);

test("medianoche argentina, ediciones anteriores y cambios de portada", () => {
  assert.equal(diaART("2027-01-01T02:59:59Z"), "2026-12-31");
  assert.equal(diaART("2027-01-01T03:00:00Z"), "2027-01-01");
  validarCupo(Array.from({length: 12}, (_, i) => ({...fila(i + 1), publicado: "2026-12-30T12:00:00Z"})), "/no-existe");
  comprobarDia(tres.map(n => ({...n, actualizado: "2027-01-02", portada: {version: 2}})), tres);
  assert.equal(reservar([], [], fila(4)).turno, 1);
});
test("reservas y publicaciones son una unión, sin notas huérfanas ni diseños repetidos", () => {
  assert.equal(unir(tres, tres).length, 3);
  assert.throws(() => comprobarDia([...tres, fila(4), fila(5)], []), /cuatro/);
  assert.throws(() => comprobarDia(tres, tres.slice(0, 2)), /turno/);
  assert.throws(() => unir([], [{...fila(1), turno: 5}]), /inválida/);
  assert.throws(() => unir(tres, [{...fila(4), turno: 3}]), /ocupado/);
  assert.throws(() => reservar(tres, [], {...fila(4), hecho: fila(2).hecho}), /duplicado/);
  assert.throws(() => reservar(tres, [], {...fila(4), formato: fila(2).formato}), /composición/);
  assert.deepEqual(reservar(tres, [fila(4)], fila(4)), fila(4));
});
test("compilar rechaza un mismo JPG aunque cambie el nombre del archivo", t => {
  const dir = mkdtempSync(join(tmpdir(), "portadas-"));
  t.after(() => rmSync(dir, {recursive:true, force:true}));
  const fotos = join(dir, "public/images/notas/es");
  mkdirSync(fotos,{recursive:true});
  mkdirSync(join(dir,"content/cupos"),{recursive:true});
  writeFileSync(join(dir,"content/cupos/2026-12-31.json"), JSON.stringify(tres));
  const notas = tres.map(n => ({...n, publicado: "2027-01-01T02:30:00Z"}));
  for (const n of notas) writeFileSync(join(fotos, n.slug + ".jpg"),n.slug);
  validarCupo(notas,dir);
  writeFileSync(join(fotos, notas[2].slug + ".jpg"), notas[0].slug);
  assert.throws(() => validarCupo(notas,dir), /Portada repetida/);
});
test("dos editores compiten por el cuarto lugar en un remoto Git real", async t => {
  try { execFileSync("git", ["--version"], {stdio:"pipe"}); } catch (e) { if (e.code === "ENOENT") return t.skip("Imagen de compilación sin Git"); throw e; }
  const dir = mkdtempSync(join(tmpdir(), "cupo-"));
  t.after(() => rmSync(dir, {recursive: true, force:true}));
  const env = {...process.env, GIT_AUTHOR_NAME:"Prueba", GIT_AUTHOR_EMAIL:"test@example.invalid",
    GIT_COMMITTER_NAME:"Prueba", GIT_COMMITTER_EMAIL:"test@example.invalid"};
  const git = (cwd,...args) => execFileSync("git",args,{cwd,env,stdio:"pipe"});
  git(dir,"init","-q","--bare","-b","main","origin");
  const [a,b] = ["a","b"].map(x => join(dir,x));
  git(dir,"clone","-q","origin","a");
  const path = join(a,"frontend/content/cupos");
  mkdirSync(path,{recursive:true});
  writeFileSync(join(path, diaART(Date.now()) + ".json"),JSON.stringify(tres));
  git(a,"add","."); git(a,"commit","-qm","inicio"); git(a,"push","-q","origin","main");
  git(dir,"clone","-q","origin","b");
  const programa = fileURLToPath(new URL("../scripts/notas/reservar.mjs", import.meta.url));
  const run = async (cwd,accion,r) => JSON.parse((await promisify(execFile)(process.execPath,
    [programa,accion,r.idioma,r.slug,r.hecho,r.formato],{cwd:join(cwd,"frontend"),env})).stdout);
  const results = await Promise.allSettled([run(a,"reservar",fila(4)),run(b,"reservar",fila(5))]);
  const ganador = results.findIndex(r => r.status === "fulfilled");
  assert.equal(results.filter(r => r.status === "fulfilled").length,1, JSON.stringify(results));
  assert.match(results[1-ganador].reason.stderr, /agotado/);
  const nota = fila(4+ganador);
  assert.equal((await run(a,"reservar",nota)).integrar.length,4);
  assert.equal((await run(b,"verificar",nota)).integrar[3].slug,nota.slug);
  await assert.rejects(run(a,"liberar",fila(1)), /Sólo se libera/);
  await run(a,"liberar",nota);
  await assert.rejects(run(b,"verificar",nota), /Falta la reserva/);
  assert.equal((await run(b,"reservar",fila(5-ganador))).integrar[3].turno,4);
});

test("la edición extraordinaria es indivisible y conserva cuatro turnos normales", async t => {
  const { readFileSync } = await import("node:fs");
  const dir = mkdtempSync(join(tmpdir(), "especial-"));
  t.after(() => rmSync(dir, {recursive:true, force:true}));
  const ruta = "content/especiales/2027-01-02.json";
  const texto = readFileSync(new URL("../" + ruta, import.meta.url), "utf8");
  for (const sub of ["content/cupos","content/especiales","public/images/notas/es"])
    mkdirSync(join(dir,sub),{recursive:true});
  writeFileSync(join(dir,ruta),texto);
  const normales = [1,2,3,4].map(fila);
  writeFileSync(join(dir,"content/cupos/2027-01-02.json"), JSON.stringify(normales));
  const notas = [...JSON.parse(texto),...normales,fila(5)].map(n => ({...n,publicado:"2027-01-02T12:00:00-03:00"}));
  for (const n of notas) writeFileSync(join(dir,"public/images/notas/es",n.slug+".jpg"),n.slug);
  validarCupo(notas.slice(0,-1),dir);
  assert.throws(() => validarCupo(notas,dir), /cuatro/);
  assert.throws(() => validarCupo(notas.slice(1,-1),dir), /15 notas/);
  writeFileSync(join(dir,ruta),"[]");
  assert.throws(() => validarCupo(notas,dir), /Manifiesto/);
});
