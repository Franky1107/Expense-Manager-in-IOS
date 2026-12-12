// Runs the Apps Script's testParse() locally: node scripts/test-parse.mjs
import { readFileSync } from "node:fs";

const src = readFileSync(new URL("../apps-script/Code.gs", import.meta.url), "utf8");
const Logger = { log: console.log };
new Function("Logger", `${src}\ntestParse();`)(Logger);
