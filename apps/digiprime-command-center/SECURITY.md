# Application access controls

## Current identity boundary

The public app issues an expiring **visitor** session for a fictional-data demo. It does not authenticate a production member identity. Production sign-in, SSO and MFA are not enabled; member/admin privileges and real customer delivery remain denied.

## Enforced controls

- A server-assigned visitor role; profile fields, request headers and client-supplied role/workspace values cannot promote it.
- A default-deny permission map on every authenticated operation and allowlisted workflow command. A read-only role can only read its workspace and revoke its session. Unassigned member/admin roles receive no grants.
- HMAC-signed, expiring Secure/HttpOnly/SameSite=Strict cookies with a __Host prefix. Signing configuration must meet the minimum length requirement before sessions can be created.
- Workspace routing from the verified session. The Worker overwrites the internal workspace header; the destination object verifies that it owns the request.
- Origin and CSRF validation, explicit methods and JSON-body validation, HTTPS, approved hosts, security headers and fail-closed rate protection.
- A bounded per-workspace authorization audit log. It records canonical operation names, role, outcome and time; no cookies, provider keys, message bodies or raw unknown paths.
- Provider keys remain server-side. Public assets contain no credentials; private environment, source-control and runtime paths are not served. Commit/push hooks and GitHub Actions scan source/history.

## Limits

These are application-level demo permissions, not a configured Google Cloud IAM or production identity-provider deployment. Production members will need verified identity, tenant membership, role assignment, MFA policy, recovery/revocation and authorized account connections before access is enabled. Public repository scans do not prove absence of every possible secret or vulnerability.

## Verification

The 25 focused checks include forged/expired sessions, workspace isolation, client role escalation, forged workspace headers, denied privileged routes, read-only permissions, missing rate protection, weak signing configuration and malformed transport requests. Dental CRM operations also enforce workspace ownership, CSRF, bounded updates, replay protection, fictional email domains, provider collision checks and cancellation of pending reminders. Live checks are recorded separately; no credential values or cookies are written into reports.

Report security issues privately through [DigiPrime](https://digiprime.ai/). Never include credentials in a public issue.
