import assert from "node:assert/strict";
const base = process.env.BETTER_AUTH_URL;
if (!/^http:\/\/localhost:\d+$/.test(base) && process.env.ALLOW_TESTS !== "yes")
  throw Error("Use an isolated test database");
function client() {
  let cookie = "";
  return async (body, status = 200, path = "/api/data") => {
    const r = await fetch(base + path, {
      method: body ? "POST" : "GET",
      headers: { cookie, origin: base, "Content-Type": "application/json" },
      body: JSON.stringify(body),
    });
    const result = await r.json().catch(() => null);
    assert.equal(r.status, status, path + " " + (result?.message || r.status));
    if (r.headers.getSetCookie().length)
      cookie = r.headers
        .getSetCookie()
        .map((c) => c.split(";")[0])
        .join("; ");
    return result;
  };
}
const a = client(),
  b = client(),
  demo = client();
const credentials = {
  email: crypto.randomUUID() + "@example.org",
  password: crypto.randomUUID(),
};
await a({}, 401);
await a(
  { ...credentials, name: "Test", admin: true },
  200,
  "/api/auth/sign-up/email",
);
assert.equal((await a()).user.admin, false);
await a({}, 200, "/api/auth/sign-out");
await a({}, 401);
await a(
  { ...credentials, password: "invalid-login" },
  401,
  "/api/auth/sign-in/email",
);
await a(credentials, 200, "/api/auth/sign-in/email");
await b({}, 200, "/api/demo");
await demo({}, 200, "/api/demo");
await a({ action: "reset" }, 400);
await demo({ action: "reset" });
const publicView = client(),
  other = client();
await other(
  {
    ...credentials,
    email: crypto.randomUUID() + "@example.org",
    name: "Other",
  },
  200,
  "/api/auth/sign-up/email",
);
const p = {
  action: "save",
  title: crypto.randomUUID(),
  content: "Draft text",
  published: false,
};
await a({ ...p, content: "" }, 400);
await a(p);
const { id } = (await a()).posts.find((i) => i.title === p.title);
assert(!(await publicView()).posts.some((i) => i.id === id));
await other({ ...p, id }, 404);
await a({ ...p, id, published: true, content: "Revised" });
assert.equal(
  (await publicView()).posts.find((i) => i.id === id).content,
  "Revised",
);
await other({ action: "delete", id }, 404);
await demo({ action: "delete", id }, 404);
await a({ action: "delete", id });
assert(!(await publicView()).posts.some((i) => i.id === id));
console.log("Author permissions, draft privacy and publish flow passed");
