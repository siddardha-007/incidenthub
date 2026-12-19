# IncidentHub — AI Development Experience

**Project:** IncidentHub — Engineering Incident Management Platform  
**Assessment:** Frigga Cloud — Software Developer Intern  
**Developer:** B. V. S. Siddardha  
**Tools:** Code0 (CodeZero) in VS Code, connected to GitHub Copilot CLI

## Overview

IncidentHub is a MERN application for reporting, tracking, and resolving software incidents. I used Claude and ChatGPT to support development and learning, and used Code0 to review the application, identify bugs, improve code quality, and strengthen testing. Code0 helped me improve an already working application without adding unnecessary features or changing its overall design.

The five activities below describe how Code0 was used, the changes reported by the tool, and how to verify the results.

## Activity 1 — Application Architecture Review

**Objective:** Understand the project structure and request flow, and identify ways to keep the code maintainable.

**Prompt used:**

> Analyze my IncidentHub MERN application architecture. Explain the request flow from React through Express controllers, services and Mongoose models. Identify maintainability improvements without unnecessary restructuring.

**How Code0 helped:** I used Code0 to request a review of the frontend and backend layers and their responsibilities.

The application follows this request flow:

```mermaid
flowchart LR
    A[React frontend] --> B[Axios]
    B --> C[Express routes]
    C --> D[Authentication and validation]
    D --> E[Controllers]
    E --> F[Services]
    F --> G[Mongoose models]
    G --> H[(MongoDB)]
```

- Routes define API endpoints.
- Middleware checks authentication and validates input.
- Controllers handle requests and responses.
- Services contain business logic.
- Mongoose models define how data is stored in MongoDB.

**Independent verification:** Trace a request such as creating an incident from the React form to the Express route, controller, service, and database model. Compare the explanation with the actual files.

**Outcome:** This activity was focused on understanding and reviewing the existing architecture. The screenshot below contains the recorded review; no specific code changes are claimed here.

**Evidence**

![Activity 1 — Code0 architecture review](screenshots/code0/activity-01-architecture.png)

## Activity 2 — Database Schema and Ownership Review

**Objective:** Review the User, Service, and Incident models, including relationships, validations, indexes, and ownership.

**Prompt used:**

> Review my IncidentHub Mongoose models for User, Service and Incident. Explain their relationships, validation constraints, indexes and data ownership. Identify any genuine data consistency issues and suggest simple improvements. Mention relevant file paths.

**How Code0 helped:** I used Code0 to examine how the data models work together and to look for possible data consistency problems.

The main model relationships are:

| Model | Responsibility |
| --- | --- |
| User | Stores account details and the hashed password. |
| Service | Belongs to a user through the `owner` field. |
| Incident | References a service and the reporting user through `service` and `reportedBy`. It also stores activity history. |

**Relevant files:**

- `server/src/models/user.model.js`
- `server/src/models/service.model.js`
- `server/src/models/incident.model.js`

**Independent verification:** Check the schema definitions and indexes, inspect the stored data, and use the authentication, services, and incidents test suites to verify ownership and validation. The original backend run passed all 63 tests, including 47 tests in those three suites.

```powershell
npm --prefix server test -- --run tests/auth.test.js tests/services.test.js tests/incidents.test.js
```

**Outcome:** The review focused on model design and data ownership. The application uses user-specific resource access. The exact findings and any recommendations from this review are recorded in the screenshot below; no unconfirmed schema changes are claimed.

**Evidence**

![Activity 2 — Code0 database review](screenshots/code0/activity-02-database-review.png)

![Activity 2 — Test results](screenshots/code0/activity-02-test-results.png)

## Activity 3 — Incident Lifecycle and Concurrency Fixes

**Objective:** Check status transitions, resolution notes, reopening, atomic updates, and activity history.

**Prompt used:**

> Analyze my IncidentHub incident lifecycle service. Verify allowed status transitions, resolution notes, resolvedAt handling, reopening incidents, atomic updates and activity history. Identify genuine edge cases or bugs and suggest fixes without overengineering.

**What Code0 found:**

- An explicitly empty root cause was ignored, so the previous value could not be cleared.
- A general edit could race with reopening an incident and restore old resolution notes.
- Additional cross-field validation in the model could strengthen data consistency.

Code0 also confirmed the existing lifecycle map and the atomic status-and-history update.

**Changes implemented with Code0:**

- Used `rootCause !== undefined` to distinguish an omitted value from an empty string.
- Updated the status dialog to send an empty root cause when the field is cleared.
- Added an atomic general incident update that checks the incident ID, owner, and expected status.
- Added a `409 Conflict` response when the expected status no longer matches.
- Prevented resolution notes from being applied to non-resolved incidents.
- Added three regression tests covering root cause clearing, omitted root cause preservation, and a stale edit after reopening.

**Modified files:**

- `server/src/services/incident.service.js`
- `client/src/components/incidents/StatusChangeDialog.jsx`
- `server/tests/lifecycle.test.js`

Model-level cross-field validation was not added. The existing service-level rules were retained to keep the change focused.

**Verification and outcome:** Code0 reported 66 passing tests across 5 test files and a successful frontend production build. The test count increased from 63 to 66. The frontend lint run identified eight existing violations, which were addressed in Activity 4.

**Independent verification:** Review the changed files and run the lifecycle and incident tests. In the UI, resolve an incident, reopen it, investigate it again, clear the root cause while resolving, and check that the activity history is preserved.

```powershell
npm --prefix server test -- --run tests/lifecycle.test.js tests/incidents.test.js
```

## Activity 4 — Frontend Debugging and Code Quality

**Objective:** Fix the eight ESLint violations and check that the frontend and backend communicate correctly.

