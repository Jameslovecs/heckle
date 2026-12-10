import { useEffect, useRef, type ReactNode } from "react";
import { createPortal } from "react-dom";
import {
  X,
  Smile,
  Users,
  PartyPopper,
  Briefcase,
  CalendarDays,
  Coffee,
  Wallet,
  Monitor,
  House,
} from "lucide-react";
import { companyById } from "./catalog";
export const channelIcons = {
  boss: Briefcase,
  meetings: CalendarDays,
  culture: Coffee,
  money: Wallet,
  tech: Monitor,
  remote: House,
  wins: PartyPopper,
};
export const reactionIcons = { laugh: Smile, same: Users, cheer: PartyPopper };
export function CompanyMark({
  id,
  small = false,
}: {
  id: string;
  small?: boolean;
}) {
  const c = companyById(id);
  return (
    <span
      className={"company-mark" + (small ? " small" : "")}
      style={{ color: c.color, background: c.color + "12" }}
      aria-hidden="true"
    >
      {c.initials}
    </span>
  );
}
export function Dialog({
  title,
  children,
  onClose,
  wide = false,
}: {
  title: string;
  children: ReactNode;
  onClose: () => void;
  wide?: boolean;
}) {
  const ref = useRef<HTMLDialogElement>(null);
  const close = useRef(onClose);
  close.current = onClose;
  useEffect(() => {
    const el = ref.current!;
    el.showModal();
    const before = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    const cancel = (e: Event) => {
      e.preventDefault();
      close.current();
    };
    el.addEventListener("cancel", cancel);
    return () => {
      el.removeEventListener("cancel", cancel);
      el.close();
      document.body.style.overflow = before;
    };
  }, []);
  return createPortal(
    <dialog
      aria-label={title}
      className={"dialog" + (wide ? " wide" : "")}
      ref={ref}
      onClick={(e) => {
        if (e.target === e.currentTarget) {
          const r = e.currentTarget.getBoundingClientRect();
          if (
            e.clientX < r.left ||
            e.clientX > r.right ||
            e.clientY < r.top ||
            e.clientY > r.bottom
          )
            onClose();
        }
      }}
    >
      <div className="dialog-head">
        <h2>{title}</h2>
        <button
          className="icon-button"
          aria-label="Close dialog"
          onClick={onClose}
        >
          <X size={21} />
        </button>
      </div>
      {children}
    </dialog>,
    document.body,
  );
}
export function Toast({ text }: { text: string }) {
  const dialogs = document.querySelectorAll("dialog[open]");
  return createPortal(
    <div className="toast" role="status">
      {text}
    </div>,
    dialogs[dialogs.length - 1] ?? document.body,
  );
}
export function Empty({
  title,
  body,
  children,
}: {
  title: string;
  body: string;
  children?: ReactNode;
}) {
  return (
    <div className="empty">
      <Coffee size={32} />
      <h2>{title}</h2>
      <p>{body}</p>
      {children}
    </div>
  );
}
export function Loading() {
  return (
    <div className="loading" role="status">
      <span className="spinner" /> Getting the room ready…
    </div>
  );
}
