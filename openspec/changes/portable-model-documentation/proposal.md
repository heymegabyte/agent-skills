# Make generated schema documentation portable

Generated model descriptions included site-relative links, Stripe API-root fragments and an
unresolved replacement type. Editor warnings were missing even when upstream documented retirement.
Normalize descriptions during generation and migrate existing comments without changing declarations.
