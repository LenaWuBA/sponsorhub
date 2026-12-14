# SponsorHub — Development Prompt Log

**Project:** SponsorHub — Sponsorship Management & Fulfillment Analytics
**Working directory:** `D:\SCU MSBA\2026 Fall\Ai\Viber\final\sponsorhub`
**Encoding:** UTF-8

This log preserves the genuine development history of the project: the actual
user prompts, design review decisions, implementation actions, and verification
results. Prompts are reproduced verbatim. Testing results are recorded only for
checks that were actually executed. Each entry states whether functionality is
**planned**, **implemented**, or **implemented and verified**.

All application data used by this project is synthetic and fictional. Sponsor
names, people, contact details, and websites are invented; emails and URLs use
reserved example domains only.

---

## Phase 1 — Product Planning, Architecture, and Database Design (2026-12-12)

### Original user prompt (verbatim)

> I want to build a new standalone web application calledSponsorHub.
>
> Project subtitle:
> Sponsorship Management & Fulfillment Analytics
>
> Working directory:
> D:\SCU MSBA\2026 Fall\Ai\Viber\final\sponsorhub
>
> DEVELOPMENT ENVIRONMENT
>
> I am using Windows with PowerShell, VS Code,
> and Docker Desktop.
>
> The working directory contains spaces.
>
> Always quote absolute paths correctly when executing
> terminal commands.
>
> Prefer relative paths within the project whenever possible.
>
> Ensure that all scripts, Docker configurations,
> and development commands work correctly with Windows
> paths containing spaces.
>
> Keep the project portable. Do not hardcode
> machine-specific absolute paths into application
> code or committed configuration files.
>
> This is a new independent project.
>
> Do not modify, copy data from, or interfere with
> my existing portfolio-website project.
>
> PRODUCT CONCEPT
>
> SponsorHub is a sponsorship management and analytics
> platform designed for nonprofit organizations,
> professional associations, and event management teams.
>
> The application helps sponsorship managers manage
> sponsors, sponsorship agreements, committed benefits,
> actual benefit deliveries, and fulfillment performance
> in one centralized platform.
>
> The application should combine business operations,
> relational data management, and interactive business
> analytics in a professional B2B SaaS interface.
>
> TECHNOLOGY STACK
>
> Use the following technologies:
>
> - Next.js with App Router
> - TypeScript
> - React
> - REST API endpoints
> - Prisma ORM
> - PostgreSQL
> - Docker
> - Docker Compose
> - Tailwind CSS
> - Recharts
> - Git
> - GitHub
>
> Recommend compatible and stable dependency versions.
>
> Use TypeScript throughout the application.
>
> Keep the architecture maintainable, portable,
> and practical.
>
> APPLICATION STRUCTURE
>
> I envision four main navigation sections:
>
> 1. Dashboard
>
>    - Executive KPI cards
>    - Interactive charts
>    - Sponsor and agreement year filters
>    - Action-required table
>
> 2. Sponsors
>
>    - Create, view, edit, and delete sponsors
>    - Individual sponsor profiles
>    - Related agreements
>    - Benefit and fulfillment summaries
>
> 3. Agreements
>
>    - Create, view, edit, and delete agreements
>    - Manage committed benefits within agreements
>    - Agreement details
>    - Fulfillment progress
>
> 4. Fulfillment
>
>    - Record actual benefit deliveries
>    - View, edit, and delete delivery records
>    - Track remaining benefit commitments
>    - Display related sponsor and agreement information
>
> Sponsor Profile should be a detail page within
> the Sponsors section.
>
> Benefit management should be integrated into
> the Agreements section rather than requiring
> a separate main navigation section.
>
> DATABASE DESIGN
>
> My initial domain model consists of four entities:
>
> 1. Sponsor
>
> Suggested fields:
>
> - id
> - name
> - industry
> - website
> - contactName
> - contactEmail
> - createdAt
> - updatedAt
>
> 2. Agreement
>
> Suggested fields:
>
> - id
> - sponsorId
> - title
> - level
> - amount
> - startDate
> - endDate
> - status
> - createdAt
> - updatedAt
>
> 3. Benefit
>
> Suggested fields:
>
> - id
> - agreementId
> - name
> - category
> - unitType
> - committedUnits
> - dueDate
> - createdAt
> - updatedAt
>
> 4. Fulfillment
>
> Suggested fields:
>
> - id
> - benefitId
> - deliveredUnits
> - deliveryDate
> - notes
> - createdAt
> - updatedAt
>
> Relationships:
>
> - A sponsor may have multiple agreements.
> - An agreement belongs to one sponsor.
> - An agreement may contain multiple committed benefits.
> - A benefit belongs to one agreement.
> - A benefit may have multiple fulfillment records.
> - A fulfillment record belongs to one benefit.
>
> Review this proposed model and recommend appropriate
> fields, data types, enums, relationships, constraints,
> indexes, and deletion behavior.
>
> Use appropriate data types for monetary amounts
> and date fields.
>
> Explain how related records will remain consistent
> when parent records are edited or deleted.
>
> PRIMARY USER WORKFLOWS
>
> Workflow A: Sponsorship Agreement Management
>
> Create a sponsor, create a sponsorship agreement,
> define its committed benefits, and review the
> related agreement details.
>
> The dashboard and sponsor profile should reflect
> the newly created business records.
>
> Workflow B: Benefit Fulfillment Management
>
> Select an existing benefit, record actual delivery,
> review fulfillment progress, and update or delete
> delivery records when necessary.
>
> The dashboard, agreement details, and sponsor profile
> should reflect the resulting changes in business data.
>
> Both workflows should be efficient and easy to
> complete through the web interface.
>
> BUSINESS RULES
>
> - Sponsorship amounts must be valid and non-negative.
> - Agreement start and end dates must be consistent.
> - Committed benefit quantities must be positive integers.
> - Delivery quantities must be positive integers.
> - Total delivered quantities must not exceed the
>   committed quantity.
> - Editing a delivery record must not create
>   inconsistent fulfillment totals.
> - Reducing a committed quantity below the already
>   delivered quantity must be rejected.
> - Invalid or nonexistent relationship IDs must be rejected.
> - Invalid operations must return meaningful errors.
> - Related records must remain consistent.
> - Destructive operations must require confirmation.
>
> Recommend a safe approach to enforcing these rules
> on the server, including concurrent database updates
> that could otherwise cause over-delivery.
>
> DERIVED BUSINESS METRICS
>
> Calculate these values from actual database records:
>
> - Delivered units
> - Remaining units
> - Fulfillment rate
> - Fulfillment status
> - Overdue benefits
> - Expiring agreements
>
> Suggested calculations:
>
> Delivered Units = Sum of related fulfillment quantities
>
> Remaining Units = Committed Units - Delivered Units
>
> Fulfillment Rate = Delivered Units / Committed Units
>
> Suggested fulfillment statuses:
>
> - Not Started
> - In Progress
> - Completed
>
> Overdue should be a separate time-based risk indicator
> rather than a mutually exclusive fulfillment status.
>
> Avoid storing redundant calculated values unless
> there is a clear technical justification.
>
> DASHBOARD DESIGN
>
> The Dashboard should be the main landing page
> of the application.
>
> Propose a dashboard containing the following components.
>
> Six KPI cards:
>
> 1. Active Sponsors
> 2. Committed Sponsorship Amount
> 3. Active Agreements
> 4. Committed Benefit Units
> 5. Delivered Benefit Units
> 6. Overall Fulfillment Rate
>
> Four interactive charts:
>
> 1. Sponsorship Amount by Sponsor
>    - Bar chart
>
> 2. Committed vs. Delivered Benefits
>    - Grouped bar chart
>
> 3. Benefit Fulfillment Status
>    - Donut chart
>
> 4. Fulfillment Rate by Sponsor
>    - Horizontal bar chart
>
> Two dashboard filters:
>
> - Sponsor
> - Agreement Year
>
> An Action Required table showing:
>
> - Overdue benefits
> - Agreements approaching expiration
> - Relevant sponsor and agreement information
> - Links to the corresponding business records
>
> Define the calculation and filtering logic for each
> metric and chart.
>
> Ensure that dashboard components use consistent
> filtering rules.
>
> Consider:
>
> - Empty datasets
> - Zero denominators
> - Agreement statuses
> - Date boundaries
> - Different benefit unit types
> - Historical and future agreements
>
> Clearly distinguish committed sponsorship amounts
> from actual cash received.
>
> If different benefit unit types are aggregated,
> explain that the resulting fulfillment rate represents
> quantity-based fulfillment rather than financial value.
>
> All metrics and charts must be derived from actual
> database records rather than hardcoded frontend values.
>
> The dashboard should reflect changes after users
> create, update, or delete business records.
>
> SPONSOR PROFILE
>
> Each sponsor should have an individual detail page
> containing:
>
> - Sponsor information
> - Related sponsorship agreements
> - Committed sponsorship amounts
> - Benefit fulfillment overview
> - Committed, delivered, and remaining quantities
> - Fulfillment progress indicators
> - Related delivery history
>
> The profile should provide a useful consolidated
> view of related business data.
>
> USER EXPERIENCE
>
> Use a professional B2B SaaS design with:
>
> - Dark navy sidebar
> - Light content area
> - Consistent typography and spacing
> - Clear KPI cards
> - Interactive charts
> - Readable data tables
> - Progress bars
> - Status badges
> - Simple forms and selection controls
> - Responsive layouts
> - Loading states
> - Success feedback
> - Meaningful error messages
> - Empty states
> - Confirmation for destructive operations
>
> Use consistent visual styling across all pages.
>
> Keep common workflows efficient and minimize
> unnecessary page navigation and repetitive input.
>
> Avoid overly complicated animations or decorative
> features that do not improve usability.
>
> SYNTHETIC DATA AND PRIVACY
>
> Use entirely synthetic data created specifically
> for this independent project.
>
> Suggested fictional sponsor names:
>
> - Noventra Dynamics
> - Velmora Systems
> - Avenquill Capital
> - Lumivaro Cloud
> - Nexovelle Robotics
> - Crestovia Advisory
> - Solvanta Grid
> - Elvarion Health
> - Brivanta Labs
> - Orvexa Networks
>
> Suggested industries:
>
> - Artificial Intelligence
> - Semiconductors
> - Financial Services
> - Cloud Computing
> - Robotics
> - Consulting
> - Clean Energy
> - Healthcare Technology
> - Biotechnology
> - Cybersecurity
>
> Suggested sponsorship levels:
>
> - Platinum
> - Gold
> - Silver
> - Bronze
>
> Suggested benefit categories:
>
> - Event Access
> - Thought Leadership
> - Brand Visibility
> - Talent Engagement
> - Community Engagement
>
> Suggested fictional benefit names:
>
> - Annual Summit Passes
> - Leadership Workshop Passes
> - Executive Networking Dinner
> - Keynote Speaking Opportunity
> - Expert Panel Participation
> - Newsletter Feature
> - Social Media Spotlight
> - Website Brand Placement
> - Career Fair Booth
> - Professional Mentoring Session
> - Community Workshop
> - Volunteer Program Participation
>
> Create approximately:
>
> - 10 sponsors
> - 20 agreements across 2025, 2026, and 2027
> - 100 committed benefits
> - 150 fulfillment records
>
> These quantities are approximate and may be adjusted
> to maintain realistic and internally consistent data.
>
> Include varied sponsorship levels, agreement statuses,
> benefit categories, monetary amounts, and fulfillment
> progress.
>
> Include historical, current, and future agreements.
>
> Include completed, partially fulfilled, unfulfilled,
> and overdue benefits.
>
> Ensure that the sample dataset supports meaningful
> dashboard visualizations and filtering.
>
> Use deterministic, internally consistent seed data
> that can be reproduced without creating duplicates.
>
> Do not use or import any real organizational data,
> company logos, confidential documents, personal contact
> information, or data from previous projects.
>
> Use reserved example domains for fictional email
> addresses and websites.
>
> Use initials or simple generated visual identifiers
> instead of real company logos.
>
> Clearly label the sample dataset as fictional.
>
> Include a demo data disclaimer in the application
> and project documentation.
>
> DOCKER AND LOCAL DEVELOPMENT
>
> The application and PostgreSQL database should run
> together using Docker Compose.
>
> Use a named PostgreSQL volume to preserve database
> records across container restarts.
>
> Keep SponsorHub isolated from my existing
> portfolio-website Docker environment.
>
> Suggested configuration:
>
> - Compose project name: sponsorhub
> - Application port: 3001
> - PostgreSQL host port: 5433, only if needed
> - Database name: sponsorhub
> - Database volume: sponsorhub_pgdata
> - Application image: sponsorhub-app
>
> These are proposed settings. Verify port availability
> before implementation.
>
> Prefer internal Docker networking for database access.
>
> Do not reuse or modify existing project containers,
> images, databases, or volumes.
>
> Use environment variables for configuration.
>
> Provide safe example environment settings without
> committing actual credentials or secrets.
>
> Recommend a straightforward approach to database
> migrations, seed execution, application startup,
> and persistent storage.
>
> SCOPE CONTROL
>
> Keep this first version focused on the core
> sponsorship management and analytics workflows.
>
> Do not include:
>
> - Authentication
> - Role-based permissions
> - Payment processing
> - Automated emails
> - File uploads
> - External integrations
> - AI-generated recommendations
> - Cloud deployment
>
> Prioritize reliability, usability, data integrity,
> and maintainability over feature quantity.
>
> PRODUCT WALKTHROUGH
>
> The finished application should be easy to demonstrate
> in a recorded walkthrough with a strict 10-minute limit.
>
> Design the workflows so that I can efficiently
> demonstrate the following within approximately
> 9 minutes:
>
> - Product purpose and intended users
> - Dashboard overview
> - Sponsor and agreement creation
> - Committed benefit creation
> - Fulfillment record creation, editing, and deletion
> - Rejection of an invalid over-delivery operation
> - Updated dashboard and sponsor profile metrics
> - System architecture and database relationships
> - API and database implementation
> - Docker configuration and data persistence
> - Database migrations and seed data
> - Development decisions and testing results
>
> The walkthrough should primarily use:
>
> - Web browser
> - VS Code
> - Windows PowerShell
>
> Avoid workflows that require excessive page switching,
> repetitive data entry, or complicated setup.
>
> Provide a useful synthetic dataset so the dashboard
> is already populated when the application starts
> after seeding.
>
> DEVELOPMENT APPROACH
>
> I want to develop this project incrementally,
> reviewing each major implementation stage before
> moving to the next.
>
> Proposed development stages:
>
> Phase 1:
> Product planning, architecture, and database design.
>
> Phase 2:
> Project initialization, TypeScript configuration,
> Docker, Prisma, migrations, and seed data.
>
> Phase 3:
> Backend APIs, CRUD operations, and business rules.
>
> Phase 4:
> Frontend pages and core business workflows.
>
> Phase 5:
> Dashboard, sponsor profiles, and UI refinement.
>
> Phase 6:
> Testing, bug fixes, persistence verification,
> and clean-environment validation.
>
> Phase 7:
> Documentation, diagrams, development history,
> Git commits, and GitHub publication.
>
> Starting from the implementation phase, maintain
> an accurate PROMPT_LOG.md using UTF-8 encoding.
>
> Preserve actual prompts, design decisions,
> user feedback, testing results, and revisions.
>
> Do not fabricate development history or testing results.
>
> Keep a clear distinction between planned,
> implemented, and verified functionality.
>
> PHASE 1 TASK
>
> Before implementing anything, present a proposed
> product and technical design covering:
>
> 1. Application scope and intended users.
>
> 2. Recommended page structure and navigation.
>
> 3. Database schema proposal and relationships.
>
> 4. Business rules and server-side validation strategy.
>
> 5. API endpoint design.
>
> 6. System architecture and data flow.
>
> 7. Dashboard calculations and filtering strategy.
>
> 8. Synthetic seed data design.
>
> 9. Docker and Windows development configuration.
>
> 10. Proposed project folder structure.
>
> 11. Incremental implementation plan.
>
> 12. Testing strategy and acceptance checks.
>
> 13. Technical risks and design trade-offs.
>
> 14. Proposed product walkthrough structure.
>
> Include proposed system architecture and entity
> relationship diagrams using Mermaid.
>
> Identify any unnecessary complexity and recommend
> simplifications where appropriate.
>
> Clearly explain any changes you recommend to my
> initial product design.
>
> Do not write application code yet.
>
> Do not install dependencies.
>
> Do not initialize the project or database.
>
> Do not create or modify files.
>
> Do not start or stop Docker containers.
>
> Do not commit or push anything.
>
> Present your proposed plan for my review and
> wait for my approval before implementation.

