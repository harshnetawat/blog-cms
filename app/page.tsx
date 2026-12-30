"use client";
import { Shell, Action } from "./Shell";
import { useState } from "react";
type Post = {
  id: string;
  title: string;
  content: string;
  published: boolean;
  editable: boolean;
  author?: { name: string };
};
type Data = {
  user: { name: string; admin: boolean; demo: boolean };
  posts: Post[];
};
export default function Page() {
  return (
    <Shell<Data>
      brand="Margin"
      open
      info="Write, edit and publish notes."
      headline="Your notebook."
    >
      {(data, act) => <Journal key={data.user?.name} data={data} act={act} />}
    </Shell>
  );
}
function Journal({ data, act }: { data: Data; act: Action }) {
  const [draft, edit] = useState<Partial<Post>>();
  return (
    <>
      <div className="spread">
        <div>
          <small>
            {data.user?.demo ? "Private demo publication" : "Developer journal"}
          </small>
          <h1>Field notes</h1>
        </div>
        {data.user && (
          <button className="solid" onClick={() => edit({})}>
            + Write a post
          </button>
        )}
      </div>
      {draft ? (
        <form
          key={draft.id || "new"}
          className="panel stack"
          onSubmit={async (e) => {
            e.preventDefault();
            const f = new FormData(e.currentTarget);
            if (
              await act({
                action: "save",
                id: draft.id,
                title: f.get("title"),
                content: f.get("content"),
                published:
                  (e.nativeEvent as SubmitEvent).submitter?.getAttribute(
                    "value",
                  ) === "publish",
              })
            )
              edit(undefined);
          }}
        >
          <label>
            Title
            <input
              name="title"
              maxLength={120}
              required
              autoFocus
              defaultValue={draft.title}
            />
          </label>
          <label>
            Post
            <textarea
              name="content"
              required
              maxLength={12000}
              rows={9}
              defaultValue={draft.content}
            />
          </label>
          <div className="row">
            <button className="solid" value="publish">
              {data.user.demo ? "Publish in demo" : "Publish"}
            </button>
            <button value="draft">
              {draft.published ? "Move to drafts" : "Save draft"}
            </button>
            <button type="button" onClick={() => edit(undefined)}>
              Cancel
            </button>
          </div>
        </form>
      ) : data.posts.length ? (
        data.posts.map((p) => (
          <article key={p.id}>
            <div className="spread">
              <small>
                {p.published ? "Published" : "Draft"} ·{" "}
                {p.author?.name || "Sample article"}
              </small>
              {p.editable && (
                <div className="row">
                  <button onClick={() => edit(p)}>Edit</button>
                  <button
                    onClick={() =>
                      confirm("Delete this post?") &&
                      act({ action: "delete", id: p.id })
                    }
                  >
                    Delete
                  </button>
                </div>
              )}
            </div>
            <h2>{p.title}</h2>
            <p>{p.content}</p>
          </article>
        ))
      ) : (
        <p>No notes yet.</p>
      )}
    </>
  );
}
