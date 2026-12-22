"""Validate the HTTPS origin identically at enrollment and lookup."""

import re
from urllib.parse import urlsplit


def infisical_origin(value):
    error = "Use a trusted HTTPS origin without credentials, query or fragment."
    if not isinstance(value, str) or not re.fullmatch(r"https://[^/?#@%\\\s\x00-\x1f\x7f]+/?", value):
        raise ValueError(error)
    try:
        parsed = urlsplit(value)
        port = parsed.port
    except ValueError:
        raise ValueError(error) from None
    if not parsed.hostname or port == 0 or parsed.netloc.endswith(":"):
        raise ValueError(error)
    if ":" in parsed.hostname and not re.fullmatch(r"\[[0-9a-fA-F:.]+\](?::[0-9]+)?", parsed.netloc):
        raise ValueError(error)
    if ":" not in parsed.hostname and not all(
        re.fullmatch(r"[A-Za-z0-9](?:[A-Za-z0-9-]{0,61}[A-Za-z0-9])?", part) for part in parsed.hostname.split(".")
    ):
        raise ValueError(error)
    return value.removesuffix("/")
