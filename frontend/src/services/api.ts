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

export interface BriefingSection {
    title: string;
    summary: string;
    insight: string;
}

export interface StoryEvent {
    label: string;
    timestamp: string;
    detail: string;
    sentiment: string;
}

export interface SignalMetric {
    label: string;
    value: string;
    change: string;
    implication: string;
}

export interface TranslationSnippet {
    language: string;
    headline: string;
    summary: string;
}

export interface VideoScene {
    scene: string;
    visual: string;
    narration: string;
}

export interface CoverageCluster {
    title: string;
    angle: string;
    why_it_matters: string;
}

export interface NewsExperience {
    persona: string;
    persona_label: string;
    briefing_mode: string;
    briefing_mode_label: string;
    headline: string;
    dek: string;
    user_angle: string;
    contrarian_view: string;
    watch_next: string[];
    follow_up_questions: string[];
    sections: BriefingSection[];
    timeline: StoryEvent[];
    signals: SignalMetric[];
    translations: TranslationSnippet[];
    video_scenes: VideoScene[];
    coverage_clusters: CoverageCluster[];
}

interface GenerateBriefingOptions {
    serper?: string;
    openai?: string;
    persona?: string;
    briefingMode?: string;
    preferredLanguages?: string[];
    contextNotes?: string;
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
                    serper_api_key: options?.serper,
                    openai_api_key: options?.openai,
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
};
