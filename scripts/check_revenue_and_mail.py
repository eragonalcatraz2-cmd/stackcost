#!/usr/bin/env python3
"""
StackCost Revenue, Uptime & Sponsor Email Monitor
-------------------------------------------------
Zero third-party packages required (Python 3.10+ stdlib only).

Features:
1. Checks live BTC balance, satoshis, USD/CNY valuation, and detects NEW incoming
   on-chain transactions for your StackCost BTC address via Mempool.space public API.
2. Checks live site uptime & HTTP status (https://stackcost-dev.pages.dev/).
3. Connects to Gmail via IMAP (when GMAIL_APP_PASSWORD is set in `.env.monitor`)
   to scan recent unread/inbox emails for sponsor, partnership, ad, or pricing inquiries
   and flags threads that likely need your reply.
4. Saves an actionable summary to `reports/latest-digest.md` and optionally notifies
   via Discord/Slack webhook when new BTC income or sponsor emails arrive.
"""

from __future__ import annotations

import datetime as dt
import email
import imaplib
import json
import os
import re
import sys
import urllib.error
import urllib.request
from email.header import decode_header
from email.utils import parsedate_to_datetime
from pathlib import Path
from typing import Any

# Ensure clean UTF-8 output on Windows PowerShell consoles
if hasattr(sys.stdout, "reconfigure"):
    sys.stdout.reconfigure(encoding="utf-8")

ROOT_DIR = Path(__file__).resolve().parent.parent
ENV_FILE = ROOT_DIR / ".env.monitor"
STATE_FILE = ROOT_DIR / "scripts" / ".monitor-state.json"
REPORTS_DIR = ROOT_DIR / "reports"

DEFAULT_SITE_URL = "https://stackcost-dev.pages.dev"
DEFAULT_BTC_ADDRESS = "bc1qqzjtypcj4mf0j0yrmm4h2ekqm2a40e2uk9lg3a"
DEFAULT_EVM_ADDRESS = "0xED261c7431667c91ef28C1320Ff97cF962689710"
BASE_USDC_CONTRACT = "0x833589fCD6eDb6E08f4c7C32D4f71b54bdA02913"
BASE_PUBLIC_RPC = "https://mainnet.base.org"
DEFAULT_GMAIL_USER = "eragonalcatraz2@gmail.com"

SPONSOR_KEYWORDS = [
    "sponsor",
    "sponsorship",
    "advertise",
    "advertising",
    "partnership",
    "partner",
    "affiliate",
    "collab",
    "collaboration",
    "media kit",
    "banner",
    "stackcost",
    "btc",
    "bitcoin",
    "usdt",
    "invoice",
    "pricing correction",
    "promotion",
    "featured",
]

NOISE_SENDERS = [
    "no-reply@",
    "noreply@",
    "notifications@",
    "mailer-daemon@",
    "newsletter@",
]


def load_env(path: Path) -> dict[str, str]:
    env: dict[str, str] = {}
    if not path.exists():
        return env
    for raw_line in path.read_text(encoding="utf-8").splitlines():
        line = raw_line.strip()
        if not line or line.startswith("#") or "=" not in line:
            continue
        key, val = line.split("=", 1)
        env[key.strip()] = val.strip().strip('"').strip("'")
    return env


def fetch_json(url: str, timeout: int = 15) -> Any:
    req = urllib.request.Request(
        url,
        headers={"User-Agent": "StackCost-Monitor/1.0 (+https://stackcost-dev.pages.dev)"},
    )
    with urllib.request.urlopen(req, timeout=timeout) as resp:
        return json.loads(resp.read().decode("utf-8"))


