-- Night City Today: articles admins write, and the boxes beside or under them.
CREATE TABLE "news_articles" (
    "id" UUID NOT NULL DEFAULT gen_random_uuid(),
    "headline" TEXT NOT NULL,
    "subheadline" TEXT NOT NULL DEFAULT '',
    "tagline" TEXT NOT NULL DEFAULT '',
    "section" TEXT NOT NULL DEFAULT 'local',
    "desk" TEXT NOT NULL DEFAULT '',
    "byline" TEXT NOT NULL DEFAULT '',
    "body" TEXT NOT NULL DEFAULT '',
    "image_id" UUID,
    "image_caption" TEXT NOT NULL DEFAULT '',
    "slogan" TEXT NOT NULL DEFAULT '',
    "breaking" BOOLEAN NOT NULL DEFAULT false,
    "published_at" TIMESTAMPTZ(3),
    "created_by" TEXT NOT NULL,
    "created_at" TIMESTAMPTZ(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMPTZ(3) NOT NULL,

    CONSTRAINT "news_articles_pkey" PRIMARY KEY ("id")
);

CREATE INDEX "news_articles_published_at_idx" ON "news_articles"("published_at");
CREATE INDEX "news_articles_image_id_idx" ON "news_articles"("image_id");

CREATE TABLE "news_boxes" (
    "id" UUID NOT NULL DEFAULT gen_random_uuid(),
    "article_id" UUID NOT NULL,
    "position" INTEGER NOT NULL,
    "style" TEXT NOT NULL,
    "title" TEXT NOT NULL DEFAULT '',
    "body" TEXT NOT NULL DEFAULT '',
    "image_id" UUID,

    CONSTRAINT "news_boxes_pkey" PRIMARY KEY ("id")
);

CREATE INDEX "news_boxes_article_id_idx" ON "news_boxes"("article_id");
CREATE INDEX "news_boxes_image_id_idx" ON "news_boxes"("image_id");

ALTER TABLE "news_articles" ADD CONSTRAINT "news_articles_image_id_fkey" FOREIGN KEY ("image_id") REFERENCES "images"("id") ON DELETE SET NULL ON UPDATE CASCADE;
ALTER TABLE "news_boxes" ADD CONSTRAINT "news_boxes_article_id_fkey" FOREIGN KEY ("article_id") REFERENCES "news_articles"("id") ON DELETE CASCADE ON UPDATE CASCADE;
ALTER TABLE "news_boxes" ADD CONSTRAINT "news_boxes_image_id_fkey" FOREIGN KEY ("image_id") REFERENCES "images"("id") ON DELETE SET NULL ON UPDATE CASCADE;
