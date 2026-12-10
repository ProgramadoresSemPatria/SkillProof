-- CreateEnum
CREATE TYPE "UserRole" AS ENUM ('USER', 'ADMIN');

-- CreateEnum
CREATE TYPE "Track" AS ENUM ('AI_ENGINEER', 'FULL_STACK', 'DATA_ENGINEER');

-- CreateEnum
CREATE TYPE "AttemptStatus" AS ENUM ('THEORY', 'CHALLENGE', 'ANALYZING', 'DEFENSE', 'EVALUATING', 'APPROVED', 'FAILED', 'PAUSED');

-- CreateEnum
CREATE TYPE "Stage" AS ENUM ('THEORY', 'CHALLENGE', 'DEFENSE');

-- CreateEnum
CREATE TYPE "SubmissionStatus" AS ENUM ('PENDING_PIPELINE', 'PIPELINE_NOT_FOUND', 'REJECTED_FILES', 'REJECTED_TESTS', 'ACCEPTED');

-- CreateEnum
CREATE TYPE "SignalKind" AS ENUM ('TAB_SWITCH', 'WINDOW_BLUR', 'PASTE_ATTEMPT', 'COPY_ATTEMPT', 'QUICK_ANSWER_AFTER_RETURN', 'CONCENTRATED_COMMIT');

-- CreateTable
CREATE TABLE "User" (
    "id" TEXT NOT NULL,
    "name" TEXT NOT NULL,
    "email" TEXT NOT NULL,
    "passwordHash" TEXT NOT NULL,
    "role" "UserRole" NOT NULL DEFAULT 'USER',
    "certifiedTrack" "Track",
    "cooldownUntil" TIMESTAMP(3),
    "failedLogins" INTEGER NOT NULL DEFAULT 0,
    "loginLockedUntil" TIMESTAMP(3),
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "User_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "RefreshToken" (
    "id" TEXT NOT NULL,
    "userId" TEXT NOT NULL,
    "tokenHash" TEXT NOT NULL,
    "expiresAt" TIMESTAMP(3) NOT NULL,
    "revokedAt" TIMESTAMP(3),

    CONSTRAINT "RefreshToken_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "GithubAccount" (
    "userId" TEXT NOT NULL,
    "githubId" BIGINT NOT NULL,
    "login" TEXT NOT NULL,
    "tokenEncrypted" BYTEA NOT NULL,

    CONSTRAINT "GithubAccount_pkey" PRIMARY KEY ("userId")
);

-- CreateTable
CREATE TABLE "Attempt" (
    "id" TEXT NOT NULL,
    "userId" TEXT NOT NULL,
    "track" "Track" NOT NULL,
    "status" "AttemptStatus" NOT NULL,
    "pausedFrom" "AttemptStatus",
    "frozenDeadlines" JSONB,
    "theoryTries" INTEGER NOT NULL DEFAULT 0,
    "challengeTries" INTEGER NOT NULL DEFAULT 0,
    "defenseTries" INTEGER NOT NULL DEFAULT 0,
    "theoryScore" INTEGER,
    "challengeScore" INTEGER,
    "defenseScore" INTEGER,
    "finalScore" INTEGER,
    "hasIntegritySignals" BOOLEAN NOT NULL DEFAULT false,
    "llmCostUsdMicros" INTEGER NOT NULL DEFAULT 0,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,
    "endedAt" TIMESTAMP(3),

    CONSTRAINT "Attempt_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "Question" (
    "id" TEXT NOT NULL,
    "version" TEXT NOT NULL,
    "track" "Track" NOT NULL,
    "content" JSONB NOT NULL,
    "active" BOOLEAN NOT NULL DEFAULT true,

    CONSTRAINT "Question_pkey" PRIMARY KEY ("id","version")
);

