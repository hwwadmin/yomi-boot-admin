# Development Conventions

Keep the architecture a modular monolith. A single deployment unit may contain multiple independent Go modules. For new business logic, first determine data ownership, entry points, use cases, and public contracts, then implement it by following code at the same layer. For new domains, follow the [new business module workflow](yomi-admin-backend/新增业务模块流程.md).

## Backend

- Regular Go files may have at most 500 lines, and `_test.go` files at most 700 lines, including comments and blank lines. When approaching the limit, split the file by responsibility within the same package, keep necessary comments, and avoid mechanical splits such as `part1` and `part2`.
- Cross-domain coordination happens only at the application layer. A domain must not import another domain, even if the target is a public contract, enum, or shared type. Each domain receives its dependencies through its constructor. When data from two domains is needed, call the `service_contract` of both sides from the usecase.
- cmd only starts the application. bootstrap handles plugin and provider wiring. handler and consumer adapt protocols and call usecase. Middleware only applies request-level policies. view only expresses transport structures and conversions.
- usecase manages call order, cross-domain transactions, and post-commit actions. Single-domain rules belong in internal/service. Do not chain different usecases or build a second business entry point in support.
- service accesses storage through its domain's internal/repo_contract. Concrete queries and writes belong in internal/repo. Shared persistence capabilities belong in yomi-boot-infra/database. In production code, only each domain's internal/repo may use database/sqlkit; database/dbtest is for tests only. Reading or writing another domain's tables via raw SQL is forbidden.
- pkg/shared only defines the domain's public data types. Do not add HTTP, database, or application-wiring dependencies to public types, contracts, or shared utilities.
- Register new domains in go.work and module dependencies, and wire them into bootstrap. Update OpenAPI, permission seeds, frontend types, and corresponding tests in sync. Do not maintain a second business route list in tests.

## Frontend

- Business code lives in src/features/<module>. Requests are encapsulated by api.ts inside the module; use Query, hooks, and shared components following existing patterns.
- Cross-module imports go only through the other module's index.ts public entry, and module dependencies must remain acyclic. Pages are assembled by routes/router.tsx. Base components, shared utilities, and stores must not reference business modules, layouts, or routes in reverse.
- Base UI goes in components/ui; admin composite components go in components/admin. mock is loaded by main.tsx according to the environment; production modules must not reference test tooling.

## Language Policy
Always respond in Simplified Chinese for explanations, plans, summaries, and review verdicts.
Keep exact code identifiers, CLI commands, file paths, error codes, and proper nouns in their original form.