def check_site_uptime(site_url: str) -> dict[str, Any]:
    url = site_url.rstrip("/") + "/"
    req = urllib.request.Request(
        url,
        headers={"User-Agent": "StackCost-Monitor/1.0"},
        method="GET",
    )
    started = dt.datetime.now(dt.timezone.utc)
    try:
        with urllib.request.urlopen(req, timeout=15) as resp:
            elapsed_ms = int((dt.datetime.now(dt.timezone.utc) - started).total_seconds() * 1000)
            body = resp.read(2048).decode("utf-8", errors="ignore")
            return {
                "ok": 200 <= resp.status < 400,
                "status": resp.status,
                "latency_ms": elapsed_ms,
                "has_title": "<title>" in body.lower(),
            }
    except Exception as exc:
        return {"ok": False, "status": 0, "error": str(exc)}


def check_btc_revenue(btc_address: str, prev_seen_txids: set[str]) -> dict[str, Any]:
    addr_url = f"https://mempool.space/api/address/{btc_address}"
    prices_url = "https://mempool.space/api/v1/prices"
    txs_url = f"https://mempool.space/api/address/{btc_address}/txs"

    info = fetch_json(addr_url)
    prices = fetch_json(prices_url)
    txs = fetch_json(txs_url)

    chain = info.get("chain_stats", {})
    mempool = info.get("mempool_stats", {})

    confirmed_sats = int(chain.get("funded_txo_sum", 0)) - int(chain.get("spent_txo_sum", 0))
    unconfirmed_sats = int(mempool.get("funded_txo_sum", 0)) - int(mempool.get("spent_txo_sum", 0))
    total_sats = confirmed_sats + unconfirmed_sats
    total_btc = total_sats / 100_000_000

    usd_rate = float(prices.get("USD", 0))
    # Approximate USD/CNY fallback if CNY key absent from mempool prices
    cny_rate = float(prices.get("CNY", 0)) or (usd_rate * 7.25)

    incoming_txs = []
    new_incoming_txs = []
    for tx in txs[:20]:
        txid = tx.get("txid", "")
        received_sats = 0
        for vout in tx.get("vout", []):
            if vout.get("scriptpubkey_address") == btc_address:
                received_sats += int(vout.get("value", 0))
        if received_sats > 0:
            entry = {
                "txid": txid,
                "sats": received_sats,
                "btc": received_sats / 100_000_000,
                "usd": (received_sats / 100_000_000) * usd_rate,
                "confirmed": bool(tx.get("status", {}).get("confirmed", False)),
            }
            incoming_txs.append(entry)
            if txid and txid not in prev_seen_txids:
                new_incoming_txs.append(entry)

    return {
        "ok": True,
        "address": btc_address,
        "confirmed_sats": confirmed_sats,
        "unconfirmed_sats": unconfirmed_sats,
        "total_btc": total_btc,
        "btc_usd_price": usd_rate,
        "total_usd": total_btc * usd_rate,
        "total_cny_est": total_btc * cny_rate,
        "tx_count": int(chain.get("tx_count", 0)) + int(mempool.get("tx_count", 0)),
        "incoming_txs": incoming_txs,
        "new_incoming_txs": new_incoming_txs,
        "all_seen_txids": [t["txid"] for t in incoming_txs if t.get("txid")],
    }


def check_base_usdc_balance(evm_address: str) -> dict[str, Any]:
    clean_hex = evm_address.lower().replace("0x", "").rjust(64, "0")
    # balanceOf(address) selector = 0x70a08231
    call_data = f"0x70a08231{clean_hex}"
    body = json.dumps({
        "jsonrpc": "2.0",
        "id": 1,
        "method": "eth_call",
        "params": [{"to": BASE_USDC_CONTRACT, "data": call_data}, "latest"],
    }).encode("utf-8")
    req = urllib.request.Request(
        BASE_PUBLIC_RPC,
        data=body,
        headers={"Content-Type": "application/json", "User-Agent": "StackCost-Monitor/1.0"},
        method="POST",
    )
    with urllib.request.urlopen(req, timeout=15) as resp:
        res = json.loads(resp.read().decode("utf-8"))
    raw_hex = res.get("result", "0x0")
    raw_units = int(raw_hex, 16)
    usdc = raw_units / 1_000_000  # Base USDC has 6 decimals
    return {"ok": True, "address": evm_address, "usdc": usdc}


