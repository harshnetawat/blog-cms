import { auth } from "../../../lib/auth";
import { db } from "../../../lib/db";
import { sample } from "../../../lib/sample";
import { z } from "zod";
const fail = (message: string, status = 400) =>
  Response.json({ message }, { status });
const ok = () => Response.json({ ok: true });
const session = async (r: Request) =>
  (await auth.api.getSession({ headers: r.headers }))?.user;
export async function GET(r: Request) {
  const user = await session(r);
  const sandbox = user?.demo ? user.id : null;
  const posts = await db.post.findMany({
    where: {
      sandbox,
      ...(user?.admin
        ? {}
        : {
            OR: [{ published: true }, ...(user ? [{ authorId: user.id }] : [])],
          }),
    },
    include: { author: { select: { name: true } } },
    orderBy: { updatedAt: "desc" },
  });
  return Response.json({
    user,
    posts: posts.map(({ authorId, sandbox, ...p }) => ({
      ...p,
      editable: !!user && (user.admin || authorId === user.id),
    })),
  });
}
export async function POST(r: Request) {
  if (r.headers.get("origin") !== process.env.BETTER_AUTH_URL)
    return fail("Invalid origin", 403);
  const user = await session(r);
  if (!user) return fail("Please sign in", 401);
  const body = await r.json().catch(() => null);
  if (user.demo && body?.action === "reset") {
    await sample(user.id);
    return ok();
  }
  const result = z
    .discriminatedUnion("action", [
      z.object({
        action: z.literal("save"),
        id: z.string().min(1).optional(),
        title: z.string().trim().min(1).max(120),
        content: z.string().trim().min(1).max(12000),
        published: z.boolean(),
      }),
      z.object({ action: z.literal("delete"), id: z.string().min(1) }),
    ])
    .safeParse(body);
  if (!result.success) return fail("Provide a title and post text.");
  const p = result.data,
    sandbox = user.demo ? user.id : null;
  const where = {
    sandbox,
    id: p.id,
    ...(user.admin ? {} : { authorId: user.id }),
  };
  if (p.action === "delete")
    return (await db.post.deleteMany({ where })).count
      ? ok()
      : fail("Unavailable", 404);
  const { title, content, published } = p;
  if (!p.id)
    await db.post.create({
      data: { title, content, published, authorId: user.id, sandbox },
    });
  else if (
    !(await db.post.updateMany({ where, data: { title, content, published } }))
      .count
  )
    return fail("Unavailable", 404);
  return ok();
}
