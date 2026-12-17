import "server-only";
import { PanelError } from "./errors";
import type { Backup, FileItem, PowerSignal, Resources, Schedule, ServerInfo, ServerState } from "./pterodactyl";

// وضع تجريبي: بيانات وهمية محفوظة في الذاكرة (بتتصفّر لو Vercel عمل instance جديد)
interface Step { state: ServerState; at: number }
interface DemoServer {
  info: ServerInfo; seed: number; state: ServerState; steps: Step[]; startedAt: number;
  logs: string[]; offset: number; lastAmbient: number;
  files: Map<string, string | null>;
  backups: { uuid: string; name: string; bytes: number; createdAt: number }[];
}
const MB = 1048576;
const ts = () => new Date().toISOString().slice(11, 19);

function put(d: DemoServer, line: string) {
  d.logs.push(line);
  if (d.logs.length > 500) { d.logs.shift(); d.offset++; }
}
const info = (d: DemoServer, m: string) => put(d, `[${ts()} INFO]: ${m}`);
const daemon = (d: DemoServer, m: string) => put(d, `[Pterodactyl Daemon]: ${m}`);

function bootLogs(d: DemoServer) {
  info(d, "Starting minecraft server version 1.21.4");
  info(d, "Loading properties");
  info(d, "Preparing level \"world\"");
  info(d, "Done (3.4s)! For help, type \"help\"");
}

function seedFiles(): Map<string, string | null> {
  return new Map<string, string | null>([
    ["/server.properties", "motd=Welcome to ESCANOR\nmax-players=20\nonline-mode=true\ndifficulty=normal\nserver-port=25565\n"],
    ["/eula.txt", "eula=true\n"],
    ["/ops.json", "[]\n"],
    ["/logs", null], ["/logs/latest.log", "[00:00:01 INFO]: demo log file\n"],
    ["/plugins", null], ["/plugins/config.yml", "prefix: '&b[ESCANOR]'\nwelcome: true\n"],
    ["/world", null], ["/world/level.dat", "(binary)"],
  ]);
}

function make(id: string, name: string, description: string, memory: number, disk: number, cpu: number, seed: number, running: boolean): DemoServer {
  const d: DemoServer = {
    info: { id, uuid: `${id}-0000-4000-8000-000000000000`, name, description, node: "demo-node-1", isSuspended: false, limits: { memory, disk, cpu } },
    seed, state: running ? "running" : "offline", steps: [], startedAt: Date.now() - seed * 5 * 3600_000,
    logs: [], offset: 0, lastAmbient: Date.now(), files: seedFiles(),
    backups: [
      { uuid: `${id}-bk-1`, name: "Daily backup", bytes: 48 * MB, createdAt: Date.now() - 86400_000 },
      { uuid: `${id}-bk-2`, name: "Before update", bytes: 45 * MB, createdAt: Date.now() - 3 * 86400_000 },
    ],
  };
  if (running) bootLogs(d);
  return d;
}

const g = globalThis as unknown as { __demo?: Map<string, DemoServer> };
function store(): Map<string, DemoServer> {
  if (!g.__demo) {
    g.__demo = new Map([
      make("demo0001", "Survival SMP", "Minecraft Paper 1.21", 4096, 10240, 200, 1, true),
      make("demo0002", "Lobby", "Minecraft lobby server", 2048, 5120, 100, 2, true),
      make("demo0003", "Discord Bot", "Node.js bot", 512, 1024, 50, 3, false),
    ].map((d) => [d.info.id, d]));
  }
  return g.__demo;
}

function tick(d: DemoServer) {
  const now = Date.now();
  while (d.steps.length && d.steps[0].at <= now) {
    const s = d.steps.shift()!;
    d.state = s.state;
    if (s.state === "starting") { daemon(d, "Starting server..."); info(d, "Loading properties"); }
    if (s.state === "running") { d.startedAt = s.at; info(d, "Done (3.1s)! For help, type \"help\""); }
    if (s.state === "stopping") info(d, "Stopping the server");
    if (s.state === "offline") daemon(d, "Server marked as offline");
  }
}
function get(id: string): DemoServer {
  const d = store().get(id);
  if (!d) throw new PanelError(404, "Server not found");
  tick(d);
  return d;
}

// ---------- servers ----------
export const listServers = (): ServerInfo[] => [...store().values()].map((d) => d.info);
export const getServer = (id: string): ServerInfo => get(id).info;
export function getResources(id: string): Resources {
  const d = get(id), l = d.info.limits, now = Date.now(), t = now / 1000;
  const wave = (p: number) => 0.5 + 0.5 * Math.sin(t / p + d.seed);
  const run = d.state === "running";
  const mem = run ? 0.35 + 0.35 * wave(23) : d.state === "offline" ? 0 : 0.2;
  const up = run ? now - d.startedAt : 0;
  return {
    state: d.state,
    memoryBytes: Math.round(l.memory * MB * mem),
    cpuAbsolute: run ? +(l.cpu * (0.08 + 0.4 * wave(9))).toFixed(2) : 0,
    diskBytes: Math.round(l.disk * MB * (0.2 + 0.12 * d.seed)),
    networkRx: Math.round(up / 1000 * 900), networkTx: Math.round(up / 1000 * 2400), uptimeMs: up,
  };
}

