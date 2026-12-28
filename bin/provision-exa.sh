#!/usr/bin/env bash
# Validate a brokered Exa search key and optionally publish a Worker secret.
# Both commands send one potentially billable search. A successful response
# demonstrates that request alone. Check usage and budget separately.
# https://exa.ai/docs/reference/search
# https://developers.cloudflare.com/workers/configuration/secrets/
set +x
set +a
set -euo pipefail

usage() {
  cat >&2 <<'HELP'
Usage: provision-exa.sh verify|wire [--name NAME] [--project-id ID [--env ENV]] [--from-broker]
       wire also accepts [--dir PROJECT] [--binding NAME] [--worker-env ENV] [--wrangler-login]

Use an Exa-named environment variable, the selected Infisical project, or the
host broker. --from-broker selects the host broker explicitly. The source name must
contain an EXA component. Use --binding for a custom Worker name. The default key name is
EXA_SEARCH_API_KEY. --env selects Infisical only and defaults to prod.

verify runs one search without writes. wire can deploy immediately. It stores
an externally sourced key in the selected project and checks the readback
before one Wrangler attempt. --worker-env selects the Worker environment.
Omit it for the configured default. --wrangler-login clears Cloudflare token
overrides before that attempt. Reconcile any failed write before rerunning.
HELP
}

invalid() {
  printf 'Invalid Exa command or target. Use --help for usage.\n' >&2
  exit 2
}

fail() {
  printf '%s\n' "$1" >&2
  exit 1
}

case ${1-} in
  verify | wire) CMD=$1 ;;
  --help | -h)
    usage
    exit 0
    ;;
  *) invalid ;;
esac
shift

NAME=EXA_SEARCH_API_KEY
BINDING=
DIR=.
PROJECT_ID=
ENVV=prod
WORKER_ENV=
LOGIN=0
FROM_BROKER=0
SEEN=' '
while (($#)); do
  option=$1
  shift
  [[ $SEEN != *" $option "* ]] || invalid
  SEEN+="$option "
  case $option in
    --wrangler-login) LOGIN=1 ;;
    --from-broker) FROM_BROKER=1 ;;
    --dir | --binding | --name | --project-id | --env | --worker-env)
      [[ $# -gt 0 && -n ${1-} && ${1-} != -* ]] || invalid
      case $option in
        --dir) DIR=$1 ;;
        --name) NAME=$1 ;;
        --binding) BINDING=$1 ;;
        --project-id) PROJECT_ID=$1 ;;
        --env) ENVV=$1 ;;
        --worker-env) WORKER_ENV=$1 ;;
      esac
      shift
      ;;
    *) invalid ;;
  esac
done

BINDING=${BINDING:-$NAME}
[[ $BINDING =~ ^[a-zA-Z_][a-zA-Z0-9_]*$ && $NAME =~ ^[a-zA-Z_][a-zA-Z0-9_]*$ && _${NAME}_ == *_EXA_* ]] || invalid
for item in "$PROJECT_ID" "$ENVV" "$WORKER_ENV"; do
  [[ -z $item || $item =~ ^[a-zA-Z0-9_][a-zA-Z0-9_.-]*$ ]] || invalid
done
[[ $SEEN != *' --env '* || -n $PROJECT_ID ]] || invalid
if [[ $CMD == verify ]]; then
  [[ $SEEN != *' --binding '* && $SEEN != *' --dir '* && -z $WORKER_ENV && $LOGIN == 0 ]] || invalid
