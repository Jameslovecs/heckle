import { useState } from "react";
import { Link, Copy, Download, Flag } from "lucide-react";
import { api, messageOf, postUrl } from "./client";
import { companyById } from "./catalog";
import { Dialog } from "./ui";
import type { Post } from "./types";
export async function copyText(text: string) {
  if (!navigator.clipboard)
    throw new Error(
      "Copy is unavailable in this browser. Select and copy the text below.",
    );
  await navigator.clipboard.writeText(text);
}
function lines(ctx: CanvasRenderingContext2D, text: string, maxWidth: number) {
  const result: string[] = [];
  for (const p of text.split("\n")) {
    let line = "";
    for (const word of p.split(" ")) {
      if (line && ctx.measureText(line + " " + word).width > maxWidth) {
        result.push(line);
        line = "";
      }
      if (ctx.measureText(word).width > maxWidth) {
        for (const char of word) {
          if (line && ctx.measureText(line + char).width > maxWidth) {
            result.push(line);
            line = "";
          }
          line += char;
        }
      } else line += (line ? " " : "") + word;
    }
    result.push(line);
  }
  return result;
}
export async function downloadCard(post: Post) {
  const canvas = document.createElement("canvas");
  canvas.width = 1200;
  const ctx = canvas.getContext("2d");
  if (!ctx) throw new Error("Your browser cannot export this image.");
  ctx.font = "bold 48px Arial";
  const title = lines(ctx, post.title, 1020);
  ctx.font = "30px Arial";
  const allBody = lines(ctx, post.body, 1020);
  const body = allBody.slice(0, 12);
  if (allBody.length > 12) body[11] = body[11].slice(0, -2) + "…";
  canvas.height = Math.max(700, 420 + title.length * 60 + body.length * 43);
  ctx.fillStyle = "#f4f5f7";
  ctx.fillRect(0, 0, 1200, canvas.height);
  ctx.fillStyle = "#fff";
  ctx.beginPath();
  ctx.roundRect(36, 36, 1128, canvas.height - 72, 22);
  ctx.fill();
  ctx.fillStyle = "#e34f38";
  ctx.font = "bold 39px Arial";
  ctx.fillText("heckle", 90, 112);
  ctx.fillStyle = "#626975";
  ctx.font = "23px Arial";
  ctx.fillText(
    companyById(post.company).name +
      " · " +
      (post.source === "editorial"
        ? "Fictional icebreaker"
        : "Anonymous workplace story"),
    90,
    158,
  );
  ctx.fillStyle = "#202328";
  ctx.font = "bold 48px Arial";
  let y = 232;
  for (const line of title) {
    ctx.fillText(line, 90, y);
    y += 60;
  }
  y += 20;
  ctx.font = "30px Arial";
  ctx.fillStyle = "#474c55";
  for (const line of body) {
    ctx.fillText(line, 90, y);
    y += 43;
  }
  ctx.fillStyle = "#737985";
  ctx.font = "22px Arial";
  ctx.fillText(
    "Work is ridiculous. You’re in good company.",
    90,
    canvas.height - 93,
  );
  ctx.fillStyle = "#e34f38";
  ctx.font = "19px Arial";
  ctx.fillText(
    "heckle-social.jamesbonds520.chatgpt.site",
    90,
    canvas.height - 62,
  );
  const blob = await new Promise<Blob>((resolve, reject) =>
    canvas.toBlob(
      (b) => (b ? resolve(b) : reject(new Error("Image export failed."))),
      "image/png",
    ),
  );
  const url = URL.createObjectURL(blob);
  const a = document.createElement("a");
  a.href = url;
  a.download = "heckle-" + post.id + ".png";
  a.click();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}
export function Share({
  post,
  onClose,
  toast,
}: {
  post: Post;
  onClose: () => void;
  toast: (s: string) => void;
}) {
  const [busy, setBusy] = useState(false);
  async function copy(value: string) {
    try {
      await copyText(value);
      toast("Copied. Your group chat deserves this.");
    } catch (e) {
      toast(messageOf(e));
    }
  }
  return (
    <Dialog title="Send it to your work bestie" onClose={onClose}>
      <div className="share-content">
        <div className="share-preview">
          <span>heckle · {companyById(post.company).name}</span>
          <h3>{post.title}</h3>
          <p>{post.body}</p>
          {post.source === "editorial" && (
            <small>Fictional icebreaker by Heckle desk</small>
          )}
        </div>
        <label>
          Public link
          <input
            value={postUrl(post.id)}
            readOnly
            onFocus={(e) => e.target.select()}
          />
        </label>
        <div className="share-actions">
          <button className="primary" onClick={() => copy(postUrl(post.id))}>
            <Link size={17} /> Copy link
          </button>
          <button
            className="secondary"
            onClick={() =>
              copy(
                `${post.title}\n\n${post.body}\n\n${post.source === "editorial" ? "Fictional icebreaker · " : ""}Heckle\n${postUrl(post.id)}`,
              )
            }
          >
            <Copy size={17} /> Copy story
          </button>
          <button
            className="secondary"
            disabled={busy}
            onClick={async () => {
              setBusy(true);
              try {
                await downloadCard(post);
                toast("Image downloaded.");
              } catch (e) {
                toast(messageOf(e));
              } finally {
                setBusy(false);
              }
            }}
          >
            <Download size={17} /> Save image
          </button>
        </div>
        <small>
          Anyone with this link can read the post. Your editing access is never
          included.
        </small>
      </div>
    </Dialog>
  );
}
export function Report({
  target,
  onClose,
  toast,
  onReported,
}: {
  target: { id: string; kind: "post" | "comment" };
  onClose: () => void;
  toast: (s: string) => void;
  onReported: () => void;
}) {
  const [reason, setReason] = useState("Personal information or real names"),
    [busy, setBusy] = useState(false),
    [error, setError] = useState("");
  async function submit(e: React.FormEvent) {
    e.preventDefault();
    setBusy(true);
    try {
      await api.report(target.id, target.kind, reason);
      toast("Report received. Thanks for looking out for the room.");
      onReported();
      onClose();
    } catch (e) {
      setError(messageOf(e));
      setBusy(false);
    }
  }
  return (
    <Dialog
      title="Help keep the room decent"
      onClose={() => {
        if (!busy) onClose();
      }}
    >
      <form className="report-form" onSubmit={submit}>
        <p>
          Bad management is fair game. Exposing or threatening a person isn’t.
        </p>
        <label>
          What’s the issue?
          <select value={reason} onChange={(e) => setReason(e.target.value)}>
            {[
              "Personal information or real names",
              "Threats or targeted harassment",
              "Hate speech or slurs",
              "Confidential information",
              "Spam or misleading content",
            ].map((r) => (
              <option key={r}>{r}</option>
            ))}
          </select>
        </label>
        {error && (
          <p className="error" role="alert">
            {error}
          </p>
        )}
        <button className="primary" disabled={busy}>
          <Flag size={16} />
          {busy ? "Sending…" : "Send report"}
        </button>
      </form>
    </Dialog>
  );
}
