-- Phase 2 verification: simulate user-created data and user edits before a reseed.
INSERT INTO "Sponsor" ("id", "name", "industry", "website", "contactName", "contactEmail", "createdAt", "updatedAt")
VALUES ('user-test-sponsor-01', 'User Created Sponsor', 'Testing', 'https://www.user-created.example.com', 'Test Person', 'test@user-created.example.com', CURRENT_TIMESTAMP, CURRENT_TIMESTAMP);

UPDATE "Sponsor" SET "name" = 'Noventra Dynamics (User Edited)' WHERE "id" = 'sponsor-01';
