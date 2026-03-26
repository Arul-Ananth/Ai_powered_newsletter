from __future__ import annotations

from datetime import datetime

from backend.common.models.schemas import (
    HeroSection,
    KeyPlayer,
    NavigatorRisk,
    NavigatorSection,
    NewsExperience,
    NewsResponse,
    PersonalizedFeedCard,
    Prediction,
    SentimentPoint,
    SignalMetric,
    StoryArc,
    StoryEvent,
    VernacularCard,
    VideoScene,
    VideoStudio,
)
from backend.common.services.telemetry.browser_metadata import get_extension_signal_status

PERSONA_PROFILES = {
    "investor": {
        "label": "Mutual Fund Investor",
        "why": "portfolio exposure, earnings spillover, and what reprices first",
        "feed_bias": "market signals and sector spillover",
        "follow_up": "Show me the sector winners and losers from this shift.",
    },
    "founder": {
        "label": "Startup Founder",
        "why": "capital flows, competitor moves, and adjacent whitespace",
        "feed_bias": "capital allocation and strategic openings",
        "follow_up": "Turn this story into a founder strategy memo.",
    },
    "student": {
        "label": "Business Student",
        "why": "explainer-first framing, simple language, and the business lesson underneath",
        "feed_bias": "plain-English explainers and first-principles thinking",
        "follow_up": "Explain this like I am learning business strategy for the first time.",
    },
}
MODE_LABELS = {
    "newsroom": "My ET",
    "navigator": "News Navigator",
    "video": "AI News Video Studio",
    "story_arc": "Story Arc Timeline",
    "vernacular": "Native Language Briefs",
}
LANGUAGE_CONTEXT = {
    "hindi": {
        "label": "हिंदी",
        "headline_prefix": "हिंदी",
        "explainer_template": "{topic} को अलग-अलग अपडेट की तरह नहीं, बल्कि एक जुड़ी हुई बिजनेस स्टोरी की तरह समझना चाहिए।",
        "local_context_template": "{local_context} बाज़ार अक्सर सिर्फ हेडलाइन नहीं, execution और follow-through को भी price करता है।",
        "takeaway_template": "{persona} के लिए takeaway यह है कि execution, sentiment और second-order impact को साथ में track करना चाहिए।",
    },
    "tamil": {
        "label": "தமிழ்",
        "headline_prefix": "தமிழ்",
        "explainer_template": "{topic} என்பதை சிதறிய updates ஆக இல்லாமல், ஒன்றோடொன்று இணைந்த business story ஆக பார்க்க வேண்டும்.",
        "local_context_template": "{local_context} சந்தை headline மட்டும் அல்ல, execution மற்றும் follow-through-யும் கவனிக்கும்.",
        "takeaway_template": "{persona}க்கு முக்கிய takeaway என்னவென்றால் execution, sentiment, மற்றும் second-order impact-ஐ சேர்த்து track செய்ய வேண்டும்.",
    },
    "telugu": {
        "label": "తెలుగు",
        "headline_prefix": "తెలుగు",
        "explainer_template": "{topic} ను విడివిడిగా వచ్చిన updates గా కాకుండా, ఒక connected business story గా చూడాలి.",
        "local_context_template": "{local_context} మార్కెట్ headline మాత్రమే కాదు, execution మరియు follow-through ను కూడా గమనిస్తుంది.",
        "takeaway_template": "{persona} కోసం takeaway ఏమిటంటే execution, sentiment, మరియు second-order impact ను కలిసి track చేయాలి.",
    },
    "bengali": {
        "label": "বাংলা",
        "headline_prefix": "বাংলা",
        "explainer_template": "{topic}কে আলাদা আলাদা আপডেট হিসেবে নয়, একটি সংযুক্ত business story হিসেবে দেখা উচিত।",
        "local_context_template": "{local_context} বাজার শুধু headline নয়, execution আর follow-through-ও গুরুত্ব দেয়।",
        "takeaway_template": "{persona}র জন্য takeaway হলো execution, sentiment, আর second-order impact একসাথে track করা উচিত।",
    },
}
STORY_PACKS = [
    {
        "slug": "union-budget",
        "match_terms": ["budget", "union budget", "tax", "fiscal"],
        "headline": "Union Budget reshapes where growth looks real and where narrative is getting ahead of execution",
        "dek": "Treat the Budget as one operating system update for business instead of disconnected tax, capex, and market-reaction stories.",
        "what_changed": "The story moved from announcement-mode to transmission-mode: the market now cares about who converts policy into demand, margins, and execution momentum.",
        "second_order_effects": [
            "Consumer names benefit only if demand converts beyond the headline bump.",
            "Capex-linked players gain if procurement and policy execution stay on schedule.",
            "Financials react to credit demand and fiscal credibility more than speech-day sentiment.",
        ],
        "contrarian": "The market may be overweighting obvious beneficiaries while underweighting downstream execution winners.",
        "risks": [("Execution drift", "high", "Policy intent looks cleaner than implementation reality."), ("Consensus crowding", "medium", "Too many investors are already positioned for the obvious winners."), ("Demand lag", "medium", "Consumption narratives can front-run real household behavior.")],
        "watch": ["Management commentary on demand conversion after the first reporting cycle.", "Tender flow and implementation signals from capex-linked names.", "Whether consumption data confirms the market's optimism."],
        "players": [("Central Government", "Policy setter", "Sets incentives, tax framing, and capex signal."), ("Consumer Companies", "Demand proxy", "Reveal whether households are spending or just waiting."), ("Capital Goods Firms", "Execution proxy", "Show whether public spending converts into revenue.")],
        "timeline": [("Headline Burst", "T-48h", "The Budget produces immediate winners and losers in coverage and markets.", "positive"), ("Analyst Reframing", "T-24h", "Debate shifts from speech highlights to transmission into sectors.", "mixed"), ("Execution Filter", "Today", "The real question becomes who converts policy into results first.", "watch")],
        "sentiment": [("Pre-announcement", 10, "Positioning was hopeful but selective."), ("Headline reaction", 62, "Optimism jumps as markets price the obvious beneficiaries."), ("Execution phase", 24, "Sentiment cools as investors wait for proof.")],
        "predictions": [("Capex beneficiaries outperform first", "68%", "Execution-heavy sectors re-rate earlier than consumer names."), ("Consumption needs proof", "61%", "The market will demand evidence before sustaining the rally.")],
        "feed_cards": [("Capex Transmission", "Who turns fiscal intent into booked revenue first?", "capex, policy, execution", "high"), ("Consumption Check", "Will tax relief actually show up in household demand?", "consumer, demand, inflation", "medium"), ("Financial System Signal", "Watch credit and deposit trends, not just banking headlines.", "markets, policy, financials", "medium"), ("Contrarian Winners", "Quiet distributors and supply-chain names may benefit before headline favorites.", "contrarian, policy, supply-chain", "high")],
        "video_hook": "One budget. Eight article angles. One decision-ready briefing.",
        "local_context": "This matters locally because policy translation decides which states, sectors, and households feel the impact first.",
    },
    {
        "slug": "startup-funding",
        "match_terms": ["startup", "funding", "vc", "venture", "saas"],
        "headline": "Startup funding is back, but the real story is who gets funded and why the bar is different now",
        "dek": "The funding cycle is no longer one optimism story. Capital is reopening selectively, which means founder strategy matters more than momentum headlines.",
        "what_changed": "Capital availability has improved, but investors are rewarding clearer category leadership, stronger margins, and disciplined growth narratives.",
        "second_order_effects": ["Late-stage founders face a higher quality bar than early-stage narrative suggests.", "Service providers and infrastructure startups may benefit from selective platform spending.", "Hiring and marketing behavior often lag the funding headlines."],
        "contrarian": "The funding recovery may look broad in headlines while remaining narrow in actual deployment.",
        "risks": [("Narrative inflation", "high", "Coverage can make a selective recovery look universal."), ("Competitive compression", "medium", "More funded peers raise the execution bar quickly."), ("Exit uncertainty", "medium", "Liquidity paths still constrain how much optimism can sustain.")],
        "watch": ["Which sectors repeatedly close rounds instead of one-off announcements.", "How incumbents respond to newly funded challengers.", "Whether hiring and GTM budgets expand or remain disciplined."],
        "players": [("Venture Funds", "Capital allocator", "Decide whether the recovery is thematic or broad."), ("Growth-stage Founders", "Execution lead", "Need to convert fresh capital into defensible momentum."), ("Incumbents", "Competitive pressure", "May accelerate M&A, pricing, or bundling moves.")],
        "timeline": [("Funding Headlines Return", "T-96h", "Announcements reset optimism across the startup ecosystem.", "positive"), ("Selective Quality Filter", "T-36h", "Investors emphasize category strength and efficiency.", "mixed"), ("Competitive Reset", "Today", "Founders start reacting to who can now spend and move faster.", "watch")],
        "sentiment": [("Capital winter", -25, "Founders optimized for survival and runway."), ("Recovery headlines", 48, "Optimism returns with visible deals."), ("Execution reality", 18, "Teams re-evaluate what counts as real momentum.")],
        "predictions": [("Recovery stays selective", "72%", "Capital will cluster around fewer categories than headlines imply."), ("Infrastructure wins quietly", "64%", "Tooling and backend platforms benefit before consumer apps.")],
        "feed_cards": [("Funding Map", "Where capital is actually opening up, not just where headlines say it is.", "startup, funding, vc", "high"), ("Competitor Moves", "Freshly funded rivals can change GTM tempo overnight.", "startup, competition, founder", "high"), ("Infra Beneficiaries", "Platform and tooling startups may gain from the spending cycle first.", "ai, infrastructure, saas", "medium"), ("Talent Ripple", "Hiring signals reveal whether confidence is real or cosmetic.", "startup, talent, execution", "medium")],
        "video_hook": "Funding is back. But the map of who really wins just changed.",
        "local_context": "Local startup ecosystems feel this through hiring, founder confidence, and sector-specific capital access.",
    },
    {
        "slug": "semiconductor-policy",
        "match_terms": ["semiconductor", "chip", "ai infrastructure", "ai chip"],
        "headline": "Semiconductor policy is turning into a national capability story, not just an industrial subsidy headline",
        "dek": "The meaningful question is no longer whether chips matter. It is which companies, supply chains, and incentives turn ambition into durable capacity.",
        "what_changed": "The narrative shifted from ambition to execution bottlenecks, ecosystem partnerships, and who captures the spillover first.",
        "second_order_effects": ["Packaging, testing, and ancillary manufacturing may benefit before full-scale fabrication stories mature.", "AI infrastructure narratives can pull adjacent industrial names into focus.", "Policy credibility matters more than announcement volume."],
        "contrarian": "The biggest beneficiaries may sit one layer away from fabs, in enablement, tooling, and power infrastructure.",
        "risks": [("Execution delay", "high", "Large industrial projects often slip on supply, approvals, and ecosystem readiness."), ("Narrative overshoot", "medium", "Markets may extrapolate future capacity too quickly."), ("Global dependency", "medium", "Critical inputs remain externally linked for longer than headlines imply.")],
        "watch": ["Partnership announcements that close execution gaps instead of repeating ambition.", "Which ancillary suppliers start winning contracts first.", "Whether policy stays consistent over multiple quarters."],
        "players": [("Policy Makers", "Incentive architect", "Need consistency more than one-time signaling."), ("Global Chip Partners", "Execution enabler", "Bridge capability gaps and ecosystem know-how."), ("Industrial Suppliers", "Second-order beneficiary", "Capture early revenue from the buildout.")],
        "timeline": [("Policy Push", "T-72h", "Announcements elevate semiconductors as a strategic business theme.", "positive"), ("Execution Questions", "T-30h", "Investors ask who can actually deliver and on what timeline.", "mixed"), ("Supply-Chain Focus", "Today", "Attention shifts to enablers, not only marquee projects.", "watch")],
        "sentiment": [("Ambition phase", 20, "Excitement is high but abstract."), ("Execution scrutiny", 38, "Confidence rises for enablers and falls for vague narratives."), ("Supply-chain realism", 31, "Investors look for practical beneficiaries.")],
        "predictions": [("Ancillary names move first", "67%", "Infrastructure and support suppliers re-rate before flagship projects mature."), ("Policy consistency matters most", "63%", "Markets reward stable execution signals over bigger rhetoric.")],
        "feed_cards": [("Supply-Chain Winners", "The first gains may appear in testing, packaging, and industrial enablement.", "semiconductor, supply-chain, manufacturing", "high"), ("AI Infra Pull", "Chip policy is also an AI infrastructure and power story.", "ai, infrastructure, chips", "high"), ("Execution Checklist", "Watch partnerships, contracts, and timelines, not only plant announcements.", "policy, execution, semiconductor", "medium"), ("Market Repricing", "Investors may rotate into less obvious industrial enablers.", "markets, industrials, contrarian", "medium")],
        "video_hook": "Chip policy is not one story. It is a whole industrial stack waking up.",
        "local_context": "Local ecosystems benefit when policy creates jobs, supplier demand, and industrial confidence before headline projects fully mature.",
    },
    {
        "slug": "ev-supply-chain",
        "match_terms": ["ev", "battery", "mobility", "electric vehicle"],
        "headline": "The EV story is migrating from headline demand to battery, sourcing, and margin discipline",
        "dek": "The next phase of the mobility story is less about broad optimism and more about which players manage cost, supply, and execution under pressure.",
        "what_changed": "EV coverage has shifted from category excitement to input costs, battery localization, and who can sustain margins as competition tightens.",
        "second_order_effects": ["Battery and component players can matter as much as OEMs.", "Power and charging infrastructure may gain from the ecosystem buildout.", "Price wars can destroy narrative winners quickly."],
        "contrarian": "The cleanest beneficiaries may be infrastructure, components, and battery services rather than vehicle brands.",
        "risks": [("Margin pressure", "high", "Pricing aggression can erase demand-side optimism."), ("Input volatility", "medium", "Battery and material swings distort forecasts."), ("Adoption pacing", "medium", "Infrastructure readiness can slow end-demand.")],
        "watch": ["Battery sourcing announcements and localization signals.", "Charging and grid-readiness expansions.", "Whether OEM discounting accelerates or moderates."],
        "players": [("EV OEMs", "Demand face", "Need volume without margin collapse."), ("Battery Suppliers", "Critical input", "Control economics and supply resilience."), ("Charging Operators", "Infrastructure layer", "Determine convenience and adoption confidence.")],
        "timeline": [("Category Optimism", "T-96h", "EV remains a high-attention future-growth story.", "positive"), ("Margin Anxiety", "T-36h", "Focus shifts to cost discipline and pricing power.", "mixed"), ("Infrastructure Reality", "Today", "The ecosystem, not just the vehicle, defines the next winners.", "watch")],
        "sentiment": [("Peak optimism", 55, "Category expansion drives strong narrative enthusiasm."), ("Cost reset", 15, "Margin and supply concerns cool the story."), ("Ecosystem lens", 30, "Confidence stabilizes around enablers and infrastructure.")],
        "predictions": [("Battery ecosystem outperforms", "66%", "Investors rotate toward suppliers and enablers."), ("Price competition intensifies", "58%", "OEM margin narratives remain fragile.")],
        "feed_cards": [("Battery Readthrough", "The supply stack may matter more than the showroom right now.", "battery, mobility, supply-chain", "high"), ("Charging Buildout", "Infrastructure confidence shapes adoption and pricing power.", "mobility, infrastructure, ev", "medium"), ("Margin Squeeze", "Demand stories fade quickly if discounting accelerates.", "auto, margins, consumer", "high"), ("Localization Winners", "Domestic suppliers can gain from the policy and sourcing mix.", "policy, manufacturing, ev", "medium")],
        "video_hook": "The EV headline is old. The supply-chain map is where the real story begins.",
        "local_context": "Local impact shows up through charging access, supplier jobs, and how mobility economics change for cities and consumers.",
    },
    {
        "slug": "inflation-consumption",
        "match_terms": ["inflation", "consumption", "retail", "fmcg", "demand"],
        "headline": "Inflation and consumption are now one linked pricing-power story for business leaders and investors",
        "dek": "The important question is not whether inflation is up or down, but who can preserve demand, pricing power, and margin at the same time.",
        "what_changed": "Coverage has shifted from macro numbers to which sectors and brands absorb inflation, pass it on, or lose demand.",
        "second_order_effects": ["Premium consumer brands can diverge sharply from mass-market names.", "Retailers reveal demand elasticity before macro commentary catches up.", "Input-cost relief does not guarantee immediate margin recovery."],
        "contrarian": "A softer inflation headline can still mask weak real demand and fragile pricing power underneath.",
        "risks": [("Demand elasticity", "high", "Consumers may trade down faster than companies expect."), ("False relief", "medium", "Lower inflation does not automatically restore margins."), ("Category divergence", "medium", "One retail signal can mislead across segments.")],
        "watch": ["Premium versus value-brand commentary.", "Retail traffic and basket-size signals.", "Gross-margin commentary relative to pricing decisions."],
        "players": [("FMCG Brands", "Pricing-power proxy", "Reveal whether companies can hold margins and volume."), ("Retailers", "Demand proxy", "Show real household behavior before aggregate narratives settle."), ("Consumers", "Behavior engine", "Trading up or down drives the whole sector story.")],
        "timeline": [("Macro Print", "T-24h", "Inflation data resets expectations for the consumer story.", "mixed"), ("Company Lens", "T-8h", "Analysts focus on category-level pricing and demand elasticity.", "neutral"), ("Behavior Signal", "Today", "The market watches baskets, traffic, and margin commentary.", "watch")],
        "sentiment": [("Macro concern", -10, "Inflation anxiety weighs on demand expectations."), ("Relief narrative", 35, "Early optimism returns on softer prints."), ("Reality check", 12, "Attention returns to execution and category divergence.")],
        "predictions": [("Premium and value diverge", "70%", "Companies with clearer brand power separate quickly."), ("Retail traffic matters more", "62%", "Household behavior becomes the decisive signal.")],
        "feed_cards": [("Demand Reality", "Consumer behavior matters more than macro headlines alone.", "consumer, retail, inflation", "high"), ("Pricing Power", "Which brands can pass through costs without losing share?", "fmcg, margins, pricing", "high"), ("Trade-Down Risk", "Mass-market stress may appear before broad optimism is justified.", "consumer, risk, demand", "medium"), ("Retail Readthrough", "Watch store traffic and basket trends for the next real signal.", "retail, data, markets", "medium")],
        "video_hook": "Inflation data is the headline. Pricing power is the actual business story.",
        "local_context": "Local households feel this through basket size, brand choices, and spending discipline before the macro narrative fully settles.",
    },
]


