/* Random conversations, and messages that arrive at the same moment, on every chat. A failure prints the shortest conversation that went wrong. */
import test from "node:test";
import assert from "node:assert/strict";
import {execFile} from "node:child_process";
import {promisify} from "node:util";
import {fileURLToPath} from "node:url";
const root = fileURLToPath(new URL("..", import.meta.url)).replace(/\/$/, ""), run = async (f, ...a) => (await promisify(execFile)(process.execPath, [`${root}/tests/${f}`, root, ...a], {maxBuffer: 1e7})).stdout;
test("2,400 random conversations: no danger lost, no place lost, nothing called saved that was not", async () => { for (const seed of ["7", "20261224"]) { const o = await run("random_chats.mjs", "300", seed); assert.match(o, /nothing wrong/, o); } });
for (const many of ["", "many"]) test(`a danger and its place sent at the same moment${many ? ", to separate copies of the server" : ""}`, async () => { const l = (await run("together.mjs", many)).split("\n").filter(x => x.startsWith("danger")); assert.equal(l.length, 6); for (const x of l) for (const y of x.split(/: |\|\| /).filter(z => /bot now waits/.test(z))) assert.match(y, /danger at Cedar Court/, x); });
