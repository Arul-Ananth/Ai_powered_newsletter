from __future__ import annotations

import asyncio
from datetime import datetime

from backend.common.models.schemas import (
    BriefingSection,
    CoverageCluster,
    NewsExperience,
    NewsResponse,
    SignalMetric,
    StoryEvent,
    TranslationSnippet,
    VideoScene,
)
from backend.common.services.llm.crew_builder import build_newsletter_crew
from backend.common.services.llm.provider_factory import build_llm
from backend.common.services.llm.tool_policy import build_search_tools
from backend.common.services.memory.memory_sanitizer import sanitize_memory_context
from backend.common.services.memory.vector_db import (
    get_memory_context,
    get_recent_clipboard_context,
    is_clipboard_history_query,
)

TIME_SENSITIVE_TERMS = (
    "today",
    "todays",
    "current date",
    "actual current date",
    "latest",
    "recent",
)
CURRENT_EVENTS_TERMS = (
    "world events",
    "world event",
    "world news",
    "news today",
    "current events",
    "headlines",
)
PERSONA_PROFILES = {
    "investor": {
        "label": "Mutual Fund Investor",
        "angle": "portfolio exposure, earnings spillover, and near-term market signals",
        "watch": "which sectors reprice first and where consensus still looks complacent",
    },
    "founder": {
        "label": "Startup Founder",
        "angle": "capital availability, competitor response, and downstream demand shifts",
        "watch": "whether incumbents absorb the move or leave room for new category creation",
    },
    "student": {
        "label": "Business Student",
        "angle": "clear explainers, first-principles framing, and the bigger business lesson",
        "watch": "which concepts matter enough to track over the next few weeks",
    },
}
MODE_LABELS = {
    "newsroom": "My ET",
    "navigator": "News Navigator",
    "video": "AI News Video Studio",
    "story_arc": "Story Arc Tracker",
    "vernacular": "Vernacular Engine",
}
LANGUAGE_SNIPPETS = {
    "hindi": ("Hindi", "Bazaar is not reacting to headlines alone", "Niveshak ke liye asli sawal yeh hai ki is khabar se agle 2 se 6 hafte mein kaunsa sector move karega."),
    "tamil": ("Tamil", "Indha seithi oru simple update illa", "Mudhal paarvaiyil headline pola theriyum, aana business impact supply chain, pricing, matrum investor confidence moolam velippadum."),
    "telugu": ("Telugu", "Ee story ki market lo rendu layers unnayi", "Headline kanna important ayye vishayam enti ante, ee development demand, margins, mariyu regulation pai ela effect chestundi anedi."),
    "bengali": ("Bengali", "Ei khobor sudhu headline noy", "Bastob prosno holo ei move porer kichhu shoptaho te growth, cost, aar investor sentiment ke kibhabe poriborton korbe."),
}


def _is_time_sensitive_query(topic: str) -> bool:
    lowered = topic.lower()
    return any(term in lowered for term in TIME_SENSITIVE_TERMS)


def _is_current_events_query(topic: str) -> bool:
    lowered = topic.lower()
    return _is_time_sensitive_query(topic) and any(term in lowered for term in CURRENT_EVENTS_TERMS)


def _needs_current_date(topic: str) -> bool:
    lowered = topic.lower()
    return "today" in lowered or "todays date" in lowered or "today's date" in lowered or "current date" in lowered


def _runtime_now() -> datetime:
    return datetime.now().astimezone()


def _runtime_date_label(now: datetime) -> str:
    return now.strftime("%B %d, %Y")


def _runtime_datetime_context(now: datetime) -> str:
    return (
        f"Runtime Date Context:\n"
        f"- Today is {_runtime_date_label(now)}.\n"
        f"- Local timestamp: {now.isoformat()}.\n"
        f"- Treat references to 'today' and 'current' as this local runtime date."
    )


def _format_date_only_response(now: datetime) -> str:
    return (
        "### Current Date\n\n"
        f"Today is **{_runtime_date_label(now)}**.\n\n"
        f"Local timestamp: `{now.isoformat()}`"
    )


def _clean_search_lines(result: str, *, limit: int = 3) -> list[str]:
    lines: list[str] = []
    for raw in result.splitlines():
        cleaned = raw.strip()
        if not cleaned:
            continue
        if cleaned.startswith("-"):
            cleaned = cleaned[1:].strip()
        if cleaned:
            lines.append(cleaned)
        if len(lines) >= limit:
            break
    return lines


def _search_unavailable(result: str) -> bool:
    lowered = result.lower()
    markers = (
        "web search unavailable",
        "fallback search unavailable",
        "error executing",
        "no results",
        "no extractable content",
        "search blocked by security policy",
    )
    return any(marker in lowered for marker in markers)