**Code0 task:** Review React hooks, state management, Fast Refresh exports, authentication, Axios, protected routes, and API response handling. Fix real issues without changing the UI design or adding dependencies.

**What Code0 found and changed:**

| Area | Improvement |
| --- | --- |
| StatusChangeDialog | Resets the form by mounting fresh state when opened. |
| ServiceFormModal | Prevents old service values from appearing in a new form. |
| Modal | Resets confirmation-dialog state by mounting only while open. |
| useFetch | Improves loading/error state and retains stale-response protection. |
| DashboardLayout | Derives mobile drawer visibility from the current route. |
| Incidents / useDebounce | Removes unnecessary filter synchronization and improves search/page reset behavior. |
| Button | Moves the button style helper into a separate module. |
| AuthContext | Separates the context definition and authentication hook from the provider. |

Code0 also checked JWT Bearer headers, expired-session handling, protected routes, API response fields, and pagination. It reported no contract mismatches requiring backend changes.

**Key modified files:**

- `client/src/components/incidents/StatusChangeDialog.jsx`
- `client/src/components/services/ServiceFormModal.jsx`
- `client/src/components/ui/Modal.jsx`
- `client/src/components/ui/Button.jsx`
- `client/src/components/ui/buttonClass.js` (new)
- `client/src/context/AuthContext.jsx`
- `client/src/context/authContext.js` (new)
- `client/src/context/useAuth.js` (new)
- `client/src/hooks/useFetch.js`
- `client/src/hooks/useDebounce.js`
- `client/src/layouts/DashboardLayout.jsx`
- `client/src/pages/Incidents.jsx`

Related imports were updated in other pages and protected routes.

**Verification and outcome:** Code0 reported that all eight lint violations were fixed without disabling ESLint rules. The lint check and production build passed. No backend code was changed as part of this activity.

**Independent verification:** Run the following commands and check login, logout, service forms, incident search, pagination, status dialogs, and mobile navigation manually.

```powershell
npm --prefix client run lint
npm --prefix client run build
```

## Activity 5 — Final Testing and Reliability

**Objective:** Improve test coverage, incident sorting, authentication reliability, and test database isolation.

**Code0 task:** Review existing Vitest and Supertest tests, identify meaningful missing cases, fix genuine bugs, and run the full verification suite.

**What Code0 found:**

1. Editing severity could leave `severityRank` outdated and cause incorrect sorting.
2. The database cleanup guard accepted names containing the word "test" instead of requiring the exact test database name.
3. A regression test was missing for JWT access after the associated user is deleted.

**Changes implemented with Code0:**

- Updated severity and severityRank together in one database operation.
- Added a regression test verifying sorting after a severity change.
- Restricted test cleanup to the exact `incidenthub_test` database and rejected matching development/test URI targets.
- Added seven tests for the database cleanup guard.
- Added one test verifying that a valid JWT is rejected after deleting its user.

**Modified files:**

- `server/src/services/incident.service.js`
- `server/tests/incidents.test.js`
- `server/tests/setup.js`
- `server/tests/testDatabaseName.js`
- `server/tests/testDatabaseName.test.js`
- `server/tests/auth.test.js`

**Verification and outcome:** Code0 reported 75 passing tests across 6 files. The nine added tests consisted of one severity sorting test, seven database guard tests, and one deleted-user authentication test. Frontend lint and the production build passed.

The severity integration test changed an incident from Critical to Low and confirmed that it appeared in the expected descending severity order.

**Independent verification:** Run the complete suite and verify severity sorting in the UI by editing an incident's severity and sorting again.

```powershell
npm --prefix server test -- --run
npm --prefix client run lint
npm --prefix client run build
```

## Additional Code0 Screenshots

The following screenshots are stored in the project's existing Code0 screenshot folder and provide additional evidence of the development activities.

![Code0 evidence — screenshot 1](screenshots/code0/image.png)

![Code0 evidence — screenshot 2](screenshots/code0/image1.png)

![Code0 evidence — screenshot 3](screenshots/code0/image2.png)

![Code0 evidence — screenshot 4](screenshots/code0/image3.png)

## Final Verification Summary

| Check | Result |
| --- | --- |
| Initial backend tests | 63/63 passed across 5 files |
| After lifecycle fixes | 66/66 passed across 5 files |
| Final automated tests (integration and unit) | 75/75 passed across 6 files |
| Final frontend ESLint | Passed, zero violations |
| Final frontend production build | Passed |

The initial 63-test result came from my own terminal execution. The later results were reported by Code0, including its final verification run.

Before submission, I can confirm the final state directly by running the three commands below. This separates personal verification from the checks performed by the AI tool.

```powershell
npm --prefix server test -- --run
npm --prefix client run lint
npm --prefix client run build
```

- [ ] Personally run the final backend test suite and confirm the result.
- [ ] Personally run the frontend lint and production build checks.
- [ ] Manually verify authentication, services, incident editing, severity sorting, and lifecycle actions.
- [ ] Review the screenshots and complete this checklist with the actual results.

## Known Limitations

- Vite reports a non-blocking advisory for a generated JavaScript chunk larger than 500 kB. Future work could include code splitting and bundle optimization.
- The test database guard compares URI hosts and database names. Different aliases of the same MongoDB deployment cannot always be identified from the URI alone. A dedicated test database and restricted test credentials should be used.
- The lifecycle update checks the expected status; it is not a general-purpose version-based concurrency system.

## Key Takeaways

Using Code0 helped me review a working codebase, understand how its layers fit together, identify real edge cases, make focused changes and add regression tests. The reported number of passing automated tests increased from 63 to 75, and the eight frontend lint violations were resolved.

AI suggestions were used as development assistance, not as a substitute for understanding the code or verifying its behavior. The main lesson was to make small, meaningful improvements and check their effect on existing functionality.
