# Data Model

The schema (`prisma/schema.prisma`) models a strict hierarchy:
**Sponsor → Agreement → Benefit → Fulfillment**, with `Restrict` on every
parent relation (a parent with children cannot be deleted).

## Entity-relationship diagram

```mermaid
erDiagram
    SPONSOR ||--o{ AGREEMENT : has
    AGREEMENT ||--o{ BENEFIT : promises
    BENEFIT ||--o{ FULFILLMENT : "fulfilled by"

    SPONSOR {
        string id PK "cuid"
        string name UK "unique"
        string industry
        string website "nullable"
        string contactName "nullable"
        string contactEmail "nullable"
        datetime createdAt
        datetime updatedAt
    }

    AGREEMENT {
        string id PK "cuid"
        string sponsorId FK "Restrict on delete"
        string title
        enum level "PLATINUM | GOLD | SILVER | BRONZE"
        decimal amount "(12,2)"
        date startDate
        date endDate
        enum status "DRAFT | ACTIVE | COMPLETED | CANCELLED, default DRAFT"
        string notes "nullable"
        datetime createdAt
        datetime updatedAt
    }

    BENEFIT {
        string id PK "cuid"
        string agreementId FK "Restrict on delete"
        string name
        enum category "EVENT_ACCESS | THOUGHT_LEADERSHIP | BRAND_VISIBILITY | TALENT_ENGAGEMENT | COMMUNITY_ENGAGEMENT"
        enum unitType "TICKET | SEAT | SESSION | PLACEMENT | POST | BOOTH | EVENT"
        int committedUnits
        date dueDate
        datetime createdAt
        datetime updatedAt
    }

    FULFILLMENT {
        string id PK "cuid"
        string benefitId FK "Restrict on delete"
        int deliveredUnits
        date deliveryDate
        string notes "nullable"
        datetime createdAt
        datetime updatedAt
    }
```

## Relationships and integrity rules

| Relation | Cardinality | On delete | Enforced invariants (service layer) |
|----------|-------------|-----------|-------------------------------------|
| Sponsor → Agreement | 1 : N | Restrict (409) | Sponsor names are unique (409 on duplicate) |
| Agreement → Benefit | 1 : N | Restrict (409) | Benefit `dueDate` must lie within the agreement's `[startDate, endDate]` (400 on write; 409 if an agreement date change would strand due dates) |
| Benefit → Fulfillment | 1 : N | Restrict (409) | Sum of `deliveredUnits` must not exceed `committedUnits` (409); commitment reductions below delivered total are rejected (409) |

- The parent of an existing record is immutable (an agreement's sponsor, a
  benefit's agreement, and a fulfillment's benefit cannot be changed after
  creation).
- Deleting a fulfillment recalculates the parent benefit's delivered totals on
  the next read (totals are always derived, never denormalized).
- Enum fields are validated by Zod at the API boundary and by Prisma at the
  database level.

## Derived progress fields

Progress metrics are computed on read (no stored counters):

- Benefit: `deliveredUnits = Σ fulfillment.deliveredUnits`,
  `remainingUnits = committedUnits − deliveredUnits`,
  `fulfillmentRate = deliveredUnits / committedUnits`
- Agreement: totals over all its benefits
- Sponsor profile: totals over all agreements; dashboard KPIs aggregate over
  confirmed (`ACTIVE`/`COMPLETED`) agreements