def _normalized_persona(persona: str | None) -> str:
    key = (persona or "investor").strip().lower().replace("-", "_")
    return key if key in PERSONA_PROFILES else "investor"


def _normalized_mode(briefing_mode: str | None) -> str:
    key = (briefing_mode or "newsroom").strip().lower().replace("-", "_")
    return key if key in MODE_LABELS else "newsroom"


def _runtime_now() -> datetime:
    return datetime.now().astimezone()


def _recent_interest_phrase(topic_tags: list[str]) -> str:
    return f" Recent browsing signals suggest sustained interest in {', '.join(topic_tags[:3])}." if topic_tags else ""


def _match_story_pack(topic: str) -> dict:
    lowered = topic.lower()
    for pack in STORY_PACKS:
        if any(term in lowered for term in pack["match_terms"]):
            return pack
    return {
        "slug": "generic",
        "headline": f"{topic.strip()}: one business story seen through five AI-native surfaces",
        "dek": "The story may be unfamiliar, but the product still turns it into a personalized newsroom, a navigator briefing, a story arc, a video rundown, and localized explainers.",
        "what_changed": f"The discussion around {topic.strip()} is broadening from isolated headlines into a linked business narrative with second-order effects.",
        "second_order_effects": ["The first visible impact may appear in adjacent sectors, not the headline category.", "Competitive response often matters more than the first announcement itself.", "Markets usually reprice faster than operators can execute."],
        "contrarian": f"The market may be reacting to the headline around {topic.strip()} faster than the underlying business reality.",
        "risks": [("Execution uncertainty", "medium", "The narrative may outrun the observable facts."), ("Consensus crowding", "medium", "The obvious angle may already be priced or over-discussed."), ("Signal dilution", "low", "Too many fragmented articles can hide the useful takeaway.")],
        "watch": ["The first verified execution signal.", "Any competitor response that changes incentives.", "Whether attention turns into measurable demand, margin, or policy change."],
        "players": [("Operators", "Execution layer", "Translate narrative into action."), ("Investors", "Pricing layer", "Reprice the story before consensus settles."), ("Policy and ecosystem actors", "Constraint layer", "Shape what follow-through is possible.")],
        "timeline": [("Story Break", "T-48h", f"{topic.strip()} starts to gather multi-angle coverage.", "positive"), ("Debate Split", "T-12h", "The story divides into headline excitement and execution skepticism.", "mixed"), ("Signal Hunt", "Today", "The useful question becomes what to watch next.", "watch")],
        "sentiment": [("Initial attention", 34, "The story gains momentum quickly."), ("Skepticism", 12, "Questions emerge about what is durable versus noisy."), ("Decision mode", 28, "Attention stabilizes around actionable signals.")],
        "predictions": [("Adjacent impact appears first", "58%", "Second-order beneficiaries often emerge ahead of the headline winners."), ("Contrarian angle strengthens", "54%", "The non-obvious interpretation becomes more valuable over time.")],
        "feed_cards": [("Signal Snapshot", "Compress the fragmented coverage into one decision-ready picture.", "markets, analysis, signals", "high"), ("Execution Lens", "Focus on follow-through, not only announcement energy.", "execution, business, analysis", "high"), ("Contrarian Read", "What the story is probably underpricing today.", "contrarian, markets, risk", "medium"), ("Watch Next", "The next trigger that can change the whole narrative.", "predictions, signals, business", "medium")],
        "video_hook": f"{topic.strip()} is no longer one article. It is a whole business graph.",
        "local_context": "The local angle depends on who feels the downstream impact first: consumers, founders, investors, or policy-sensitive sectors.",
    }


