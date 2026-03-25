from __future__ import annotations

import hashlib
import json
import re
from collections import Counter
from datetime import UTC, datetime, timedelta
from urllib.parse import urlparse

from sqlmodel import Session, select

from backend.common.database import engine
from backend.common.models.schemas import (
    BrowserTelemetryRequest,
    BrowserTelemetryStatusResponse,
    ExtensionSignalStatus,
)
from backend.common.models.sql import EventRaw

INTEREST_KEYWORDS = {
    "startup": {"startup", "funding", "vc", "founder", "saas"},
    "markets": {"market", "stocks", "ipo", "earnings", "equity"},
    "policy": {"budget", "policy", "regulation", "tax", "government"},
    "ai": {"ai", "artificial", "chip", "semiconductor", "model"},
    "consumer": {"inflation", "consumption", "retail", "fmcg", "demand"},
    "mobility": {"ev", "battery", "mobility", "auto", "vehicle"},
}


def _now_utc() -> datetime:
    return datetime.now(UTC)


def _parse_timestamp(value: str) -> datetime:
    normalized = value.strip()
    if normalized.endswith("Z"):
        normalized = normalized[:-1] + "+00:00"
    try:
        parsed = datetime.fromisoformat(normalized)
    except ValueError:
        return _now_utc()
    if parsed.tzinfo is None:
        return parsed.replace(tzinfo=UTC)
    return parsed.astimezone(UTC)


def _event_hash(user_id: int, request: BrowserTelemetryRequest) -> str:
    payload = {
        "user_id": user_id,
        "url": request.url,
        "title": request.title,
        "hostname": request.hostname,
        "timestamp": request.timestamp,
        "event_type": request.event_type,
        "dwell_seconds": request.dwell_seconds,
    }
    raw = json.dumps(payload, sort_keys=True).encode("utf-8")
    return hashlib.sha256(raw).hexdigest()


def infer_topic_tags(url: str, title: str, hostname: str, provided: list[str] | None = None) -> list[str]:
    tags = [tag.strip().lower() for tag in (provided or []) if tag.strip()]
    searchable = f"{url} {title} {hostname}".lower()
    for label, keywords in INTEREST_KEYWORDS.items():
        if any(keyword in searchable for keyword in keywords) and label not in tags:
            tags.append(label)
    return tags[:12]


def record_browser_event(user_id: int, request: BrowserTelemetryRequest) -> BrowserTelemetryStatusResponse:
    topic_tags = infer_topic_tags(request.url, request.title, request.hostname, request.topic_tags)
    parsed_host = urlparse(request.url).hostname or request.hostname
    ts = _parse_timestamp(request.timestamp)
    payload = {
        "user_id": user_id,
        "url": request.url,
        "title": request.title,
        "hostname": parsed_host,
        "timestamp": ts.isoformat(),
        "event_type": request.event_type,
        "dwell_seconds": request.dwell_seconds,
        "referrer_host": request.referrer_host,
        "topic_tags": topic_tags,
        "extension_version": request.extension_version,
    }
    session_id = request.session_id or f"browser-{user_id}"
    content_hash = _event_hash(user_id, request)

    with Session(engine) as session:
        cutoff = _now_utc() - timedelta(minutes=2)
        duplicate = session.exec(
            select(EventRaw).where(
                EventRaw.hash == content_hash,
                EventRaw.ts >= cutoff,
            )
        ).first()
        if duplicate is None:
            session.add(
                EventRaw(
                    event_type=request.event_type,
                    ts=ts.replace(tzinfo=None),
                    session_id=session_id,
                    payload_json=json.dumps(payload),
                    hash=content_hash,
                    source="browser_extension",
                )
            )
            session.commit()

    return get_browser_signal_snapshot(user_id)


def get_browser_signal_snapshot(user_id: int) -> BrowserTelemetryStatusResponse:
    status = _snapshot_for_user(user_id)
    return BrowserTelemetryStatusResponse(
        connected=status.connected,
        event_count=status.event_count,
        recent_domains=status.recent_domains,
        topic_tags=status.topic_tags,
        last_seen=status.last_seen,
        consent_mode=status.consent_mode,
    )


def get_extension_signal_status(user_id: int) -> ExtensionSignalStatus:
    return _snapshot_for_user(user_id)


def _snapshot_for_user(user_id: int) -> ExtensionSignalStatus:
    with Session(engine) as session:
        events = session.exec(
            select(EventRaw)
            .where(EventRaw.source == "browser_extension")
            .order_by(EventRaw.ts.desc())
        ).all()

    domain_counter: Counter[str] = Counter()
    tag_counter: Counter[str] = Counter()
    event_count = 0
    last_seen: str | None = None

    for event in events:
        try:
            payload = json.loads(event.payload_json)
        except json.JSONDecodeError:
            continue
        if int(payload.get("user_id", -1)) != user_id:
            continue
        event_count += 1
        hostname = str(payload.get("hostname") or "").strip().lower()
        if hostname:
            domain_counter[hostname] += 1
        for tag in payload.get("topic_tags") or []:
            cleaned = re.sub(r"[^a-z0-9_+-]", "", str(tag).lower())
            if cleaned:
                tag_counter[cleaned] += 1
        if last_seen is None:
            last_seen = str(payload.get("timestamp") or event.ts.isoformat())

    recent_domains = [domain for domain, _count in domain_counter.most_common(4)]
    topic_tags = [tag for tag, _count in tag_counter.most_common(5)]
    return ExtensionSignalStatus(
        connected=event_count > 0,
        event_count=event_count,
        recent_domains=recent_domains,
        topic_tags=topic_tags,
        last_seen=last_seen,
        consent_mode="per-domain",
    )
