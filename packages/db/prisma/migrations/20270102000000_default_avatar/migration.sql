ALTER TABLE "UserProfile" ALTER COLUMN "avatarUrl" DROP DEFAULT;
UPDATE "UserProfile" SET "avatarUrl" = NULL WHERE "avatarUrl" = 'https://djitwkagdqgbhanenonk.supabase.co/storage/v1/object/public/aws-lab-quest/avatars/49f46e8c-1062-4a9d-adbd-f92027e75e31.jpg';
