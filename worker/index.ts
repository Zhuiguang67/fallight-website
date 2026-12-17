type Sql = { exec(query: string, ...bindings: (string | number | null)[]): { toArray(): Record<string, string | number | null>[] } };
type Storage = { sql: Sql; transactionSync<T>(callback: () => T): T };
type State = { storage: Storage };
type Stub = { fetch(request: Request): Promise<Response> };
type Env = { GUESTBOOK: { idFromName(name: string): unknown; get(id: unknown): Stub } };

const uuid = /^[a-f0-9]{8}-[a-f0-9]{4}-4[a-f0-9]{3}-[89ab][a-f0-9]{3}-[a-f0-9]{12}$/;
const json = (body: unknown, status = 200) => Response.json(body, {
  status, headers: { "Cache-Control": "no-store", "X-Content-Type-Options": "nosniff" },
});

export default {
  async fetch(request: Request, env: Env): Promise<Response> {
    const url = new URL(request.url);
    if (!url.pathname.startsWith("/api/guestbook/")) return json({ error: "Not found" }, 404);
    if (request.method === "POST" && request.headers.get("Origin") !== url.origin)
      return json({ error: "请求来源无效" }, 403);
    const cookie = /(?:^|;\s*)fallight_visitor=([^;]+)(?:;|$)/.exec(request.headers.get("Cookie") || "")?.[1];
    const visitor = cookie && uuid.test(cookie) ? cookie : crypto.randomUUID();
    const headers = new Headers(request.headers);
    headers.set("X-Fallight-Visitor", visitor);
    const stub = env.GUESTBOOK.get(env.GUESTBOOK.idFromName("main"));
    const response = await stub.fetch(new Request(request, { headers }));
    const result = new Response(response.body, response);
    if (visitor !== cookie) result.headers.append("Set-Cookie",
      "fallight_visitor=" + visitor + "; HttpOnly; Secure; SameSite=Strict; Path=/; Max-Age=31536000");
    return result;
  },
};

export class GuestbookStore {
  private storage: Storage;
  constructor(state: State) {
    this.storage = state.storage;
    const sql = this.storage.sql;
    sql.exec("CREATE TABLE IF NOT EXISTS profiles (visitor TEXT PRIMARY KEY, nickname TEXT NOT NULL, avatar INTEGER NOT NULL, last_post INTEGER NOT NULL)");
    sql.exec("CREATE TABLE IF NOT EXISTS entries (id TEXT PRIMARY KEY, nickname TEXT NOT NULL, avatar INTEGER NOT NULL, message TEXT NOT NULL, created INTEGER NOT NULL, likes INTEGER NOT NULL DEFAULT 0)");
    sql.exec("CREATE TABLE IF NOT EXISTS likes (entry_id TEXT NOT NULL, visitor TEXT NOT NULL, PRIMARY KEY (entry_id, visitor))");
    sql.exec("CREATE INDEX IF NOT EXISTS entries_created ON entries(created DESC)");
  }
  async fetch(request: Request): Promise<Response> {
    const visitor = request.headers.get("X-Fallight-Visitor") || "";
    if (!uuid.test(visitor)) return json({ error: "访客信息无效" }, 400);
    const path = new URL(request.url).pathname.slice("/api/guestbook/".length);
    const sql = this.storage.sql;
    const profile = () => sql.exec("SELECT nickname, avatar, last_post FROM profiles WHERE visitor = ?", visitor).toArray()[0];
    const entry = (id: string) => {
      const row = sql.exec("SELECT * FROM entries WHERE id = ?", id).toArray()[0];
      if (!row) return null;
      const liked = sql.exec("SELECT 1 FROM likes WHERE entry_id = ? AND visitor = ?", id, visitor).toArray().length > 0;
      return { ...row, liked };
    };
    if (request.method === "GET" && path === "profile") {
      const p = profile();
      return json({ profile: p ? { nickname: p.nickname, avatar: p.avatar } : null });
    }
    if (request.method === "GET" && path === "") {
      const rows = sql.exec("SELECT e.*, EXISTS(SELECT 1 FROM likes l WHERE l.entry_id = e.id AND l.visitor = ?) AS liked FROM entries e ORDER BY created DESC LIMIT 1000", visitor).toArray();
      return json(rows.map(row => ({ ...row, liked: Boolean(row.liked) })));
    }
    if (request.method !== "POST") return json({ error: "请求方式不支持" }, 405);
    const reader = request.body?.getReader();
    if (!reader) return json({ error: "格式错误" }, 400);
    let size = 0;
    const chunks: Uint8Array[] = [];
    for (;;) {
      const { done, value } = await reader.read();
      if (done) break;
      size += value.byteLength;
      if (size > 8192) { await reader.cancel(); return json({ error: "内容过长" }, 413); }
      chunks.push(value);
    }
    let data: Record<string, unknown>;
    try {
      const bytes = new Uint8Array(size);
      let offset = 0;
      for (const chunk of chunks) { bytes.set(chunk, offset); offset += chunk.length; }
      data = JSON.parse(new TextDecoder().decode(bytes));
      if (!data || typeof data !== "object") throw new Error();
    } catch { return json({ error: "格式错误" }, 400); }
    if (path === "") {
      return this.storage.transactionSync(() => {
        const p = profile();
        const supplied = typeof data.nickname === "string" ? data.nickname.trim() : "";
        if (p && supplied && supplied !== p.nickname) return json({ error: "这个浏览器已绑定昵称" }, 400);
        const nickname = p ? String(p.nickname) : supplied;
        const message = typeof data.message === "string" ? data.message.trim() : "";
        if (!nickname || nickname.length > 20 || !message || message.length > 500)
          return json({ error: "昵称需为 1 至 20 字，留言需为 1 至 500 字" }, 400);
        const now = Date.now();
        if (p && now - Number(p.last_post) < 15000) return json({ error: "请稍等 15 秒再留言" }, 429);
        const avatar = p ? Number(p.avatar) : crypto.getRandomValues(new Uint8Array(1))[0] % 8;
        sql.exec("INSERT INTO profiles (visitor, nickname, avatar, last_post) VALUES (?, ?, ?, ?) ON CONFLICT(visitor) DO UPDATE SET last_post = excluded.last_post", visitor, nickname, avatar, now);
        const id = crypto.randomUUID();
        sql.exec("INSERT INTO entries (id, nickname, avatar, message, created) VALUES (?, ?, ?, ?, ?)", id, nickname, avatar, message, now);
        return json(entry(id), 201);
      });
    }
    const match = /^([a-f0-9-]{36})\/like$/.exec(path);
    if (!match) return json({ error: "留言不存在" }, 404);
    return this.storage.transactionSync(() => {
      const id = match[1];
      const current = entry(id);
      if (!current) return json({ error: "留言不存在" }, 404);
      if (current.liked) {
        sql.exec("DELETE FROM likes WHERE entry_id = ? AND visitor = ?", id, visitor);
        sql.exec("UPDATE entries SET likes = likes - 1 WHERE id = ?", id);
      } else {
        sql.exec("INSERT INTO likes (entry_id, visitor) VALUES (?, ?)", id, visitor);
        sql.exec("UPDATE entries SET likes = likes + 1 WHERE id = ?", id);
      }
      return json(entry(id));
    });
  }
}