def decode_mime_header(raw_value: str | None) -> str:
    if not raw_value:
        return ""
    parts = decode_header(raw_value)
    decoded = []
    for chunk, charset in parts:
        if isinstance(chunk, bytes):
            decoded.append(chunk.decode(charset or "utf-8", errors="replace"))
        else:
            decoded.append(chunk)
    return "".join(decoded).strip()


def extract_text_snippet(msg: email.message.Message, max_chars: int = 240) -> str:
    text = ""
    if msg.is_multipart():
        for part in msg.walk():
            ctype = part.get_content_type()
            disp = str(part.get("Content-Disposition") or "")
            if ctype == "text/plain" and "attachment" not in disp.lower():
                payload = part.get_payload(decode=True)
                if payload:
                    charset = part.get_content_charset() or "utf-8"
                    text = payload.decode(charset, errors="replace")
                    break
    else:
        payload = msg.get_payload(decode=True)
        if payload:
            charset = msg.get_content_charset() or "utf-8"
            text = payload.decode(charset, errors="replace")

    cleaned = re.sub(r"\s+", " ", text).strip()
    return cleaned[:max_chars] + ("..." if len(cleaned) > max_chars else "")


def check_gmail_inbox(
    gmail_user: str,
    app_password: str,
    lookback_days: int,
) -> dict[str, Any]:
    if not app_password:
        return {
            "configured": False,
            "reason": "GMAIL_APP_PASSWORD not set in .env.monitor (email check skipped).",
        }

    since_date = (dt.datetime.now(dt.timezone.utc) - dt.timedelta(days=lookback_days)).strftime("%d-%b-%Y")
    sponsor_leads: list[dict[str, Any]] = []
    unread_personal: list[dict[str, Any]] = []

    mail = imaplib.IMAP4_SSL("imap.gmail.com", 993, timeout=20)
    try:
        mail.login(gmail_user, app_password)
        mail.select("INBOX", readonly=True)

        status, msg_nums = mail.search(None, f'(SINCE "{since_date}")')
        if status != "OK" or not msg_nums or not msg_nums[0]:
            return {
                "configured": True,
                "scanned_count": 0,
                "sponsor_leads": [],
                "unread_personal": [],
            }

        ids = msg_nums[0].split()
        # Check up to latest 60 emails within lookback window
        recent_ids = ids[-60:]

        # Also get unread IDs set
        _, unread_nums = mail.search(None, "UNSEEN")
        unread_set = set(unread_nums[0].split()) if unread_nums and unread_nums[0] else set()

        for eid in reversed(recent_ids):
            _, data = mail.fetch(eid, "(RFC822)")
            if not data or not isinstance(data[0], tuple):
                continue
            raw_bytes = data[0][1]
            msg = email.message_from_bytes(raw_bytes)
            subject = decode_mime_header(msg.get("Subject"))
            sender = decode_mime_header(msg.get("From"))
            date_str = msg.get("Date") or ""
            try:
                parsed_date = parsedate_to_datetime(date_str).isoformat()
            except Exception:
                parsed_date = date_str

            snippet = extract_text_snippet(msg)
            haystack = f"{subject} {sender} {snippet}".lower()
            is_noise = any(ns in sender.lower() for ns in NOISE_SENDERS)
            matched_keywords = [kw for kw in SPONSOR_KEYWORDS if kw in haystack]
            is_unread = eid in unread_set

            item = {
                "from": sender,
                "subject": subject or "(No subject)",
                "date": parsed_date,
                "unread": is_unread,
                "matched_keywords": matched_keywords,
                "snippet": snippet,
            }

            if matched_keywords and not is_noise:
                sponsor_leads.append(item)
            elif is_unread and not is_noise:
                unread_personal.append(item)

        return {
            "configured": True,
            "scanned_count": len(recent_ids),
            "sponsor_leads": sponsor_leads,
            "unread_personal": unread_personal[:15],
        }
    finally:
        try:
            mail.logout()
        except Exception:
            pass