def _normalized_persona(persona: str | None) -> str:
    key = (persona or "investor").strip().lower().replace("-", "_")
    return key if key in PERSONA_PROFILES else "investor"


def _normalized_mode(briefing_mode: str | None) -> str:
    key = (briefing_mode or "navigator").strip().lower().replace("-", "_")
    return key if key in MODE_LABELS else "navigator"


def _topic_phrase(topic: str) -> str:
    cleaned = " ".join(part for part in topic.strip().split())
    return cleaned or "the story"


def _theme_from_topic(topic: str) -> str:
    lowered = topic.lower()
    if "budget" in lowered or "tax" in lowered:
        return "policy reset"
    if "startup" in lowered or "funding" in lowered or "saas" in lowered:
        return "capital and competition"
    if "ai" in lowered or "semiconductor" in lowered or "chip" in lowered:
        return "technology leverage"
    if "oil" in lowered or "energy" in lowered or "power" in lowered:
        return "input-cost pressure"
    return "business momentum"


def _build_translations(topic: str, languages: list[str]) -> list[TranslationSnippet]:
    requested = languages or ["hindi", "tamil", "telugu"]
    translations: list[TranslationSnippet] = []
    for key in requested:
        lookup = LANGUAGE_SNIPPETS.get(key.lower())
        if not lookup:
            continue
        language, headline, summary = lookup
        translations.append(
            TranslationSnippet(
                language=language,
                headline=f"{topic}: {headline}",
                summary=summary,
            )
        )
    return translations[:4]


