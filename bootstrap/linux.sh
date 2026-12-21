#!/usr/bin/env bash
# Linux bootstrap; credentials remain local and all subscription auth uses official CLIs.
set -euo pipefail
[[ $(uname -s) == Linux ]] || {
  printf 'Linux is required.\n' >&2
  exit 1
}
verifyCheckout() {
  local repo="$1" slug="$2" origin state top
  [[ ! -L "$repo" && -d "$repo/.git" && ! -L "$repo/.git" ]] || return 1
  top=$(git -C "$repo" rev-parse --show-toplevel)
  [[ "$top" == "$repo" ]] || return 1
  origin=$(git -C "$repo" remote get-url origin)
  case "${origin%.git}" in
    "https://github.com/$slug" | "git@github.com:$slug" | "ssh://git@github.com/$slug") ;;
    *)
      printf 'Unexpected origin for %s\n' "$slug" >&2
      return 1
      ;;
  esac
  state=$(git -C "$repo" status --porcelain --untracked-files=all)
  [[ -z "$state" ]] || {
    printf 'Preserving pending work in %s\n' "$repo" >&2
    return 1
  }
}
shared="$HOME/ai/repos/agent-skills"
router="$HOME/ai/tools/claw-router"
if [[ -e "$shared" || -L "$shared" ]]; then verifyCheckout "$shared" heymegabyte/agent-skills; fi
if [[ -e "$router" || -L "$router" ]]; then verifyCheckout "$router" dennisonbertram/claw-router; fi
export PATH="$HOME/.local/bin:$HOME/ai/tools/bin:$HOME/.volta/bin:$PATH"
for tool in curl git python3 jq; do
  command -v "$tool" >/dev/null || {
    printf 'Install prerequisite %s and retry.\n' "$tool" >&2
    exit 1
  }
done
scratch=$(mktemp -d)
trap 'rm -rf -- "$scratch"' EXIT
mkdir -p "$HOME/ai/repos" "$HOME/ai/tools/bin" "$HOME/ai/research" "$HOME/.local/bin"
if ! command -v node >/dev/null; then
  curl --proto "=https" --proto-redir "=https" --max-time 120 -fsSL https://get.volta.sh -o "$scratch/volta-install.sh"
  bash "$scratch/volta-install.sh" --skip-setup
  volta install node@24
fi
node -e 'if (Number(process.versions.node.split(".")[0]) < 24) process.exit(1)' || {
  printf 'Node 24 or newer required.\n' >&2
  exit 1
}
command -v npm >/dev/null
if ! command -v gh >/dev/null; then
  python3 - <<'PY'
import hashlib, io, json, os, pathlib, platform, tarfile, tempfile, urllib.request
root=pathlib.Path.home()/'ai/tools'
def download(url,limit):
    if not url.startswith(('https://api.github.com/', 'https://github.com/cli/cli/releases/download/')):
        raise ValueError('Unexpected release host')
    with urllib.request.urlopen(url,timeout=60) as response:
        data=response.read(limit+1)
        if len(data)>limit: raise ValueError('Oversized release asset')
        return data
release=json.loads(download('https://api.github.com/repos/cli/cli/releases/latest', 4194304))
arch={'x86_64':'amd64','aarch64':'arm64'}.get(platform.machine())
if not arch: raise SystemExit('Unsupported GitHub CLI architecture')
asset=next(a for a in release['assets'] if a['name'].endswith(f'linux_{arch}.tar.gz'))
data=download(asset['browser_download_url'], 134217728)
checks=next(a for a in release['assets'] if a['name'].endswith('checksums.txt'))
expected=next(line.split()[0] for line in download(checks['browser_download_url'], 1048576).decode().splitlines() if len(line.split())==2 and line.split()[-1]==asset['name'])
if hashlib.sha256(data).hexdigest()!=expected: raise SystemExit('GitHub CLI checksum mismatch')
with tarfile.open(fileobj=io.BytesIO(data)) as archive:
    member=archive.getmember(asset['name'].removesuffix('.tar.gz')+'/bin/gh')
    if not member.isfile() or not 0 < member.size <= 268435456: raise ValueError('Unexpected gh executable')
    with tempfile.TemporaryDirectory(dir=root/'bin') as stage:
        binary=pathlib.Path(stage)/'gh'
        binary.write_bytes(archive.extractfile(member).read())
        binary.chmod(0o755)
        os.link(binary,root/'bin/gh')