def send_webhook(webhook_url: str, message: str) -> None:
    if not webhook_url:
        return
    payload = json.dumps({"content": message[:1900], "text": message[:1900]}).encode("utf-8")
    req = urllib.request.Request(
        webhook_url,
        data=payload,
        headers={"Content-Type": "application/json", "User-Agent": "StackCost-Monitor/1.0"},
        method="POST",
    )
    with urllib.request.urlopen(req, timeout=10) as _:
        pass


def load_state() -> dict[str, Any]:
    if not STATE_FILE.exists():
        return {"seen_txids": [], "last_total_sats": 0}
    try:
        return json.loads(STATE_FILE.read_text(encoding="utf-8"))
    except Exception:
        return {"seen_txids": [], "last_total_sats": 0}


def save_state(state: dict[str, Any]) -> None:
    STATE_FILE.parent.mkdir(parents=True, exist_ok=True)
    STATE_FILE.write_text(json.dumps(state, indent=2), encoding="utf-8")


def main() -> int:
    env = load_env(ENV_FILE)
    site_url = env.get("SITE_URL") or os.getenv("SITE_URL") or DEFAULT_SITE_URL
    btc_addr = env.get("BTC_ADDRESS") or os.getenv("BTC_ADDRESS") or DEFAULT_BTC_ADDRESS
    evm_addr = env.get("EVM_ADDRESS") or os.getenv("EVM_ADDRESS") or DEFAULT_EVM_ADDRESS
    gmail_user = env.get("GMAIL_USER") or os.getenv("GMAIL_USER") or DEFAULT_GMAIL_USER
    gmail_pass = env.get("GMAIL_APP_PASSWORD") or os.getenv("GMAIL_APP_PASSWORD") or ""
    lookback_days = int(env.get("GMAIL_LOOKBACK_DAYS") or os.getenv("GMAIL_LOOKBACK_DAYS") or "7")
    webhook_url = env.get("WEBHOOK_URL") or os.getenv("WEBHOOK_URL") or ""

    prev_state = load_state()
    prev_txids = set(prev_state.get("seen_txids", []))

    now_local = dt.datetime.now().strftime("%Y-%m-%d %H:%M:%S")
    site_status = check_site_uptime(site_url)

    try:
        btc_status = check_btc_revenue(btc_addr, prev_txids)
    except Exception as exc:
        btc_status = {"ok": False, "address": btc_addr, "error": str(exc)}

    try:
        usdc_status = check_base_usdc_balance(evm_addr)
    except Exception as exc:
        usdc_status = {"ok": False, "address": evm_addr, "error": str(exc)}

    try:
        mail_status = check_gmail_inbox(gmail_user, gmail_pass, lookback_days)
    except Exception as exc:
        mail_status = {"configured": True, "error": str(exc)}

    # Build report lines
    lines = [
        f"# StackCost Monitor Digest ({now_local})",
        "",
        "## 1. Website Health",
        f"- URL: {site_url}",
        (
            f"- Status: **ONLINE (HTTP {site_status['status']}, {site_status['latency_ms']} ms)**"
            if site_status.get("ok")
            else f"- Status: **ERROR ({site_status.get('error', 'HTTP error')})**"
        ),
        "",
        "## 2. Bitcoin (BTC) Revenue",
        f"- Address: `{btc_addr}`",
    ]

    if btc_status.get("ok"):
        lines.extend([
            f"- Current Balance: **{btc_status['total_btc']:.8f} BTC** ({btc_status['confirmed_sats'] + btc_status['unconfirmed_sats']:,} sats)",
            f"- Est. Value: **${btc_status['total_usd']:,.2f} USD** (approx. ¥{btc_status['total_cny_est']:,.2f} CNY @ ${btc_status['btc_usd_price']:,.0f}/BTC)",
            f"- Total On-Chain Txs: {btc_status['tx_count']}",
            f"- New Incoming Txs Since Last Check: **{len(btc_status['new_incoming_txs'])}**",
        ])
        for tx in btc_status["new_incoming_txs"]:
            lines.append(
                f"  - NEW TX `{tx['txid'][:16]}...`: +{tx['btc']:.8f} BTC (${tx['usd']:.2f}) | Confirmed: {tx['confirmed']}"
            )
        # Update persisted tx state
        merged_txids = sorted(prev_txids.union(btc_status.get("all_seen_txids", [])))
        save_state({
            "seen_txids": merged_txids,
            "last_total_sats": btc_status["confirmed_sats"] + btc_status["unconfirmed_sats"],
            "last_checked": now_local,
        })
    else:
        lines.append(f"- Error querying Mempool.space: {btc_status.get('error')}")

    lines.extend(["", "## 2b. Base Mainnet USDC Revenue (x402)"])
    lines.append(f"- Address: `{evm_addr}`")
    if usdc_status.get("ok"):
        lines.append(f"- Current Base USDC Balance: **${usdc_status['usdc']:,.4f} USDC**")
    else:
        lines.append(f"- Error querying Base RPC: {usdc_status.get('error')}")

    lines.extend(["", f"## 3. Gmail Sponsor & Reply Watch (`{gmail_user}`)"])
    if not mail_status.get("configured"):
        lines.extend([
            f"- Status: **Pending Setup** — {mail_status.get('reason')}",
            "- Action: Copy `.env.monitor.example` to `.env.monitor` and add your Gmail App Password to enable automatic IMAP sponsor scanning.",
        ])
    elif mail_status.get("error"):
        lines.append(f"- IMAP Error: {mail_status['error']}")
    else:
        leads = mail_status.get("sponsor_leads", [])
        unread = mail_status.get("unread_personal", [])
        lines.extend([
            f"- Scanned Recent Messages (last {lookback_days} days): {mail_status.get('scanned_count', 0)}",
            f"- Sponsor / Business Leads Requiring Attention: **{len(leads)}**",
            f"- Other Unread Non-Automated Emails: **{len(unread)}**",
        ])
        if leads:
            lines.append("\n### High-Priority Sponsor / Business Leads")
            for lead in leads:
                flag = "[UNREAD] " if lead["unread"] else ""
                lines.append(
                    f"- {flag}**{lead['subject']}** — From: `{lead['from']}` ({lead['date']}) | Keywords: {', '.join(lead['matched_keywords'])}\n  > {lead['snippet']}"
                )
        if unread:
            lines.append("\n### Other Unread Emails")
            for item in unread[:10]:
                lines.append(
                    f"- **{item['subject']}** — From: `{item['from']}` ({item['date']})\n  > {item['snippet']}"
                )

    report_text = "\n".join(lines) + "\n"
    REPORTS_DIR.mkdir(parents=True, exist_ok=True)
    (REPORTS_DIR / "latest-digest.md").write_text(report_text, encoding="utf-8")

    print(report_text)

    # Alert webhook only if new BTC received or unread sponsor leads detected or site down
    alerts = []
    if not site_status.get("ok"):
        alerts.append(f"SITE DOWN: {site_url}")
    if btc_status.get("ok") and btc_status.get("new_incoming_txs"):
        alerts.append(f"NEW BTC INCOME: {len(btc_status['new_incoming_txs'])} new tx(s)!")
    if mail_status.get("configured") and not mail_status.get("error"):
        unread_leads = [x for x in mail_status.get("sponsor_leads", []) if x.get("unread")]
        if unread_leads:
            alerts.append(f"{len(unread_leads)} unread sponsor email(s) need reply!")

    if alerts and webhook_url:
        try:
            send_webhook(webhook_url, " | ".join(alerts) + "\n" + report_text)
        except Exception as exc:
            print(f"[warn] Webhook send failed: {exc}")

    return 0


if __name__ == "__main__":
    raise SystemExit(main())
