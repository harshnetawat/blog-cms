import { db } from "./db";
export const example = {
  title: "How to test a private task list",
  content:
    "Start with two accounts. Create a task in the first account and save its identifier.\n\nSign into the second account. The list should be empty. Now try updating the first task with that identifier. A secure server checks ownership again and rejects the change.\n\nReturn to the first account and confirm that the original title is still there.",
  published: true,
};
export async function sample(authorId: string) {
  const sandbox = authorId;
  await db.$transaction([
    db.post.deleteMany({ where: { sandbox } }),
    db.post.createMany({
      data: [
        { authorId, sandbox, ...example },
        {
          authorId,
          sandbox,
          title: "A note on checkout totals",
          published: false,
          content:
            "Save the price at checkout. The catalog can change tomorrow.",
        },
      ],
    }),
  ]);
}
