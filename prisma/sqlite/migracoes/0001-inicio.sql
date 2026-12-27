-- Primeiras tabelas do jogo instalado. Os CHECK repetem prisma/migrations/*_check_constraints.
-- CreateTable
CREATE TABLE "controller_configs" (
    "slot" INTEGER NOT NULL PRIMARY KEY CHECK ("slot" IN (1, 2)),
    "config" JSONB NOT NULL,
    "updated_at" DATETIME NOT NULL
);

-- CreateTable
CREATE TABLE "settings" (
    "key" TEXT NOT NULL PRIMARY KEY,
    "value" JSONB NOT NULL,
    "updated_at" DATETIME NOT NULL
);

-- CreateTable
CREATE TABLE "matches" (
    "id" INTEGER NOT NULL PRIMARY KEY AUTOINCREMENT,
    "p1_name" TEXT NOT NULL,
    "p1_bey" TEXT NOT NULL,
    "p1_score" INTEGER NOT NULL CHECK ("p1_score" >= 0),
    "p2_name" TEXT NOT NULL,
    "p2_bey" TEXT NOT NULL,
    "p2_score" INTEGER NOT NULL CHECK ("p2_score" >= 0),
    "winner" INTEGER NOT NULL CHECK ("winner" IN (1, 2)),
    "target_points" INTEGER NOT NULL CHECK ("target_points" BETWEEN 1 AND 20),
    "duration_ms" INTEGER NOT NULL CHECK ("duration_ms" >= 0),
    "played_at" DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP
);

-- CreateTable
CREATE TABLE "match_rounds" (
    "match_id" INTEGER NOT NULL,
    "number" INTEGER NOT NULL CHECK ("number" >= 1),
    "winner" INTEGER NOT NULL CHECK ("winner" IN (0, 1, 2)),
    "finish" TEXT NOT NULL,
    "points" INTEGER NOT NULL CHECK ("points" BETWEEN 0 AND 3),

    PRIMARY KEY ("match_id", "number"),
    CONSTRAINT "match_rounds_match_id_fkey" FOREIGN KEY ("match_id") REFERENCES "matches" ("id") ON DELETE CASCADE ON UPDATE CASCADE
);

-- CreateIndex
CREATE INDEX "matches_played_at_idx" ON "matches"("played_at" DESC);
