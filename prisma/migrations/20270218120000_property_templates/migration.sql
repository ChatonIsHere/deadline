-- The kinds of place runners can live in and crews can make their HQ. The board's own are added when it starts (PropertiesService)
CREATE TABLE "property_templates" (
    "id" UUID NOT NULL DEFAULT gen_random_uuid(),
    "key" TEXT,
    "name" TEXT NOT NULL,
    "description" TEXT NOT NULL DEFAULT '',
    "source" TEXT NOT NULL DEFAULT '',
    "takers" TEXT NOT NULL DEFAULT 'both',
    "open" BOOLEAN NOT NULL DEFAULT false,
    "listed" BOOLEAN NOT NULL DEFAULT true,
    "rent" INTEGER,
    "price" INTEGER,
    "dt_month" INTEGER NOT NULL,
    "dt_gig" INTEGER NOT NULL,
    "humanity" INTEGER NOT NULL,
    "rooms" JSONB NOT NULL DEFAULT '[]',
    "parking" JSONB NOT NULL DEFAULT '[]',
    "position" INTEGER NOT NULL DEFAULT 0,
    "created_at" TIMESTAMPTZ(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMPTZ(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "property_templates_pkey" PRIMARY KEY ("id")
);

CREATE UNIQUE INDEX "property_templates_key_key" ON "property_templates"("key");
