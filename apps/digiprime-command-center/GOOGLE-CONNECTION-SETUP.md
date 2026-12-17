# Google business connections

This is operator setup, performed once by DigiPrime. Members then authorize their own business email/calendar through the app. Signing in with Google does not grant business API access.

## Operator setup

1. Enable Gmail API and Google Calendar API in the DigiPrime Google Cloud project. This was completed for the existing project on December17,2026; deploying a fork requires your own project.
2. Configure OAuth consent branding, verified domain, privacy policy and approved test users. Create a separate **Web application** OAuth client for business connections. Do not reuse the sign-in-only client or private operational Google clients.
3. Register this exact authorized redirect URI:
   `https://app.digiprime.ai/connections/google/callback/`
4. Download that web client's JSON into private storage, then use the repository operator tool `tools/configure_command_center_connections.py --client-json /private/path/to/download.json`. It verifies a separate client and callback, retains the existing vault key and writes credentials only to the private environment store. Never paste credentials into chat, public source or the app's planning forms. A public-source fork can set the equivalent secrets directly in its own hosting account.
5. Run the required repository publishing gate. It binds `GOOGLE_CONNECT_CLIENT_ID`, `GOOGLE_CONNECT_CLIENT_SECRET` and `CONNECTOR_VAULT_KEY` privately.
6. Verify Google consent and a real authorized test account before admitting customers. Testing-mode refresh-token lifetime, published-app verification and Google's policies can limit operation. Complete the applicable Google verification process before public customer authorization.

Email requests `gmail.send`, with `openid email` for the connected account identity. It cannot read inboxes or automatically detect replies. Calendar requests event access and availability access on the primary calendar. No attendee email is sent. The app does not reuse a member's sign-in token as an API credential.

## Member flow

Open `/operations/`, authorize the chosen business account and check access. The app stores only an encrypted refresh token; access tokens stay in server memory. Prepare an email or calendar event, review the exact content/account/schedule, then explicitly approve it. A persistent cloud alarm executes approved work and saves the provider receipt. Managers can cancel queued items before dispatch or disconnect accounts to pause future items.

Sandbox checks automatically exercise isolated provider adapters and fictional records. They are separate from live account/delivery checks. A provider success receipt is not evidence the recipient read an email. An uncertain write is held for review and is never automatically retried. Calendar availability checks cannot atomically lock Google's calendar against another writer. This release supports approved actions, not unattended inbox monitoring, sales campaigns, automatic reply detection, phone operations or dental patient workflows.

## Security and recovery

The OAuth state is one-use, expires in ten minutes, and binds the initiating member and workspace. PKCE protects the authorization code. Tokens use random-IV AES-GCM with tenant/capability authenticated data and a dedicated server-only vault key. Keep that key in an encrypted operator backup; replacing it prevents existing tokens from decrypting and requires reconnection. Do not silently rotate it during deployment.

Every dispatch rechecks the approving manager's current membership and the approved account revision. Daily external actions are capped at50 per workspace. Live jobs, provider tokens and OAuth state are deliberately excluded from business snapshot restore to prevent replay of previously approved external work. Disconnect deletes local token access but does not revoke the provider's whole application grant; members can remove it in their Google account. An in-flight action may finish.

Sources: [Google web-server OAuth](https://developers.google.com/identity/protocols/oauth2/web-server), [Gmail scopes](https://developers.google.com/workspace/gmail/api/auth/scopes), [Calendar availability](https://developers.google.com/workspace/calendar/api/v3/reference/freebusy/query), [Calendar event insertion](https://developers.google.com/workspace/calendar/api/v3/reference/events/insert).
