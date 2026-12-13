-- Phase 2 verification cleanup: remove simulated user data after the test.
DELETE FROM "Sponsor" WHERE "id" = 'user-test-sponsor-01';
UPDATE "Sponsor" SET "name" = 'Noventra Dynamics' WHERE "id" = 'sponsor-01';
