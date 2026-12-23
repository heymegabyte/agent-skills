"""Report OAuth declaration names from one Wrangler file on stdin. Python 3.11+."""
import json
import re
import sys
import tomllib

LIMIT = 2 * 1024 * 1024
NAME = re.compile(r'(?:AUTH_GOOGLE|AUTH_GITHUB|GOOGLE|GITHUB|OAUTH)_[A-Z0-9_]+')


def require(condition):
    if not condition:
        raise ValueError


def unique_object(items):
    obj = dict(items)
    require(len(obj) == len(items))
    return obj


def strip_jsonc(text):
    # Preserve strings and token boundaries while dropping comments and trailing commas.
    text = text.replace('\r', '\n')
    out = []
    i = 0
    last = None
    while i < len(text):
        if text.startswith('//', i):
            end = text.find('\n', i + 2)
            i = len(text) if end < 0 else end
            out.append(' ')
        elif text.startswith('/*', i):
            i = text.index('*/', i + 2) + 2
            out.append(' ')
        elif text[i] in ' \n\r\t':
            out.append(text[i])
            i += 1
        else:
            if text[i] in '}]' and last is not None and out[last] == ',':
                out[last] = ' '
            if text[i] == ',':
                require(last is not None and out[last] not in ('{', '[', ','))
            last = len(out)
            if text[i] == '"':
                _, end = json.decoder.scanstring(text, i + 1)
                out.append(text[i:end])
                i = end
            else:
                out.append(text[i])
                i += 1
    return ''.join(out)


def declarations(name, group):
    require(isinstance(group, dict))
    variables = group.get('vars', {})
    secrets = group.get('secrets', {})
    require(isinstance(variables, dict) and isinstance(secrets, dict))
    keys = secrets.get('required', [])
    require(isinstance(keys, list) and all(isinstance(k, str) and k for k in keys))
    return dict(environment=name, variables=sorted(filter(NAME.fullmatch, variables)),
                required=sorted(set(filter(NAME.fullmatch, keys))))


def inventory(data, fmt):
    require(len(data) <= LIMIT)
    text = data.decode('utf-8-sig')
    if fmt == 'toml':
        doc = tomllib.loads(text)
    else:
        require(fmt in ('json', 'jsonc'))
        doc = json.loads(strip_jsonc(text) if fmt == 'jsonc' else text,
                         object_pairs_hook=unique_object, parse_constant=lambda _: require(False))
    result = [declarations(None, doc)]
    env = doc.get('env', {})
    require(isinstance(env, dict))
    for name, group in sorted(env.items()):
        require(name and name.isprintable() and name == name.strip())
        result.append(declarations(name, group))
    return result


if __name__ == '__main__':
    try:
        require(len(sys.argv) == 2)
        print(json.dumps(inventory(sys.stdin.buffer.read(LIMIT + 1), sys.argv[1])))
    except (ValueError, RecursionError, OverflowError, OSError):
        print('Unverified Wrangler configuration', file=sys.stderr)
        sys.exit(2)
