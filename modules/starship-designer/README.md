# Starship Designer — v2.0.1
Optional in-repository module. It uses the same authoritative combat engine as the game. The game retains runtime support for immutable custom hulls; it does not use design generation or valuation to resolve existing battles.

## Layout
- ui/ lazy-loaded interface and browser simulation worker
- design/ draft construction and House Churio templates
- technology/ race profile registry and capability gates; see [race framework](docs/race-framework.md)
- valuation/ CP model, enhancement and fighter pricing
- engineering/ engineering report
- scs/ layout and combat draft generation
- catalogue/ owner-scoped storage and approval compiler
- simulation/ controlled benchmark
- integration/ single HTTP entry point
- tests/, scripts/, docs/ independent tests, tools and historical methodology

## Operator controls
Set Worker vars in wrangler.jsonc (or deployment configuration), not browser storage. `STARSHIP_DESIGNER_ENABLED=false` hides the entry and denies all authenticated shipyard endpoints. `STARSHIP_EXPERIMENTAL_BATTLES_ENABLED=false` denies new approvals and solo creation while permitting catalogue access. `STARSHIP_BALANCE_LAB_ENABLED=false` denies benchmark input and hides its UI. Only true/1 enable when explicitly set; absence preserves previous behaviour. Master off overrides both child switches. Existing pinned battles continue through core game routes and can finish/delete normally. Existing saved designs/approvals and browser drafts remain intact. A previously exported benchmark can still run offline; the switch controls new server inputs, not code already downloaded. Settings are deployment-owner configuration, not an unauthenticated in-game admin switch. Clients refresh flags every 15 seconds, retaining last confirmed capabilities on transient network failures; API denial is immediate for requests to the configured Worker.

## Development
New short-lived `designer/vX.Y-description` branches and PRs to main. Change module version.mjs and module.json together, add CHANGELOG entry, use `npm run test:designer` and `npm run test:game`, then full tests/build and module workflow. Keep rules authoritative in shared/ and pinned battle resolution in worker/. Compatibility re-exports and CLI/test entry points at former paths preserve existing integrations. The existing D1 migrations remain at repository root and should be applied before deployment. Ordinary lobby/game deletion does not query the optional tables; foreign-key cascade removes a pinned hull when its parent game is deleted. A disabled fresh legacy installation can still use the ordinary lobby before the optional migrations, but existing custom battle records require their schema. No schema migration in v1.10. Permanent physical removal is a separate migration: archive/export designs, remove module import/compatibility entry points and dedicated tests, preserve pinned runtime and tables until all dependent battles are safely retired. Feature-off is non-destructive and does not physically exclude the bundled code.

A generic React error boundary contains lazy-load/render failures and lets the player return to the battle lobby without restarting the app. No editor error boundary catches unrelated core battle errors.