def _build_experience(
    *,
    topic: str,
    persona: str,
    briefing_mode: str,
    preferred_languages: list[str],
    context_notes: str,
    now: datetime,
) -> NewsExperience:
    persona_key = _normalized_persona(persona)
    mode_key = _normalized_mode(briefing_mode)
    persona_profile = PERSONA_PROFILES[persona_key]
    topic_label = _topic_phrase(topic)
    theme = _theme_from_topic(topic)
    note_suffix = f" Context signal: {context_notes}." if context_notes else ""

    sections = [
        BriefingSection(
            title="Signal Snapshot",
            summary=f"{topic_label} has shifted from isolated coverage to a broader {theme} story.",
            insight=f"For a {persona_profile['label'].lower()}, the live angle is {persona_profile['angle']}.{note_suffix}",
        ),
        BriefingSection(
            title="What Changed",
            summary=f"The latest wave of updates around {topic_label} is changing how capital, regulation, and execution risk are being priced.",
            insight="Instead of reading scattered articles, treat this as one connected operating picture across market reaction, strategic moves, and second-order effects.",
        ),
        BriefingSection(
            title="Decision Lens",
            summary=f"Use this briefing to separate headline heat from durable signals around {topic_label}.",
            insight=f"Track management commentary, pricing power, and where the next non-obvious consequence shows up first because that is usually where {persona_profile['watch']}.",
        ),
    ]

    timeline = [
        StoryEvent(
            label="Early Trigger",
            timestamp="T-72h",
            detail=f"Initial developments around {topic_label} pushed the story from niche discussion into mainstream business attention.",
            sentiment="neutral",
        ),
        StoryEvent(
            label="Market Interpretation",
            timestamp="T-36h",
            detail="Analysts and operators started reframing the event around margin impact, demand repricing, and balance-sheet resilience.",
            sentiment="positive",
        ),
        StoryEvent(
            label="Narrative Split",
            timestamp="T-12h",
            detail=f"Coverage diverged between short-term excitement and a more sober debate about execution risk in {topic_label}.",
            sentiment="mixed",
        ),
        StoryEvent(
            label="What Matters Now",
            timestamp=_runtime_date_label(now),
            detail="The next phase is less about the announcement itself and more about confirming whether follow-through matches the narrative.",
            sentiment="watch",
        ),
    ]

    signals = [
        SignalMetric(
            label="Narrative Heat",
            value="High",
            change="+18%",
            implication="Attention is elevated, so the next verified data point will move sentiment more than another opinion-heavy headline.",
        ),
        SignalMetric(
            label="Execution Risk",
            value="Medium",
            change="+6%",
            implication="Teams that can operationalize faster than peers will convert this story into advantage; the rest will mostly produce noise.",
        ),
        SignalMetric(
            label="Strategic Optionality",
            value="Expanding",
            change="+11%",
            implication=f"{topic_label} is opening adjacent plays in partnerships, pricing, or product positioning.",
        ),
    ]

    coverage_clusters = [
        CoverageCluster(
            title="Market Lens",
            angle="How investors are interpreting the move",
            why_it_matters="This cluster tells you whether the story is being priced as structural change or temporary excitement.",
        ),
        CoverageCluster(
            title="Operator Lens",
            angle="What companies now have to do differently",
            why_it_matters="Execution details surface before headline narratives catch up, which is where usable advantage usually sits.",
        ),
        CoverageCluster(
            title="Policy Lens",
            angle="What regulators, incentives, or compliance pressure could do next",
            why_it_matters="Policy timing often determines whether a business story compounds or stalls.",
        ),
    ]

    watch_next = [
        f"Management commentary that clarifies whether {topic_label} is tactical or structural.",
        "A second data point confirming if demand, pricing, or margins are actually moving.",
        "Which adjacent sector or competitor reacts first, because spillover usually arrives there before consensus notices.",
    ]

    follow_up_questions = [
        f"What is the bull case versus bear case for {topic_label} over the next 30 days?",
        f"Show me the contrarian angle on {topic_label}.",
        f"Translate {topic_label} into a beginner-friendly explainer.",
        f"Build a founder playbook from this story on {topic_label}.",
    ]

    video_scenes = [
        VideoScene(
            scene="Cold Open",
            visual=f"Bold kinetic headline animation for {topic_label} with market pulse overlays.",
            narration=f"Here is the one-minute business breakdown of why {topic_label} matters right now.",
        ),
        VideoScene(
            scene="Context Frame",
            visual="Animated cards stacking related coverage into one synthesized briefing.",
            narration="Instead of eight disconnected articles, this view compresses the story into the forces actually changing decisions.",
        ),
        VideoScene(
            scene="Impact Map",
            visual="Node graph connecting companies, sectors, regulators, and investor sentiment.",
            narration=f"For a {persona_profile['label'].lower()}, the real impact shows up through {persona_profile['angle']}.",
        ),
        VideoScene(
            scene="Watchlist",
            visual="Three-item countdown card with contrarian callout and next-watch indicator.",
            narration="The next move to watch is not another headline, but the first verified sign that execution is catching up to the story.",
        ),
    ]

    return NewsExperience(
        persona=persona_key,
        persona_label=persona_profile["label"],
        briefing_mode=mode_key,
        briefing_mode_label=MODE_LABELS[mode_key],
        headline=f"{topic_label}: an AI-native briefing instead of another static article",
        dek=f"A synthesized {MODE_LABELS[mode_key]} view that reorganizes {topic_label} around decisions, consequences, and follow-up questions.",
        user_angle=f"This version is tuned for a {persona_profile['label'].lower()}, with emphasis on {persona_profile['angle']}.",
        contrarian_view=f"The market may be over-focusing on the headline itself while underpricing how {topic_label} reshapes incentives and follow-through.",
        watch_next=watch_next,
        follow_up_questions=follow_up_questions,
        sections=sections,
        timeline=timeline,
        signals=signals,
        translations=_build_translations(topic_label, preferred_languages),
        video_scenes=video_scenes,
        coverage_clusters=coverage_clusters,
    )


def _build_fallback_markdown(experience: NewsExperience, now: datetime) -> str:
    section_lines = "\n".join(
        f"- **{section.title}**: {section.summary} {section.insight}" for section in experience.sections
    )
    watch_lines = "\n".join(f"- {item}" for item in experience.watch_next)
    question_lines = "\n".join(f"- {item}" for item in experience.follow_up_questions)
    return (
        f"### {experience.headline}\n\n"
        f"**Date:** {_runtime_date_label(now)}\n\n"
        f"{experience.dek}\n\n"
        f"**For You:** {experience.user_angle}\n\n"
        f"**Contrarian View:** {experience.contrarian_view}\n\n"
        "### Briefing Sections\n"
        f"{section_lines}\n\n"
        "### What To Watch Next\n"
        f"{watch_lines}\n\n"
        "### Suggested Follow-Ups\n"
        f"{question_lines}"
    )


