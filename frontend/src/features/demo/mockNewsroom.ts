import type { NewsletterResponse } from '../../services/api';

export function buildMockNewsroom(topic: string): NewsletterResponse {
    const effectiveTopic = topic.trim() || 'Indian EV battery supply chain';

    return {
        topic: effectiveTopic,
        content: `### ${effectiveTopic}\n\nThis is placeholder newsroom content for UI testing.\n\n- Feed cards are populated\n- Story timeline is populated\n- Native language briefs are populated`,
        bill: {
            deducted: 0,
            remaining: 'Unlimited',
        },
        experience: {
            persona: 'investor',
            persona_label: 'Mutual Fund Investor',
            briefing_mode: 'newsroom',
            briefing_mode_label: 'My ET',
            hero: {
                headline: `${effectiveTopic}: execution is becoming more important than headlines`,
                dek: 'This mock response is designed to exercise the full UI without calling the live model path.',
                why_it_matters: 'The story touches supply chains, margins, policy execution, and market positioning.',
                why_for_you: 'For an investor persona, the useful lens is which players convert narrative into measurable operating leverage first.',
                experience_hint: 'My ET turns one business topic into a personalized feed, explorable briefing, story arc, video rundown, and native-language briefs.',
            },
            personalized_feed: [
                {
                    id: 'mock-1',
                    title: 'Battery Readthrough',
                    why_it_matters: 'The supply stack may matter more than the showroom right now.',
                    relevance_reason: 'Built for an investor focused on market signals and sector spillover.',
                    urgency: 'High',
                    business_angle: `${effectiveTopic}: focus on the battery ecosystem and suppliers`,
                    action_label: 'Open News Navigator angle',
                },
                {
                    id: 'mock-2',
                    title: 'Charging Buildout',
                    why_it_matters: 'Infrastructure confidence shapes adoption and pricing power.',
                    relevance_reason: 'Built for an investor watching ecosystem readiness and second-order winners.',
                    urgency: 'Medium',
                    business_angle: `${effectiveTopic}: evaluate charging infrastructure as the next signal`,
                    action_label: 'Open News Navigator angle',
                },
            ],
            navigator: {
                overview: 'The mock navigator compresses the story into one business operating picture.',
                what_changed: 'The narrative has shifted from broad category excitement to execution quality, margins, and supply-chain control.',
                second_order_effects: [
                    'Suppliers and infrastructure names may benefit before headline brands do.',
                    'Policy and localization can shift profitability faster than demand headlines suggest.',
                    'The next market reaction will likely follow execution evidence, not generic optimism.',
                ],
                contrarian_perspective: 'The obvious winner is not always the first company that benefits economically.',
                risk_matrix: [
                    { risk: 'Execution drift', severity: 'medium', signal: 'Announcements may run ahead of real follow-through.' },
                    { risk: 'Consensus crowding', severity: 'medium', signal: 'The most obvious angle may already be priced in.' },
                ],
                what_to_watch: [
                    'Battery sourcing updates',
                    'Charging-network expansion',
                    'Margin commentary in the next reporting cycle',
                ],
            },
            story_arc: {
                narrative_shift: `The narrative around ${effectiveTopic} has moved from static coverage into a live story shaped by execution, sentiment, and spillover effects.`,
                timeline: [
                    { label: 'Headline Burst', timestamp: 'T-48h', detail: 'The topic gains momentum across business coverage.', sentiment: 'positive' },
                    { label: 'Execution Questions', timestamp: 'T-18h', detail: 'Attention moves from headlines to operational proof points.', sentiment: 'mixed' },
                    { label: 'Signal Hunt', timestamp: 'Today', detail: 'Decision-makers now care about the next measurable signal.', sentiment: 'watch' },
                ],
                key_players: [
                    { name: 'OEMs', role: 'Demand face', stake: 'Need growth without margin collapse.' },
                    { name: 'Battery suppliers', role: 'Economics layer', stake: 'Can influence pricing power and resilience.' },
                ],
                sentiment_points: [
                    { label: 'Initial attention', score: 52, summary: 'Headline momentum is strong.' },
                    { label: 'Execution reality', score: 18, summary: 'Confidence cools as investors wait for proof.' },
                    { label: 'Ecosystem lens', score: 34, summary: 'Attention stabilizes around enablers and suppliers.' },
                ],
                predictions: [
                    { label: 'Ancillary names move first', probability: '67%', rationale: 'Suppliers and enablers often re-rate before marquee brands.' },
                    { label: 'Execution evidence matters most', probability: '71%', rationale: 'The next move depends on measurable follow-through.' },
                ],
            },
            video_studio: {
                duration_seconds: 84,
                playback_label: '84-second AI News Studio rundown',
                scenes: [
                    { scene: 'Cold Open', start_second: 0, end_second: 15, visual: 'Kinetic headline wall', narration: 'One story. Multiple business angles. One testing-friendly newsroom.', overlay_text: 'UI test mode', chart_cue: 'pulse-line opener' },
                    { scene: 'Why It Matters', start_second: 15, end_second: 34, visual: 'Split-screen operators and markets', narration: 'This story matters because execution and second-order effects now matter more than simple headlines.', overlay_text: 'Why this matters now', chart_cue: 'sector heatmap' },
                    { scene: 'Story Timeline', start_second: 34, end_second: 55, visual: 'Timeline nodes', narration: 'The story arc shows how the narrative evolved and what the likely next trigger is.', overlay_text: 'Narrative shift and what changed', chart_cue: 'timeline with sentiment markers' },
                    { scene: 'Watch Next', start_second: 55, end_second: 84, visual: 'Confidence bars', narration: 'Watch the next execution signal, the next supplier update, and the first sign consensus is wrong.', overlay_text: 'What to watch next', chart_cue: 'prediction confidence bars' },
                ],
            },
            vernacular: [
                {
                    language: 'हिंदी',
                    headline: `हिंदी: ${effectiveTopic} की असली कहानी execution और supply chain में है`,
                    explainer: `${effectiveTopic} को सिर्फ headline की तरह नहीं, बल्कि एक connected business story की तरह देखना चाहिए।`,
                    local_context: 'Local impact charging access, supplier jobs, aur margin discipline ke through dikhega.',
                    takeaway: 'Execution, sentiment, aur second-order impact ko saath mein track karna chahiye.',
                },
                {
                    language: 'தமிழ்',
                    headline: `தமிழ்: ${effectiveTopic} பற்றிய முக்கிய மாற்றம் execution story-யில் இருக்கிறது`,
                    explainer: `${effectiveTopic} என்பதை வெறும் headline ஆக அல்ல, இணைந்த business story ஆக பார்க்க வேண்டும்.`,
                    local_context: 'Local effect charging infra, supplier jobs, மற்றும் margin discipline வழியாக தெரியும்.',
                    takeaway: 'Execution, sentiment, மற்றும் second-order impact-ஐ சேர்த்து கவனிக்க வேண்டும்.',
                },
                {
                    language: 'తెలుగు',
                    headline: `తెలుగు: ${effectiveTopic} కథ ఇప్పుడు execution వైపు మళ్లింది`,
                    explainer: `${effectiveTopic} ను headline గా మాత్రమే కాకుండా connected business story గా చూడాలి.`,
                    local_context: 'Local impact charging network, supplier jobs, మరియు margin discipline ద్వారా కనిపిస్తుంది.',
                    takeaway: 'Execution, sentiment, మరియు second-order impact ను కలిసి track చేయాలి.',
                },
                {
                    language: 'বাংলা',
                    headline: `বাংলা: ${effectiveTopic} গল্প এখন execution আর supply chain-এর দিকে ঘুরছে`,
                    explainer: `${effectiveTopic}কে শুধু headline হিসেবে নয়, একটি connected business story হিসেবে দেখা উচিত।`,
                    local_context: 'Local impact charging access, supplier jobs, আর margin discipline-এর মাধ্যমে বোঝা যাবে।',
                    takeaway: 'Execution, sentiment, আর second-order impact একসাথে track করা উচিত।',
                },
            ],
            signals: [
                {
                    label: 'Narrative Heat',
                    value: 'High',
                    change: '+17%',
                    implication: 'This is the current attention level around the story, so the next verified update can move the narrative quickly.',
                },
                {
                    label: 'Execution Risk',
                    value: 'Medium',
                    change: '+8%',
                    implication: 'This estimates whether the real-world follow-through can lag the headline momentum.',
                },
                {
                    label: 'Personalization Lift',
                    value: 'Seeded',
                    change: 'UI test data',
                    implication: 'This run is using placeholder newsroom data so you can validate the layout without calling a live model.',
                },
            ],
            follow_up_questions: [
                'Show me the sector winners and losers from this shift.',
                `What is the contrarian trade or decision angle on ${effectiveTopic}?`,
                `Show me the key risks and early warning signals for ${effectiveTopic}.`,
                `Translate ${effectiveTopic} into a native-language explainer for a local audience.`,
            ],
            raw_briefing_markdown: `### ${effectiveTopic}\n\nThis is placeholder newsroom content for UI testing.\n\n### What Changed\nThe story moved from broad attention to execution and supply-chain follow-through.\n\n### Follow-Up Questions\n- Show me the sector winners and losers from this shift.\n- What is the contrarian trade or decision angle?`,
            extension_status: {
                connected: false,
                event_count: 0,
                recent_domains: [],
                topic_tags: [],
                last_seen: null,
                consent_mode: 'per-domain',
            },
        },
    };
}
