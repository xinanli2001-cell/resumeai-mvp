import { spawnSync } from "node:child_process";
import { chmodSync, existsSync, linkSync, mkdirSync, mkdtempSync, readFileSync, rmSync, statSync } from "node:fs";
import path from "node:path";

function databaseUrl() {
  if (process.env.DATABASE_URL !== undefined) return process.env.DATABASE_URL;
  if (!existsSync(".env")) return "file:./dev.db";
  const line = readFileSync(".env", "utf8").split(/\r?\n/).find((s) => s.trimStart().startsWith("DATABASE_URL="));
  return line ? line.slice(line.indexOf("=") + 1).trim().replace(/^['"]|['"]$/g, "") : "file:./dev.db";
}

function run(command: string, args: string[], cwd: string, env = process.env) {
  const result = spawnSync(command, args, { cwd, env, stdio: "ignore" });
  if (result.error) throw new Error(`Cannot start ${command}. Check that it is installed and on PATH.`);
  if (result.status !== 0) throw new Error(`${command} failed (${result.signal ?? result.status}). Check the connection and client version.`);
}

function dumpPostgres(raw: string, directory: string) {
  let url: URL;
  try {
    url = new URL(raw);
  } catch {
    throw new Error("Invalid PostgreSQL DATABASE_URL");
  }
  // Back up the whole database, including migration history and cross-schema dependencies.
  for (const key of ["schema", "connection_limit", "pool_timeout", "pgbouncer"]) url.searchParams.delete(key);
  const env = { ...process.env };
  delete env.DATABASE_URL;
  if (url.password) {
    env.PGPASSWORD = decodeURIComponent(url.password);
    url.password = "";
  }
  if (url.searchParams.has("password") || url.searchParams.has("sslpassword")) {
    throw new Error("Keep passwords out of URL query parameters. Use libpq credentials instead.");
  }
  run("pg_dump", ["--no-password", "--format=custom", "--file", "snapshot", "--dbname=" + url], directory, env);
}

function backup() {
  const url = databaseUrl();
  const sqlite = url.startsWith("file:");
  if (!sqlite && !/^postgres(ql)?:\/\//.test(url)) throw new Error("Unsupported DATABASE_URL");
  const time = process.argv[2] ?? process.env.BACKUP_TIMESTAMP ?? new Date().toISOString();
  const stamp = time.replace(/\D/g, "").slice(0, 14);
  if (!stamp) throw new Error("Invalid backup timestamp");
  const name = sqlite ? `resumeai-sqlite-${stamp}.db` : `resumeai-postgres-${stamp}.dump`;
  const destination = path.resolve("backups", name);
  mkdirSync("backups", { recursive: true, mode: 0o700 });
  if (existsSync(destination)) throw new Error(`Backup already exists: ${name}`);

  const directory = mkdtempSync(path.resolve("backups", ".backup-"));
  const snapshot = path.join(directory, "snapshot");
  try {
    if (sqlite) {
      const file = decodeURIComponent(url.slice(5).split(/[?#]/, 1)[0]);
      const source = path.resolve("prisma", file);
      if (!file || !existsSync(source)) throw new Error("SQLite database not found");
      run("sqlite3", ["-readonly", source, ".backup snapshot"], directory);
    } else {
      dumpPostgres(url, directory);
    }
    if (!statSync(snapshot).size) throw new Error("Backup is empty");
    chmodSync(snapshot, 0o600);
    // Publish only completed snapshots. A concurrent backup cannot overwrite this one.
    linkSync(snapshot, destination);
    console.log(`Database backup written to ${destination}`);
  } finally {
    rmSync(directory, { recursive: true, force: true });
  }
}

try {
  backup();
} catch (error) {
  console.error(error instanceof Error ? error.message : "Database backup failed");
  process.exitCode = 1;
}