class NewsletterService:
    async def generate_newsletter(
        self,
        topic: str,
        user_id: int,
        context: str = "",
        api_keys: dict | None = None,
        session_id: str | None = None,
        persona: str = "investor",
        briefing_mode: str = "navigator",
        preferred_languages: list[str] | None = None,
        context_notes: str | None = None,
    ) -> NewsResponse:
        loop = asyncio.get_running_loop()
        return await loop.run_in_executor(
            None,
            self._run_crew,
            topic,
            context,
            api_keys or {},
            user_id,
            session_id,
            persona,
            briefing_mode,
            preferred_languages or [],
            context_notes or "",
        )

    def _run_crew(
        self,
        topic: str,
        context: str,
        api_keys: dict,
        user_id: int,
        session_id: str | None,
        persona: str,
        briefing_mode: str,
        preferred_languages: list[str],
        context_notes: str,
    ) -> NewsResponse:
        now = _runtime_now()
        experience = _build_experience(
            topic=topic,
            persona=persona,
            briefing_mode=briefing_mode,
            preferred_languages=preferred_languages,
            context_notes=context_notes,
            now=now,
        )

        clipboard_query = is_clipboard_history_query(topic)
        time_sensitive = _is_time_sensitive_query(topic)
        current_events_query = _is_current_events_query(topic)
        date_only_query = _needs_current_date(topic) and not current_events_query and not clipboard_query

        tools = [] if clipboard_query else build_search_tools(api_keys=api_keys)
        memory_context = get_memory_context(user_id=user_id, topic=topic, session_id=session_id)
        clipboard_context = get_recent_clipboard_context(topic=topic, session_id=session_id)
        safe_memory = sanitize_memory_context(memory_context) if memory_context else ""
        combined_context = context.strip()
        clipboard_missing = (
            "No recent clipboard entries were captured." in clipboard_context
            or "No recent clipboard entries matched:" in clipboard_context
        )

        if clipboard_query and clipboard_missing:
            return NewsResponse(
                topic=topic,
                content=(
                    "### Clipboard History\n\n"
                    "No relevant clipboard history was found for this request. "
                    "The app did not find a recent clipboard entry matching your query."
                ),
                bill={"deducted": 1, "remaining": 99},
                experience=experience,
            )

        if clipboard_context:
            combined_context = f"{combined_context}\n\n{clipboard_context}".strip()
        if safe_memory:
            combined_context = f"{combined_context}\n\nMemory Context:\n{safe_memory}".strip()
        if context_notes:
            combined_context = f"{combined_context}\n\nUser Context Notes:\n{context_notes}".strip()
        if clipboard_query:
            combined_context = (
                f"{combined_context}\n\n"
                "Instruction: This is a clipboard-history question. Answer from Clipboard History Context first. "
                "Do not use external research for this request."
            ).strip()

        if date_only_query:
            return NewsResponse(
                topic=topic,
                content=_format_date_only_response(now),
                bill={"deducted": 1, "remaining": 99},
                experience=experience,
            )

        if time_sensitive:
            combined_context = f"{combined_context}\n\n{_runtime_datetime_context(now)}".strip()

        if current_events_query:
            return NewsResponse(
                topic=topic,
                content=self._build_current_events_brief(topic=topic, now=now, tools=tools),
                bill={"deducted": 1, "remaining": 99},
                experience=experience,
            )

        try:
            llm = build_llm(api_keys=api_keys)
            crew_topic = (
                f"{topic} for a {experience.persona_label.lower()} using a {experience.briefing_mode_label} framing. "
                "Prioritize business consequences, explainers, contrarian interpretation, and what to watch next."
            )
            crew = build_newsletter_crew(
                topic=crew_topic,
                context=combined_context,
                llm=llm,
                tools=tools,
                time_sensitive=time_sensitive,
                runtime_date_label=_runtime_date_label(now) if time_sensitive else None,
            )
            content = str(crew.kickoff())
        except Exception:
            content = _build_fallback_markdown(experience, now)

        return NewsResponse(
            topic=topic,
            content=content,
            bill={"deducted": 1, "remaining": 99},
            experience=experience,
        )

    def _build_current_events_brief(self, *, topic: str, now: datetime, tools: list) -> str:
        date_label = _runtime_date_label(now)
        if not tools:
            return (
                "### Global News Update\n\n"
                f"**Date:** {date_label}\n\n"
                "Current-date web search is unavailable, so Lumeward cannot verify today's world events right now."
            )

        query = f"world news {date_label}"
        result = tools[0].run(query)
        if _search_unavailable(result):
            return (
                "### Global News Update\n\n"
                f"**Date:** {date_label}\n\n"
                "Lumeward could not verify today's world events from web search right now."
            )

        lines = _clean_search_lines(result)
        if not lines:
            return (
                "### Global News Update\n\n"
                f"**Date:** {date_label}\n\n"
                "Lumeward did not receive enough current-event search results to summarize today reliably."
            )

        bullet_text = "\n".join(f"- {line}" for line in lines)
        return (
            "### Global News Update\n\n"
            f"**Date:** {date_label}\n\n"
            "Based on current web-search results:\n"
            f"{bullet_text}"
        )


newsletter_service = NewsletterService()
