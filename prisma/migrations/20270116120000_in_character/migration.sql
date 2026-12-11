-- The in-character category: who speaks as whom in each channel, and the posts made as them
ALTER TABLE "settings" ADD COLUMN "ic_category_id" TEXT;

CREATE TABLE "ic_voices" (
    "user_id" TEXT NOT NULL,
    "channel_id" TEXT NOT NULL,
    "runner_id" UUID NOT NULL,
    "confirmed_on" TEXT,
    CONSTRAINT "ic_voices_pkey" PRIMARY KEY ("user_id","channel_id")
);
CREATE INDEX "ic_voices_runner_id_idx" ON "ic_voices"("runner_id");
ALTER TABLE "ic_voices" ADD CONSTRAINT "ic_voices_runner_id_fkey" FOREIGN KEY ("runner_id") REFERENCES "runners"("id") ON DELETE CASCADE ON UPDATE CASCADE;

CREATE TABLE "ic_posts" (
    "message_id" TEXT NOT NULL,
    "channel_id" TEXT NOT NULL,
    "thread_id" TEXT,
    "user_id" TEXT NOT NULL,
    "runner_id" UUID,
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT "ic_posts_pkey" PRIMARY KEY ("message_id")
);
CREATE INDEX "ic_posts_runner_id_idx" ON "ic_posts"("runner_id");
ALTER TABLE "ic_posts" ADD CONSTRAINT "ic_posts_runner_id_fkey" FOREIGN KEY ("runner_id") REFERENCES "runners"("id") ON DELETE SET NULL ON UPDATE CASCADE;
