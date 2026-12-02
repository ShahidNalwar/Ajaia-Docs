import { mkdtemp, mkdir, copyFile, readFile, rm } from "node:fs/promises";
import { join, resolve, dirname, relative, isAbsolute } from "node:path";
import { tmpdir } from "node:os";
import { execFileSync } from "node:child_process";

// Reproduce serverless packaging without falling back to the full node_modules.
async function main() {
  const root = process.cwd();
  const route = resolve(root, ".next/server/app/api/import/route.js");
  const trace = JSON.parse(await readFile(`${route}.nft.json`, "utf8")) as { files: string[] };
  const tempBase = process.platform === "win32"
    ? join(process.env.LOCALAPPDATA || tmpdir(), "Temp", "opencode")
    : tmpdir();
  await mkdir(tempBase, { recursive: true });
  const isolated = await mkdtemp(join(tempBase, "ajaia-import-bundle-"));
  try {
    for (const source of [route, ...trace.files.map((file) => resolve(dirname(route), file))]) {
      const name = relative(root, source);
      if (name.startsWith("..") || isAbsolute(name) || /(^|[/\\])\.env/.test(name)) {
        throw new Error("Trace contains a path outside the application boundary.");
      }
      const destination = join(isolated, name);
      await mkdir(dirname(destination), { recursive: true });
      await copyFile(source, destination);
    }
    const result = execFileSync(process.execPath, [
      "-e", [
        "require(process.argv[1]);",
        "const loaded=require(require.resolve('isomorphic-dompurify',{paths:[process.cwd()]}));",
        "const purifier=loaded.default||loaded;",
        "if(purifier.sanitize('<script>bad()</script><p>Safe</p>')!=='<p>Safe</p>')throw new Error('Isolated sanitizer failed');",
        "console.log('PASS: isolated import route and sanitizer load using only traced files.');",
      ].join(""),
      join(isolated, relative(root, route)),
    ], { cwd: isolated, encoding: "utf8", env: { ...process.env, NODE_PATH: "" } });
    console.log(result.trim());
  } finally {
    // Only this uniquely named test directory, created above, is removed.
    await rm(isolated, { recursive: true, force: true });
  }
}

main().catch((error: unknown) => {
  console.error(error instanceof Error ? error.message : "Bundle verification failed.");
  process.exitCode = 1;
});
