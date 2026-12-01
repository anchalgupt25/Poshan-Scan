"""Email delivery for OTP codes.

Production: uses Resend (https://resend.com — 100 emails/day free).
Dev / no key: logs the OTP to stdout so testing works without signup.

Set RESEND_API_KEY in backend/.env to enable real email delivery.
Set RESEND_FROM to an address on a domain verified in Resend.

**The sender decides who can receive.** `onboarding@resend.dev` is Resend's
shared sandbox address: mail from it is delivered only to the Resend account
owner's own inbox, and every other recipient is refused with HTTP 403. Used in
production it looks like "OTP works for me and for nobody else", which is
exactly how it presented. `nouriscan.app` has been verified since May 2026, so
the sender must be an address on it.
"""
from __future__ import annotations

import logging
import os
from typing import Tuple

import httpx

logger = logging.getLogger(__name__)

_RESEND_API   = "https://api.resend.com/emails"
_DEFAULT_FROM = "NouriScan <no-reply@nouriscan.app>"

# Resend's shared sandbox domain. Mail from it reaches the account owner and
# no one else, so it must never be the sender in production.
_SANDBOX_DOMAIN = "resend.dev"


def _usable_sender(configured: str) -> str:
    """The address to send from, which is not always the one configured.

    A sender on Resend's sandbox domain cannot deliver to anyone but the
    account owner, so in a beta it means *every new sign-up fails* while the
    owner's own testing succeeds. That is a configuration fault with no safe
    reading, and the environment that carries it is not always reachable: here
    it was set in the Render dashboard, which overrides the blueprint in the
    repository, so the repository could not correct it.

    So the sandbox sender is refused and the verified default used instead. A
    deliberate sandbox sender — testing deliverability, say — is still possible
    with RESEND_ALLOW_SANDBOX=1, which has to be set on purpose.
    """
    configured = (configured or "").strip()
    if not configured:
        return _DEFAULT_FROM
    if _SANDBOX_DOMAIN not in configured:
        return configured
    if os.getenv("RESEND_ALLOW_SANDBOX", "").strip() == "1":
        logger.warning(
            "RESEND_FROM is %r, on Resend's sandbox domain, and "
            "RESEND_ALLOW_SANDBOX=1 — mail will reach only the Resend account "
            "owner.", configured,
        )
        return configured
    logger.error(
        "RESEND_FROM is %r, on Resend's sandbox domain: mail from it reaches "
        "only the Resend account owner and every other recipient is refused "
        "with 403. Sending from %r instead. Fix RESEND_FROM where it is set "
        "(for this service, the Render dashboard).",
        configured, _DEFAULT_FROM,
    )
    return _DEFAULT_FROM


async def send_otp_email(to_email: str, code: str) -> Tuple[bool, str]:
    """Send a 6-digit OTP to `to_email`. Returns (ok, message_or_id).

    Without RESEND_API_KEY, just logs the code (dev mode).
    """
    api_key = os.getenv("RESEND_API_KEY", "").strip()
    sender  = _usable_sender(os.getenv("RESEND_FROM", _DEFAULT_FROM))

    if not api_key:
        # Dev fallback — print the OTP so the developer can sign in
        logger.warning("=" * 60)
        logger.warning("RESEND_API_KEY not set — printing OTP to console.")
        logger.warning("Email: %s    OTP: %s", to_email, code)
        logger.warning("Set RESEND_API_KEY in backend/.env for real email.")
        logger.warning("=" * 60)
        print(f"\n📧 OTP for {to_email}: {code}\n")
        return True, "dev-console"

    subject = f"Your Nouri Scan code: {code}"
    html = f"""<!DOCTYPE html>
<html><body style="font-family: -apple-system, BlinkMacSystemFont, sans-serif; background:#FBF6EE; padding:40px 20px;">
  <div style="max-width:480px; margin:0 auto; background:#fff; border-radius:20px; padding:36px; box-shadow:0 8px 24px rgba(58,46,38,0.10);">
    <h1 style="font-family:Georgia,serif; font-size:28px; color:#8B3A28; margin:0 0 8px;">Nouri<em style="color:#D8694A;">Scan</em></h1>
    <p style="font-size:14px; color:#6A5A4E; margin:0 0 24px;">Your sign-in code</p>
    <div style="font-size:38px; font-weight:700; letter-spacing:8px; color:#3A2E26; text-align:center; padding:24px; background:#F4E9D7; border-radius:14px;">{code}</div>
    <p style="font-size:13px; color:#9E8E7E; margin-top:24px; line-height:1.5;">
      Enter this code in the Nouri Scan app to sign in. It expires in 10 minutes. If you didn't request this, you can safely ignore it.
    </p>
  </div>
</body></html>"""

    payload: dict = {
        "from": sender,
        "to": [to_email],
        "subject": subject,
        "html": html,
        "text": f"Your Nouri Scan code: {code}\n\nIt expires in 10 minutes.",
    }
    # Replies to a no-reply address are otherwise lost in a closed beta, where
    # a confused parent replying to the code email is a real support channel.
    reply_to = os.getenv("RESEND_REPLY_TO", "").strip()
    if reply_to:
        payload["reply_to"] = reply_to

    try:
        async with httpx.AsyncClient(timeout=15) as client:
            r = await client.post(
                _RESEND_API,
                headers={
                    "Authorization": f"Bearer {api_key}",
                    "Content-Type": "application/json",
                },
                json=payload,
            )
            if r.status_code >= 400:
                # Resend's own sentence, in the log. The status code alone does
                # not say whether the sender, the key or the recipient is at
                # fault, and this failure cost an afternoon for want of it.
                logger.error(
                    "Resend refused the message: HTTP %s %s (from=%r to=%r)",
                    r.status_code, r.text[:400], sender, to_email,
                )
                if r.status_code == 403 and _SANDBOX_DOMAIN in sender:
                    logger.error(
                        "This is the sandbox-sender fault above: RESEND_FROM must "
                        "be an address on a domain verified in Resend."
                    )
                # The caller's message goes to the browser, so it carries no
                # vendor detail: Resend's 403 text quotes the account owner's
                # email address.
                return False, "email_provider_refused"
            data = r.json()
            return True, data.get("id", "sent")
    except Exception as e:
        logger.exception("Resend send failed")
        return False, str(e)
