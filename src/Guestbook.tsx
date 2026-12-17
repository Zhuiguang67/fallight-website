import { useEffect, useRef, useState, type FormEvent, type KeyboardEvent } from "react";
import { ArrowLeft, Heart, MessageCircle, Send, MessagesSquare, UserRound, ChevronDown, Check } from "lucide-react";
import { touchFeedback } from "./touchFeedback";
import "./guestbook.css";

type Entry = {
  id: string;
  nickname: string;
  avatar: number;
  message: string;
  created: number;
  likes: number;
  liked: boolean;
};
type Profile = { nickname: string; avatar: number };
type Sort = "new" | "popular";
const sortOptions: { value: Sort; label: string }[] = [
  { value: "new", label: "最新" },
  { value: "popular", label: "最多赞" },
];

function SortMenu({ value, onChange }: { value: Sort; onChange: (value: Sort) => void }) {
  const [open, setOpen] = useState(false);
  const root = useRef<HTMLDivElement>(null);
  const trigger = useRef<HTMLButtonElement>(null);
  const options = useRef<(HTMLButtonElement | null)[]>([]);
  useEffect(() => {
    if (!open) return;
    options.current[sortOptions.findIndex(option => option.value === value)]?.focus();
    function outside(event: PointerEvent) {
      if (!root.current?.contains(event.target as Node)) setOpen(false);
    }
    document.addEventListener("pointerdown", outside);
    return () => document.removeEventListener("pointerdown", outside);
  }, [open, value]);
  function close() {
    setOpen(false);
    trigger.current?.focus();
  }
  function navigate(event: KeyboardEvent<HTMLDivElement>) {
    if (event.key === "Escape" && open) { event.preventDefault(); close(); return; }
    if (event.key !== "ArrowDown" && event.key !== "ArrowUp" && event.key !== "Home" && event.key !== "End") return;
    event.preventDefault();
    if (!open) { setOpen(true); return; }
    const current = options.current.findIndex(option => option === document.activeElement);
    const next = event.key === "Home" ? 0 : event.key === "End" ? sortOptions.length - 1
      : (current + (event.key === "ArrowDown" ? 1 : -1) + sortOptions.length) % sortOptions.length;
    options.current[next]?.focus();
  }
  return (
    <div className="guest-sort" ref={root} onKeyDown={navigate}
      onBlur={event => { if (!event.currentTarget.contains(event.relatedTarget as Node | null)) setOpen(false); }}>
      <span id="guest-sort-label">筛选：</span>
      <div className="guest-select">
        <button {...touchFeedback} ref={trigger} type="button" className="guest-sort-trigger"
          aria-labelledby="guest-sort-label guest-sort-value" aria-haspopup="listbox"
          aria-expanded={open} aria-controls={open ? "guest-sort-menu" : undefined}
          onClick={() => setOpen(!open)}>
          <span id="guest-sort-value">{sortOptions.find(option => option.value === value)?.label}</span>
          <ChevronDown size={15} aria-hidden="true" />
        </button>
        {open && <div className="guest-sort-menu" id="guest-sort-menu" role="listbox" aria-labelledby="guest-sort-label">
          {sortOptions.map((option, index) => <button {...touchFeedback} key={option.value} type="button"
            ref={element => { options.current[index] = element; }} role="option" tabIndex={-1}
            aria-selected={value === option.value} className="guest-sort-option"
            onClick={() => { onChange(option.value); close(); }}>
            {option.label}{value === option.value && <Check size={15} aria-hidden="true" />}
          </button>)}
        </div>}
      </div>
    </div>
  );
}

function Avatar({ nickname, avatar }: { nickname: string; avatar?: number }) {
  return <span className="guest-avatar" data-avatar={avatar ?? "new"} aria-hidden="true">
    {avatar === undefined ? <UserRound size={19} /> : Array.from(nickname)[0]?.toLocaleUpperCase()}
  </span>;
}

const dateFormat = new Intl.DateTimeFormat("zh-CN", {
  year: "numeric", month: "2-digit", day: "2-digit", hour: "2-digit", minute: "2-digit", hourCycle: "h23",
});

async function request<T>(path = "", data?: unknown): Promise<T> {
  const response = await fetch("/api/guestbook/" + path, data === undefined
    ? { cache: "no-store" }
    : { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify(data) });
  const result = await response.json().catch(() => null);
  if (!response.ok || result === null) throw new Error(result?.error || "留言服务暂时不可用，请稍后重试。");
  return result as T;
}

