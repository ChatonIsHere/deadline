import type { Prisma } from '@prisma/client';

/** Everything that can have a picture. One nothing here has (and the library doesn't) is deleted after 30 days, so each Image relation has to be listed: image-uses.spec.ts checks. */
export const IMAGE_USES = {
    gigs: true,
    gigIntel: true,
    runners: true,
    artOf: true,
    crews: true,
    crewHqs: true,
    crewImprovements: true,
    vehiclePhotos: true,
    storedFiles: true,
    chatFiles: true,
    chatImages: true,
    newsArticles: true,
    newsBoxes: true,
    compendiumEntries: true,
    compendiumSent: true,
    inventions: true,
} as const satisfies Prisma.ImageCountOutputTypeSelect;
