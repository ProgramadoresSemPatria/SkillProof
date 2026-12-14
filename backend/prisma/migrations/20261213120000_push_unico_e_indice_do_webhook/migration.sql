-- Reentrega do webhook: mantém só o primeiro push de cada (run, sha) antes de criar o índice único.
DELETE FROM "Push" a USING "Push" b
WHERE a."challengeRunId" = b."challengeRunId" AND a."sha" = b."sha"
  AND (a."receivedAt" > b."receivedAt" OR (a."receivedAt" = b."receivedAt" AND a."id" > b."id"));

-- CreateIndex
CREATE UNIQUE INDEX "Push_challengeRunId_sha_key" ON "Push"("challengeRunId", "sha");

-- CreateIndex
CREATE INDEX "ChallengeRun_repoOwner_repoName_idx" ON "ChallengeRun"("repoOwner", "repoName");
