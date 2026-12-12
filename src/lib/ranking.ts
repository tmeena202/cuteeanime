import { prisma } from "@/lib/prisma";

const MIN_VOTES_THRESHOLD = 5;
const DEFAULT_GLOBAL_MEAN = 7.5;

/**
 * Recalculates an anime's community average rating and Bayesian weighted rankScore:
 * RankScore = (v / (v + m)) * R + (m / (v + m)) * C
 */
export async function recalculateAnimeRank(animeId: string) {
  const [itemStats, globalStats] = await Promise.all([
    prisma.rating.aggregate({
      where: { animeId },
      _avg: { score: true },
      _count: { id: true },
    }),
    prisma.rating.aggregate({
      _avg: { score: true },
      _count: { id: true },
    }),
  ]);

  const v = itemStats._count.id;
  const R = itemStats._avg.score ?? 0;
  const C =
    globalStats._count.id >= 5 && globalStats._avg.score
      ? globalStats._avg.score
      : DEFAULT_GLOBAL_MEAN;
  const m = MIN_VOTES_THRESHOLD;

  const ratingAvg = v > 0 ? Number(R.toFixed(1)) : 0;
  const rankScore =
    v > 0
      ? Number((((v / (v + m)) * R) + ((m / (v + m)) * C)).toFixed(3))
      : 0;

  await prisma.anime.update({
    where: { id: animeId },
    data: {
      ratingAvg,
      ratingCount: v,
      rankScore,
    },
  });

  return { ratingAvg, ratingCount: v, rankScore };
}
