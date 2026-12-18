import secrets, hashlib
PREFIX = "SMARTOPD1:"

def generate_token() -> str:
    """Cryptographically random credential only. No patient/medical data inside."""
    return PREFIX + secrets.token_urlsafe(32)

def hash_token(token: str) -> str:
    t = token.strip()
    if t.startswith(PREFIX): t = t[len(PREFIX):]
    return hashlib.sha256(t.encode()).hexdigest()

def token_prefix(token: str) -> str:
    t = token.strip()
    if t.startswith(PREFIX): t = t[len(PREFIX):]
    return t[:12]
