from __future__ import annotations

import ipaddress
import socket
from urllib.parse import urlparse


def _is_private_ip(ip: str) -> bool:
    try:
        addr = ipaddress.ip_address(ip)
    except ValueError:
        return True
    return (
        addr.is_private
        or addr.is_loopback
        or addr.is_link_local
        or addr.is_multicast
        or addr.is_reserved
        or addr.is_unspecified
    )


def validate_public_http_url(raw_url: str) -> str:
    trimmed = raw_url.strip()
    if not trimmed:
        raise ValueError("Website URL is empty.")
    if not trimmed.lower().startswith(("http://", "https://")):
        trimmed = f"https://{trimmed}"
    parsed = urlparse(trimmed)
    if parsed.scheme not in ("http", "https"):
        raise ValueError("Only http:// and https:// URLs are supported.")
    host = (parsed.hostname or "").lower()
    if not host:
        raise ValueError("Website URL is missing a hostname.")
    if (
        host == "localhost"
        or host.endswith(".localhost")
        or host.endswith(".local")
        or host.endswith(".internal")
        or host == "metadata.google.internal"
    ):
        raise ValueError("Local or private network URLs cannot be scanned.")
    try:
        infos = socket.getaddrinfo(host, None)
    except OSError as exc:
        raise ValueError(f'Could not reach host "{host}".') from exc
    for info in infos:
        ip = info[4][0]
        if _is_private_ip(ip):
            raise ValueError("Target resolves to a private or restricted IP address.")
    return parsed.geturl()


def parse_github_repo_url(raw_url: str) -> tuple[str, str, str]:
    trimmed = raw_url.strip()
    if not trimmed.lower().startswith(("http://", "https://")):
        trimmed = f"https://{trimmed}"
    parsed = urlparse(trimmed)
    host = (parsed.hostname or "").lower()
    if host not in ("github.com", "www.github.com"):
        raise ValueError("Repository URL must point to github.com/owner/repo.")
    segments = [seg for seg in parsed.path.split("/") if seg]
    if len(segments) < 2:
        raise ValueError("GitHub URL must include both owner and repository name.")
    owner, repo = segments[0], segments[1].removesuffix(".git")
    return owner, repo, f"https://github.com/{owner}/{repo}"
