// Input checks for writes. Only the fields listed here can be set by a client,
// so a request can never change `id`, `userId` or timestamps.
import { ITEM_TYPE_MAP, STATUS_META } from "./constants";

export class InputError extends Error {
  constructor(message: string, public status = 400) {
    super(message);
  }
}

const PROJECT_STATUSES = ["active", "paused", "completed", "archived"];
const REVIEW_TYPES = ["daily", "weekly", "monthly"];
const has = (o: object, k: string) => Object.prototype.hasOwnProperty.call(o, k);

function text(value: unknown, field: string, max: number): string {
  if (typeof value !== "string") throw new InputError(`${field} must be text`);
  if (value.length > max) throw new InputError(`${field} is too long (max ${max} characters)`);
  return value;
}

function optionalText(value: unknown, field: string, max: number) {
  return value == null || value === "" ? null : text(value, field, max);
}

function date(value: unknown, field: string): Date | null {
  if (value == null || value === "") return null;
  const d = new Date(value as string);
  if (isNaN(d.getTime())) throw new InputError(`${field} is not a valid date`);
  return d;
}

function int(value: unknown, field: string, min: number, max: number): number {
  const n = Number(value);
  if (!Number.isInteger(n) || n < min || n > max) throw new InputError(`${field} must be ${min}–${max}`);
  return n;
}

function oneOf(value: unknown, field: string, allowed: string[]): string {
  if (!allowed.includes(value as string)) throw new InputError(`Unknown ${field}`);
  return value as string;
}

const id = (value: unknown, field: string) => (value ? text(value, field, 64) : null);

/** Fields present in `body` only, so it works for both create and patch. */
export function itemFields(body: any) {
  const out: Record<string, any> = {};
  if (has(body, "type")) out.type = oneOf(body.type, "type", Object.keys(ITEM_TYPE_MAP));
  if (has(body, "title")) {
    out.title = text(body.title, "Title", 500).trim();
    if (!out.title) throw new InputError("Title is required");
  }
  if (has(body, "content")) out.content = optionalText(body.content, "Content", 200_000);
  if (has(body, "status")) out.status = oneOf(body.status, "status", Object.keys(STATUS_META));
  if (has(body, "priority")) out.priority = int(body.priority, "Priority", 0, 4);
  if (has(body, "energy")) out.energy = int(body.energy, "Energy", 0, 3);
  if (has(body, "domainId")) out.domainId = id(body.domainId, "Domain");
  if (has(body, "projectId")) out.projectId = id(body.projectId, "Project");
  for (const k of ["startDate", "dueDate", "scheduledAt", "completedAt"]) {
    if (has(body, k)) out[k] = date(body[k], k);
  }
  if (body.metadata != null) {
    if (typeof body.metadata !== "object" || Array.isArray(body.metadata)) throw new InputError("Invalid metadata");
    out.metadata = text(JSON.stringify(body.metadata), "Metadata", 20_000);
  }
  return out;
}

export function projectFields(body: any) {
  const out: Record<string, any> = {};
  if (has(body, "name")) {
    out.name = text(body.name, "Name", 200).trim();
    if (!out.name) throw new InputError("Name is required");
  }
  if (has(body, "description")) out.description = optionalText(body.description, "Description", 5000);
  if (has(body, "color")) {
    if (!/^#[0-9a-f]{6}$/i.test(String(body.color))) throw new InputError("Color must be a hex value");
    out.color = body.color;
  }
  if (has(body, "icon")) out.icon = optionalText(body.icon, "Icon", 60);
  if (has(body, "domainId")) out.domainId = id(body.domainId, "Domain");
  if (has(body, "status")) {
    out.status = oneOf(body.status, "status", PROJECT_STATUSES);
    out.completedAt = out.status === "completed" ? new Date() : null;
  }
  if (has(body, "progress")) out.progress = int(body.progress, "Progress", 0, 100);
  for (const k of ["startDate", "targetDate"]) if (has(body, k)) out[k] = date(body[k], k);
  return out;
}

export function reviewFields(body: any) {
  const out: Record<string, any> = {};
  if (has(body, "type")) out.type = oneOf(body.type, "review type", REVIEW_TYPES);
  if (body.date) out.date = date(body.date, "Date");
  if (has(body, "status")) out.status = oneOf(body.status, "status", ["pending", "in_progress", "completed"]);
  for (const k of ["weekStart", "weekEnd"]) if (has(body, k)) out[k] = date(body[k], k);
  for (const k of ["wins", "challenges", "learnings", "gratitude", "notes"]) {
    if (has(body, k)) out[k] = optionalText(body[k], k, 20_000);
  }
  for (const k of ["mood", "energy"]) if (has(body, k)) out[k] = body[k] == null ? null : int(body[k], k, 1, 5);
  if (has(body, "priorities")) {
    const p = body.priorities;
    out.priorities = p == null ? null : text(typeof p === "string" ? p : JSON.stringify(p), "Priorities", 20_000);
  }
  return out;
}

export function tagNames(value: unknown): string[] {
  if (!Array.isArray(value)) throw new InputError("Tags must be a list");
  const names = value.map((v) => text(v, "Tag", 50).trim().toLowerCase()).filter(Boolean);
  return [...new Set(names)].slice(0, 30);
}
