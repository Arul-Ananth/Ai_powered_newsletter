from typing import Any

from pydantic import BaseModel, ConfigDict, EmailStr, Field


class StrictBaseModel(BaseModel):
    model_config = ConfigDict(extra="forbid", str_strip_whitespace=True)


class UserSignup(StrictBaseModel):
    full_name: str = Field(min_length=1, max_length=100)
    email: EmailStr
    password: str = Field(min_length=6, max_length=255)


class UserLogin(StrictBaseModel):
    email: EmailStr
    password: str = Field(min_length=1, max_length=255)


class AuthStatus(StrictBaseModel):
    message: str
    user_id: int | None = None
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


class BriefingSection(StrictBaseModel):
    title: str
    summary: str
    insight: str


class StoryEvent(StrictBaseModel):
    label: str
    timestamp: str
    detail: str
    sentiment: str


class SignalMetric(StrictBaseModel):
    label: str
    value: str
    change: str
    implication: str


class TranslationSnippet(StrictBaseModel):
    language: str
    headline: str
    summary: str


class VideoScene(StrictBaseModel):
    scene: str
    visual: str
    narration: str


class CoverageCluster(StrictBaseModel):
    title: str
    angle: str
    why_it_matters: str


class NewsExperience(StrictBaseModel):
    persona: str
    persona_label: str
    briefing_mode: str
    briefing_mode_label: str
    headline: str
    dek: str
    user_angle: str
    contrarian_view: str
    watch_next: list[str] = Field(default_factory=list)
    follow_up_questions: list[str] = Field(default_factory=list)
    sections: list[BriefingSection] = Field(default_factory=list)
    timeline: list[StoryEvent] = Field(default_factory=list)
    signals: list[SignalMetric] = Field(default_factory=list)
    translations: list[TranslationSnippet] = Field(default_factory=list)
    video_scenes: list[VideoScene] = Field(default_factory=list)
    coverage_clusters: list[CoverageCluster] = Field(default_factory=list)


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


class MemoryRecord(StrictBaseModel):
    id: str
    document: str
    metadata: dict[str, Any]


class ProfileResponse(StrictBaseModel):
    memories: list[MemoryRecord]