### Phase 1 deliverable (summary)

A 14-section design proposal was delivered in chat (no files created, per
instructions). Key proposals:

- Four-model schema (Sponsor, Agreement, Benefit, Fulfillment) with enums for
  level/status/category/unitType, `Decimal(12,2)` money, `DATE` columns,
  unique `Sponsor.name`, FK and query indexes.
- Shared service layer used by both REST route handlers and Server Components;
  Zod validation; transactional `SELECT ... FOR UPDATE` row locking to prevent
  over-delivery races.
- Dashboard driven by a single filter rule (sponsor + agreement year), with
  defined KPI/chart/action-required logic, quantity-based fulfillment labeling,
  and zero-denominator empty states.
- Deterministic synthetic seed (10 sponsors / 20 agreements / ~100 benefits /
  ~150 fulfillments), fictional data on example.com domains.
- Docker Compose isolation: project name `sponsorhub`, ports 3001/5433,
  named volume `sponsorhub_pgdata`, image `sponsorhub-app`.
- Seven-phase incremental plan with per-phase acceptance gates.

Status: **planned** (approved with refinements below).

---

## Phase 1 Design Review — Decisions (2026-12-12)

The user approved the overall product concept, architecture, four-model
database design, navigation structure, dashboard, and incremental development
approach, subject to the following refinements (verbatim):

