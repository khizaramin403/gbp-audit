"""Checks Clerk sign-in tokens. Login is off until CLERK_PUBLISHABLE_KEY is set."""

import base64
import binascii

import jwt
from anyio import to_thread


class InvalidToken(Exception):
    """The token is expired, forged, or made for another site."""


class AuthUnavailable(Exception):
    """Clerk's public keys could not be loaded."""


def issuer_from_key(publishable_key: str) -> str:
    # A key is "pk_test_" or "pk_live_" plus the Clerk domain in base64, ending in "$"
    encoded = publishable_key.rpartition("_")[2]
    try:
        domain = base64.b64decode(encoded + "=" * (-len(encoded) % 4), validate=True).decode()
    except (binascii.Error, UnicodeDecodeError):
        domain = ""
    if not publishable_key.startswith("pk_") or not domain.endswith("$") or "." not in domain:
        raise ValueError("CLERK_PUBLISHABLE_KEY is not a Clerk publishable key (it starts with pk_)")
    return "https://" + domain.removesuffix("$")


class ClerkAuth:
    def __init__(self, publishable_key: str, origins: list[str]) -> None:
        self._issuer = issuer_from_key(publishable_key)
        self._origins = origins
        self._keys = jwt.PyJWKClient(f"{self._issuer}/.well-known/jwks.json", lifespan=3600, timeout=5)

    async def user_id(self, token: str) -> str:
        try:
            key = await to_thread.run_sync(self._keys.get_signing_key_from_jwt, token)
            claims = jwt.decode(
                token,
                key.key,
                algorithms=["RS256"],                    # never trust the algorithm named in the token
                issuer=self._issuer,
                leeway=5,
                options={"require": ["exp", "iat", "iss", "sub"], "verify_aud": False},
            )
        except jwt.PyJWKClientConnectionError as error:
            raise AuthUnavailable from error
        except (jwt.InvalidTokenError, jwt.PyJWKClientError) as error:
            raise InvalidToken from error
        # azp is the website the user signed in on. Clerk may leave it out.
        if claims.get("azp") and claims["azp"] not in self._origins:
            raise InvalidToken
        return claims["sub"]
