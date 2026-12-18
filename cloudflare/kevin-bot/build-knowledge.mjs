import { readFileSync, readdirSync, writeFileSync } from "node:fs";

const root = new URL("../../knowledge/public/", import.meta.url);
const files = readdirSync(root).filter(name => name.endsWith(".md")).sort();
const docs = {};
for (const file of files) {
  const id = file.slice(0, 2);
  const raw = readFileSync(new URL(file, root), "utf8");
  const [, header, body] = raw.split(/^---$/m);
  if (!/^visibility: public$/m.test(header) || !/^status: current$/m.test(header) || !body || docs[id]) {
    throw new Error(`Invalid public document: ${file}`);
  }
  docs[id] = body.trim();
}
writeFileSync(new URL("./public.generated.js", import.meta.url), `const documents = ${JSON.stringify(docs)}; export default documents;\n`);
