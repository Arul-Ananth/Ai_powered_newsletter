import { ApiError, apiRequest } from './http';

export interface BillingReceipt {
    deducted: number;
    remaining: number | string;
}

export interface NewsletterResponse {
    topic: string;
    content: string;
    bill: BillingReceipt;
    experience?: NewsExperience | null;
}

export interface MemoryMetadata {
    topic?: string;
    sentiment?: string;
    timestamp?: string;
    user_id?: string;
    [key: string]: string | number | boolean | null | undefined;
}

export interface MemoryRecord {
    id: string;
    document: string;
    metadata: MemoryMetadata;
}

interface RawMemoryRecord {
    id: string | number;
    document: string;
    metadata: MemoryMetadata;
}

interface ProfileResponse {
    memories: RawMemoryRecord[];
}

export interface HeroSection {
    headline: string;
    dek: string;
    why_it_matters: string;
    why_for_you: string;
    experience_hint: string;
}

export interface PersonalizedFeedCard {
    id: string;
    title: string;
    why_it_matters: string;
    relevance_reason: string;
    urgency: string;
    business_angle: string;
    action_label: string;
}

export interface NavigatorRisk {
    risk: string;
    severity: string;
    signal: string;
}

export interface NavigatorSection {
    overview: string;
    what_changed: string;
    second_order_effects: string[];
    contrarian_perspective: string;
    risk_matrix: NavigatorRisk[];
    what_to_watch: string[];
}

export interface StoryEvent {
    label: string;
    timestamp: string;
    detail: string;
    sentiment: string;
}

export interface KeyPlayer {
    name: string;
    role: string;
    stake: string;
}

export interface SentimentPoint {
    label: string;
    score: number;
    summary: string;
}

export interface Prediction {
    label: string;
    probability: string;
    rationale: string;
}

export interface StoryArc {
    narrative_shift: string;
    timeline: StoryEvent[];
    key_players: KeyPlayer[];
    sentiment_points: SentimentPoint[];
    predictions: Prediction[];
}

export interface SignalMetric {
    label: string;
    value: string;
    change: string;
    implication: string;
}

export interface VideoScene {
    scene: string;
    start_second: number;
    end_second: number;
    visual: string;
    narration: string;
    overlay_text: string;
    chart_cue: string;
}

export interface VideoStudio {
    duration_seconds: number;
    playback_label: string;
    scenes: VideoScene[];
}

export interface VernacularCard {
    language: string;
    headline: string;
    explainer: string;
    local_context: string;
    takeaway: string;
}

export interface ExtensionSignalStatus {
    connected: boolean;
    event_count: number;
    recent_domains: string[];
    topic_tags: string[];
    last_seen: string | null;
    consent_mode: string;
}

export interface NewsExperience {
    persona: string;
    persona_label: string;
    briefing_mode: string;
    briefing_mode_label: string;
    hero: HeroSection;
    personalized_feed: PersonalizedFeedCard[];
    navigator: NavigatorSection;
    story_arc: StoryArc;
    video_studio: VideoStudio;
    vernacular: VernacularCard[];
    signals: SignalMetric[];
    follow_up_questions: string[];
    raw_briefing_markdown: string;
    extension_status: ExtensionSignalStatus;
}

interface GenerateBriefingOptions {
    persona?: string;
    briefingMode?: string;
    preferredLanguages?: string[];
    contextNotes?: string;
}

export interface BrowserTelemetryStatus {
    connected: boolean;
    event_count: number;
    recent_domains: string[];
    topic_tags: string[];
    last_seen: string | null;
    consent_mode: string;
}

function normalizeMemory(item: RawMemoryRecord, index: number): MemoryRecord {
    const fallbackId = `${item.metadata.topic || 'memory'}-${index}`;
    return {
        id: String(item.id || fallbackId),
        document: item.document,
        metadata: item.metadata || {},
    };
}

export const api = {
    generateBriefing: async (topic: string, options?: GenerateBriefingOptions): Promise<NewsletterResponse> => {
        try {
            return await apiRequest<NewsletterResponse>('/news/generate', {
                method: 'POST',
                body: {
                    topic,
                    persona: options?.persona || 'investor',
                    briefing_mode: options?.briefingMode || 'navigator',
                    preferred_languages: options?.preferredLanguages || [],
                    context_notes: options?.contextNotes || '',
                },
            });
        } catch (error) {
            if (error instanceof ApiError && error.status === 402) {
                throw new Error('Insufficient Credits. Please Top Up.');
            }
            throw error;
        }
    },

    sendFeedback: async (originalTopic: string, feedbackText: string, sentiment: string): Promise<void> => {
        await apiRequest('/news/feedback', {
            method: 'POST',
            body: {
                original_topic: originalTopic,
                feedback_text: feedbackText,
                sentiment,
            },
        });
    },

    getProfile: async (): Promise<MemoryRecord[]> => {
        const data = await apiRequest<ProfileResponse>('/news/profile');
        const items = Array.isArray(data.memories) ? data.memories : [];
        return items.map(normalizeMemory);
    },

    getBrowserTelemetryStatus: async (): Promise<BrowserTelemetryStatus> => {
        return await apiRequest<BrowserTelemetryStatus>('/telemetry/browser/status');
    },
};
