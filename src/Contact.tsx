import { useEffect, useRef, useState } from "react";
import { Mail } from "lucide-react";

export function Contact() {
  const [open, setOpen] = useState(false);
  const container = useRef<HTMLDivElement>(null);
  const trigger = useRef<HTMLButtonElement>(null);

  useEffect(() => {
    if (!open) return;
    function outside(event: PointerEvent) {
      if (!container.current?.contains(event.target as Node)) setOpen(false);
    }
    function escape(event: KeyboardEvent) {
      if (event.key === "Escape") {
        setOpen(false);
        trigger.current?.focus();
      }
    }
    document.addEventListener("pointerdown", outside);
    document.addEventListener("keydown", escape);
    return () => {
      document.removeEventListener("pointerdown", outside);
      document.removeEventListener("keydown", escape);
    };
  }, [open]);

  return (
    <div className="contact" ref={container}>
      <button
        ref={trigger}
        className="contact-trigger"
        aria-expanded={open}
        aria-controls="contact-panel"
        onClick={() => setOpen(!open)}
      >
        <span className="contact-avatar" aria-hidden="true">
          <img src="/contact-avatar.jpg" alt="" />
          <span className="contact-mail"><Mail size={14} /></span>
        </span>
        联系我
      </button>
      {open && (
        <div className="contact-panel" id="contact-panel" aria-label="联系方式">
          <dl>
            <div><dt>联系电话</dt><dd><a href="tel:19924233077">19924233077</a></dd></div>
            <div><dt>QQ邮箱</dt><dd><a href="mailto:706159487@qq.com">706159487@qq.com</a></dd></div>
            <div><dt>Google邮箱</dt><dd><a href="mailto:zhuiguang18@gmail.com">zhuiguang18@gmail.com</a></dd></div>
            <div><dt>微信</dt><dd>zkx188016</dd></div>
            <div><dt>QQ</dt><dd>706519487</dd></div>
            <div><dt>X</dt><dd><a href="https://x.com/GZhui" target="_blank" rel="noreferrer">GZhui</a></dd></div>
            <div><dt>INS</dt><dd><a href="https://www.instagram.com/FALLIGHT/" target="_blank" rel="noreferrer">FALLIGHT</a></dd></div>
          </dl>
        </div>
      )}
    </div>
  );
}