else
  [[ -d $DIR ]] || invalid
  if [[ -x $DIR/node_modules/.bin/wrangler ]]; then
    WRANGLER=./node_modules/.bin/wrangler
  else
    WRANGLER=$(command -v wrangler) || invalid
    [[ $WRANGLER == /* ]] || invalid
  fi
  [[ -f $DIR/wrangler.jsonc || -f $DIR/wrangler.json || -f $DIR/wrangler.toml ]] || invalid
fi

# Never let a target name select unrelated ambient credentials.
unset KEY
KEY=
SOURCE=
if [[ $FROM_BROKER == 0 ]]; then KEY=${!NAME-}; fi
unset "$NAME"
unset EXA_SEARCH_API_KEY EXA_API_KEY
GET_SECRET=${GET_SECRET:-${HOME}/.local/bin/get-secret}
if [[ -n $PROJECT_ID ]]; then
  command -v infisical >/dev/null || fail 'Infisical is required for the selected project.'
fi

readVault() {
  infisical secrets get "$NAME" --projectId "$PROJECT_ID" --env "$ENVV" --plain --silent 2>/dev/null
}

if [[ -n $KEY ]]; then
  SOURCE=environment
elif [[ -n $PROJECT_ID && $FROM_BROKER == 0 ]]; then
  KEY=$(readVault) || fail 'Infisical lookup failed. Check the project or select --from-broker explicitly.'
  SOURCE=project
else
  names=("$NAME")
  if [[ $NAME == EXA_SEARCH_API_KEY ]]; then names+=(EXA_API_KEY); fi
  for candidate in "${names[@]}"; do
    if KEY=$("$GET_SECRET" "$candidate" 2>/dev/null) && [[ -n $KEY ]]; then
      SOURCE=broker
      break
    fi
    KEY=
  done
fi
[[ $KEY =~ ^[a-zA-Z0-9._~-]+$ ]] || fail 'Missing or invalid Exa key. Check the selected credential source.'

# Ignore curl defaults and read the header from stdin. Do not follow redirects.
if ! code=$(printf 'x-api-key: %s\n' "$KEY" | curl -q --silent --output /dev/null --write-out '%{http_code}' \
  --max-time 25 --header @- --header 'Content-Type: application/json' \
  --data '{"query":"company","numResults":1}' https://api.exa.ai/search 2>/dev/null); then
  fail 'Exa search transport failed. No writes attempted.'
fi
case $code in
  200) ;;
  401) fail 'Exa HTTP 401. Check the selected API key.' ;;
  402) fail 'Exa HTTP 402. Check credits and spending limits.' ;;
  429) fail 'Exa HTTP 429. Check rate limits before retrying.' ;;
  [0-9][0-9][0-9]) fail "Exa HTTP $code. No writes attempted." ;;
  *) fail 'Unexpected Exa status. No writes attempted.' ;;
esac
printf 'Exa search succeeded (HTTP 200). Remaining balance unverified.\n' >&2
if [[ $CMD == verify ]]; then exit 0; fi

if [[ -n $PROJECT_ID && $SOURCE != project ]]; then
  printf '%s=%s\n' "$NAME" "$KEY" | infisical secrets set --file /dev/stdin --projectId "$PROJECT_ID" --env "$ENVV" --silent >/dev/null 2>&1 \
    || fail 'Infisical write unconfirmed. Reconcile the project before retrying. Worker untouched.'
  unset CONFIRMED
  if ! CONFIRMED=$(readVault) || [[ $CONFIRMED != "$KEY" ]]; then
    fail 'Infisical readback failed. Reconcile the project before retrying. Worker untouched.'
  fi
  unset CONFIRMED
  printf 'Infisical value verified.\n' >&2
fi

putWorkerSecret() (
  CDPATH='' cd -- "$DIR" || return 1
  if [[ $LOGIN == 1 ]]; then
    unset CLOUDFLARE_API_TOKEN CLOUDFLARE_API_KEY CLOUDFLARE_EMAIL CF_API_TOKEN CF_API_KEY CF_EMAIL
  fi
  set -- secret put "$BINDING"
  if [[ -n $WORKER_ENV ]]; then set -- "$@" --env "$WORKER_ENV"; fi
  printf '%s' "$KEY" | "$WRANGLER" "$@" >/dev/null 2>&1
)

putWorkerSecret || fail 'Worker deployment unconfirmed. Reconcile the serving version and any broker update before retrying.'
printf 'Wrangler accepted the secret. Verify the serving Worker and configure EXA_SEARCH_POLICY_JSON separately.\n' >&2
