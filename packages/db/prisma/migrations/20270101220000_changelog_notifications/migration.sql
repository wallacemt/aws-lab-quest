ALTER TABLE "UserProfile" ADD COLUMN "changelogSeenAt" TIMESTAMP(3);

ALTER TABLE "ChangelogRelease" ADD COLUMN "emailedAt" TIMESTAMP(3);
UPDATE "ChangelogRelease" SET "emailedAt" = NOW() WHERE "emailedAt" IS NULL;