> 1. DELETE BEHAVIOR
>
> Use restrictive deletion for parent business records.
>
> - A sponsor with related agreements cannot be deleted.
> - An agreement with related benefits cannot be deleted.
> - A benefit with related fulfillment records cannot
>   be deleted.
> - Fulfillment records can be deleted after confirmation.
>
> Allow deletion of parent records when they have no
> dependent records.
>
> Return meaningful conflict errors when deletion
> is blocked.
>
> Do not silently cascade-delete business history.
>
> 2. AGREEMENT YEAR FILTER
>
> Use the year of the agreement start date rather
> than date-range overlap.
>
> Label the filter "Agreement Start Year" to make
> its meaning clear.
>
> Do not count the full value of a cross-year agreement
> in multiple annual reporting periods.
>
> Revenue recognition and annual financial allocation
> are outside the current scope.
>
> 3. INDUSTRY AND UNIT TYPES
>
> Use a validated free-text field for Sponsor.industry
> so users are not restricted to the fictional seed
> industries.
>
> Keep enums for sponsorship level, agreement status,
> benefit category, and benefit unit type.
>
> Use these benefit unit types:
>
> - TICKET
> - SEAT
> - SESSION
> - PLACEMENT
> - POST
> - BOOTH
> - EVENT
>
> Social Media Spotlight should use POST.
>
> Volunteer Program Participation should use EVENT.
>
> 4. DELIVERY DATES AND EXPIRATION
>
> Keep the rule that actual delivery dates cannot
> be in the future.
>
> Use a 60-day window for agreements approaching
> expiration.
>
> Define calendar-date handling consistently across
> the API, database, dashboard, and user interface.
>
> Prevent timezone-related date shifts.
>
> 5. DASHBOARD METRIC DEFINITIONS
>
> Refine the proposed dashboard metric definitions.
>
> Active Sponsors:
> Distinct sponsors with at least one agreement
> that is currently effective.
>
> Active Agreements:
> Agreements with ACTIVE status whose start and end
> dates include the current calendar date.
>
> Committed Sponsorship Amount:
> Sum of confirmed agreement amounts, excluding
> DRAFT and CANCELLED agreements.
>
> Committed Benefit Units:
> Sum of committed quantities belonging to confirmed
> agreements.
>
> Delivered Benefit Units:
> Sum of fulfillment quantities belonging to those
> same benefits.
>
> Overall Fulfillment Rate:
> Delivered units divided by committed units.
>
> Show N/A when the denominator is zero.
>
> Apply sponsor and agreement-start-year filters
> consistently.
>
> Clearly document which agreement statuses are
> included in each metric.
>
> Do not treat draft agreements as confirmed
> sponsorship commitments.
>
> Use consistent rules for all dashboard charts,
> sponsor profiles, and action-required items.
>
> Exclude draft and cancelled agreements from
> operational overdue alerts.
>
> Clearly label mixed-unit fulfillment metrics as
> quantity-based rather than financial-value-based.
>
> Use database-derived metrics, never hardcoded
> dashboard values.
>
> 6. SAFE AND NON-DESTRUCTIVE SEED DATA
>
> This is an important requirement.
>
> Do not implement the normal seed script using
> deleteMany or database reset operations.
>
> Running the seed script again must not delete
> or overwrite user-created business records.
>
> Use deterministic IDs and a non-destructive,
> idempotent insertion or upsert strategy.
>
> Preserve existing user edits to seeded records
> where practical.
>
> Keep all fictional data internally consistent.
>
> Ensure that:
>
> - All relationships are valid.
> - Delivery quantities never exceed commitments.
> - Delivery dates are valid.
> - Draft and future agreements do not contain
>   inconsistent actual delivery records.
> - Historical and current agreements support
>   meaningful dashboard visualizations.
>
> Do not automatically reset or reseed the database
> when containers restart.
>
> If a destructive demo-reset command is useful,
> keep it separate from normal startup and seeding,
> and clearly document its destructive behavior.
>
> Use entirely synthetic data, fictional sponsor
> names, and reserved example domains.
>
> Do not import any data from previous projects.
>
> 7. DATABASE INTEGRITY
>
> Keep the four-model relational structure.
>
> Use Prisma migrations to create the schema.
>
> In addition to Zod validation, add appropriate
> PostgreSQL CHECK constraints through the migration
> for simple database-level invariants, including:
>
> - Non-negative agreement amounts
> - Positive committed quantities
> - Positive delivered quantities
> - Valid agreement date ordering
>
> Use Decimal for monetary values.
>
> Avoid floating-point arithmetic for financial
> calculations.
>
> Retain the transaction and row-lock strategy for
> preventing over-delivery.
>
> Ensure that all relevant mutation paths use
> consistent concurrency protection, including:
>
> - Creating fulfillment records
> - Editing fulfillment records
> - Deleting fulfillment records
> - Changing committed benefit quantities
>
> Prefer keeping the parent benefit relationship
> immutable when editing an existing delivery record,
> unless there is a strong reason to support moving
> deliveries between benefits.
>
> 8. API AND ARCHITECTURE
>
> Retain the shared service layer and REST API design.
>
> Core browser-based CRUD operations and dashboard
> filtering should demonstrate a clear API-backed
> data flow.
>
> React UI
>   -> REST API
>   -> Validation and Business Logic
>   -> Prisma
>   -> PostgreSQL
>
> Server Components may reuse server-side services
> where appropriate.
>
> Keep database access and Prisma imports on the
> server only.
>
> The final architecture diagram must accurately
> represent the implemented data flow.
>
> Keep the architecture simple enough to explain
> during a short technical walkthrough.
>
> 9. DOCKER AND DEPENDENCIES
>
> Before selecting exact dependency versions,
> verify compatibility and known security concerns.
>
> Use compatible stable versions of Next.js, React,
> TypeScript, Prisma, PostgreSQL, Tailwind CSS,
> Recharts, Zod, and the testing tools.
>
> Commit the package lockfile.
>
> Ensure that the Docker runtime includes everything
> needed for Prisma Client, migration deployment,
> and documented seed execution.
>
> Exclude real environment files, secrets, local
> database artifacts, node_modules, .next, and Git
> metadata from the Docker build context as appropriate.
>
> Keep safe example environment settings in
> .env.example.
>
> Use internal Docker networking for PostgreSQL.
>
> Only expose a PostgreSQL host port if needed
> for the documented development workflow.
>
> Verify port availability.
>
> Keep all SponsorHub Docker resources isolated
> from my existing portfolio-website project.
>
> Never stop, modify, or delete unrelated containers,
> images, databases, or volumes.
>
> 10. WINDOWS WORKING DIRECTORY
>
> Use this exact project directory:
>
> D:\SCU MSBA\2026 Fall\Ai\Viber\final\sponsorhub
>
> Verify the current working directory before
> creating files.
>
> The path contains spaces.
>
> Quote absolute paths correctly and prefer
> relative project paths.
>
> Do not create an additional nested sponsorhub
> directory inside this project directory.
>
> Do not hardcode my machine-specific absolute path
> into application code or committed configuration.
>
> 11. PRODUCT WALKTHROUGH
>
> Keep the finished product suitable for a strict
> 10-minute recorded walkthrough.
>
> Target approximately 9 minutes, leaving a buffer
> for startup and container operations.
>
> Keep the dashboard visually professional but
> efficient to demonstrate.
>
> A single sponsor, one agreement, one committed
> benefit, and a few delivery operations should
> be sufficient to demonstrate both core workflows.
>
> Reserve sufficient walkthrough time for:
>
> - Architecture and ERD
> - TypeScript implementation
> - REST API and Prisma
> - PostgreSQL verification
> - Docker and named-volume persistence
> - Migrations and seed data
> - Actual development decisions and testing
>
> Do not require destructive reseeding during
> the walkthrough.
>
> 12. DEVELOPMENT HISTORY
>
> Initialize PROMPT_LOG.md using UTF-8 encoding.
>
> Include the actual Phase 1 prompt, the design
> review decisions, and this Phase 2 prompt.
>
> Preserve genuine development history and
> testing evidence.
>
> Do not invent or reconstruct missing prompts
> as if they were original messages.
>
> Clearly distinguish planned, implemented,
> and verified functionality.

These decisions are binding for all later phases. Highlights incorporated into
the schema and seed during Phase 2:

| Decision | Implementation effect |
|---|---|
| Restrictive deletion | `onDelete: Restrict` on all parent-child relations |
| Agreement Start Year filter | Filters by year of `startDate` (implemented in Phase 5) |
| Free-text industry | `Sponsor.industry` is a plain validated string |
| Unit type enum | TICKET, SEAT, SESSION, PLACEMENT, POST, BOOTH, EVENT |
| Delivery date rule | `deliveryDate` <= today (enforced in service layer, Phase 3) |
| Non-destructive seed | Deterministic IDs + create-only upserts, no `deleteMany` |
| CHECK constraints | Added to the initial migration SQL |
| Immutable benefit relation | Fulfillment PATCH will not accept `benefitId` changes (Phase 3) |

---

## Phase 2 — Project Init, Docker, Prisma, Migrations, Seed Data (2026-12-12/13)

### Original user prompt (key directives, verbatim)

> PHASE 2 AUTHORIZATION
>
> You may now proceed with Phase 2 only.
>
> Phase 2 should include:
>
> - Verify the working directory and environment.
> - Check Node.js, npm, Git, and Docker availability.
> - Check the proposed application and database ports.
> - Initialize the standalone Next.js TypeScript project.
> - Configure Tailwind CSS and the required dependencies.
> - Initialize Git locally.
> - Create the four-model Prisma schema.
> - Create and apply the initial database migration.
> - Implement the non-destructive synthetic seed script.
> - Create Dockerfile and Docker Compose configuration.
> - Configure environment variables and safe examples.
> - Configure .gitignore and .dockerignore.
> - Initialize PROMPT_LOG.md.
> - Create a minimal application landing page and
>   health endpoint for startup verification.
>
> Perform actual verification of:
>
> 1. TypeScript project initialization.
> 2. Dependency installation.
> 3. Prisma schema validation.
> 4. Migration deployment.
> 5. Database connectivity.
> 6. Synthetic seed record counts.
> 7. Seed idempotency.
> 8. Preservation of user-created records after reseeding.
> 9. Docker application and database startup.
> 10. Named-volume configuration.
> 11. Application health endpoint.
> 12. Windows path compatibility.
> 13. Isolation from my existing portfolio project.
>
> If any verification fails, investigate and resolve
> the issue before reporting completion.
>
> At the end of Phase 2, provide a concise report
> containing:
>
> - Files created
> - Exact dependency versions
> - Final database schema
> - Migration details
> - Seed record counts
> - Docker configuration and resource names
> - Application URL
> - Commands executed
> - Actual verification results
> - Any unresolved issues or design changes
>
> Do not claim that a test passed unless it was
> actually executed successfully.
>
> Do not implement the complete business APIs,
> dashboard, or CRUD user interface yet.
>
> Do not push anything to GitHub yet.
>
> Stop after Phase 2 and wait for my review
> before proceeding to Phase 3.

