from typing import Any

from pydantic import BaseModel, ConfigDict, EmailStr, Field


class StrictBaseModel(BaseModel):
    model_config = ConfigDict(extra="forbid", str_strip_whitespace=True)


class UserSignup(StrictBaseModel):
    full_name: str = Field(min_length=1, max_length=100)
    email: EmailStr
    password: str = Field(min_length=6, max_length=255)
    remember_session: bool = True


class UserLogin(StrictBaseModel):
    email: EmailStr
    password: str = Field(min_length=1, max_length=255)
    remember_session: bool = True


class AuthStatus(StrictBaseModel):
    message: str
    user_id: int | None = None
    full_name: str | None = None
    email: EmailStr | None = None
    trusted_lan_mode: bool = False
    auth_mode: str
    authenticated: bool = False
    provider: str | None = None
    requires_login: bool = True
    session_token: str | None = None


class SignupResponse(StrictBaseModel):
    message: str
    user_id: int
    auth_provider: str
    session_token: str | None = None


class ExtensionTokenResponse(StrictBaseModel):
    token: str
    expires_at: str


class BillingReceipt(StrictBaseModel):
    deducted: int
    remaining: int | str


class NewsRequest(StrictBaseModel):
    topic: str = Field(min_length=1, max_length=255)
    serper_api_key: str | None = None
    openai_api_key: str | None = None
    persona: str = Field(default="investor", min_length=1, max_length=50)
    briefing_mode: str = Field(default="navigator", min_length=1, max_length=50)
    context_notes: str | None = Field(default=None, max_length=1000)
    preferred_languages: list[str] = Field(default_factory=list, max_length=4)


class HeroSection(StrictBaseModel):
    headline: str
    dek: str
    why_it_matters: str
    why_for_you: str
    experience_hint: str


class PersonalizedFeedCard(StrictBaseModel):
    id: str
    title: str
    why_it_matters: str
    relevance_reason: str
    urgency: str
    business_angle: str
    action_label: str


class NavigatorRisk(StrictBaseModel):
    risk: str
    severity: str
    signal: str


class NavigatorSection(StrictBaseModel):
    overview: str
    what_changed: str
    second_order_effects: list[str] = Field(default_factory=list)
    contrarian_perspective: str
    risk_matrix: list[NavigatorRisk] = Field(default_factory=list)
    what_to_watch: list[str] = Field(default_factory=list)


class SignalMetric(StrictBaseModel):
    label: str
    value: str
    change: str
    implication: str


class StoryEvent(StrictBaseModel):
    label: str
    timestamp: str
    detail: str
    sentiment: str


class KeyPlayer(StrictBaseModel):
    name: str
    role: str
    stake: str


class SentimentPoint(StrictBaseModel):
    label: str
    score: int = Field(ge=-100, le=100)
    summary: str


class Prediction(StrictBaseModel):
    label: str
    probability: str
    rationale: str


class StoryArc(StrictBaseModel):
    narrative_shift: str
    timeline: list[StoryEvent] = Field(default_factory=list)
    key_players: list[KeyPlayer] = Field(default_factory=list)
    sentiment_points: list[SentimentPoint] = Field(default_factory=list)
    predictions: list[Prediction] = Field(default_factory=list)


class VideoScene(StrictBaseModel):
    scene: str
    start_second: int = Field(ge=0)
    end_second: int = Field(ge=0)
    visual: str
    narration: str
    overlay_text: str
    chart_cue: str


class VideoStudio(StrictBaseModel):
    duration_seconds: int = Field(ge=0)
    playback_label: str
    scenes: list[VideoScene] = Field(default_factory=list)


class VernacularCard(StrictBaseModel):
    language: str
    headline: str
    explainer: str
    local_context: str
    takeaway: str


class ExtensionSignalStatus(StrictBaseModel):
    connected: bool = False
    event_count: int = 0
    recent_domains: list[str] = Field(default_factory=list)
    topic_tags: list[str] = Field(default_factory=list)
    last_seen: str | None = None
    consent_mode: str = "per-domain"


class NewsExperience(StrictBaseModel):
    persona: str
    persona_label: str
    briefing_mode: str
    briefing_mode_label: str
    hero: HeroSection
    personalized_feed: list[PersonalizedFeedCard] = Field(default_factory=list)
    navigator: NavigatorSection
    story_arc: StoryArc
    video_studio: VideoStudio
    vernacular: list[VernacularCard] = Field(default_factory=list)
    signals: list[SignalMetric] = Field(default_factory=list)
    follow_up_questions: list[str] = Field(default_factory=list)
    raw_briefing_markdown: str
    extension_status: ExtensionSignalStatus


class NewsResponse(StrictBaseModel):
    topic: str
    content: str
    bill: BillingReceipt
    experience: NewsExperience | None = None


class FeedbackRequest(StrictBaseModel):
    original_topic: str = Field(min_length=1, max_length=255)
    feedback_text: str = Field(min_length=1, max_length=2000)
    sentiment: str = Field(min_length=1, max_length=50)


class FeedbackResponse(StrictBaseModel):
    status: str


class MessageResponse(StrictBaseModel):
    message: str


class BrowserTelemetryRequest(StrictBaseModel):
    url: str = Field(min_length=1, max_length=2000)
    title: str = Field(min_length=1, max_length=500)
    hostname: str = Field(min_length=1, max_length=255)
    timestamp: str = Field(min_length=1, max_length=100)
    event_type: str = Field(min_length=1, max_length=80)
    dwell_seconds: float = Field(default=0, ge=0, le=86400)
    referrer_host: str | None = Field(default=None, max_length=255)
    topic_tags: list[str] = Field(default_factory=list, max_length=12)
    extension_version: str = Field(min_length=1, max_length=50)
    session_id: str | None = Field(default=None, max_length=64)


class BrowserTelemetryResponse(StrictBaseModel):
    status: str
    event_count: int
    last_seen: str | None = None


class BrowserTelemetryStatusResponse(StrictBaseModel):
    connected: bool
    event_count: int
    recent_domains: list[str] = Field(default_factory=list)
    topic_tags: list[str] = Field(default_factory=list)
    last_seen: str | None = None
    consent_mode: str = "per-domain"


class MemoryRecord(StrictBaseModel):
    id: str
    document: str
    metadata: dict[str, Any]


class ProfileResponse(StrictBaseModel):
    memories: list[MemoryRecord]
