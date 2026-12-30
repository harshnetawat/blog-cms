import { db } from "../lib/db";
import { example } from "../lib/sample";
db.post
  .upsert({
    where: { id: "welcome" },
    update: {},
    create: { id: "welcome", ...example },
  })
  .finally(() => db.$disconnect());
