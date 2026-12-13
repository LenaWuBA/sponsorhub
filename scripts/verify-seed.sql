-- SponsorHub seed verification queries (read-only).
SELECT
  (SELECT COUNT(*) FROM "Sponsor")      AS sponsors,
  (SELECT COUNT(*) FROM "Agreement")    AS agreements,
  (SELECT COUNT(*) FROM "Benefit")      AS benefits,
  (SELECT COUNT(*) FROM "Fulfillment")  AS fulfillments;

-- Benefits whose total delivered units exceed the committed quantity (must be 0).
SELECT COUNT(*) AS over_delivered_benefits
FROM "Benefit" b
WHERE b."committedUnits" < (
  SELECT COALESCE(SUM(f."deliveredUnits"), 0) FROM "Fulfillment" f WHERE f."benefitId" = b.id
);

-- Deliveries attached to DRAFT / CANCELLED agreements (must be 0).
SELECT COUNT(*) AS invalid_draft_cancelled_deliveries
FROM "Fulfillment" f
JOIN "Benefit" b   ON f."benefitId" = b.id
JOIN "Agreement" a ON b."agreementId" = a.id
WHERE a.status IN ('DRAFT', 'CANCELLED');

-- Deliveries with a future delivery date (must be 0).
SELECT COUNT(*) AS future_deliveries
FROM "Fulfillment"
WHERE "deliveryDate" > CURRENT_DATE;

-- Agreement status distribution.
SELECT a.status, COUNT(*) AS agreements
FROM "Agreement" a
GROUP BY a.status
ORDER BY a.status;

-- Fulfillment status mix (committed/delivered per benefit, effective agreements).
WITH agg AS (
  SELECT b.id, b."committedUnits",
         COALESCE((SELECT SUM(f."deliveredUnits") FROM "Fulfillment" f WHERE f."benefitId" = b.id), 0) AS delivered
  FROM "Benefit" b
  JOIN "Agreement" a ON b."agreementId" = a.id
  WHERE a.status IN ('ACTIVE', 'COMPLETED')
)
SELECT
  CASE WHEN delivered = 0 THEN 'Not Started'
       WHEN delivered < "committedUnits" THEN 'In Progress'
       ELSE 'Completed' END AS fulfillment_status,
  COUNT(*) AS benefits
FROM agg
GROUP BY 1
ORDER BY 1;

-- Overdue benefits (past due, not fully delivered, on effective agreements).
SELECT COUNT(*) AS overdue_benefits
FROM "Benefit" b
JOIN "Agreement" a ON b."agreementId" = a.id
WHERE a.status IN ('ACTIVE', 'COMPLETED')
  AND b."dueDate" < CURRENT_DATE
  AND COALESCE((SELECT SUM(f."deliveredUnits") FROM "Fulfillment" f WHERE f."benefitId" = b.id), 0) < b."committedUnits";