PY
fi
if ! gh auth status --hostname github.com >/dev/null 2>&1; then
  gh auth login --hostname github.com --git-protocol https --web
fi
gh auth setup-git --hostname github.com
if ! git config --global user.name >/dev/null; then
  login=$(gh api --hostname github.com user --jq .login)
  [[ -n "$login" ]]
  git config --global user.name "$login"
fi
if ! git config --global user.email >/dev/null; then
  email=$(gh api --hostname github.com user --jq '"\(.id)+\(.login)@users.noreply.github.com"')
  [[ -n "$email" ]]
  git config --global user.email "$email"
fi
if [[ ! -e "$shared" ]]; then gh repo clone heymegabyte/agent-skills "$shared" -- --branch main; fi
verifyCheckout "$shared" heymegabyte/agent-skills
[[ $(git -C "$shared" symbolic-ref --short HEAD) == main ]] || {
  printf 'Expected main branch.\n' >&2
  exit 1
}
git -C "$shared" fetch origin main
git -C "$shared" merge --ff-only FETCH_HEAD
[[ $(git -C "$shared" rev-parse HEAD) == "$(git -C "$shared" rev-parse FETCH_HEAD)" ]] || {
  printf 'Preserving unpublished commits.\n' >&2
  exit 1
}
verifyCheckout "$shared" heymegabyte/agent-skills
python3 "$shared/bootstrap/install-rtk.py"
if ! command -v codex >/dev/null; then npm install -g @openai/codex@latest; fi
if ! codex login status >/dev/null 2>&1; then codex login; fi
if ! command -v claude >/dev/null; then
  curl --proto "=https" --proto-redir "=https" --max-time 120 -fsSL https://claude.ai/install.sh -o "$scratch/claude-install.sh"
  bash "$scratch/claude-install.sh" latest
fi
for tool in openclaw opencode; do
  if ! command -v "$tool" >/dev/null; then
    package=openclaw
    if [[ "$tool" == opencode ]]; then package=opencode-ai; fi
    npm install -g --allow-scripts=opencode-ai,@google/genai,esbuild,koffi,protobufjs,openclaw "$package@latest"
    prefix=$(npm prefix -g)
    export PATH="$PATH:$prefix/bin"
    command -v "$tool" >/dev/null
  fi
done
if [[ ! -e "$router" ]]; then
  git clone https://github.com/dennisonbertram/claw-router.git "$router"
fi
verifyCheckout "$router" dennisonbertram/claw-router
bash "$router/install.sh"
if ! cr --provider codex doctor codex-primary >/dev/null 2>&1; then
  if ! cr list 2>/dev/null | grep -q codex-primary; then cr --provider codex register-default codex-primary; fi
fi
cr --provider codex doctor codex-primary >/dev/null
cr policy usage-aware
cr --provider codex policy usage-aware
python3 - "$shared" <<'PY'
import json, pathlib, re, subprocess, sys
root=pathlib.Path(sys.argv[1])
machines=root/'machines'
if machines.is_symlink(): raise ValueError('Linked machine directory')
prior=set(machines.glob('*.md'))
subprocess.run([sys.executable,root/'control-plane/configure-host.py'],check=True)
identity=json.loads((pathlib.Path.home()/'.config/agent-fleet/machine.json').read_text())
name=identity['machineId']
if not re.fullmatch(r'[a-zA-Z0-9-]+',name): raise ValueError('Unexpected machine ID')
profile=machines/(name+'.md')
if profile != pathlib.Path(identity['profile']) or profile.is_symlink() or not profile.is_file():
    raise ValueError('Unexpected machine profile')
if profile not in prior:
    relative=str(profile.relative_to(root))
    subprocess.run(['git','add','--',relative],cwd=root,check=True)
    subprocess.run(['git','commit','--only','-m','docs(machines): register '+name,'--',relative],cwd=root,check=True)
PY
openclaw config validate
openclaw gateway install
openclaw gateway status
loginctl enable-linger "$(id -un)"
python3 "$shared/control-plane/finish-setup.py"
printf 'Fleet installed. Complete isolated Claude logins with fleet-account-login claude-1 (then 2 and 3).\n'
