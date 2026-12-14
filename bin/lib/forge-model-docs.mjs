// Normalize only provider syntax with a known meaning in these model descriptions.
const stripePaths = new Map([
  ['create_file', 'files/create'],
  ['invoice', 'invoices/object'],
  [
    'payment_intent_object-setup_future_usage',
    'payment_intents/object#payment_intent_object-setup_future_usage',
  ],
  ['setup_intent_object-customer', 'setup_intents/object#setup_intent_object-customer'],
  ['payout_object', 'payouts/object'],
  ['scheduled_queries', 'sigma/scheduled_queries'],
  ...[
    'financial_accounts',
    'outbound_payments',
    'outbound_transfers',
    'received_credits',
    'received_debits',
    'transactions',
  ].map((id) => [id, 'treasury/' + id]),
  ...[
    'coupons',
    'invoiceitems',
    'invoices',
    'payment_intents',
    'prices',
    'products',
    'promotion_codes',
    'quotes',
    'subscriptions',
  ].map((id) => [id, id]),
]);

function destination(provider, url) {
  if (url === 'http://www.gnu.org/software/gzip/manual/gzip.html')
    return 'https://www.rfc-editor.org/rfc/rfc1952';
  if (url === 'http://www.iso.org/iso/home/standards/country_codes.htm')
    return 'https://developer.squareup.com/reference/square/objects/Country';
  if (provider === 'Stripe API') {
    if (url === '/api#external_accounts')
      return 'https://docs.stripe.com/connect/payouts-connected-accounts';
    const key = /^(?:https:\/\/api\.stripe\.com)?#([\w-]+)$/.exec(url)?.[1];
    if (stripePaths.has(key)) return 'https://docs.stripe.com/api/' + stripePaths.get(key);
    if (/^\/[^/]/.test(url)) return 'https://docs.stripe.com' + url;
    return url.replace(
      'https://docs.stripe.com/docs/treasury/',
      'https://docs.stripe.com/treasury/',
    );
  }
  if (provider === 'OpenAI API' && url.startsWith('/docs/')) {
    const page = url.split('#')[0];
    const root = 'https://developers.openai.com/api';
    if (/^\/docs\/(assistants\/|api-reference\/(threads|messages))/.test(page))
      return root + '/docs/assistants/migration';
    if (page === '/docs/api-reference/audio/create-transcription')
      return root + '/reference/resources/audio/subresources/transcriptions/methods/create';
    if (page === '/docs/api-reference/responses/object')
      return root + '/reference/resources/responses/methods/create';
    if (page === '/docs/guides/custom-grammars') return root + '/docs/guides/function-calling';
    if (page.startsWith('/docs/api-reference/')) return 'https://platform.openai.com' + url;
    if (page === '/docs/models') return root + page;
    if (page === '/docs/guides/images' || page === '/docs/guides/vision')
      return root + '/docs/guides/images-vision';
    if (page === '/docs/guides/tools-remote-mcp') return root + '/docs/guides/tools-connectors-mcp';
    if (page === '/docs/guides/text-generation') return root + '/docs/guides/text';
    return root + url;
  }
  return url;
}

export function modelDoc(provider, name, description, deprecated, names) {
  let text = (description ?? '')
    .trim()
    .replace(/[ \t]+$/gm, '')
    .replaceAll('*/', '* /')
    .replace(/^([ \t]*\**[ \t]*)@/gm, '$1&#64;')
    .replace(/\]\(([^)\s]+)\)/g, (_, url) => '](' + destination(provider, url) + ')');
  if (
    provider === 'OpenAI API' &&
    /^(Create)?EvalStoredCompletionsDataSourceConfig$/.test(name) &&
    text === 'Deprecated in favor of LogsDataSourceConfig.'
  ) {
    const target = name.replace('StoredCompletions', 'Logs');
    if (names.has(target)) {
      text =
        'This snapshot uses {@link ' +
        names.get(target) +
        '}. See [Evals migration](https://developers.openai.com/api/docs/guides/evals).';
      deprecated = true;
    }
  }
  if (
    provider === 'Square' &&
    /deprecated at\s+(?:Square API )?version \d{4}-\d{2}-\d{2}/i.test(text)
  )
    deprecated = true;
  if (
    provider === 'Stripe API' &&
    (text.startsWith('[Deprecated]') ||
      (name === 'source' && text.includes('deprecated [Sources API]')))
  )
    deprecated = true;
  if (provider === 'Twilio - Messaging' && text.startsWith('DEPRECATED.')) deprecated = true;
  if (deprecated === true)
    text = ('@deprecated ' + text.replace(/^(?:\[Deprecated\]|DEPRECATED\.)\s*/, '')).trimEnd();
  return text ? '/** ' + text + ' */\n' : '';
}
