-- CreateTable
CREATE TABLE "GameLiveState" (
    "gameId" TEXT NOT NULL,
    "state" JSONB NOT NULL,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "GameLiveState_pkey" PRIMARY KEY ("gameId")
);
