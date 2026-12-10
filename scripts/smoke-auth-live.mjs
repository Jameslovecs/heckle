/** Explicit live release check. Creates two temporary Firebase accounts and one
 * labelled public test post, removes the post, then deletes only its own test accounts.
 * Tokens and passwords stay in memory and are never printed. No email is sent. */
import assert from "node:assert/strict";
import { randomBytes, randomUUID } from "node:crypto";
const site = "https://heckle-social.jamesbonds520.chatgpt.site";
const headers = {
  "Content-Type": "application/json",
  "User-Agent": "Heckle-Release-Check/3.0",
  Origin: site,
};
const configResponse = await fetch(site + "/api/auth/config", { headers });
assert.equal(configResponse.status, 200);
const config = await configResponse.json();
assert.equal(config.configured, true);
assert.equal(config.emulator, false);
const key = config.firebase.apiKey;
async function firebase(path, body) {
  const response = await fetch(
    "https://identitytoolkit.googleapis.com/v1/" +
      path +
      "?key=" +
      encodeURIComponent(key),
    {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(body),
    },
  );
  const data = await response.json();
  assert.ok(
    response.ok,
    `Firebase ${path}: ${data.error?.message ?? response.status}`,
  );
  return data;
}
async function api(path, method = "GET", body, token = "") {
  const response = await fetch(site + "/api" + path, {
    method,
    headers: {
      ...headers,
      ...(token ? { Authorization: "Bearer " + token } : {}),
    },
    body: body === undefined ? undefined : JSON.stringify(body),
  });
  return { status: response.status, data: await response.json() };
}
const accounts = [];
let owner,
  postId,
  postToken,
  postCreated = false;
try {
  const oauth = await firebase("accounts:createAuthUri", {
    providerId: "google.com",
    continueUri: site + "/",
  });
  assert.equal(new URL(oauth.authUri).hostname, "accounts.google.com");
  console.log(
    "Google provider generates a valid authorization URL for the canonical site.",
  );
  const suffix = randomUUID();
  for (const label of ["owner", "other"]) {
    const email = `heckle-release-${label}-${suffix}@example.invalid`;
    const password = randomBytes(24).toString("base64url");
    const user = await firebase("accounts:signUp", {
      email,
      password,
      returnSecureToken: true,
    });
    accounts.push({ ...user, email, password });
  }
  owner = accounts[0];
  assert.equal((await api("/account")).status, 401);
  const company = await api(
    "/account/company",
    "POST",
    { company: "google" },
    owner.idToken,
  );
  assert.equal(company.status, 200);
  assert.equal(company.data.profile.company, "google");
  assert.equal(
    (await api("/account", "GET", undefined, accounts[1].idToken)).data.profile
      .company,
    null,
  );
  const guest = (await api("/session", "POST", {})).data.token;
  assert.ok(guest);
  postId = randomUUID();
  const posted = await api(
    "/posts",
    "POST",
    {
      id: postId,
      title: "Account setup check: a meeting became an email",
      body: "Temporary release verification. The calendar is getting these minutes back. This test post will be removed after the check.",
      company: "everywhere",
      channel: "meetings",
      mood: "roast",
      options: [],
    },
    guest,
  );
  assert.equal(posted.status, 201);
  postCreated = true;
  postToken = guest;
  assert.equal(
    (await api("/account/claim", "POST", { guestToken: guest }, owner.idToken))
      .status,
    200,
  );
  postToken = owner.idToken;
  assert.equal(
    (await api(`/posts/${postId}/manage`, "POST", { action: "remove" }, guest))
      .status,
    401,
  );
  assert.equal(
    (
      await api(
        `/posts/${postId}/manage`,
        "POST",
        { action: "remove" },
        accounts[1].idToken,
      )
    ).status,
    403,
  );
  const secondSession = await firebase("accounts:signInWithPassword", {
    email: owner.email,
    password: owner.password,
    returnSecureToken: true,
  });
  const restored = await api(
    "/posts/" + postId,
    "GET",
    undefined,
    secondSession.idToken,
  );
  assert.equal(restored.status, 200);
  assert.equal(restored.data.post.mine, true);
  assert.equal(restored.data.post.author, posted.data.post.author);
  assert.equal(
    (await api("/account", "GET", undefined, secondSession.idToken)).data
      .profile.company,
    "google",
  );
  const anonymous = await api("/posts/" + postId);
  assert.equal(anonymous.data.post.mine, false);
  assert.ok(!JSON.stringify(anonymous.data).includes(owner.email));
  assert.ok(!JSON.stringify(anonymous.data).includes(owner.localId));
  console.log(
    "Live email sign-up/login, signed-token validation, company persistence, guest transfer, anonymous display and cross-account denial passed.",
  );
} finally {
  const cleanupErrors = [];
  if (postCreated) {
    try {
      const removed = await api(
        `/posts/${postId}/manage`,
        "POST",
        { action: "remove" },
        postToken,
      );
      assert.ok(
        [200, 404].includes(removed.status),
        "Test post cleanup failed.",
      );
      assert.equal((await api("/posts/" + postId)).status, 404);
    } catch (e) {
      cleanupErrors.push(e);
    }
  }
  for (const account of accounts) {
    try {
      await firebase("accounts:delete", { idToken: account.idToken });
    } catch (e) {
      cleanupErrors.push(e);
    }
  }
  if (cleanupErrors.length)
    throw new AggregateError(
      cleanupErrors,
      "Release fixture cleanup needs attention.",
    );
  console.log(
    "Temporary authentication accounts deleted; test post is no longer public.",
  );
}