### Implementation log (actual commands and results)

| # | Action | Result |
|---|---|---|
| 1 | Environment check: `node --version`, `npm --version`, `git --version`, `docker --version`, `docker compose version` | Node v26.13.0, npm 11.20.0, git 2.55.0.windows.3, Docker 29.9.3, Compose v5.7.0 |
| 2 | Docker daemon check | Initially not running; started Docker Desktop; daemon confirmed (ServerVersion 29.9.3) |
| 3 | Port availability: 3001, 5433 | Both free (no listening sockets found) |
| 4 | Working directory check | `D:\SCU MSBA\2026 Fall\Ai\Viber\final\sponsorhub` existed and was empty; no nested directory created |
| 5 | Existing Docker resource survey (isolation baseline) | Pre-existing: containers `portfolio-website-app-1`, `portfolio-website-db-1`; volumes `portfolio_appdata`, `portfolio_pgdata`; network `portfolio-website_default`. Never touched. |
| 6 | Scaffold: `npx --yes create-next-app@15 . --ts --tailwind --eslint --app --src-dir --import-alias "@/*" --use-npm --turbopack --yes` | Next.js app created in project root (326 packages) |
| 7 | Install: `npm i @prisma/client@^6 zod@^3`; `npm i -D prisma@^6 tsx@^4` | Prisma 6.19.3, Zod 3.25.76 (later upgraded to 4.6.7), tsx 4.23.16 |
| 8 | Wrote `prisma/schema.prisma` (4 models, 4 enums, Restrict FKs, Decimal(12,2), @db.Date, indexes) | `npx prisma -v` OK; engines present |
| 9 | Started DB: `docker compose up -d db` | `sponsorhub-db` running (postgres:17-alpine); volume `sponsorhub_pgdata` and network `sponsorhub_default` created |
| 10 | `npx prisma migrate dev --create-only --name init`; appended 4 CHECK constraints to `migration.sql`; `npx prisma migrate dev` | Migration `20261213055908_init` applied; Prisma Client generated |
| 11 | Verified CHECK constraints via psql | All 4 constraints present; `amount` = numeric, dates = date |
| 12 | Wrote `prisma/seed.ts` (deterministic, non-destructive) | First run: 10/20/100/80 records — fulfillment count below target |
| 13 | Adjusted fulfillment record-splitting logic twice; each adjustment followed by `npx prisma migrate reset --force` (the documented destructive reset command; used only while the database contained no user data) + reseed | Final: 10 sponsors / 20 agreements / 100 benefits / 155 fulfillments; rerun produced identical counts |
| 14 | Seed consistency queries (`scripts/verify-seed.sql`) | 0 over-delivered benefits, 0 deliveries on DRAFT/CANCELLED agreements, 0 future delivery dates; agreement mix 4 DRAFT / 7 ACTIVE / 7 COMPLETED / 2 CANCELLED; fulfillment mix 48 Completed / 16 In Progress / 6 Not Started; 22 overdue benefits |
| 15 | Preservation test (`scripts/preservation-test-setup.sql`): inserted `user-test-sponsor-01` + renamed seeded `sponsor-01`, ran `npm run db:seed`, re-queried | User-created sponsor survived the reseed (11 sponsors); user edit to seeded record preserved; fulfillment count unchanged. First attempt of the test INSERT failed due to a bug in the test SQL itself (omitted `updatedAt`); fixed the test script and re-ran successfully |
| 16 | Cleanup of preservation-test records (`scripts/preservation-test-cleanup.sql`) | Test sponsor deleted; seeded name restored |
| 17 | Wrote `src/lib/db.ts` (Prisma singleton), `src/app/api/health/route.ts`, minimal landing page `src/app/page.tsx`, updated `layout.tsx` metadata | `npm run lint` clean (after removing one unused helper); `npm run build` succeeded |
| 18 | Security review: `npm audit` (7 findings) | Upgraded `zod` to 4.6.7 (fixes a high-severity advisory in the input-validation library); added npm `overrides` for `postcss@^8.5.35` (fixes advisories in the PostCSS copy bundled inside Next 15). Remaining 4 findings are dev-only `prisma` CLI dependency chains (`deepmerge-ts`, `effect`) whose only fix is the breaking Prisma 7 upgrade — accepted as a documented dev-only risk, revisit in Phase 6 |
| 19 | `npx prisma generate` + `npx tsx scripts/count-check.ts` after dependency changes | Local Prisma Client works: 10/20/100/155 |
| 20 | `docker compose up -d --build` | Image `sponsorhub-app` built (node:22-alpine; `npm ci`, `prisma generate`, `next build` inside image); `sponsorhub-app` started after `sponsorhub-db` reported healthy |
| 21 | Health + page checks | `GET http://localhost:3001/api/health` returned `{"status":"ok","service":"sponsorhub","database":"connected",...}`; landing page returned HTTP 200 |
| 22 | Persistence test: inserted `persistence-marker` sponsor, `docker compose down`, `docker compose up -d`, re-queried | Marker record and all seed data survived full container recreation via the `sponsorhub_pgdata` named volume; health endpoint OK after restart; marker then removed |
| 23 | Git initialization | Repo-local identity set as `SponsorHub Dev <sponsorhub-dev@users.noreply.github.com>` (per user choice); initial commit `16d0f9b` (32 files, includes lockfile, excludes `.env`); follow-up commit `557bd3f` adds `.gitattributes` |

### Phase 2 verification matrix (actually executed)

| # | Required verification | Method | Result |
|---|---|---|---|
| 1 | TypeScript project initialization | create-next-app scaffold + `npm run build` (type checking) | PASS |
| 2 | Dependency installation | `npm install` runs (326 + 45 packages); `npm run lint`, `npm run build` | PASS |
| 3 | Prisma schema validation | `npx prisma migrate dev` (validates schema), `npx prisma -v` | PASS |
| 4 | Migration deployment | `npx prisma migrate dev` applied `20261213055908_init` incl. CHECK constraints | PASS |
| 5 | Database connectivity | psql queries + health endpoint `database: connected` | PASS |
| 6 | Synthetic seed record counts | `scripts/verify-seed.sql`: 10 sponsors / 20 agreements / 100 benefits / 155 fulfillments | PASS |
| 7 | Seed idempotency | Seed executed 4+ times total; identical counts each rerun; no duplicates | PASS |
| 8 | Preservation of user-created records after reseeding | Setup script + reseed + verification query + cleanup | PASS |
| 9 | Docker app + DB startup | `docker compose up -d --build`; both containers Up; app starts after DB healthcheck | PASS |
| 10 | Named-volume configuration | `docker volume ls` shows `sponsorhub_pgdata`; data survived `compose down`/`up` | PASS |
| 11 | Application health endpoint | `GET /api/health` returned status ok / database connected (before and after restart) | PASS |
| 12 | Windows path compatibility | All commands executed against the space-containing path with quoting; relative paths used inside the project | PASS |
| 13 | Isolation from portfolio project | `docker ps` before/after: only `sponsorhub-*` resources added; `portfolio-website-*` containers remained Up/healthy and untouched | PASS |

### Notes and open items for Phase 3

- npm deprecation warning: `package.json#prisma` seed config is deprecated for
  Prisma 7; acceptable while pinned to Prisma 6. Migrate to `prisma.config.ts`
  if/when Prisma is upgraded.
- `PROMPT_LOG.md` initially failed to generate in one shot due to a tooling
  message-size limit; it was written in two parts (this file is complete).
- Phase 3 must implement: Zod 4 schemas, service layer with transactional
  `FOR UPDATE` locking on all fulfillment mutations and committed-unit changes,
  restrictive-delete conflict handling (meaningful 409 errors), and the REST
  API contract from the approved design. Recharts and Vitest installation are
  deferred to Phases 3/5 where they are first used.


---

## Phase 3 — Backend API, Services, Business Rules, Analytics, Testing (2026-12-13)

### Original user prompt (key directives, verbatim)

> PHASE 3 OBJECTIVE
>
> Implement the backend API, shared service layer,
> server-side validation, transactional business
> rules, relational queries, and dashboard analytics.
>
> Keep business logic separate from presentation
> components so that it can be tested independently
> and reused by the frontend.
>
> [... Sections 1-14 as received: shared backend architecture; sponsor API;
> agreement API; benefit API; fulfillment API; transactional business rules;
> shared derived metrics; dashboard API; sponsor profile and agreement details;
> synthetic data verification; automated testing (areas A-F); Docker and
> environment verification; development history; phase 3 completion report.]
>
> PHASE BOUNDARY
>
> Implement Phase 3 only.
>
> Do not build the complete frontend pages,
> forms, charts, or dashboard user interface yet.
>
> Do not publish the repository to GitHub yet.
>
> Do not destructively reset the normal database.
>
> Stop after Phase 3 and wait for my review
> before proceeding to Phase 4.