// ---------- power / console ----------
export function sendPower(id: string, signal: PowerSignal) {
  const d = get(id), now = Date.now();
  if (signal === "start" && d.state === "offline") d.steps = [{ state: "starting", at: now }, { state: "running", at: now + 3000 }];
  else if (signal === "stop" && d.state !== "offline") d.steps = [{ state: "stopping", at: now }, { state: "offline", at: now + 2000 }];
  else if (signal === "restart" && d.state !== "offline") d.steps = [{ state: "stopping", at: now }, { state: "starting", at: now + 2000 }, { state: "running", at: now + 5000 }];
  else if (signal === "kill") d.steps = [{ state: "offline", at: now }];
  tick(d);
}
export function sendCommand(id: string, command: string) {
  const d = get(id);
  if (d.state !== "running") throw new PanelError(409, "السيرفر مقفول");
  put(d, `> ${command}`);
  const [cmd, ...rest] = command.trim().split(/\s+/);
  switch (cmd.toLowerCase()) {
    case "help": info(d, "Commands: help, list, say, tps, stop, restart"); break;
    case "list": info(d, "There are 2 of a max of 20 players online: Steve, Alex"); break;
    case "tps": info(d, "TPS from last 1m, 5m, 15m: 20.0, 20.0, 19.98"); break;
    case "say": info(d, `[Server] ${rest.join(" ")}`); break;
    case "stop": sendPower(id, "stop"); break;
    case "restart": sendPower(id, "restart"); break;
    default: info(d, "Unknown or incomplete command, see below for error");
  }
}
export const getWebsocket = (id: string) => { get(id); return { token: "demo", socket: "demo" }; };

/** استعلام اللوج في الوضع التجريبي (بدل WebSocket) */
export function pollLogs(id: string, since: number): { lines: string[]; next: number } {
  const d = get(id), now = Date.now();
  if (d.state === "running" && now - d.lastAmbient > 2500) {
    d.lastAmbient = now;
    const pool = [
      "Steve joined the game", "Alex left the game", "Saving the game (this may take a moment!)", "Saved the game",
      "<Steve> hello everyone", "<Alex> anyone up for a raid?",
    ];
    if (Math.random() < 0.7) info(d, pool[Math.floor(Math.random() * pool.length)]);
    else put(d, `[${ts()} WARN]: Can't keep up! Is the server overloaded? Running 2034ms behind`);
  }
  const from = Math.max(0, since - d.offset);
  return { lines: d.logs.slice(from), next: d.offset + d.logs.length };
}

// ---------- files ----------
const parentOf = (p: string) => p.slice(0, p.lastIndexOf("/")) || "/";
const joinPath = (root: string, n: string) => (root === "/" ? `/${n}` : `${root}/${n}`);
export function listFiles(id: string, directory: string): FileItem[] {
  const d = get(id);
  if (directory !== "/" && d.files.get(directory) !== null) throw new PanelError(404, "Directory not found");
  const out: FileItem[] = [];
  for (const [p, v] of d.files) {
    if (parentOf(p) !== directory) continue;
    out.push({ name: p.slice(p.lastIndexOf("/") + 1), isFile: v !== null, size: v?.length ?? 4096, modifiedAt: new Date().toISOString(), mime: v === null ? "inode/directory" : "text/plain" });
  }
  return out;
}
export function readFile(id: string, file: string): string {
  const v = get(id).files.get(file);
  if (v === undefined) throw new PanelError(404, "File not found");
  if (v === null) throw new PanelError(400, "Not a file");
  return v;
}
export function writeFile(id: string, file: string, content: string) {
  const d = get(id), parent = parentOf(file);
  if (parent !== "/" && d.files.get(parent) !== null) throw new PanelError(404, "Parent directory not found");
  if (d.files.get(file) === null) throw new PanelError(400, "Is a directory");
  d.files.set(file, content);
}
export function renameFile(id: string, root: string, from: string, to: string) {
  const d = get(id), src = joinPath(root, from), dst = joinPath(root, to);
  if (!d.files.has(src)) throw new PanelError(404, "File not found");
  if (d.files.has(dst)) throw new PanelError(409, "الاسم موجود بالفعل");
  const next = new Map<string, string | null>();
  for (const [k, v] of d.files) next.set(k === src || k.startsWith(src + "/") ? dst + k.slice(src.length) : k, v);
  d.files = next;
}
export function deleteFiles(id: string, root: string, names: string[]) {
  const d = get(id);
  for (const n of names) {
    const p = joinPath(root, n);
    for (const k of [...d.files.keys()]) if (k === p || k.startsWith(p + "/")) d.files.delete(k);
  }
}
export function createFolder(id: string, root: string, name: string) {
  const d = get(id), p = joinPath(root, name);
  if (d.files.has(p)) throw new PanelError(409, "الاسم موجود بالفعل");
  d.files.set(p, null);
}

// ---------- backups / schedules ----------
export function listBackups(id: string): Backup[] {
  const d = get(id), now = Date.now();
  return d.backups.map((b) => {
    const done = now - b.createdAt > 4000;
    return { uuid: b.uuid, name: b.name, bytes: b.bytes, isSuccessful: done, isLocked: false,
      createdAt: new Date(b.createdAt).toISOString(), completedAt: done ? new Date(b.createdAt + 4000).toISOString() : null };
  }).reverse();
}
export function createBackup(id: string, name?: string) {
  const d = get(id);
  d.backups.push({ uuid: crypto.randomUUID(), name: name ?? `Backup ${new Date().toISOString().slice(0, 16).replace("T", " ")}`,
    bytes: Math.round((20 + Math.random() * 60) * MB), createdAt: Date.now() });
}
export function listSchedules(id: string): Schedule[] {
  get(id);
  const day = 86400_000;
  return [
    { id: 1, name: "Restart nightly", isActive: true, cron: "0 4 * * *", lastRunAt: new Date(Date.now() - day / 2).toISOString(), nextRunAt: new Date(Date.now() + day / 2).toISOString() },
    { id: 2, name: "Backup weekly", isActive: true, cron: "0 3 * * 0", lastRunAt: null, nextRunAt: new Date(Date.now() + 3 * day).toISOString() },
  ];
}
