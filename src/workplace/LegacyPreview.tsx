import { useEffect, useState } from "react";
import type { Roast } from "../types";
import { Dialog, Loading } from "./ui";
import { messageOf } from "./client";
export function LegacyPreview({
  encoded,
  onClose,
}: {
  encoded: string;
  onClose: () => void;
}) {
  const [thread, setThread] = useState<Roast | null>(null),
    [error, setError] = useState(""),
    [names, setNames] = useState<Record<string, string>>({});
  useEffect(() => {
    let active = true;
    Promise.all([import("../share"), import("../data")])
      .then(([share, data]) => {
        const decoded = share.decodeShare(encoded);
        if (active) {
          setThread(decoded);
          setNames(
            Object.fromEntries(data.PERSONAS.map((p) => [p.id, p.name])),
          );
        }
      })
      .catch((e) => {
        if (active) setError(messageOf(e));
      });
    return () => {
      active = false;
    };
  }, [encoded]);
  return (
    <Dialog title="An earlier Heckle thread" onClose={onClose} wide>
      <div className="about-content">
        <p>
          This is a saved celebrity-parody link from the original Heckle. All
          characters are fictional parodies. This thread has not been posted to
          the workplace community.
        </p>
        {error && (
          <p className="error" role="alert">
            {error}
          </p>
        )}
        {!thread && !error && <Loading />}
        {thread && (
          <>
            <h3>{thread.topic}</h3>
            {thread.posts.map((p) => (
              <article className="legacy-reply" key={p.id}>
                <b>
                  {p.personaId === "you"
                    ? "Original author"
                    : (names[p.personaId] ?? "Fictional character")}
                </b>
                <p>{p.text}</p>
              </article>
            ))}
          </>
        )}
      </div>
    </Dialog>
  );
}