def _build_feed(pack: dict, persona_key: str, topic: str, topic_tags: list[str]) -> list[PersonalizedFeedCard]:
    profile = PERSONA_PROFILES[persona_key]
    interests = set(topic_tags)
    cards = []
    for index, (title, why_it_matters, tags_text, urgency) in enumerate(pack["feed_cards"]):
        tags = {part.strip().lower() for part in tags_text.split(",")}
        score = len(tags.intersection(interests))
        cards.append((score, PersonalizedFeedCard(id=f"{pack['slug']}-{index}", title=title, why_it_matters=why_it_matters, relevance_reason=f"Built for a {profile['label'].lower()} focused on {profile['feed_bias']}." + (_recent_interest_phrase(topic_tags) if score > 0 else ""), urgency=urgency.title(), business_angle=f"{topic}: {why_it_matters}", action_label=f"Open {MODE_LABELS['navigator']} angle")))
    return [card for _score, card in sorted(cards, key=lambda item: (-item[0], item[1].id))]


def _build_vernacular(pack: dict, topic: str, persona_key: str, preferred_languages: list[str]) -> list[VernacularCard]:
    languages = preferred_languages or ["hindi", "tamil", "telugu", "bengali"]
    persona_label = PERSONA_PROFILES[persona_key]["label"]
    cards: list[VernacularCard] = []
    for language_key in languages[:4]:
        language = LANGUAGE_CONTEXT.get(language_key.lower())
        if language is None:
            label = language_key.title()
            cards.append(
                VernacularCard(
                    language=label,
                    headline=f"{label}: {pack['headline']}",
                    explainer=f"{topic} should be understood as one connected business story rather than scattered updates.",
                    local_context=f"{pack['local_context']} Local business context matters here too.",
                    takeaway=f"For a {persona_label.lower()}, the takeaway is to track execution, sentiment, and second-order impact together.",
                )
            )
            continue
        cards.append(
            VernacularCard(
                language=language["label"],
                headline=f"{language['headline_prefix']}: {pack['headline']}",
                explainer=language["explainer_template"].format(topic=topic),
                local_context=language["local_context_template"].format(local_context=pack["local_context"]),
                takeaway=language["takeaway_template"].format(persona=persona_label),
            )
        )
    return cards


