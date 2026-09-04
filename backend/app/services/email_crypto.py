"""Cryptographic Utilities for Encrypting and Decrypting SMTP Secrets at Rest."""
import base64
import hashlib
from cryptography.fernet import Fernet
from app.core.config import settings


def _get_fernet_key() -> bytes:
    """Derives a deterministic 32-byte URL-safe base64 encryption key from settings."""
    key_material = settings.ENCRYPTION_KEY or settings.SECRET_KEY
    derived_32bytes = hashlib.sha256(key_material.encode("utf-8")).digest()
    return base64.urlsafe_b64encode(derived_32bytes)


def encrypt_secret(plaintext: str) -> str:
    """Encrypts a plaintext secret string using Fernet (AES-128-CBC + HMAC-SHA256)."""
    if not plaintext:
        return ""
    f = Fernet(_get_fernet_key())
    return f.encrypt(plaintext.encode("utf-8")).decode("utf-8")


def decrypt_secret(ciphertext: str) -> str:
    """Decrypts an encrypted ciphertext secret string back to plaintext."""
    if not ciphertext:
        return ""
    f = Fernet(_get_fernet_key())
    return f.decrypt(ciphertext.encode("utf-8")).decode("utf-8")
