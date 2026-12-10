import { useCallback, useEffect, useRef, useState } from "react";
import {
  Search,
  PenLine,
  House,
  Building2,
  Coffee,
  Bookmark,
  MessageSquareText,
  ArrowRight,
  Plus,
  ChevronDown,
  PartyPopper,
  Users,
  X,
  Menu,
  Check,
  RefreshCw,
  UserRound,
} from "lucide-react";
import { AccountDialog, AuthDialog } from "./Account";
import { useAccount } from "./auth";
import { api, loadPreferences, savePreferences, messageOf } from "./client";
import {
  COMPANIES,
  CHANNELS,
  PROMPTS,
  companyById,
  channelById,
} from "./catalog";
import type { LocalPreferences, Post } from "./types";
import { CompanyMark, channelIcons, Empty, Loading, Toast } from "./ui";
import { PostCard, type PostActions } from "./PostCard";
import { Composer, type Starter } from "./Composer";
import { Detail } from "./Detail";
import { Report, Share } from "./Share";
import { LegacyPreview } from "./LegacyPreview";
import { About, BreakRoom, Companies, Moderation } from "./Extras";
function route() {
  return location.hash.slice(1) || "home";
}
function postFromUrl() {
  return new URL(location.href).searchParams.get("post");
}
export default function WorkplaceApp() {
  const account = useAccount();
  const [authDialog, setAuthDialog] = useState<"signup" | "login" | null>(null);
  const [accountDialog, setAccountDialog] = useState(false);
  const [page, setPage] = useState(route),
    [postId, setPostId] = useState(postFromUrl),
    [prefs, setPrefs] = useState<LocalPreferences>(loadPreferences),
    [query, setQuery] = useState(""),
    [search, setSearch] = useState(""),
    [sort, setSort] = useState("newest"),
    [feed, setFeed] = useState<Post[]>([]),
    [next, setNext] = useState<number | null>(null),
    [loading, setLoading] = useState(true),
    [moreLoading, setMoreLoading] = useState(false),
    [error, setError] = useState(""),
    [refresh, setRefresh] = useState(0),
    [detailRefresh, setDetailRefresh] = useState(0),
    [composer, setComposer] = useState<{
      post?: Post;
      starter?: Starter;
    } | null>(null),
    [share, setShare] = useState<Post | null>(null),
    [report, setReport] = useState<{
      id: string;
      kind: "post" | "comment";
    } | null>(null),
    [about, setAbout] = useState(false),
    [mobileMenu, setMobileMenu] = useState(false),
    [toast, setToast] = useState(""),
    [wins, setWins] = useState<Post[]>([]);
  const toastTimer = useRef<ReturnType<typeof setTimeout> | null>(null),
    pending = useRef(new Set<string>()),
    feedRequest = useRef(0);
  const notify = useCallback((s: string) => {
    setToast(s);
    if (toastTimer.current) clearTimeout(toastTimer.current);
    toastTimer.current = setTimeout(() => setToast(""), 4200);
  }, []);
  useEffect(
    () => () => {
      if (toastTimer.current) clearTimeout(toastTimer.current);
    },
    [],
  );
  useEffect(() => {
    const update = () => {
      setPage(route());
      setPostId(postFromUrl());
      setMobileMenu(false);
    };
    window.addEventListener("popstate", update);
    window.addEventListener("hashchange", update);
    return () => {
      window.removeEventListener("popstate", update);
      window.removeEventListener("hashchange", update);
    };
  }, []);
  useEffect(() => {
    const timer = setTimeout(() => setSearch(query.trim()), 250);
    return () => clearTimeout(timer);
  }, [query]);
  useEffect(() => {
    api
      .feed(new URLSearchParams({ mood: "win" }))
      .then((d) => setWins(d.posts.slice(0, 3)))
      .catch(() => {});
  }, [refresh]);
  useEffect(() => {
    setRefresh((n) => n + 1);
    setDetailRefresh((n) => n + 1);
    setComposer(null);
    if (!account.user) setAccountDialog(false);
  }, [account.user?.uid]);
  const isFeed = !["companies", "breakroom", "admin"].includes(page);
  const company = page.startsWith("company/") ? page.slice(8) : null,
    channel = page.startsWith("channel/") ? page.slice(8) : null;
  function navigate(to: string) {
    const url = new URL(location.href);
    url.hash = to === "home" ? "" : to;
    url.searchParams.delete("post");
    history.pushState(null, "", url);
    setPage(to);
    setPostId(null);
    setQuery("");
    setSearch("");
    setMobileMenu(false);
    window.scrollTo({ top: 0, behavior: "instant" });
  }
  function open(id: string) {
    const url = new URL(location.href);
    url.searchParams.set("post", id);
    history.pushState(null, "", url);
    setPostId(id);
  }
  function closePost() {
    const url = new URL(location.href);
    url.searchParams.delete("post");
    history.replaceState(null, "", url);
    setPostId(null);
  }
  function preference(change: (p: LocalPreferences) => LocalPreferences) {
    setPrefs((p) => {
      const next = change(p);
      try {
        savePreferences(next);
      } catch {
        notify(
          "Browser storage is unavailable. These preferences will last for this visit.",
        );
      }
      return next;
    });
  }
  function toggleFollow(id: string) {
    preference((p) => ({
      ...p,
      followed: p.followed.includes(id)
        ? p.followed.filter((v) => v !== id)
        : [...p.followed, id],
    }));
  }
  const savedKey = prefs.saved.join(","),
    followedKey = prefs.followed.join(",");
  function feedQuery(offset = 0) {
    const p = new URLSearchParams({ sort, offset: String(offset) });
    if (company) p.set("company", company);
    if (channel) p.set("channel", channel);
    if (page === "wins") p.set("mood", "win");
    if (page === "mine") p.set("mine", "1");
    if (page === "saved") p.set("ids", savedKey || "empty");
    if (page === "boards") p.set("companies", followedKey || "empty");
    if (search) p.set("q", search);
    return p;
  }
  useEffect(() => {
    if (!isFeed) {
      setLoading(false);
      return;
    }
    const request = ++feedRequest.current,
      controller = new AbortController();
    setLoading(true);
    setError("");
    setFeed([]);
    setNext(null);
    api
      .feed(feedQuery(), controller.signal)
      .then((d) => {
        if (request === feedRequest.current) {
          setFeed(d.posts);
          setNext(d.nextOffset);
        }
      })
      .catch((e) => {
        if (!controller.signal.aborted && request === feedRequest.current)
          setError(messageOf(e));
      })
      .finally(() => {
        if (request === feedRequest.current) setLoading(false);
      });
    return () => controller.abort();
  }, [
    page,
    search,
    sort,
    refresh,
    isFeed,
    page === "saved" ? savedKey : "",
    page === "boards" ? followedKey : "",
  ]);
  async function more() {
    if (next === null || moreLoading) return;
    setMoreLoading(true);
    const request = feedRequest.current;
    try {
      const d = await api.feed(feedQuery(next));
      if (request === feedRequest.current) {
        setFeed((old) => [
          ...old,
          ...d.posts.filter((p) => !old.some((x) => x.id === p.id)),
        ]);
        setNext(d.nextOffset);
      }
    } catch (e) {
      notify(messageOf(e));
    } finally {
      setMoreLoading(false);
    }
  }
  function update(post: Post) {
    setFeed((f) =>
      f
        .map((p) => (p.id === post.id ? post : p))
        .filter((p) => page === "mine" || p.status === "published"),
    );
    setWins((w) =>
      w
        .map((p) => (p.id === post.id ? post : p))
        .filter((p) => p.status === "published"),
    );
    setDetailRefresh((n) => n + 1);
  }
  async function action(key: string, fn: () => Promise<{ post: Post }>) {
    if (pending.current.has(key)) return;
    pending.current.add(key);
    try {
      update((await fn()).post);
    } catch (e) {
      notify(messageOf(e));
    } finally {
      pending.current.delete(key);
    }
  }
  const actions: PostActions = {
    open,
    react: (p, kind) =>
      action(p.id, () => api.react(p.id, p.myReaction === kind ? null : kind)),
    vote: (p, choice) =>
      action(p.id, () =>
        api.vote(p.id, p.poll?.myVote === choice ? null : choice),
      ),
    save: (id) => {
      const exists = prefs.saved.includes(id);
      preference((p) => ({
        ...p,
        saved: exists
          ? p.saved.filter((v) => v !== id)
          : [...p.saved.slice(-199), id],
      }));
      notify(exists ? "Removed from saved posts." : "Saved on this device.");
    },
    share: setShare,
    report: (id, kind) => setReport({ id, kind }),
    hide: (id) => {
      preference((p) => ({ ...p, hidden: [...p.hidden.slice(-199), id] }));
      closePost();
      notify("Hidden from your feed. You can undo this in About & privacy.");
    },
    edit: (post) => setComposer({ post }),
    manage: (p, kind) => {
      void action(p.id, () => api.manage(p.id, kind));
    },
    company: (id) => navigate("company/" + id),
    channel: (id) => navigate("channel/" + id),
    saved: prefs.saved,
  };
  const title = company
    ? companyById(company).name
    : channel
      ? channelById(channel).name
      : page === "wins"
        ? "Small wins"
        : page === "saved"
          ? "Saved for later"
          : page === "mine"
            ? "Your posts"
            : page === "boards"
              ? "Your company boards"
              : "The break-room feed";
  const description = company
    ? companyById(company).description
    : channel
      ? channelById(channel).description
      : page === "wins"
        ? "Tiny victories. Unreasonably loud applause."
        : page === "saved"
          ? "The ones worth sending to your work bestie."
          : page === "mine"
            ? "Your stories, including posts you removed."
            : page === "boards"
              ? "The company topics you follow, all in one place."
              : "Work is ridiculous. You’re in good company.";
  const prompt = PROMPTS[Math.floor(Date.now() / 86400000) % PROMPTS.length];
  const nav = (id: string, label: string, Icon: typeof House) => (
    <button
      key={id}
      className={"nav-item" + (page === id ? " selected" : "")}
      onClick={() => navigate(id)}
    >
      <Icon size={20} />
      <span>{label}</span>
    </button>
  );
  return (
    <>
      <header className="topbar">
        <div className="topbar-inner">
          <button
            className="brand"
            aria-label="Heckle home"
            onClick={() => navigate("home")}
          >
            heckle<span>•</span>
          </button>
          <nav className="top-nav" aria-label="Main navigation">
            <button
              className={isFeed ? "current" : ""}
              onClick={() => navigate("home")}
            >
              Community
            </button>
            <button
              className={page === "companies" ? "current" : ""}
              onClick={() => navigate("companies")}
            >
              Companies
            </button>
            <button
              className={page === "breakroom" ? "current" : ""}
              onClick={() => navigate("breakroom")}
            >
              Break room
            </button>
          </nav>
          <label className="header-search">
            <Search size={18} />
            <input
              aria-label="Search the community"
              value={query}
              placeholder="Search the break room"
              onChange={(e) => {
                if (!isFeed) navigate("home");
                setQuery(e.target.value);
              }}
            />
            {query && (
              <button aria-label="Clear search" onClick={() => setQuery("")}>
                <X size={15} />
              </button>
            )}
          </label>
          <button
            className="primary header-write"
            onClick={() =>
              setComposer({
                starter: company
                  ? { company }
                  : channel
                    ? {
                        channel,
                        ...(channel === "wins" ? { mood: "win" } : {}),
                      }
                    : page === "wins"
                      ? { channel: "wins", mood: "win" }
                      : undefined,
              })
            }
          >
            <PenLine size={17} />
            <span>Write a post</span>
          </button>
          <button
            className="account-header secondary"
            aria-label={account.user ? "My account" : "Sign up"}
            disabled={!account.ready}
            onClick={() =>
              account.user ? setAccountDialog(true) : setAuthDialog("signup")
            }
          >
            <UserRound size={18} />
            <span>{account.user ? "My account" : "Sign up"}</span>
          </button>
          <button
            className="icon-button mobile-menu-toggle"
            aria-label="Open navigation"
            onClick={() => setMobileMenu(!mobileMenu)}
          >
            <Menu size={23} />
          </button>
        </div>
      </header>
      <div className="site-layout">
        {mobileMenu && (
          <button
            className="sidebar-backdrop"
            aria-label="Close navigation"
            onClick={() => setMobileMenu(false)}
          />
        )}
        <aside className={"sidebar" + (mobileMenu ? " mobile-open" : "")}>
          <div className="main-links">
            {nav("home", "All conversations", House)}
            {account.profile?.company &&
              account.profile.company !== "everywhere" &&
              nav(
                "company/" + account.profile.company,
                "My company",
                Building2,
              )}
            {nav("boards", "Following", Building2)}
            {nav("wins", "Small wins", PartyPopper)}
          </div>
          <div className="nav-section-label">CHANNELS</div>
          <nav aria-label="Channels">
            {CHANNELS.filter((c) => c.id !== "wins").map((c) =>
              nav(
                "channel/" + c.id,
                c.name,
                channelIcons[c.id as keyof typeof channelIcons],
              ),
            )}
          </nav>
          <div className="nav-section-label companies-label">
            COMPANY TOPICS
            <button
              aria-label="Browse companies"
              onClick={() => navigate("companies")}
            >
              <Plus size={16} />
            </button>
          </div>
          <nav aria-label="Company topics">
            {(prefs.followed.length
              ? COMPANIES.filter((c) => prefs.followed.includes(c.id))
              : COMPANIES.slice(1, 5)
            ).map((c) => (
              <button
                key={c.id}
                className={
                  "nav-item company-nav" + (company === c.id ? " selected" : "")
                }
                onClick={() => navigate("company/" + c.id)}
              >
                <CompanyMark id={c.id} small />
                <span>{c.name}</span>
              </button>
            ))}
            <button
              className="all-companies"
              onClick={() => navigate("companies")}
            >
              All companies <ArrowRight size={14} />
            </button>
          </nav>
          <div className="personal-links">
            {nav("saved", "Saved posts", Bookmark)}
            {nav("mine", "Your posts", MessageSquareText)}
            {nav("breakroom", "Take a break", Coffee)}
          </div>
          <div className="sidebar-account">
            <button
              className="nav-item"
              onClick={() => {
                setMobileMenu(false);
                account.user ? setAccountDialog(true) : setAuthDialog("login");
              }}
            >
              <UserRound size={20} />
              <span>{account.user ? "Account & company" : "Log in"}</span>
            </button>
            {!account.user && <p>Keep your posts. Lose the name tag.</p>}
          </div>
          <div className="sidebar-foot">
            <button onClick={() => setAbout(true)}>About & privacy</button>
            <a
              href="https://github.com/Jameslovecs/heckle"
              target="_blank"
              rel="noreferrer"
            >
              Open source
            </a>
            <p>
              Off the clock.
              <br />
              In good company.
            </p>
          </div>
        </aside>
        <main id="main-content">
          {isFeed ? (
            <>
              <div
                className={"feed-heading" + (company ? " company-heading" : "")}
              >
                {company && <CompanyMark id={company} />}
                <div>
                  <h1>{search ? "Search results" : title}</h1>
                  <p>
                    {search
                      ? `Conversations matching “${search}”`
                      : description}
                  </p>
                </div>
                {company && (
                  <button
                    className={
                      "follow-button" +
                      (prefs.followed.includes(company) ? " following" : "")
                    }
                    onClick={() => toggleFollow(company)}
                  >
                    {prefs.followed.includes(company) ? (
                      <Check size={15} />
                    ) : (
                      <Plus size={15} />
                    )}{" "}
                    {prefs.followed.includes(company) ? "Following" : "Follow"}
                  </button>
                )}
              </div>
              {company && (
                <p className="board-disclaimer">
                  Public company topic · No employee verification
                </p>
              )}
              {page === "home" && !search && (
                <button
                  className="feed-composer"
                  onClick={() => setComposer({})}
                >
                  <span className="anon-dot">?</span>
                  <span>Something happen at work?</span>
                  <PenLine size={19} />
                </button>
              )}
              <div className="feed-toolbar">
                <div className="feed-tabs">
                  <button
                    className={page !== "wins" ? "active" : ""}
                    onClick={() => {
                      if (page === "wins") navigate("home");
                    }}
                  >
                    Conversations
                  </button>
                  <button
                    className={page === "wins" ? "active" : ""}
                    onClick={() => navigate("wins")}
                  >
                    Small wins <span>✦</span>
                  </button>
                </div>
                <label className="sort-control">
                  <span className="sr-only">Sort conversations</span>
                  <select
                    value={sort}
                    onChange={(e) => setSort(e.target.value)}
                  >
                    <option value="newest">Newest</option>
                    <option value="relatable">Most relatable</option>
                    <option value="laughs">Most laughs</option>
                  </select>
                  <ChevronDown size={14} />
                </label>
              </div>
              {loading ? (
                <Loading />
              ) : error ? (
                <div className="panel error-panel">
                  <h2>The room is temporarily unavailable.</h2>
                  <p role="alert">{error}</p>
                  <button
                    className="secondary"
                    onClick={() => setRefresh((n) => n + 1)}
                  >
                    <RefreshCw size={16} /> Try again
                  </button>
                </div>
              ) : (
                <div className="feed-list">
                  {feed
                    .filter(
                      (p) => page === "mine" || !prefs.hidden.includes(p.id),
                    )
                    .map((p) => (
                      <PostCard key={p.id} post={p} actions={actions} />
                    ))}
                  {!feed.filter(
                    (p) => page === "mine" || !prefs.hidden.includes(p.id),
                  ).length && (
                    <Empty
                      title={
                        page === "boards" && !prefs.followed.length
                          ? "Find your corner of the room."
                          : page === "saved"
                            ? "Worth saving. Coming soon."
                            : search
                              ? "Nobody has said it quite like that yet."
                              : "Someone has to break the ice."
                      }
                      body={
                        page === "boards" && !prefs.followed.length
                          ? "Follow a few company topics to build your feed."
                          : page === "saved"
                            ? "Tap the bookmark on a post to keep it here."
                            : page === "mine"
                              ? "Your anonymous posts will appear here, with controls to edit or remove them."
                              : "Try another search, or start a conversation of your own."
                      }
                    >
                      {page === "boards" ? (
                        <button
                          className="primary"
                          onClick={() => navigate("companies")}
                        >
                          Browse companies
                        </button>
                      ) : (
                        page !== "saved" && (
                          <button
                            className="primary"
                            onClick={() =>
                              setComposer({
                                starter: company ? { company } : undefined,
                              })
                            }
                          >
                            Write a post
                          </button>
                        )
                      )}
                    </Empty>
                  )}
                  {next !== null && (
                    <button
                      className="load-more"
                      disabled={moreLoading}
                      onClick={more}
                    >
                      {moreLoading ? "Loading…" : "More conversations"}{" "}
                      <ChevronDown size={17} />
                    </button>
                  )}
                  {feed.length > 0 && next === null && (
                    <div className="caught-up">
                      <Coffee size={18} />
                      <span>
                        You’re caught up. Your coffee is probably not.
                      </span>
                    </div>
                  )}
                </div>
              )}
            </>
          ) : page === "companies" ? (
            <Companies
              followed={prefs.followed}
              toggle={toggleFollow}
              open={(id) => navigate("company/" + id)}
            />
          ) : page === "breakroom" ? (
            <BreakRoom
              compose={(starter) => setComposer({ starter })}
              toast={notify}
            />
          ) : (
            <Moderation toast={notify} />
          )}
        </main>
        <aside className="rightbar">
          <section className="welcome-card">
            <span className="eyebrow">YOUR UNOFFICIAL BREAK ROOM</span>
            <h2>
              HR was not
              <br />
              invited.
            </h2>
            <p>
              A place to laugh about work,
              <br />
              then get on with your life.
            </p>
            <div className="room-principles">
              <span>
                <Users size={15} /> Anonymous by default
              </span>
              <span>
                <Coffee size={15} /> No work email. No homework.
              </span>
            </div>
            <button className="text-button" onClick={() => setAbout(true)}>
              How this place works <ArrowRight size={15} />
            </button>
          </section>
          <section className="right-section">
            <div className="section-heading">
              <h2>A little good news</h2>
              <PartyPopper size={19} />
            </div>
            <p className="section-subtitle">
              Tiny wins count. Especially today.
            </p>
            {wins.map((p) => (
              <button
                className="win-teaser"
                key={p.id}
                onClick={() => open(p.id)}
              >
                <span>{companyById(p.company).name}</span>
                <b>{p.title}</b>
                <small>
                  {p.source === "editorial" ? "Fictional icebreaker" : p.author}
                </small>
              </button>
            ))}
            <button className="text-button" onClick={() => navigate("wins")}>
              More small wins <ArrowRight size={15} />
            </button>
          </section>
          <section className="daily-prompt">
            <span className="eyebrow">TODAY’S CONVERSATION STARTER</span>
            <h2>{prompt.title}</h2>
            <button
              className="secondary"
              onClick={() => setComposer({ starter: { ...prompt } })}
            >
              Take a shot <PenLine size={15} />
            </button>
          </section>
          <button
            className="translator-link"
            onClick={() => navigate("breakroom")}
          >
            <span>
              <MessageSquareText size={21} />
            </span>
            <div>
              <b>“Let’s circle back.”</b>
              <small>Find out what they really meant.</small>
            </div>
            <ArrowRight size={17} />
          </button>
          <p className="right-disclaimer">
            Roast the situation. Leave names out.
            <br />
            Company labels are topics, not credentials.
            <br />
            <button onClick={() => setAbout(true)}>Room rules & privacy</button>
          </p>
        </aside>
      </div>
      <nav className="mobile-bottom" aria-label="Mobile navigation">
        <button
          className={page === "home" ? "active" : ""}
          onClick={() => navigate("home")}
        >
          <House size={21} />
          <span>Feed</span>
        </button>
        <button
          className={page === "companies" ? "active" : ""}
          onClick={() => navigate("companies")}
        >
          <Building2 size={21} />
          <span>Companies</span>
        </button>
        <button
          className="mobile-post"
          aria-label="Write a post"
          onClick={() => setComposer({})}
        >
          <Plus size={24} />
        </button>
        <button
          className={page === "wins" ? "active" : ""}
          onClick={() => navigate("wins")}
        >
          <PartyPopper size={21} />
          <span>Wins</span>
        </button>
        <button
          className={page === "breakroom" ? "active" : ""}
          onClick={() => navigate("breakroom")}
        >
          <Coffee size={21} />
          <span>Break room</span>
        </button>
      </nav>
      {page.startsWith("share=") && (
        <LegacyPreview
          encoded={page.slice(6)}
          onClose={() => navigate("home")}
        />
      )}
      {postId && (
        <Detail
          key={postId}
          id={postId}
          actions={actions}
          refresh={detailRefresh}
          onUpdate={update}
          onClose={closePost}
          toast={notify}
        />
      )}
      {composer && (
        <Composer
          post={composer.post}
          starter={composer.starter}
          defaultCompany={account.profile?.company ?? "everywhere"}
          onClose={() => setComposer(null)}
          onPublish={(p) => {
            setComposer(null);
            setRefresh((n) => n + 1);
            setDetailRefresh((n) => n + 1);
            open(p.id);
            notify(
              composer.post
                ? "Your post was updated."
                : "Posted anonymously. Pull up a chair.",
            );
          }}
        />
      )}
      {share && (
        <Share post={share} onClose={() => setShare(null)} toast={notify} />
      )}
      {report && (
        <Report
          target={report}
          onClose={() => setReport(null)}
          toast={notify}
          onReported={() => {
            setRefresh((n) => n + 1);
            setDetailRefresh((n) => n + 1);
          }}
        />
      )}
      {authDialog && (
        <AuthDialog
          initialMode={authDialog}
          onClose={() => setAuthDialog(null)}
          onDone={() => {
            setAuthDialog(null);
            setAccountDialog(true);
            setRefresh((n) => n + 1);
            setDetailRefresh((n) => n + 1);
            notify("You’re in. Your identity stays out of the conversation.");
          }}
        />
      )}
      {accountDialog && account.user && (
        <AccountDialog
          onClose={() => setAccountDialog(false)}
          onBoard={(id) => {
            setAccountDialog(false);
            navigate("company/" + id);
          }}
          onChanged={() => {
            setRefresh((n) => n + 1);
            setDetailRefresh((n) => n + 1);
          }}
        />
      )}
      {about && (
        <About
          onClose={() => setAbout(false)}
          clearHidden={() => {
            preference((p) => ({ ...p, hidden: [] }));
            notify("Hidden posts are back in your feed.");
          }}
          toast={notify}
        />
      )}
      {toast && <Toast text={toast} />}
    </>
  );
}
