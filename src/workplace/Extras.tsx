import { useState } from "react";
import {
  ArrowRight,
  Copy,
  Shuffle,
  MessageSquareText,
  Search,
  Check,
  Plus,
  Coffee,
} from "lucide-react";
import { COMPANIES, TRANSLATIONS, translateCorporate } from "./catalog";
import { api, messageOf, type ReportItem } from "./client";
import { copyText } from "./Share";
import { CompanyMark, Dialog, Empty } from "./ui";
import type { Starter } from "./Composer";
export function Companies({
  followed,
  toggle,
  open,
}: {
  followed: string[];
  toggle: (id: string) => void;
  open: (id: string) => void;
}) {
  const [query, setQuery] = useState("");
  const companies = COMPANIES.filter((c) =>
    c.name.toLowerCase().includes(query.toLowerCase()),
  );
  return (
    <>
      <div className="page-intro">
        <span className="eyebrow">THE COMPANY DIRECTORY</span>
        <h1>Different logos. Same group chat.</h1>
        <p>
          Find your company’s corner of the internet. No work email, no badge,
          no pretending HR approved this.
        </p>
      </div>
      <label className="directory-search">
        <Search size={19} />
        <input
          aria-label="Find a company"
          value={query}
          onChange={(e) => setQuery(e.target.value)}
          placeholder="Find a company topic"
        />
      </label>
      <div className="company-grid">
        {companies.map((c) => (
          <article className="company-card" key={c.id}>
            <CompanyMark id={c.id} />
            <button className="company-name" onClick={() => open(c.id)}>
              {c.name}
            </button>
            <p>{c.description}</p>
            <div>
              <button className="text-button" onClick={() => open(c.id)}>
                Open board <ArrowRight size={15} />
              </button>
              <button
                className={
                  "follow-button" +
                  (followed.includes(c.id) ? " following" : "")
                }
                aria-label={
                  (followed.includes(c.id) ? "Unfollow " : "Follow ") + c.name
                }
                aria-pressed={followed.includes(c.id)}
                onClick={() => toggle(c.id)}
              >
                {followed.includes(c.id) ? (
                  <Check size={16} />
                ) : (
                  <Plus size={16} />
                )}{" "}
                {followed.includes(c.id) ? "Following" : "Follow"}
              </button>
            </div>
          </article>
        ))}
      </div>
      {!companies.length && (
        <Empty
          title="Your company is impressively niche."
          body="Try another name, or use the Other companies board."
        >
          <button className="primary" onClick={() => open("other")}>
            Other companies
          </button>
        </Empty>
      )}
      <p className="directory-note">
        Company boards are public discussion topics. Heckle doesn’t verify
        employment or represent these companies.
      </p>
    </>
  );
}
export function BreakRoom({
  compose,
  toast,
}: {
  compose: (starter: Starter) => void;
  toast: (s: string) => void;
}) {
  const [input, setInput] = useState("Let’s circle back"),
    [translation, setTranslation] = useState<
      (typeof TRANSLATIONS)[number] | null
    >(TRANSLATIONS[0]),
    [error, setError] = useState("");
  function translate(e: React.FormEvent) {
    e.preventDefault();
    const found = translateCorporate(input);
    setTranslation(found ?? null);
    setError(
      found
        ? ""
        : "That phrase hasn’t made it into the handbook yet. Try one below, or post your own translation.",
    );
  }
  return (
    <>
      <div className="page-intro">
        <span className="eyebrow">THE BREAK ROOM</span>
        <h1>
          A five-minute break.
          <br />
          No deliverables.
        </h1>
        <p>For when you need to laugh before you reply “sounds good.”</p>
      </div>
      <section className="translator panel">
        <div className="tool-heading">
          <span className="tool-icon">
            <MessageSquareText size={25} />
          </span>
          <div>
            <h2>The boss translator</h2>
            <p>Corporate English → what we all heard.</p>
          </div>
        </div>
        <form onSubmit={translate}>
          <label htmlFor="corporate-input">What did they say?</label>
          <div className="translate-input">
            <input
              id="corporate-input"
              value={input}
              maxLength={240}
              required
              placeholder="Let’s circle back…"
              onChange={(e) => setInput(e.target.value)}
            />
            <button className="primary">
              Translate <ArrowRight size={17} />
            </button>
          </div>
        </form>
        {translation && (
          <div className="translation-result">
            <span className="eyebrow">UNOFFICIAL TRANSLATION</span>
            <blockquote>{translation.meaning}</blockquote>
            <div>
              <button
                className="text-button"
                onClick={async () => {
                  try {
                    await copyText(
                      `“${translation.phrase}”\nTranslation: ${translation.meaning}\n— The boss translator, Heckle`,
                    );
                    toast(
                      "Translation copied. Use responsibly in the group chat.",
                    );
                  } catch (e) {
                    toast(messageOf(e));
                  }
                }}
              >
                <Copy size={15} /> Copy
              </button>
              <button
                className="text-button"
                onClick={() =>
                  compose({
                    title: "Translation: “" + translation.phrase + "”",
                    body: translation.meaning,
                    channel: "culture",
                    mood: "roast",
                  })
                }
              >
                Start a discussion <ArrowRight size={15} />
              </button>
            </div>
          </div>
        )}
        {error && (
          <p className="error" role="status">
            {error}
          </p>
        )}
        <div className="translation-presets">
          {TRANSLATIONS.map((t) => (
            <button
              key={t.phrase}
              className={translation === t ? "selected" : ""}
              onClick={() => {
                setInput(t.phrase);
                setTranslation(t);
                setError("");
              }}
            >
              {t.phrase}
            </button>
          ))}
        </div>
        <button
          className="text-button muted"
          onClick={() => {
            const choices = TRANSLATIONS.filter((t) => t !== translation);
            const t = choices[Math.floor(Math.random() * choices.length)];
            setInput(t.phrase);
            setTranslation(t);
            setError("");
          }}
        >
          <Shuffle size={16} /> Surprise me
        </button>
        <small className="tool-note">
          Original, hand-written satire. Your text stays in this browser until
          you choose to post it.
        </small>
      </section>
      <section className="good-note panel">
        <Coffee size={28} />
        <div>
          <h2>You don’t have to be funny to be here.</h2>
          <p>
            “Today was a lot” is a complete story. So is “I closed my laptop on
            time.”
          </p>
          <button
            className="text-button"
            onClick={() =>
              compose({ channel: "wins", mood: "win", title: "", body: "" })
            }
          >
            Tell us your tiny win <ArrowRight size={15} />
          </button>
        </div>
      </section>
    </>
  );
}
export function About({
  onClose,
  clearHidden,
  toast,
}: {
  onClose: () => void;
  clearHidden: () => void;
  toast: (s: string) => void;
}) {
  function exportOld() {
    try {
      const data = localStorage.getItem("heckle:v1");
      if (!data) {
        toast("No earlier Heckle collection was found on this device.");
        return;
      }
      const url = URL.createObjectURL(
        new Blob([data], { type: "application/json" }),
      );
      const a = document.createElement("a");
      a.href = url;
      a.download = "heckle-legacy-collection.json";
      a.click();
      setTimeout(() => URL.revokeObjectURL(url), 1000);
    } catch (e) {
      toast(messageOf(e));
    }
  }
  return (
    <Dialog title="A little context" onClose={onClose}>
      <div className="about-content">
        <h3>Work is ridiculous. You’re in good company.</h3>
        <p>
          Heckle is a public, anonymous workplace humor community. Vent about a
          situation, find the funny part, and celebrate the tiny wins. It’s
          independently made and isn’t affiliated with Blind or any company
          discussed here.
        </p>
        <h3>Anonymous to other readers</h3>
        <p>
          You get a different nickname in each thread. Browse or post as a
          guest, or create an account with email or Google to manage your posts
          across devices. Your email, Google name and photo never appear
          publicly. Company choice is private and self-reported; we do not
          verify employment. A guest’s editing access lives in a private browser
          key. Clearing browser data loses that access unless you first connect
          those posts to an account.
        </p>
        <p>
          Posts and replies are public. Don’t include names, contact details,
          confidential material or details that identify you or someone else.
          Hosting services may process connection metadata; this is not a
          guarantee of complete anonymity.
        </p>
        <h3>The room rules</h3>
        <p>
          Roast the situation. Skip threats, hate, doxxing and naming private
          individuals. A few basic filters catch common problems; readers can
          report the rest. Repeated reports hold a post for moderator review.
          Review is manual and may take time.
        </p>
        <h3>What’s real here?</h3>
        <p>
          “Fictional icebreaker” posts come from the Heckle desk, not employees.
          Reactions and votes start at zero. Community posts are user
          submissions, not verified claims. Company labels describe the topic,
          not the author’s workplace.
        </p>
        <h3>Your data</h3>
        <p>
          Drafts, saved posts and followed boards stay on this device. Published
          content lives in our shared database. Firebase handles account sign-in
          and stores account email and authentication information. Heckle stores
          a hashed account identifier and your private company preference, never
          passwords. Connecting guest posts transfers ownership without changing
          public nicknames. Remove your posts or replies to hide them publicly;
          removed content remains stored for restoration and moderation.
          Short-lived rate-limit records use daily salted hashes of connection
          addresses.
        </p>
        <div className="inline-actions">
          <button className="secondary" onClick={clearHidden}>
            Show hidden posts again
          </button>
          <button className="secondary" onClick={exportOld}>
            Export my earlier Heckle collection
          </button>
        </div>
        <p className="muted">
          Earlier celebrity-parody collections stay on their original device.
          They are never automatically published to this community.
        </p>
        <a
          href="https://github.com/Jameslovecs/heckle"
          target="_blank"
          rel="noreferrer"
        >
          Source code & setup
        </a>
      </div>
    </Dialog>
  );
}
export function Moderation({ toast }: { toast: (s: string) => void }) {
  const [token, setToken] = useState(""),
    [reports, setReports] = useState<ReportItem[] | null>(null),
    [busy, setBusy] = useState(false),
    [error, setError] = useState("");
  async function load(e?: React.FormEvent) {
    e?.preventDefault();
    setBusy(true);
    setError("");
    try {
      setReports((await api.adminGet(token)).reports);
    } catch (e) {
      setError(messageOf(e));
    } finally {
      setBusy(false);
    }
  }
  async function act(r: ReportItem, action: "hold" | "restore") {
    setBusy(true);
    try {
      await api.adminAct(token, r.target_id, r.target_kind, action);
      setReports((await api.adminGet(token)).reports);
      toast(
        action === "hold"
          ? "Content held and reports resolved."
          : "Content restored and reports resolved.",
      );
    } catch (e) {
      setError(messageOf(e));
    } finally {
      setBusy(false);
    }
  }
  return (
    <>
      <div className="page-intro">
        <h1>Moderator desk</h1>
        <p>
          Review reported content. The access key stays in this tab’s memory.
        </p>
      </div>
      <form className="panel admin-form" onSubmit={load}>
        <label>
          Moderator key
          <input
            type="password"
            autoComplete="off"
            value={token}
            onChange={(e) => setToken(e.target.value)}
            required
          />
        </label>
        <button className="primary" disabled={busy}>
          {busy ? "Loading…" : "Open report queue"}
        </button>
      </form>
      {error && (
        <p className="error" role="alert">
          {error}
        </p>
      )}
      {reports?.length === 0 && (
        <Empty
          title="The queue is clear."
          body="No open reports or held content right now."
        />
      )}
      {reports?.map((r) => (
        <article
          className="panel report-item"
          key={r.target_kind + r.target_id}
        >
          <span className="eyebrow">
            {r.count} reports · {r.status} · {r.target_kind}
          </span>
          <h2>{r.title ?? "Reported reply"}</h2>
          <p>{r.body}</p>
          <blockquote>{r.reasons}</blockquote>
          <div className="inline-actions">
            <button
              className="secondary"
              disabled={busy}
              onClick={() => act(r, "hold")}
            >
              Hold from public view
            </button>
            <button
              className="primary"
              disabled={busy}
              onClick={() => act(r, "restore")}
            >
              Restore & resolve
            </button>
          </div>
        </article>
      ))}
    </>
  );
}
