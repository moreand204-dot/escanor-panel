import "server-only";

import { PanelError } from "./errors";
import * as demo from "./demo";
export { PanelError };

// DEMO_MODE=true => بيانات وهمية بدون لوحة حقيقية
const DEMO = process.env.DEMO_MODE === "true";

export type PowerSignal = "start" | "stop" | "restart" | "kill";
export type ServerState = "running" | "starting" | "stopping" | "offline";

export interface ServerInfo {
  id: string; uuid: string; name: string; description: string; node: string;
  isSuspended: boolean;
  limits: { memory: number; disk: number; cpu: number }; // MB, MB, % (0 = unlimited)
}
export interface Resources {
  state: ServerState; memoryBytes: number; cpuAbsolute: number; diskBytes: number;
  networkRx: number; networkTx: number; uptimeMs: number;
}
export interface FileItem { name: string; isFile: boolean; size: number; modifiedAt: string; mime: string }
export interface Backup {
  uuid: string; name: string; bytes: number; isSuccessful: boolean; isLocked: boolean;
  createdAt: string; completedAt: string | null;
}
export interface Schedule {
  id: number; name: string; isActive: boolean; cron: string;
  lastRunAt: string | null; nextRunAt: string | null;
}

async function request(
  path: string,
  init: { method?: string; json?: unknown; text?: string } = {},
): Promise<Response> {
  const base = process.env.PANEL_URL;
  const key = process.env.PANEL_API_KEY;
  if (!base || !key) throw new PanelError(500, "Panel is not configured");

  const headers: Record<string, string> = { Authorization: `Bearer ${key}`, Accept: "application/json" };
  let body: string | undefined;
  if (init.json !== undefined) { headers["Content-Type"] = "application/json"; body = JSON.stringify(init.json); }
  else if (init.text !== undefined) { headers["Content-Type"] = "text/plain"; body = init.text; }

  let res: Response;
  try {
    res = await fetch(`${base.replace(/\/$/, "")}/api/client${path}`, {
      method: init.method ?? "GET", headers, body, cache: "no-store",
      signal: AbortSignal.timeout(15000),
    });
  } catch {
    throw new PanelError(502, "Cannot reach the panel");
  }
  if (!res.ok) {
    let msg = `Panel error ${res.status}`;
    try { const j = await res.json(); msg = j?.errors?.[0]?.detail ?? msg; } catch {}
    throw new PanelError(res.status, msg);
  }
  return res;
}
const getJson = async (path: string) => (await request(path)).json();
const s = (id: string) => `/servers/${id}`;

// ---------- servers ----------
export async function listServers(): Promise<ServerInfo[]> {
  if (DEMO) return demo.listServers();
  const j = await getJson("?per_page=100");
  return (j.data as any[]).map((d) => mapServer(d.attributes));
}
export async function getServer(id: string): Promise<ServerInfo> {
  if (DEMO) return demo.getServer(id);
  const j = await getJson(s(id));
  return mapServer(j.attributes);
}
function mapServer(a: any): ServerInfo {
  return {
    id: a.identifier, uuid: a.uuid, name: a.name, description: a.description ?? "",
    node: a.node ?? "", isSuspended: !!a.is_suspended,
    limits: { memory: a.limits?.memory ?? 0, disk: a.limits?.disk ?? 0, cpu: a.limits?.cpu ?? 0 },
  };
}
export async function getResources(id: string): Promise<Resources> {
  if (DEMO) return demo.getResources(id);
  const a = (await getJson(`${s(id)}/resources`)).attributes;
  return {
    state: a.current_state, memoryBytes: a.resources.memory_bytes, cpuAbsolute: a.resources.cpu_absolute,
    diskBytes: a.resources.disk_bytes, networkRx: a.resources.network_rx_bytes,
    networkTx: a.resources.network_tx_bytes, uptimeMs: a.resources.uptime,
  };
}

// ---------- power / console ----------
export async function sendPower(id: string, signal: PowerSignal) {
  if (DEMO) return demo.sendPower(id, signal);
  await request(`${s(id)}/power`, { method: "POST", json: { signal } });
}
export async function sendCommand(id: string, command: string) {
  if (DEMO) return demo.sendCommand(id, command);
  await request(`${s(id)}/command`, { method: "POST", json: { command } });
}
/** التوكن ده JWT قصير العمر خاص بالكونسول (مش مفتاح الـ API) وآمن يتبعت للمتصفح. */
export async function getWebsocket(id: string): Promise<{ token: string; socket: string }> {
  if (DEMO) return demo.getWebsocket(id);
  const j = await getJson(`${s(id)}/websocket`);
  return { token: j.data.token, socket: j.data.socket };
}

// ---------- files ----------
export async function listFiles(id: string, directory: string): Promise<FileItem[]> {
  if (DEMO) return demo.listFiles(id, directory);
  const j = await getJson(`${s(id)}/files/list?directory=${encodeURIComponent(directory)}`);
  return (j.data as any[]).map(({ attributes: a }) => ({
    name: a.name, isFile: !!a.is_file, size: a.size, modifiedAt: a.modified_at, mime: a.mimetype,
  }));
}
export async function readFile(id: string, file: string): Promise<string> {
  if (DEMO) return demo.readFile(id, file);
  return (await request(`${s(id)}/files/contents?file=${encodeURIComponent(file)}`)).text();
}
export async function writeFile(id: string, file: string, content: string) {
  if (DEMO) return demo.writeFile(id, file, content);
  await request(`${s(id)}/files/write?file=${encodeURIComponent(file)}`, { method: "POST", text: content });
}
export async function renameFile(id: string, root: string, from: string, to: string) {
  if (DEMO) return demo.renameFile(id, root, from, to);
  // Pterodactyl بيستخدم PUT للـ rename
  await request(`${s(id)}/files/rename`, { method: "PUT", json: { root, files: [{ from, to }] } });
}
export async function deleteFiles(id: string, root: string, files: string[]) {
  if (DEMO) return demo.deleteFiles(id, root, files);
  await request(`${s(id)}/files/delete`, { method: "POST", json: { root, files } });
}
export async function createFolder(id: string, root: string, name: string) {
  if (DEMO) return demo.createFolder(id, root, name);
  await request(`${s(id)}/files/create-folder`, { method: "POST", json: { root, name } });
}

// ---------- backups / schedules ----------
export async function listBackups(id: string): Promise<Backup[]> {
  if (DEMO) return demo.listBackups(id);
  const j = await getJson(`${s(id)}/backups`);
  return (j.data as any[]).map(({ attributes: a }) => ({
    uuid: a.uuid, name: a.name, bytes: a.bytes, isSuccessful: !!a.is_successful, isLocked: !!a.is_locked,
    createdAt: a.created_at, completedAt: a.completed_at ?? null,
  }));
}
export async function createBackup(id: string, name?: string) {
  if (DEMO) return demo.createBackup(id, name);
  await request(`${s(id)}/backups`, { method: "POST", json: name ? { name } : {} });
}
export async function listSchedules(id: string): Promise<Schedule[]> {
  if (DEMO) return demo.listSchedules(id);
  const j = await getJson(`${s(id)}/schedules`);
  return (j.data as any[]).map(({ attributes: a }) => ({
    id: a.id, name: a.name, isActive: !!a.is_active,
    cron: `${a.cron.minute} ${a.cron.hour} ${a.cron.day_of_month} ${a.cron.month} ${a.cron.day_of_week}`,
    lastRunAt: a.last_run_at ?? null, nextRunAt: a.next_run_at ?? null,
  }));
}
