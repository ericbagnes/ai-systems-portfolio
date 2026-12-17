# Subscription processor setup

DigiPrime performs this setup once; members should not need to configure a payment gateway.

1. Use a business-owned Stripe account eligible for the business's actual country/entity. Account eligibility, identity verification, bank/payout details and binding merchant terms require the owner. Do not invent or change jurisdiction to obtain access.
2. Start in Stripe test mode. Create the agreed monthly subscription product/price in that account. The app intentionally has no public price; the server-owned price ID controls hosted checkout. Never accept a browser-supplied amount or price.
3. Register `https://app.digiprime.ai/api/billing/webhook` for `checkout.session.completed`, `customer.subscription.created`, `customer.subscription.updated` and `customer.subscription.deleted`.
4. Store `STRIPE_SECRET_KEY`, `STRIPE_PRICE_ID` and `STRIPE_WEBHOOK_SECRET` in the private environment store; publish through the required gate. Do not send keys in chat or commit them. Live keys stay disabled unless `BILLING_LIVE_ENABLED=true` is deliberately configured after test acceptance.
5. Enable the Stripe customer portal in the merchant account and verify checkout, signature/replay rejection, subscription status, cancellation and restarting a terminal subscription with authorized test data.

A workspace manager opens hosted checkout or the subscription portal from Settings > Invoices. Existing open sessions are reused. A request whose provider outcome is unknown stays blocked for operator review rather than creating another potentially chargeable subscription. Returning from checkout cannot grant access. Webhooks bind only an existing server-created checkout to its verified workspace; subsequent state is checked with the provider. A subscription does not automatically grant roles or activate business integrations.

The owner's actual merchant country/account has not been supplied; this app has not completed a real or test-provider checkout. Do not advertise active payment processing based on mocked tests. If Stripe is unavailable to the business entity, select an eligible processor and implement/verify its adapter rather than bypassing account requirements.

Reference: [Stripe Checkout subscriptions](https://docs.stripe.com/payments/checkout/build-subscriptions), [Stripe webhook signatures](https://docs.stripe.com/webhooks/signature), [Stripe customer portal](https://docs.stripe.com/customer-management).