### Implementation decisions

- **Architecture:** thin route handlers -> shared services (`src/lib/services/*`)
  -> Prisma. Zod schemas centralized in `src/lib/validation.ts`. Consistent
  error contract via `src/lib/api.ts` (`ApiError`, `handleApiError`,
  `parseJsonBody`); Prisma errors mapped (P2002 -> 409, P2003 -> 409,
  P2025 -> 404); unexpected errors logged server-side only, never exposed.
- **Metrics:** pure functions in `src/lib/metrics.ts` (delivered, remaining,
  rate with null = N/A, statuses, overdue, effective, expiring, UTC-day date
  handling). Reused by every service; no stored redundant columns.
- **Concurrency:** every fulfillment create/update/delete and every committed-
  units change runs in an interactive transaction that first locks the benefit
  row via parameterized `SELECT ... FOR UPDATE`, then aggregates and validates.
- **Immutable parents:** `benefitId` on fulfillment and `agreementId` on
  benefit are intentionally absent from PATCH schemas.
- **Documented date rule:** benefit due dates must fall within the parent
  agreement period on create/edit; agreement dates may be edited afterwards
  (existing records are not invalidated, matching the "no unnecessary
  restrictions" directive).
- **Deliveries on completed agreements** remain correctable (edit/delete) by
  design; creation is blocked only for DRAFT/CANCELLED agreements.
- **Dashboard:** single filter rule (sponsor + Agreement Start Year);
  confirmed = ACTIVE or COMPLETED; KPIs, 4 charts (2nd by benefit category),
  action-required (overdue + 60-day expiring), N/A rate as null, quantity-based
  labeling in the response `meta.note`.
- **Seed guard (sec. 10):** reruns check each candidate fulfillment against
  the CURRENT benefit commitment and agreement status; conflicting records are
  skipped with a report instead of overwriting user modifications. The PRNG
  date draw happens unconditionally per candidate so the plan is independent
  of database state (a state-dependence bug was found and fixed; see errors
  below). Distributions and integrity verified via `scripts/dataset-report.sql`.
- **Tests:** Vitest 3.2.7 against the ISOLATED `sponsorhub_test` database
  (host port 5433), migrations applied by `tests/global-setup.ts`, truncated
  per test by `tests/setup.ts` with a hard guard that refuses to run against
  anything but `sponsorhub_test`. Run with `npm test`.

### Errors encountered and fixed (genuine)

1. Zod 4 optional-wrapper order made optional fields reject undefined
   -> moved `.optional()` inside `z.preprocess`.
2. Vitest global setup required a default export -> refactored.
3. Parallel test files truncated each other's data -> `fileParallelism: false`.
4. `Prisma.Decimal` addition used `+` -> replaced with `.add()`/Decimal APIs.
5. Dashboard amount chart sorted by string -> sorts by Decimal now.
6. Seed PRNG stream became database-state-dependent after the guard edit
   (date draw after kept/skip checks) -> date draw moved before all skip
   branches; fresh and rerun plans now both produce exactly 155 records
   (verified on both databases).
7. Windows PowerShell 5.1 lacks `-SkipHttpErrorCheck` for live smoke tests
   -> used a try/catch response-reader helper.
8. A transient Docker build RPC failure left the old image running -> explicit
   `docker compose build` + `up -d`; re-verified.

### Phase 3 verification results (actually executed)

- `npx tsc --noEmit`: PASS (no errors).
- `npm run lint`: PASS (0 problems).
- `npm run build`: PASS.
- `npm test`: PASS - 51/51 tests in 6 files
  (crud 10, validation 15, fulfillment-rules 3, concurrency 5, dashboard 2,
  integrity 13 - counts by test, including the 20-unit lifecycle, concurrent
  over-delivery rejection, commitment-reduction races, dashboard fixtures with
  hand-computed expectations, CHECK/FK/database-level integrity).
- Seed guard test (test DB): deleted `fulfillment-001` + reduced
  `benefit-001` commitment 9 -> 6, reseeded: record skipped with report,
  delivered stayed 6 <= 6, no over-delivery. PASS.
- Dataset report (real DB): 10/20/100/155; benefits: 70 on confirmed
  agreements (48 COMPLETED / 16 IN_PROGRESS / 6 NOT_STARTED; 22 overdue) and
  30 on DRAFT/CANCELLED (excluded from statuses by design); all integrity
  checks zero. PASS.
- Docker: image rebuilt, app + db healthy, `/api/health` OK, live API smoke
  tests: sponsor 201, agreement 201, benefit 201, fulfillment 201, progress
  10/20 = 0.5, over-delivery 409 with message, sponsor-with-agreement delete
  409, cleanup deletes 200. Real DB restored to 10/20/100/155. PASS.
- Isolation: portfolio-website containers remained untouched throughout.

### Remaining limitations (for Phase 4+)

- No HTTP-level integration tests yet (services tested directly); route
  handlers are thin wrappers over the tested services.
- Vitest run inside the app container is possible (dev deps included) but the
  documented flow runs tests from the host; will be revisited in Phase 6
  clean-environment validation.

---

## Phase 4+5 (combined) — Complete Frontend: Pages, Forms, Charts, Dashboard (2026-12-13)

### Original user prompt (key directives, as received)

> PHASE 4 OBJECTIVE (combined with Phase 5 by user approval)
>
> Build the complete frontend for SponsorHub on top of the
> approved Phase 3 backend.
>
> [Sections as received: design system and layout; sponsors list,
> detail, create, edit; agreements list, detail with benefit
> management, create, edit; fulfillment log with record/edit/delete
> delivery; dashboard with KPIs and charts; filters as URL state;
> forms with client validation mirroring server rules; confirm
> dialogs for destructive actions; toasts for feedback; loading
> states; charts with a small chart library only if needed.]
>
> Build Phases 4 and 5 together in this pass. Do not push to
> GitHub. Do not destructively reset the normal database. Stop
> after Phase 4+5 and wait for review.

### Implementation decisions

- **Rendering split:** pages are React Server Components that call
  the Phase 3 services directly (no HTTP hop for reads); all
  mutations from the browser go through the REST API via a small
  `apiFetch` client (`src/lib/client.ts`) followed by
  `router.refresh()`.
- **No metric duplication:** every number, badge, and progress bar
  comes from service DTOs / shared metrics (`metrics.ts`); the
  frontend renders values, it never recomputes business rules.
- **URL-based filters:** dashboard (year), agreements (sponsor,
  start year, status, level), and fulfillment (sponsor, agreement,
  benefit) live in query params via small client components
  (`DashboardFilters`, `AgreementFilters`, `FulfillmentFilters`);
  lists are server-rendered from those params. Fulfillment filters
  are dependent: sponsor narrows agreements, agreement narrows
  benefits.
- **UI kit** (`src/components/ui.tsx`): Card, PageHeader, Button,
  LinkButton, Field/Input/Textarea/Select/FormError, Badge tones,
  Level/AgreementStatus/FulfillmentStatus/Overdue badges,
  ProgressBar, Avatar, EmptyState, Table primitives; shared label
  maps and formatters in `src/lib/format.ts`.
- **Modals and confirmation:** single `Modal` base, `ConfirmDialog`
  for destructive actions (delete sponsor/agreement/benefit with
  restriction-aware messaging; delete delivery explains that the
  progress decreases), benefit and delivery forms as modal flows.
- **Record Delivery UX:** a `RecordDeliveryButton` +
  `RecordDeliveryModal` used from both the agreement detail page
  and the global Fulfillment page; benefits are listed with
  remaining capacity (optionally grouped by
  "Sponsor — Agreement" on the Fulfillment page); draft/cancelled
  agreements are excluded with explanatory copy.
- **Charts:** `recharts` (the only new dependency) for amount by
  sponsor (bar), committed vs delivered (grouped bar), status
  distribution (donut), and rate by sponsor (bar); dashboard
  filters slice all charts and KPIs; chart 1 top 10; rate axis
  capped at 100%; N/A-safe.
- **Feedback:** toast provider in the root layout; `loading.tsx`
  route-level skeleton; client forms mirror server Zod rules for
  fast feedback and surface server field errors returned by the
  API.
- **PageHeader description** typed as `ReactNode` (agreement details
  renders badges in the subtitle).

### Bugs found and fixed during Phase 4+5

1. `BenefitModalLauncher` (uses `useState`) lived inside the server
   component file for agreement details -> Next build failed with
   "useState only works in Client Components" -> moved to
   `src/components/benefits/BenefitModalLauncher.tsx` with
   `"use client"`.
2. Duplicate `BenefitModal` import in the agreement details page
   after the extraction -> removed the mid-file import block
   (imports hoisted to the top).
3. `LinkButton` missing from the Fulfillment page imports ->
   added.
4. Unused `lockedSponsor` prop in `AgreementForm` (lint warning) ->
   removed; sponsor preselection uses the URL param instead.

### Phase 4+5 verification results (actually executed)

- `npx tsc --noEmit`: PASS (no errors).
- `npm run lint`: PASS (0 problems).
- `npm run build`: PASS (all routes compiled, including
  /fulfillment; First Load JS shared 127 kB).
- `npm test`: PASS - 51/51 tests in 6 files. (One earlier run
  reported 8 transient failures with no assertion output; two
  immediate reruns passed 51/51 both times, indicating an
  environment flake rather than a product issue.)
- Docker: image rebuilt (`docker compose build` + `up -d`); app and
  db healthy; portfolio-website containers untouched.
- Live page verification (HTTP 200 + expected server-rendered
  content, via curl reading the full streamed response): 13/13 PASS
  covering dashboard (KPI labels + seeded sponsor name), sponsors
  list/detail/new/edit, agreements list/detail/new/edit, and
  fulfillment unfiltered + sponsor/agreement/benefit-filtered.
  Initial expectation mismatches were my own wrong test strings
  (hallucinated sponsor names, wrong label casing), not app bugs;
  corrected expectations all pass.
- Workflow A (live, through the API + page checks): sponsor 201 ->
  agreement 201 -> benefit 201 -> delivery 201; sponsor profile,
  agreement detail, and dashboard all showed the new records.
  Cleanup 200 x 8.
- Workflow B (live, 20-unit lifecycle): 10 units -> +5 -> edit
  5->8 (over-delivery attempt rejected 409 "committed 20, already
  delivered 18, requested 5. Remaining capacity: 2."); commitment
  reduction below delivered rejected 409 ("Cannot reduce committed
  units to 10: 18 unit(s) have already been delivered"); delete of
  the edited record back to the earlier state. The delivered=18
  message also confirms the 10 -> 15 -> 18 progression. Cleanup 200.
- Dataset preservation: counts re-verified after all workflows -
  10/20/100/155, exactly the seeded dataset.

### Remaining limitations (for Phase 6)

- Visual layout, console errors, and browser-only behaviors
  (hover states, focus traps, chart tooltips) were not
  browser-verified; no browser automation was available. Marked
  for manual review.
- The one-off transient test-run flake (see above) deserves a
  re-check during Phase 6 clean-environment validation.
- No HTTP-level integration tests (Phase 3 note still applies).

---

## Phase 4+5 refinement — Focused Performance Review & Optimization (2026-12-13)

### Original user prompt (key directives, as received)

> Before proceeding to Phase 6, perform a focused performance review
> and optimization of the application, especially the dashboard.
>
> [Sections as received: 1. performance diagnosis (measure first,
> identify actual bottlenecks); 2. dashboard filter optimization
> (stable shell, refresh only affected content, no duplicate
> requests, stale-response protection, URL state preserved, rapid
> change handling); 3. backend query optimization (no N+1, fewer
> round trips, single field selects, concurrent queries, DB
> aggregation, verify indexes; no Redis/external caches); 4. frontend
> rendering optimization (Recharts animation, layout stability, no
> loading flashes, lightweight indicators); 5. data freshness and
> correctness (metric definitions, no hardcoded metrics, no stale
> caches); 6. brief review of other pages; 7. targets: warm dashboard
> API < 200 ms, filter update < 500 ms, Clear Filters < 500 ms,
> navigation < 1 s; 8. verification before/after, tests, build,
> Docker, preserve records; 9. completion report, PROMPT_LOG,
> commit locally, no push, stop for review.]

### Diagnosis: identified root causes (measured, not assumed)

Baseline measurements (warm, Docker, shared dev machine; curl timing):

- Dashboard API (8 runs): median ~45 ms, slowest ~74 ms, first cold
  call ~460-810 ms (Prisma engine warmup). Already under the 200 ms
  target - the API was NOT the bottleneck.
- Dashboard HTML page (server render per filter change): median
  ~150 ms, slowest ~194 ms per filter navigation.
- Static query count of `getDashboard`: 11 queries per request,
  executed in 3 sequential batches, plus 2 extra full-list queries
  (listSponsors + listAgreements) on every page render just for
  filter options -> 13 queries per filtered dashboard render.
- No N+1 patterns found in any service (all list/detail/profile
  services already batch via Promise.all + groupBy/aggregate).

Actual bottlenecks behind the perceived slowness:

1. Filter changes used `router.push` -> full server re-render of the
   dashboard page; the app-level `loading.tsx` flashed and the whole
   content tree (including charts) unmounted/remounted.
2. Recharts default entry/update animations (~1.5 s) replayed on
   every remount -> the dominant perceived delay.
3. Filter options were refetched (2 queries) on every dashboard
   render although they never change with the filter selection.
4. Dashboard service round trips: 3 sequential batches where 1
   suffices; 3 queries were redundant (count derivable from groupBy,
   amount aggregate derivable from group sums, overdue list
   re-derivable from the already-fetched benefit rows).

### Changes

Backend (`src/lib/services/dashboard.ts`):

- 11 queries / 3 batches -> 8 queries / 1 concurrent `Promise.all`
  batch (single DB round trip):
  - Active Agreements count derived by summing the per-sponsor
    groupBy counts (same `effectiveWhere` -> identical semantics).
  - Committed amount derived from the per-sponsor amount group sums
    with exact `Prisma.Decimal` addition (equivalent to DB SUM over
    DECIMAL(12,2)).
  - Overdue benefits now filtered in memory from the same benefit
    rows used by charts (select extended with name/dueDate/agreement
    info); the dedicated overdue query was removed.
- Metric definitions, confirmed-agreement rules, year-window logic,
  overdue/expiry rules all unchanged (covered by the dashboard test
  fixtures).

Agreements service (`src/lib/services/agreements.ts`):

- New `listAgreementStartYears()` (single-column select) replaces
  duplicate full-list fetches that were only used to compute the
  year filter options (dashboard + agreements pages).

Frontend:

- New `src/components/dashboard/DashboardView.tsx` (client): owns
  dashboard data state. Filter changes fetch `/api/dashboard`
  directly; sidebar, header, and filter controls never unmount.
  - Stale-response protection: `AbortController` aborts any
    in-flight request and a monotonic sequence id discards
    superseded responses; rapid filter changes can never let an
    older response overwrite newer results.
  - URL state preserved via `history.replaceState` (shareable URLs,
    no server round trip).
  - While fetching: previous data stays visible (dimmed 60%) with a
    lightweight aria-live "Updating" indicator; no full-page loading
    flash; stale results never present as final.
- `src/lib/client.ts`: `apiFetch` now supports `signal` and
  rethrows `AbortError` (so cancellation is silent).
- All four chart components: `isAnimationActive={false}` (Recharts
  entry/update animations disabled); fixed 280 px chart heights
  already prevent layout shifts.
- `src/app/page.tsx` is now a thin server wrapper that fetches the
  initial dashboard + filter options once and renders
  `DashboardView`.
- Deleted now-unused `src/components/DashboardFilters.tsx`.
- Agreements page: removed the duplicate full `listAgreements({})`
  call (years now come from `listAgreementStartYears()`).

No caching of any kind was added; every dashboard request recomputes
from business tables, so metrics stay current after mutations (fresh
data verified live, below).

### Before/after measurements (same machine, warm, comparable)

- Dashboard API warm: median ~45 ms (before) -> median ~45 ms
  (after; min 37 ms, slowest 75 ms over 15 runs). Unchanged, and
  within the 200 ms target both before and after - confirming the
  API was not the bottleneck.
- Dashboard HTML server render: median ~150 ms -> ~112 ms (one
  batched query set; 13 -> 11 queries per render).
- Sponsor-filter API: ~34-60 ms; year-filter API: ~36-65 ms;
  combined filters: ~35-55 ms; empty-result filters: ~36-49 ms;
  Clear Filters API: ~36-40 ms - all comfortably under targets.
- /agreements page: ~109-127 ms -> ~80-127 ms (duplicate full-list
  query removed). /fulfillment: ~243-500 ms (heaviest page, bounded
  by scope batch queries; under the 1 s target).
- Filter-update user path (browser): now = one ~40-100 ms API fetch
  + client-side state update with animations disabled. Browser
  rendering time could not be measured (no browser automation), so
  the < 500 ms filter-update and < 1 s navigation targets are
  reported as network+API verified, browser-render verified by
  inspection only.

### Verification results (actually executed)

- `npm test`: PASS - 51/51 in 6 files (dashboard fixture tests
  assert hand-computed KPI/chart/action values, confirming the
  single-batch rewrite is semantically identical).
- `npx tsc --noEmit`, `npm run lint`, `npm run build`: PASS.
- Docker: image rebuilt, app + db healthy; all main pages 200 with
  expected content (dashboard KPI markup, sponsors, agreements,
  agreement detail, fulfillment).
- Metric correctness live: KPIs identical to the Phase 3 baseline
  (6 sponsors / 6 agreements / $353,500.00 / 447 / 335 / 0.7494).
- Freshness after mutations (live): created a delivery -> dashboard
  deliveredUnits 335 -> 336 and rate 0.7494 -> 0.7517 on the next
  request; deleted it -> back to 335 / 0.7494; fulfillment count
  restored to 155. No stale caching.
- Records preserved: dataset still 10/20/100/155.

### Remaining limitations

- Browser-side rendering time, chart update smoothness, and rapid
  filter-change behavior in a real browser could not be measured
  (no browser automation); the abort/sequence stale-response logic
  is unit-inspectable but should get one manual sanity pass.
- /fulfillment is the heaviest page (~0.25-0.5 s SSR) because it
  batches benefits for the whole filtered agreement scope; fine at
  this dataset size, would warrant pagination first if data grows.
- Recharts still re-renders on data change (necessary); with
  animations off the update is synchronous and dimensions are
  stable.

---

## Phase 4+5 refinement 2 — Application-Wide Filter Performance (2026-12-13)

### Original user prompt (key directives, as received)

> The Dashboard filters are now fast and responsive. However, the
> filters on the Agreements and Fulfillment pages are still
> noticeably slow. Perform a focused application-wide performance
> refinement before Phase 6.
>
> [Sections as received: 1. agreements page filters (all of sponsor,
> start year, status, level, clear) with the dashboard approach -
> client-side fetching, stable layout, abort/stale protection, URL
> state, lightweight indicators, no option refetching; 2. fulfillment
> page dependent filters Sponsor -> Agreement -> Benefit with parent
> changes resetting incompatible children, no sequential/duplicate
> requests, rapid-change safety; 3. sponsors search with debounce and
> client-side fetching; 4. general responsiveness review; 5. preserve
> all functionality, no stale caching, no visual redesign, leave the
> working dashboard alone; 6. targets: filter/search updates < 500 ms,
> warm APIs < 200 ms, navigation < 1 s; 7. regression testing; 8.
> Docker redeploy of the latest build; 9. completion report,
> PROMPT_LOG, local commit, no push, stop for review.]

### Root causes identified (per page)

- Agreements page: AgreementFilters used `router.push` -> full server
  re-render + app-level loading flash + full table/chart remount per
  filter change (same pattern fixed on the dashboard).
- Fulfillment page: same router.push pattern; additionally every
  filtered render re-ran the server scope queries (agreements + batch
  benefits) and re-rendered the whole delivery table.
- Sponsors page: search already debounced (350 ms) but every debounce
  fired `router.push` -> full server re-render + loading flash per
  search term.
- No N+1 or slow queries found at the service level (verified again);
  all bottlenecks were navigation-driven re-renders.

### Changes

New shared building blocks:

- `src/lib/data-version.ts` - tiny client store: mutating components
  call `bumpDataVersion()`; `useDataVersion()` re-renders subscribers.
  Keeps client-owned lists fresh after CRUD mutations without any
  caching and without full server re-renders.
- `src/lib/use-client-fetch.ts` - the dashboard's fetch pattern as a
  hook: AbortController + sequence guard (superseded responses never
  applied), previous data stays visible while updating, automatic
  refetch of the current query on data-version bumps.

Page conversions (server pages became thin wrappers that render one
initial payload; all filtering/search now client-side):

- `src/components/agreements/AgreementsView.tsx` + `src/app/agreements/page.tsx`:
  sponsor / Agreement Start Year / status / level / Clear Filters all
  update via a single `/api/agreements` fetch; filter controls and
  table shell stay mounted; URL preserved via `history.replaceState`;
  options (sponsors, years) fetched once per page load.
- `src/components/fulfillment/FulfillmentView.tsx` + `src/app/fulfillment/page.tsx`:
  dependent Sponsor -> Agreement -> Benefit filters preserved. Parent
  changes reset incompatible child selections. Agreement options are
  filtered in memory from one agreements snapshot (no request);
  benefit options come from a per-agreement benefits cache
  (`/api/agreements/[id]/benefits`, fetched only when needed and
  cleared whenever business data changes). The Record Delivery scope
  (deliverable benefits + per-benefit meta) is provided initially by
  the server and recomputed client-side on scope change/mutation -
  parallel fetches, never sequential chains.
- `src/components/sponsors/SponsorsView.tsx` + `src/app/sponsors/page.tsx`:
  debounced search (350 ms) now fetches `/api/sponsors?q=` directly
  with abort/stale protection; no navigation per search term; a
  lightweight "Searching…" indicator replaces the page-level flash.
  (The old `SearchInput` component was removed as unused.)
- All 8 mutating components (forms, modals, row actions) now call
  `bumpDataVersion()` after successful CRUD so list pages refetch
  immediately (router.refresh() kept for the server-rendered detail
  pages).
- The dashboard was left untouched as instructed.

### Before/after measurements (warm, curl timing)

- /agreements HTML render: ~110-127 ms -> ~43-54 ms (initial load).
  Filter updates are now a single API call: /api/agreements warm
  ~13-35 ms (sponsor/year/status/level combos; slowest observed
  80 ms cold) - far under the 200 ms API and 500 ms update targets.
- /fulfillment HTML render: ~243-500 ms -> ~68-105 ms (initial
  load). /api/fulfillments warm ~14-52 ms.
- /api/sponsors?q= warm ~13-21 ms per debounced search.
- Dashboard API re-verified after redeploy: ~31-84 ms warm.
- All pages still render server-side on navigation: /, /sponsors,
  /agreements, /fulfillment, agreement detail all < ~110 ms warm
  (well under the 1 s navigation target).

### Regression verification (actually executed)

- `npm test`: PASS - 51/51 in 6 files (run twice during the change).
- `npx tsc --noEmit`, `npm run lint`, `npm run build`: PASS (0
  errors, 0 warnings).
- Docker: image rebuilt and container recreated (image created
  2026-12-13T07:44+ and again after final lint/build; app + db
  healthy; portfolio containers untouched). All main pages HTTP 200
  at http://localhost:3001 with expected content in the RSC payload.
- CRUD freshness (live API): created "Perf Check Sponsor" -> search
  API returned it (1 row); deleted it -> search returns 0 rows;
  dashboard/APIs reflect mutations with no staleness (verified again
  after redeploy).
- Dataset preserved: 10/20/100/155.

### Remaining limitations / manual browser checks

- Rapid filter changes and dependent-dropdown resets are protected in
  code (abort + sequence guard + in-memory option derivation) but the
  actual browser behavior should get one manual pass.
- Client-rendered content (filter selects, Record Delivery button
  label, table shells) appears via hydration; server HTML checks
  cannot verify it. Please eyeball the three list pages once.
- No new automated frontend tests were added: the existing Vitest
  suites cover the service layer; the new logic is browser interaction
  (fetch/abort/state) that would require a browser test harness we
  deliberately did not introduce.

---

## Phase 6+7 - Final testing, documentation, and release preparation (2026-12-13)

**Prompt (summary of directive):** Execute the combined final phase under
feature freeze: baseline and inventory; HTTP-level integration tests in an
isolated environment; business-rule and concurrency review; dashboard accuracy
and freshness verification; frontend regression review; end-to-end workflow
verification; Docker persistence test; migration and seed verification;
fresh-environment reproducibility; dependency and security review; full README;
architecture and ERD diagrams; PROMPT_LOG review and entry; release readiness
audit; walkthrough preparation; final verification suite; and a detailed final
report. Constraints: no new features, no architecture changes, never touch the
portfolio-website resources, never push to GitHub, never run destructive
commands against the normal `sponsorhub` database, preserve user-created
records, report only actually executed verifications, stop after the report for
final release review.

### Actions taken (all implemented)

- Fixed a genuine concurrency race found during the review: `createFulfillment`
  previously checked the agreement status without locking the agreement row.
  All mutating transactions now lock rows in one consistent order
  (Agreement row first, then Benefit row) in
  `src/lib/services/{fulfillments,benefits,agreements}.ts`.
- Added the agreement date-change rule: changing `startDate`/`endDate` is
  rejected with 409 when any existing benefit due date would fall outside the
  new period (`updateAgreement`).
- Added 4 service-level regression tests for these races
  (`tests/concurrency.test.ts`).
- Built an HTTP integration harness (`vitest.config.ts` INTEGRATION mode,
  `tests/integration/global-setup.ts`, `tests/integration/http.test.ts`,
  `scripts/run-integration-tests.mjs`, `npm run test:http`): a production
  build served on port 3100 against the isolated `sponsorhub_test` database,
  covering validation, CRUD, business rules, restricted deletion, dashboard
  filtering/freshness, and end-to-end Workflows A and B.
- Parameterized `docker-compose.yml` with `SPONSORHUB_*` environment variables
  (defaults unchanged) to allow isolated stack copies.
- Rewrote `README.md` (setup, migrations vs seeding vs reset, testing,
  architecture, API, business rules, security scope, troubleshooting) and added
  `docs/architecture.md` and `docs/data-model.md` with Mermaid diagrams
  matching the actual schema.

### Verification (actually executed)

- Baseline: commit `76dd5fb`, clean tree, containers healthy, dataset
  10/20/100/155 unchanged.
- `npm test`: PASS - 55/55 (51 prior + 4 new concurrency regressions).
- `npm run test:http`: PASS - 20/20 HTTP integration tests (final run after
  fixes; the run rebuilds the production bundle first).
- `npx tsc --noEmit` and `npm run lint`: PASS (0 errors).
- Concurrency: two new business rules verified by both service tests and HTTP
  tests (cancellation vs delivery race; date-change stranding 409).
- Dashboard accuracy: every KPI, chart aggregate, and action-required count
  re-computed with independent SQL against the normal database and matched
  exactly (6 active sponsors, 6 active agreements, $353,500.00 committed,
  447 committed units, 335 delivered units, rate 0.7494, benefit status
  6/16/48, overdue 22, expiring-within-60-days 4). Freshness after mutations
  verified by the integration suite (dashboard reflects a new delivery
  immediately).
- Migration and seed verification (scratch database `sponsorhub_verify`, then
  dropped): `prisma migrate deploy` from scratch applies cleanly; seeding
  twice is idempotent (counts stay 10/20/100/155); a manually inserted marker
  row survives both `migrate deploy` and `db seed` (non-destructive as
  documented).
- Fresh-environment reproducibility: cloned the local repository into a temp
  directory, applied the working-tree changes on top (release-candidate state),
  created `.env` from `.env.example`, and ran `docker compose up -d --build`
  with fully isolated names/ports/volume (containers `freshenv-app`/
  `freshenv-db`, ports 3101/5434, volume `freshenv-pgdata`). Health OK, seed
  produced exactly 10/20/100/155, dashboard KPIs identical. Persistence test
  in the same isolated stack: `docker compose down` (no `-v`) then `up` -
  all data survived. Isolated containers, volume, and temp clone removed
  afterwards; the normal stack and portfolio containers were never touched.
- Security review: `npm audit --omit=dev` reports 0 vulnerabilities in the
  production dependency tree; all 7 reported advisories (1 moderate, 4 high,
  2 critical) are in dev/test tooling (Vitest ecosystem) and their fixes
  require major version upgrades, which are out of scope under feature
  freeze. No secrets tracked (only `.env.example` placeholders); all raw SQL
  is parameterized Prisma tagged templates; the no-auth localhost educational
  scope is documented in the README.
- Normal database preserved throughout: 10/20/100/155 with deterministic ids.
- PROMPT_LOG reviewed: clean UTF-8, no mojibake.

### Remaining limitations / not yet verified

- No interactive browser testing was performed in this phase. Page smoke
  checks are HTTP-level only; the earlier phases' manual browser checks and
  the user's own browser confirmation of the client-filter behavior remain
  the basis for frontend confidence.
- Automated browser (E2E UI) tests do not exist; workflows are verified at
  the HTTP level.
- No LICENSE file exists in the repository (deliberately not added during
  feature freeze; the project owner should decide).
- The final release commit has not been created yet; it is proposed in the
  release-readiness report and awaits user approval.
---

## Final release preparation (2026-12-13)

**Request:** After approving the Phase 6+7 report, the project owner requested
the final release preparation: set the repository-local Git identity to
**Lena Wu <ywu19@scu.edu>** (no global changes, no history rewrites), add the
standard MIT License (Copyright (c) 2026 Lena Wu) with a README license
section, perform a final documentation review, confirm the actual scope of the
seven development-dependency advisories inside the final Docker runtime image,
scan tracked files and Git history for credentials/private data, record this
request in PROMPT_LOG, create the local release commit, then run a
clean-checkout verification of the committed repository with fully isolated
Docker resources, and finish with a final application verification. No remote
repository, no push, no submission yet.

### Actions and results (all executed)

- Git identity set repo-local: `Lena Wu <ywu19@scu.edu>` (global config
  untouched; no history rewritten).
- `LICENSE`: standard MIT text, Copyright (c) 2026 Lena Wu. README gained a
  License section linking to it.
- Documentation review: all documented API endpoints exist as implemented
  (10 route groups); all documented npm scripts exist; Mermaid diagrams
  (README flowchart, docs/architecture.md flowchart, docs/data-model.md
  erDiagram) all pass `mermaid.parse()` with mermaid 11; the ERD matches
  `prisma/schema.prisma` field by field; UTF-8 validation of README.md,
  docs/architecture.md, docs/data-model.md, PROMPT_LOG.md: all valid UTF-8,
  zero U+FFFD replacement characters, no BOM.
- Test-infrastructure hardening for reproducibility: the test harness no
  longer hardcodes the local development database password;
  `tests/test-db-url.ts` resolves it from `POSTGRES_PASSWORD` or the local
  `.env` (documented local default as final fallback). Both suites re-verified
  after the change (55/55 and 20/20).
- Docker runtime dependency findings (from inspection of the running final
  image, not just npm metadata): the image is a single-stage build, so dev
  tooling IS present in `node_modules`. All seven advisories are in the
  Vitest ecosystem (`vitest`, `@vitest/mocker`, `tinypool`) or in the Prisma
  CLI toolchain via `@prisma/config` (`deepmerge-ts`, `effect`). The Vitest
  packages are never executed during application runtime or migration.
  `deepmerge-ts` and `effect` ARE loaded during `prisma migrate deploy`
  (container startup), but their known issues (stack exhaustion on
  deeply-nested untrusted merge input; ReDoS in template-literal schemas) have
  no attacker-controlled input path in this local, single-user application.
  Production dependency tree per `npm audit --omit=dev`: 0 known
  vulnerabilities. No `npm audit fix --force`, no major upgrades performed.
  The honest statement is: the full image contains known-vulnerable dev/test
  packages that are not exercised by the application; a multi-stage build
  could remove them in future work (out of scope under feature freeze).
- Secrets scan: Git history contains no `.env` files, no key/credential
  material, no database dumps (committed `.sql` files are small schema/
  verification scripts with fictional data). The local development database
  password appears only as a documented fallback in test setup files; it
  protects a localhost-only Docker database with fictional data and is the
  same value the project owner chose for local development. No real business
  data exists anywhere in the repository.
- Normal database verified intact immediately before the commit:
  10/20/100/155.

---

## GitHub publication (2026-12-13)

**Request:** The project owner approved the final release and GitHub
publication: create the public repository `sponsorhub` under the `LenaWuBA`
account (no initializer files), connect the local repository, push the main
branch with its full history (no force-push, no history rewrite), and verify
public accessibility, rendering, and that no private data is exposed.

### Actions and results (all executed)

- Working tree verified clean at the release commit before publication.
- GitHub CLI installed (winget, GitHub.cli 2.106.1); the project owner
  completed the OAuth device-flow login (account `LenaWuBA`, `repo` scope).
- Public repository created without initializers:
  https://github.com/LenaWuBA/sponsorhub — description: "A full-stack
  sponsorship management and fulfillment analytics application built with
  Next.js, TypeScript, Prisma, PostgreSQL, and Docker."
- Publication event — commit author email: the approved release commit used
  `ywu19@scu.edu` per the earlier instruction, but the push was rejected by
  the account's "Block command line pushes that expose my email" setting.
  Following the precedent of the portfolio-website repository (which uses the
  GitHub noreply address) and with the owner's explicit approval, the local
  tip commit was amended — same tree, same message, author
  `Lena Wu <LenaWuBA@users.noreply.github.com>` — and pushed as the release
  commit. Nothing was force-pushed; the remote received only this history.
  (Note recorded for accuracy: the SHA therefore changed from the approved
  report's `8cc0915…` to the published release commit `25c965a…`.)
- Branch `master` renamed to `main` (branch rename only — no commit history
  changed) and pushed; `main` is the default branch.
- Verification (all against the live repository, unauthenticated where
  stated):
  - `refs/heads/main` on the remote equals the local HEAD
    (`25c965a64aa435c424028a2dda8ffe102d3ca730`).
  - Unauthenticated GitHub API: `visibility: public`, `private: false`,
    `default_branch: main`, `license: MIT`.
  - Raw files all HTTP 200 without authentication: README.md, LICENSE,
    docs/architecture.md, docs/data-model.md, PROMPT_LOG.md.
  - GitHub renders the README, shows the MIT license in the sidebar, and
    renders both Mermaid diagrams (flowchart + erDiagram) via its mermaid
    renderer.
- Exposed-secrets check of the published tree: only `.env.example`
  (placeholders) is present; no `.env`, no credentials, no dumps, no real
  business data.

## Bugfix release — hydration and client navigation (2026-12-14)

**Request:** The project owner reported that the "Details" button on the
Agreements page did nothing when clicked, and asked to identify and fix the
root cause, verify related navigation and core workflows in a real browser,
and — after explicit approval of the two fixes — finalize and publish the
corrected version to https://github.com/LenaWuBA/sponsorhub (commit message
`fix: repair hydration and client navigation failures`).

### Root cause investigation (all executed)

- **Hydration failure (deterministic).** `src/lib/data-version.ts` called
  `useSyncExternalStore(subscribe, () => version)` without the required third
  `getServerSnapshot` argument. Server rendering therefore threw "Missing
  getServerSnapshot, which is required for server-rendered content", hydration
  aborted (minified React error #419 in production), and the Next.js router
  never became interactive — every client-side navigation on the list pages
  (Details, Edit, sponsor name links, header buttons) was silently dropped.
  Fix: pass `() => version` as the third argument.
- **Intermittent navigation failure (flaky).** After the hydration fix, real-
  mouse clicks still silently aborted in roughly 15–50% of attempts (the RSC
  fetch completed but `history.pushState` never ran; no console errors).
  Empirical bisection isolated the trigger to the root `src/app/loading.tsx`
  Suspense fallback: with it, 16/20 automated clicks navigated; without it,
  20/20. The interplay between the loading fallback, the client data-version
  subscription, and slow dynamic server renders made some transitions abort
  without any error. Fix: remove the root `loading.tsx` (navigation now keeps
  the current page visible until the next page renders — a cosmetic-only
  change).

### Verification results (all executed)

- Real-browser (Playwright + Chrome) against the running Docker app:
  Details clicks 20/20 navigated, sponsor name links 10/10, Fulfillment →
  Dashboard 5/5, the New Agreement form opens and the sponsor dropdown still
  renders "Select a sponsor…" (encoding fix intact), all four pages returned
  HTTP 200, health endpoint `database: connected`, and zero page/console
  JavaScript errors.
- Regression tests: `npm test` 6 files, 55/55 passed; `tsc --noEmit` clean;
  `npm run lint` clean.
- Database preserved throughout (no reset, no reseed): sponsors=10,
  agreements=20, benefits=100, fulfillments=155. One stray delivery row
  created accidentally by an earlier automation run was removed to restore
  the pre-test state.