export function Guestbook() {
  const [entries, setEntries] = useState<Entry[]>([]);
  const [nickname, setNickname] = useState("");
  const [profile, setProfile] = useState<Profile | null>(null);
  const [message, setMessage] = useState("");
  const [sort, setSort] = useState<Sort>("new");
  const [loading, setLoading] = useState(true);
  const [sending, setSending] = useState(false);
  const [liking, setLiking] = useState<string | null>(null);
  const [notice, setNotice] = useState("");

  async function load() {
    setLoading(true);
    try {
      const identity = await request<{ profile: Profile | null }>("profile");
      setProfile(identity.profile);
      if (identity.profile) setNickname(identity.profile.nickname);
      setEntries(await request<Entry[]>());
    }
    catch (error) { setNotice((error as Error).message); }
    finally { setLoading(false); }
  }
  useEffect(() => { void load(); }, []);
  async function submit(event: FormEvent) {
    event.preventDefault();
    if (!nickname.trim() || !message.trim() || sending) return;
    setSending(true);
    setNotice("");
    try {
      const entry = await request<Entry>("", { nickname, message });
      setProfile({ nickname: entry.nickname, avatar: entry.avatar });
      setEntries(previous => [entry, ...previous]);
      setMessage("");
      setSort("new");
      setNotice("留言已发布。");
    } catch (error) { setNotice((error as Error).message); }
    finally { setSending(false); }
  }
  async function like(id: string) {
    if (liking) return;
    setLiking(id);
    setNotice("");
    try {
      const updated = await request<Entry>(id + "/like", {});
      setEntries(previous => previous.map(entry => entry.id === id ? updated : entry));
    } catch (error) { setNotice((error as Error).message); }
    finally { setLiking(null); }
  }
  const ordered = [...entries].sort((a, b) =>
    (sort === "popular" ? b.likes - a.likes : 0) || b.created - a.created);
  return (
    <section className="guestbook">
      <a className="guest-back" href="#"><ArrowLeft size={16} /> 返回首页</a>
      <div className="guest-heading">
        <span className="guest-heading-icon"><MessagesSquare size={27} /></span>
        <div><span className="guest-eyebrow">FALLIGHT · 留言板</span><h1>访客留言板</h1></div>
      </div>
      <p className="guest-intro">留下你的想法，也可以为喜欢的留言点赞。</p>
      <form className="guest-form" onSubmit={submit}>
        <div className="guest-form-title"><MessageCircle size={19} /><h2>写下留言</h2></div>
        {profile ? (
          <div className="guest-identity guest-identity-set">
            <Avatar nickname={profile.nickname} avatar={profile.avatar} />
            <span>{profile.nickname}</span>
          </div>
        ) : (
          <>
            <div className="guest-identity">
              <Avatar nickname={nickname} />
              <div className="guest-name-field">
                <label htmlFor="guest-name">你的昵称</label>
                <input id="guest-name" value={nickname} onChange={e => setNickname(e.target.value)} maxLength={20} required disabled={loading} placeholder="给自己起个名字" />
              </div>
            </div>
            <small className="guest-hint">首次发表后，昵称与随机头像将固定在当前浏览器。</small>
          </>
        )}
        <label htmlFor="guest-message">留言内容</label>
        <textarea id="guest-message" value={message} onChange={e => setMessage(e.target.value)} maxLength={500} required rows={4} placeholder="想说些什么？" />
        <div className="guest-form-bottom"><small>{message.length} / 500</small>
          <button {...touchFeedback} type="submit" disabled={loading || sending || !nickname.trim() || !message.trim()}><Send size={16} /> {sending ? "发送中" : "发表留言"}</button>
        </div>
      </form>
      <p className="guest-notice" role="status">{notice}</p>
      <div className="guest-list-head"><h2>全部留言 <small>{entries.length}</small></h2>
        <SortMenu value={sort} onChange={setSort} />
      </div>
      {loading ? <p>正在加载留言…</p> : ordered.length === 0 ? <div className="guest-empty">
        <MessageCircle size={24} /><p>还没有留言，来留下第一条吧。</p>
        {notice && <button {...touchFeedback} onClick={() => { setNotice(""); void load(); }}>重新加载</button>}
      </div> : <div className="guest-list">
        {ordered.map(entry => <article key={entry.id} className="guest-card">
          <div className="guest-author"><Avatar nickname={entry.nickname} avatar={entry.avatar} />
            <div><b>{entry.nickname}</b><time dateTime={new Date(entry.created).toISOString()}>{dateFormat.format(entry.created)}</time></div>
          </div>
          <p>{entry.message}</p>
          <button {...touchFeedback} className="guest-like" aria-label={entry.liked ? "取消点赞" : "点赞"} aria-pressed={entry.liked} disabled={liking !== null} onClick={() => void like(entry.id)}>
            <Heart size={16} fill={entry.liked ? "currentColor" : "none"} /> {entry.likes}
          </button>
        </article>)}
      </div>}
    </section>
  );
}
