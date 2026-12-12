import { cacheLife, cacheTag } from "next/cache";
import { prisma } from "@/lib/prisma";

export async function getCachedAnimeCore(slug: string) {
  "use cache";
  cacheLife("hours");
  cacheTag("anime", `anime:${slug}`);

  return prisma.anime.findUnique({
    where: { slug },
    include: {
      genres: { include: { genre: true } },
    },
  });
}
