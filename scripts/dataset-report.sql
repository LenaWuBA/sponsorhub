-- Phase 3 dataset verification (read-only): status distributions and validity.

-- 1. Totals.
SELECT
  (SELECT COUNT(*) FROM "Sponsor")     AS sponsors,
  (SELECT COUNT(*) FROM "Agreement")   AS agreements,
  (SELECT COUNT(*) FROM "Benefit")     AS benefits,
  (SELECT COUNT(*) FROM "Fulfillment") AS fulfillments;

-- 2. Agreement status distribution.
SELECT status, COUNT(*) FROM "Agreement" GROUP BY status ORDER BY status;

-- 3. Benefits grouped by parent agreement status (explains 100 vs 70).
SELECT a.status AS agreement_status, COUNT(*) AS benefits,
       COALESCE(SUM(b."committedUnits"), 0) AS committed_units
FROM "Benefit" b JOIN "Agreement" a ON b."agreementId" = a.id
GROUP BY a.status ORDER BY a.status;

-- 4. Fulfillment-status distribution for benefits on CONFIRMED agreements.
WITH eff AS (
  SELECT b.id, b."committedUnits", b."dueDate",
         COALESCE((SELECT SUM(f."deliveredUnits") FROM "Fulfillment" f WHERE f."benefitId" = b.id), 0) AS delivered
  FROM "Benefit" b JOIN "Agreement" a ON b."agreementId" = a.id
  WHERE a.status IN ('ACTIVE','COMPLETED')
)
SELECT CASE WHEN delivered = 0 THEN 'NOT_STARTED'
            WHEN delivered < "committedUnits" THEN 'IN_PROGRESS'
            ELSE 'COMPLETED' END AS fulfillment_status,
       COUNT(*) AS benefits,
       SUM(CASE WHEN "dueDate" < CURRENT_DATE AND delivered < "committedUnits" THEN 1 ELSE 0 END) AS overdue_flags
FROM eff GROUP BY 1 ORDER BY 1;

-- 5. Global integrity re-checks (all must be zero).
SELECT
  (SELECT COUNT(*) FROM "Fulfillment" f JOIN "Benefit" b ON f."benefitId" = b.id
    WHERE f."deliveredUnits" <= 0 OR b."committedUnits" <= 0) AS positive_quantity_violations,
  (SELECT COUNT(*) FROM "Agreement" WHERE "amount" < 0 OR "startDate" > "endDate") AS agreement_violations,
  (SELECT COUNT(*) FROM "Fulfillment" WHERE "deliveryDate" > CURRENT_DATE) AS future_deliveries,
  (SELECT COUNT(*) FROM "Benefit" b WHERE b."committedUnits" < (
     SELECT COALESCE(SUM(f."deliveredUnits"),0) FROM "Fulfillment" f WHERE f."benefitId" = b.id)) AS over_deliveries,
  (SELECT COUNT(*) FROM "Fulfillment" f JOIN "Benefit" b ON f."benefitId" = b.id JOIN "Agreement" a ON b."agreementId" = a.id
    WHERE a.status IN ('DRAFT','CANCELLED')) AS draft_cancelled_deliveries;
