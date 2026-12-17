import type { Plugin } from "vite";
import { randomUUID, randomInt } from "node:crypto";
import { mkdir, readFile, writeFile, rename } from "node:fs/promises";
import path from "node:path";

type Profile = { nickname: string; avatar: number };
type Entry = { id: string; nickname: string; avatar?: number; message: string; created: number; likes: string[]; hidden: boolean };
export function guestbookPreview(): Plugin {
  const dir = path.resolve(process.env.FALLIGHT_GUESTBOOK_DIR || ".local");
  const file = path.join(dir, "guestbook.json");
  let entries: Entry[] = [];
  let profiles: Record<string, Profile> = {};
  let ready: Promise<void>;
  let queue = Promise.resolve();
  const recent = new Map<string, number>();
  const save = async () => {
    await writeFile(file + ".tmp", JSON.stringify({ entries, profiles }), "utf8");
    await rename(file + ".tmp", file);
  };
  const publicEntry = (e: Entry, visitor: string) => ({
    id: e.id, nickname: e.nickname, avatar: e.avatar ?? Array.from(e.nickname).reduce((n, c) => n + c.codePointAt(0)!, 0) % 8, message: e.message, created: e.created,
    likes: e.likes.length, liked: e.likes.includes(visitor),
  });
  return {
    name: "guestbook-local-preview",
    configureServer(server) {
      ready = (async () => {
        await mkdir(dir, { recursive: true });
        try {
          const stored = JSON.parse(await readFile(file, "utf8"));
          if (Array.isArray(stored)) entries = stored;
          else { entries = stored.entries; profiles = stored.profiles; }
        }
        catch (e) { if ((e as NodeJS.ErrnoException).code !== "ENOENT") throw e; }
      })();
      server.middlewares.use("/api/guestbook", (req, res) => {
        const reply = (status: number, body: unknown) => {
          res.writeHead(status, { "Content-Type": "application/json; charset=utf-8", "Cache-Control": "no-store" });
          res.end(JSON.stringify(body));
        };
        const cookie = /(?:^|;\s*)fallight_visitor=([a-f0-9-]{36})(?:;|$)/.exec(req.headers.cookie || "");
        const visitor = cookie?.[1] || randomUUID();
        if (!cookie) res.setHeader("Set-Cookie", "fallight_visitor=" + visitor + "; HttpOnly; SameSite=Strict; Path=/; Max-Age=31536000");
        if (req.method === "GET" && req.url === "/profile") {
          void ready.then(() => reply(200, { profile: profiles[visitor] || null })).catch(() => reply(500, { error: "读取失败" }));
          return;
        }
        if (req.method === "GET" && req.url === "/") {
          void ready.then(() => reply(200, entries.filter(e => !e.hidden).map(e => publicEntry(e, visitor)))).catch(() => reply(500, { error: "读取失败" }));
          return;
        }
        if (req.method !== "POST") { reply(405, { error: "请求方式不支持" }); return; }
        if (req.headers.origin && new URL(req.headers.origin).host !== req.headers.host) {
          reply(403, { error: "请求来源无效" }); return;
        }
        let body = "";
        req.on("data", chunk => { body += chunk; if (body.length > 8192) req.destroy(); });
        req.on("end", () => {
          const operation = queue.then(async () => {
            await ready;
            let data: Record<string, unknown>;
            try { data = JSON.parse(body); } catch { reply(400, { error: "格式错误" }); return; }
            if (!data || typeof data !== "object") { reply(400, { error: "格式错误" }); return; }
            if (req.url === "/") {
              const suppliedName = typeof data.nickname === "string" ? data.nickname.trim() : "";
              const profile = profiles[visitor];
              if (profile && suppliedName && suppliedName !== profile.nickname) {
                reply(400, { error: "这个浏览器已绑定昵称，无法更换" }); return;
              }
              const nickname = profile?.nickname || suppliedName;
              const message = typeof data.message === "string" ? data.message.trim() : "";
              if (!nickname || nickname.length > 20 || !message || message.length > 500) {
                reply(400, { error: "昵称需为 1 至 20 字，留言需为 1 至 500 字" }); return;
              }
              if (Date.now() - (recent.get(visitor) || 0) < 15000) { reply(429, { error: "请稍等 15 秒再留言" }); return; }
              const identity = profile || { nickname, avatar: randomInt(8) };
              profiles[visitor] = identity;
              const e: Entry = { id: randomUUID(), nickname, avatar: identity.avatar, message, created: Date.now(), likes: [], hidden: false };
              entries.push(e); await save(); recent.set(visitor, Date.now());
              reply(201, publicEntry(e, visitor)); return;
            }
            const match = /^\/([a-f0-9-]{36})\/like$/.exec(req.url || "");
            const e = entries.find(e => e.id === match?.[1] && !e.hidden);
            if (!e) { reply(404, { error: "留言不存在" }); return; }
            if (e.likes.includes(visitor)) e.likes = e.likes.filter(v => v !== visitor);
            else e.likes.push(visitor);
            await save(); reply(200, publicEntry(e, visitor));
          });
          queue = operation.catch(() => { if (!res.headersSent) reply(500, { error: "保存失败" }); });
        });
      });
    },
  };
}