-- CreateTable
CREATE TABLE "TheorySession" (
    "id" TEXT NOT NULL,
    "attemptId" TEXT NOT NULL,
    "tryNumber" INTEGER NOT NULL,
    "questions" JSONB NOT NULL,
    "answers" JSONB NOT NULL,
    "currentIndex" INTEGER NOT NULL DEFAULT 0,
    "questionDeadlineAt" TIMESTAMP(3),
    "deadlineVersion" INTEGER NOT NULL DEFAULT 0,
    "score" INTEGER,
    "startedAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "finishedAt" TIMESTAMP(3),

    CONSTRAINT "TheorySession_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "ChallengeRun" (
    "id" TEXT NOT NULL,
    "attemptId" TEXT NOT NULL,
    "tryNumber" INTEGER NOT NULL,
    "seed" TEXT NOT NULL,
    "variant" TEXT NOT NULL,
    "repoOwner" TEXT,
    "repoName" TEXT,
    "repoUrl" TEXT,
    "baseSha" TEXT,
    "webhookId" BIGINT,
    "webhookSecretEnc" BYTEA,
    "provisionStatus" TEXT NOT NULL,
    "provisionError" TEXT,
    "deadlineAt" TIMESTAMP(3),
    "deadlineVersion" INTEGER NOT NULL DEFAULT 0,
    "currentStep" INTEGER NOT NULL DEFAULT 1,
    "stepsDone" INTEGER NOT NULL DEFAULT 0,
    "finalSha" TEXT,
    "closedAt" TIMESTAMP(3),

    CONSTRAINT "ChallengeRun_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "Push" (
    "id" TEXT NOT NULL,
    "challengeRunId" TEXT NOT NULL,
    "sha" TEXT NOT NULL,
    "receivedAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "afterDeadline" BOOLEAN NOT NULL,

    CONSTRAINT "Push_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "StepSubmission" (
    "id" TEXT NOT NULL,
    "challengeRunId" TEXT NOT NULL,
    "step" INTEGER NOT NULL,
    "sha" TEXT NOT NULL,
    "status" "SubmissionStatus" NOT NULL,
    "forbiddenFiles" JSONB,
    "testResults" JSONB,
    "workflowRunId" BIGINT,
    "runCreatedAt" TIMESTAMP(3),
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "decidedAt" TIMESTAMP(3),

    CONSTRAINT "StepSubmission_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "CodeReview" (
    "id" TEXT NOT NULL,
    "challengeRunId" TEXT NOT NULL,
    "score" INTEGER NOT NULL,
    "criteria" JSONB NOT NULL,
    "investigationPoints" JSONB NOT NULL,
    "omittedFiles" JSONB NOT NULL,
    "model" TEXT NOT NULL,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "CodeReview_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "DefenseSession" (
    "id" TEXT NOT NULL,
    "attemptId" TEXT NOT NULL,
    "tryNumber" INTEGER NOT NULL,
    "unlockedAt" TIMESTAMP(3) NOT NULL,
    "startDeadlineAt" TIMESTAMP(3) NOT NULL,
    "startedAt" TIMESTAMP(3),
    "totalQuestions" INTEGER NOT NULL,
    "turns" JSONB NOT NULL,
    "currentIndex" INTEGER NOT NULL DEFAULT 0,
    "answerDeadlineAt" TIMESTAMP(3),
    "deadlineVersion" INTEGER NOT NULL DEFAULT 0,
    "evaluation" JSONB,
    "score" INTEGER,
    "finishedAt" TIMESTAMP(3),

    CONSTRAINT "DefenseSession_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "Certificate" (
    "id" TEXT NOT NULL,
    "code" TEXT NOT NULL,
    "attemptId" TEXT NOT NULL,
    "payload" JSONB NOT NULL,
    "payloadHash" TEXT NOT NULL,
    "signature" TEXT NOT NULL,
    "keyId" TEXT NOT NULL,
    "issuedAt" TIMESTAMP(3) NOT NULL,
    "expiresAt" TIMESTAMP(3) NOT NULL,
    "revokedAt" TIMESTAMP(3),
    "revokeReason" TEXT,

    CONSTRAINT "Certificate_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "IntegritySignal" (
    "id" TEXT NOT NULL,
    "attemptId" TEXT NOT NULL,
    "kind" "SignalKind" NOT NULL,
    "stage" "Stage" NOT NULL,
    "detail" JSONB,
    "occurredAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "IntegritySignal_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "AdminAlert" (
    "id" TEXT NOT NULL,
    "attemptId" TEXT NOT NULL,
    "kind" TEXT NOT NULL,
    "message" TEXT NOT NULL,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "resolvedAt" TIMESTAMP(3),

    CONSTRAINT "AdminAlert_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "TimelineEvent" (
    "id" TEXT NOT NULL,
    "attemptId" TEXT NOT NULL,
    "kind" TEXT NOT NULL,
    "at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "data" JSONB,

    CONSTRAINT "TimelineEvent_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE UNIQUE INDEX "User_email_key" ON "User"("email");

-- CreateIndex
CREATE UNIQUE INDEX "RefreshToken_tokenHash_key" ON "RefreshToken"("tokenHash");

-- CreateIndex
CREATE UNIQUE INDEX "GithubAccount_githubId_key" ON "GithubAccount"("githubId");

-- CreateIndex
CREATE INDEX "Attempt_status_track_hasIntegritySignals_idx" ON "Attempt"("status", "track", "hasIntegritySignals");

-- CreateIndex
CREATE INDEX "Question_track_active_idx" ON "Question"("track", "active");

-- CreateIndex
CREATE UNIQUE INDEX "TheorySession_attemptId_tryNumber_key" ON "TheorySession"("attemptId", "tryNumber");

-- CreateIndex
CREATE UNIQUE INDEX "ChallengeRun_attemptId_tryNumber_key" ON "ChallengeRun"("attemptId", "tryNumber");

-- CreateIndex
CREATE INDEX "Push_challengeRunId_receivedAt_idx" ON "Push"("challengeRunId", "receivedAt");

-- CreateIndex
CREATE UNIQUE INDEX "CodeReview_challengeRunId_key" ON "CodeReview"("challengeRunId");

-- CreateIndex
CREATE UNIQUE INDEX "DefenseSession_attemptId_tryNumber_key" ON "DefenseSession"("attemptId", "tryNumber");

-- CreateIndex
CREATE UNIQUE INDEX "Certificate_code_key" ON "Certificate"("code");

-- CreateIndex
CREATE UNIQUE INDEX "Certificate_attemptId_key" ON "Certificate"("attemptId");

-- CreateIndex
CREATE INDEX "TimelineEvent_attemptId_at_idx" ON "TimelineEvent"("attemptId", "at");

-- AddForeignKey
ALTER TABLE "RefreshToken" ADD CONSTRAINT "RefreshToken_userId_fkey" FOREIGN KEY ("userId") REFERENCES "User"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "GithubAccount" ADD CONSTRAINT "GithubAccount_userId_fkey" FOREIGN KEY ("userId") REFERENCES "User"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "Attempt" ADD CONSTRAINT "Attempt_userId_fkey" FOREIGN KEY ("userId") REFERENCES "User"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "TheorySession" ADD CONSTRAINT "TheorySession_attemptId_fkey" FOREIGN KEY ("attemptId") REFERENCES "Attempt"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "ChallengeRun" ADD CONSTRAINT "ChallengeRun_attemptId_fkey" FOREIGN KEY ("attemptId") REFERENCES "Attempt"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "Push" ADD CONSTRAINT "Push_challengeRunId_fkey" FOREIGN KEY ("challengeRunId") REFERENCES "ChallengeRun"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "StepSubmission" ADD CONSTRAINT "StepSubmission_challengeRunId_fkey" FOREIGN KEY ("challengeRunId") REFERENCES "ChallengeRun"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "CodeReview" ADD CONSTRAINT "CodeReview_challengeRunId_fkey" FOREIGN KEY ("challengeRunId") REFERENCES "ChallengeRun"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "DefenseSession" ADD CONSTRAINT "DefenseSession_attemptId_fkey" FOREIGN KEY ("attemptId") REFERENCES "Attempt"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "Certificate" ADD CONSTRAINT "Certificate_attemptId_fkey" FOREIGN KEY ("attemptId") REFERENCES "Attempt"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "IntegritySignal" ADD CONSTRAINT "IntegritySignal_attemptId_fkey" FOREIGN KEY ("attemptId") REFERENCES "Attempt"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "AdminAlert" ADD CONSTRAINT "AdminAlert_attemptId_fkey" FOREIGN KEY ("attemptId") REFERENCES "Attempt"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "TimelineEvent" ADD CONSTRAINT "TimelineEvent_attemptId_fkey" FOREIGN KEY ("attemptId") REFERENCES "Attempt"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- Índice único parcial: no máximo uma tentativa ativa por usuário (ATT-02).
-- O Prisma não expressa índices parciais em schema.prisma; adicionado à mão.
CREATE UNIQUE INDEX "one_active_attempt" ON "Attempt"("userId") WHERE "status" NOT IN ('APPROVED', 'FAILED');