def _build_markdown(hero: HeroSection, navigator: NavigatorSection, story_arc: StoryArc, follow_up_questions: list[str]) -> str:
    effects = "\n".join(f"- {item}" for item in navigator.second_order_effects)
    watch_items = "\n".join(f"- {item}" for item in navigator.what_to_watch)
    risks = "\n".join(f"- **{item.risk}** ({item.severity.title()}): {item.signal}" for item in navigator.risk_matrix)
    predictions = "\n".join(f"- **{item.label}** ({item.probability}): {item.rationale}" for item in story_arc.predictions)
    timeline = "\n".join(f"- **{item.timestamp} - {item.label}**: {item.detail}" for item in story_arc.timeline)
    follow_ups = "\n".join(f"- {item}" for item in follow_up_questions)
    return f"### {hero.headline}\n\n{hero.dek}\n\n**Why it matters:** {hero.why_it_matters}\n\n**Why for you:** {hero.why_for_you}\n\n### What Changed\n{navigator.what_changed}\n\n### Second-Order Effects\n{effects}\n\n### Contrarian Perspective\n{navigator.contrarian_perspective}\n\n### Risk Matrix\n{risks}\n\n### What To Watch\n{watch_items}\n\n### Story Arc\n{timeline}\n\n### Predictions\n{predictions}\n\n### Follow-Up Questions\n{follow_ups}"
