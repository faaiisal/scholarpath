import fs from "node:fs";
import path from "node:path";

// Thrown when a JSON data file exists but cannot be parsed.
// The file is never modified or replaced automatically.
export class CorruptDataError extends Error {
  readonly file: string;
  readonly parseError: string;

  constructor(file: string, parseError: string) {
    super(
      `Corrupt data file: ${file} (${parseError}). It was NOT changed. ` +
        "Recovery: move the file aside and keep the copy, then POST /api/seed to recreate it. " +
        "Or POST /api/seed/reset with {\"confirm\":\"RESET\"} to back up every data file and start from seed data."
    );
    this.name = "CorruptDataError";
    this.file = file;
    this.parseError = parseError;
  }
}

// SCHOLARPATH_DATA_DIR is an optional override (used by tests). Default is ./data.
export function dataDir(): string {
  return process.env.SCHOLARPATH_DATA_DIR || path.join(/*turbopackIgnore: true*/ process.cwd(), "data");
}

function fileFor(name: string) {
  const dir = dataDir();
  if (!fs.existsSync(dir)) fs.mkdirSync(dir, { recursive: true });
  return path.join(/*turbopackIgnore: true*/ dir, name);
}

export function fileExists(name: string): boolean {
  return fs.existsSync(path.join(/*turbopackIgnore: true*/ dataDir(), name));
}

// Returns fallback only when the file is missing.
// Throws CorruptDataError when the file exists but is not valid JSON.
export function readJson<T>(name: string, fallback: T): T {
  const p = fileFor(name);
  if (!fs.existsSync(p)) return fallback;
  const raw = fs.readFileSync(p, "utf8");
  try {
    return JSON.parse(raw) as T;
  } catch (err) {
    throw new CorruptDataError(p, err instanceof Error ? err.message : String(err));
  }
}

export function writeJson(name: string, value: unknown) {
  const p = fileFor(name);
  const tmp = p + ".tmp";
  fs.writeFileSync(tmp, JSON.stringify(value, null, 2));
  fs.renameSync(tmp, p);
}

export function newId(prefix: string) {
  return `${prefix}_${Date.now()}_${Math.random().toString(36).slice(2, 8)}`;
}