class NewsletterService:
    async def generate_newsletter(
        self,
        topic: str,
        user_id: int,
        context: str = "",
        api_keys: dict | None = None,
        session_id: str | None = None,
        persona: str = "investor",
        briefing_mode: str = "newsroom",
        preferred_languages: list[str] | None = None,
        context_notes: str | None = None,
    ) -> NewsResponse:
        now = _runtime_now()
        persona_key = _normalized_persona(persona)
        mode_key = _normalized_mode(briefing_mode)
        profile = PERSONA_PROFILES[persona_key]
        pack = _match_story_pack(topic)
        extension_status = get_extension_signal_status(user_id)
        topic_tags = extension_status.topic_tags
        context_hint = ""
        if context_notes:
            context_hint = f" User context note: {context_notes}."
        elif context and "No specific preferences found" not in context:
            context_hint = f" Existing memory signal: {context[:140]}."

        hero = HeroSection(
            headline=pack["headline"],
            dek=pack["dek"],
            why_it_matters=f"This story now spans policy, operators, market reaction, and second-order consequences instead of living as isolated articles.{_recent_interest_phrase(topic_tags)}",
            why_for_you=f"For a {profile['label'].lower()}, this is about {profile['why']}.{context_hint}",
            experience_hint=f"{MODE_LABELS[mode_key]} turns one business topic into a personalized feed, explorable briefing, story arc, video rundown, and vernacular explainer set.",
        )
        navigator = NavigatorSection(
            overview=pack["dek"],
            what_changed=pack["what_changed"],
            second_order_effects=pack["second_order_effects"],
            contrarian_perspective=pack["contrarian"],
            risk_matrix=[NavigatorRisk(risk=risk, severity=severity, signal=signal) for risk, severity, signal in pack["risks"]],
            what_to_watch=pack["watch"],
        )
        story_arc = StoryArc(
            narrative_shift=f"The narrative around {topic} has shifted from static coverage into a live operating picture shaped by execution, sentiment, and spillover effects.",
            timeline=[StoryEvent(label=label, timestamp=timestamp, detail=detail, sentiment=sentiment) for label, timestamp, detail, sentiment in pack["timeline"]],
            key_players=[KeyPlayer(name=name, role=role, stake=stake) for name, role, stake in pack["players"]],
            sentiment_points=[SentimentPoint(label=label, score=score, summary=summary) for label, score, summary in pack["sentiment"]],
            predictions=[Prediction(label=label, probability=probability, rationale=rationale) for label, probability, rationale in pack["predictions"]],
        )
        video_studio = VideoStudio(
            duration_seconds=84,
            playback_label="84-second AI News Studio rundown",
            scenes=[
                VideoScene(scene="Cold Open", start_second=0, end_second=15, visual=f"Kinetic headline wall for {topic}", narration=pack["video_hook"], overlay_text="One story. Five AI-native ways to understand it.", chart_cue="pulse-line opener"),
                VideoScene(scene="Why It Matters", start_second=15, end_second=34, visual="Split-screen of market reaction, operators, and policy cues", narration=hero.why_it_matters, overlay_text="Why this matters now", chart_cue="sector heatmap"),
                VideoScene(scene="For You", start_second=34, end_second=51, visual=f"Persona lens card for {profile['label']}", narration=hero.why_for_you, overlay_text=f"Built for {profile['label']}", chart_cue="persona overlay"),
                VideoScene(scene="Story Timeline", start_second=51, end_second=69, visual="Timeline nodes with sentiment pulses and key players", narration=story_arc.narrative_shift, overlay_text="Narrative shift and what changed", chart_cue="timeline with sentiment markers"),
                VideoScene(scene="Watch Next", start_second=69, end_second=84, visual="Three-item watchlist with prediction confidence bars", narration="Do not stop at the headline. Watch the next execution signal, the first spillover winner, and the first sign that consensus is wrong.", overlay_text="What to watch next", chart_cue="prediction confidence bars"),
            ],
        )
        follow_up_questions = [
            profile["follow_up"],
            f"What is the contrarian trade or decision angle on {topic}?",
            f"Show me the key risks and early warning signals for {topic}.",
            f"Translate {topic} into a native-language explainer for a local audience.",
        ]
        raw_briefing_markdown = _build_markdown(hero, navigator, story_arc, follow_up_questions)
        experience = NewsExperience(
            persona=persona_key,
            persona_label=profile["label"],
            briefing_mode=mode_key,
            briefing_mode_label=MODE_LABELS[mode_key],
            hero=hero,
            personalized_feed=_build_feed(pack, persona_key, topic, topic_tags),
            navigator=navigator,
            story_arc=story_arc,
            video_studio=video_studio,
            vernacular=_build_vernacular(pack, topic, persona_key, preferred_languages or []),
            signals=[
                SignalMetric(label="Narrative Heat", value="High", change="+17%", implication="This is the current attention level around the story, so the next verified update can move the narrative quickly."),
                SignalMetric(label="Execution Risk", value="Medium", change="+8%", implication="This estimates whether the real-world follow-through can lag the headline momentum."),
                SignalMetric(label="Personalization Lift", value="Active" if extension_status.connected else "Seeded", change=f"{extension_status.event_count} signals" if extension_status.connected else "No extension data yet", implication="This shows whether browser metadata is shaping which angles rise to the top of your briefing." if extension_status.connected else "This run is using the built-in story packs because no extension signals are connected yet."),
            ],
            follow_up_questions=follow_up_questions,
            raw_briefing_markdown=raw_briefing_markdown,
            extension_status=extension_status,
        )
        return NewsResponse(topic=topic, content=raw_briefing_markdown, bill={"deducted": 0, "remaining": "Unlimited"}, experience=experience)


newsletter_service = NewsletterService()
