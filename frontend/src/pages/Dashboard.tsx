import { useEffect, useMemo, useState } from 'react';
import ReactMarkdown from 'react-markdown';
import {
    Alert,
    Box,
    Button,
    Card,
    CardContent,
    Chip,
    CircularProgress,
    Container,
    IconButton,
    Paper,
    Snackbar,
    Stack,
    TextField,
    ToggleButton,
    ToggleButtonGroup,
    Typography,
    type ChipProps,
} from '@mui/material';
import { alpha } from '@mui/material/styles';
import { AutoGraph, Language, PlayCircleOutline, Psychology, Refresh, Send, ThumbDown, ThumbUp, Timeline, TravelExplore } from '@mui/icons-material';

import { api } from '../services/api';
import type { MemoryRecord, NewsletterResponse } from '../services/api';
import CustomAppBar from '../components/CustomAppBar';
import { useSettings } from '../context/SettingsContext';

const PERSONAS = [
    ['investor', 'Investor', 'Portfolio-aware signals and repricing clues.'],
    ['founder', 'Founder', 'Competitor moves, capital shifts, and white space.'],
    ['student', 'Student', 'Explainer-first business logic and plain English.'],
] as const;
const MODES = [
    ['newsroom', 'My ET'],
    ['navigator', 'Navigator'],
    ['story_arc', 'Story Arc'],
    ['video', 'Video Studio'],
    ['vernacular', 'Vernacular'],
] as const;
const LANGUAGES = ['hindi', 'tamil', 'telugu', 'bengali'] as const;
const QUICK_PROMPTS = [
    'Union Budget 2026 impact on Indian middle-class consumption',
    'AI chip race and what it means for Indian manufacturing',
    'Indian fintech funding recovery and who benefits next',
    'EV battery supply chain shifts after new policy incentives',
] as const;

const panelSx = {
    p: { xs: 2.5, md: 3 },
    borderRadius: 6,
    border: '1px solid',
    borderColor: alpha('#96A2B9', 0.16),
    backgroundColor: alpha('#0A1526', 0.82),
    backdropFilter: 'blur(18px)',
};

function chipColor(value?: string): ChipProps['color'] {
    const normalized = (value || '').toLowerCase();
    if (normalized.includes('positive')) return 'success';
    if (normalized.includes('negative')) return 'error';
    if (normalized.includes('mixed')) return 'warning';
    if (normalized.includes('watch')) return 'info';
    return 'default';
}

export default function Dashboard() {
    const { apiKey, serperKey } = useSettings();
    const [topic, setTopic] = useState<string>(QUICK_PROMPTS[0]);
    const [persona, setPersona] = useState('investor');
    const [mode, setMode] = useState('navigator');
    const [notes, setNotes] = useState('Focus on Indian business implications and practical second-order effects.');
    const [languages, setLanguages] = useState<string[]>(['hindi', 'tamil', 'telugu']);
    const [loading, setLoading] = useState(false);
    const [result, setResult] = useState<NewsletterResponse | null>(null);
    const [tabIndex, setTabIndex] = useState(0);
    const [memories, setMemories] = useState<MemoryRecord[]>([]);
    const [credits, setCredits] = useState<number | string | null>(null);
    const [errorMsg, setErrorMsg] = useState('');
    const [snackbar, setSnackbar] = useState('');
    const [translationIndex, setTranslationIndex] = useState(0);

    const experience = result?.experience || null;
    const selectedTranslation = experience?.translations?.[translationIndex] || experience?.translations?.[0] || null;
    const personaBlurb = useMemo(() => PERSONAS.find((item) => item[0] === persona)?.[2] || PERSONAS[0][2], [persona]);

    useEffect(() => {
        setTranslationIndex(0);
    }, [experience?.headline]);

    const fetchProfile = async () => {
        try {
            setMemories(await api.getProfile());
        } catch {
            setSnackbar('Unable to load memory');
        }
    };

    useEffect(() => {
        if (tabIndex === 1) void fetchProfile();
    }, [tabIndex]);

    const generate = async (nextTopic?: string) => {
        const effectiveTopic = (nextTopic || topic).trim();
        if (!effectiveTopic) return;
        if (nextTopic) setTopic(nextTopic);
        setLoading(true);
        setErrorMsg('');
        try {
            const data = await api.generateBriefing(effectiveTopic, {
                serper: serperKey,
                openai: apiKey,
                persona,
                briefingMode: mode,
                preferredLanguages: languages,
                contextNotes: notes,
            });
            setResult(data);
            setCredits(data.bill?.remaining ?? null);
        } catch (error) {
            const message = error instanceof Error ? error.message : 'Unknown error';
            setErrorMsg(message.includes('Credits') ? message : 'Generation failed. Check the backend terminal for details.');
        } finally {
            setLoading(false);
        }
    };

    const sendFeedback = async (sentiment: 'positive' | 'negative') => {
        if (!result) return;
        try {
            await api.sendFeedback(result.topic, sentiment === 'positive' ? 'Useful newsroom experience' : 'Needs sharper synthesis', sentiment);
            setSnackbar(`Feedback sent: ${sentiment}`);
        } catch {
            setSnackbar('Failed to send feedback');
        }
    };

    return (
        <Box sx={{ minHeight: '100dvh', background: 'radial-gradient(circle at top left, rgba(20,184,166,0.16), transparent 28%), radial-gradient(circle at top right, rgba(59,130,246,0.14), transparent 24%), linear-gradient(180deg, #07121f 0%, #091625 100%)' }}>
            <CustomAppBar tabIndex={tabIndex} setTabIndex={setTabIndex} />
            <Container maxWidth="xl" sx={{ py: { xs: 3, md: 5 } }}>
                {credits !== null ? <Box sx={{ mb: 2, display: 'flex', justifyContent: 'flex-end' }}><Chip label={`Credits remaining: ${credits}`} color="primary" variant="outlined" /></Box> : null}

                {tabIndex === 0 ? (
                    <Stack spacing={3}>
                        <Box sx={{ display: 'grid', gap: 3, gridTemplateColumns: { xs: '1fr', lg: '1.1fr 0.9fr' } }}>
                            <Paper sx={{ ...panelSx, p: { xs: 2.5, md: 4 }, background: 'linear-gradient(135deg, rgba(15,118,110,0.82), rgba(15,23,42,0.94) 58%, rgba(37,99,235,0.84))', color: 'common.white' }}>
                                <Stack spacing={2.2}>
                                    <Stack direction="row" spacing={1} flexWrap="wrap" useFlexGap>
                                        <Chip label="AI-Native News Experience" sx={{ bgcolor: alpha('#FFF', 0.14), color: 'common.white' }} />
                                        <Chip label="Business newsroom for 2026" sx={{ bgcolor: alpha('#FFF', 0.1), color: 'common.white' }} />
                                    </Stack>
                                    <Typography variant="h2" sx={{ fontSize: { xs: '2rem', md: '3.1rem' }, lineHeight: 1 }}>A personalized newsroom, not another article page.</Typography>
                                    <Typography sx={{ color: alpha('#FFF', 0.82) }}>My ET, News Navigator, Story Arc Tracker, Video Studio, and Vernacular explainers in one flow.</Typography>
                                    <TextField fullWidth multiline minRows={2} label="What should Lumeward synthesize?" value={topic} onChange={(event) => setTopic(event.target.value)} disabled={loading} sx={{ '& .MuiOutlinedInput-root': { bgcolor: alpha('#08111F', 0.42) } }} />
                                    <Typography variant="body2" sx={{ color: alpha('#FFF', 0.74) }}>Persona</Typography>
                                    <ToggleButtonGroup value={persona} exclusive onChange={(_e, value) => value && setPersona(value)} sx={{ flexWrap: 'wrap', gap: 1 }}>
                                        {PERSONAS.map(([value, label]) => <ToggleButton key={value} value={value} sx={{ borderRadius: '999px !important' }}>{label}</ToggleButton>)}
                                    </ToggleButtonGroup>
                                    <Typography variant="body2" sx={{ color: alpha('#FFF', 0.72) }}>{personaBlurb}</Typography>
                                    <Typography variant="body2" sx={{ color: alpha('#FFF', 0.74) }}>Mode</Typography>
                                    <ToggleButtonGroup value={mode} exclusive onChange={(_e, value) => value && setMode(value)} sx={{ flexWrap: 'wrap', gap: 1 }}>
                                        {MODES.map(([value, label]) => <ToggleButton key={value} value={value} sx={{ borderRadius: '999px !important' }}>{label}</ToggleButton>)}
                                    </ToggleButtonGroup>
                                    <Stack direction="row" spacing={1} flexWrap="wrap" useFlexGap>
                                        {LANGUAGES.map((language) => {
                                            const active = languages.includes(language);
                                            return <Chip key={language} label={language} color={active ? 'primary' : 'default'} variant={active ? 'filled' : 'outlined'} onClick={() => setLanguages((current) => current.includes(language) ? current.filter((item) => item !== language) : [...current, language])} />;
                                        })}
                                    </Stack>
                                    <TextField fullWidth label="Context notes" value={notes} onChange={(event) => setNotes(event.target.value)} disabled={loading} sx={{ '& .MuiOutlinedInput-root': { bgcolor: alpha('#08111F', 0.42) } }} />
                                    <Stack direction={{ xs: 'column', sm: 'row' }} spacing={1.5}>
                                        <Button variant="contained" size="large" startIcon={loading ? <CircularProgress size={20} color="inherit" /> : <Send />} onClick={() => void generate()} disabled={loading || !topic.trim()}>{loading ? 'Synthesizing...' : 'Build newsroom experience'}</Button>
                                        <Button variant="outlined" size="large" onClick={() => { setTopic(QUICK_PROMPTS[1]); setPersona('founder'); setMode('story_arc'); }}>Load startup scenario</Button>
                                    </Stack>
                                    {errorMsg ? <Alert severity="error">{errorMsg}</Alert> : null}
                                </Stack>
                            </Paper>

                            <Paper sx={panelSx}>
                                <Stack spacing={1.5}>
                                    <Stack direction="row" spacing={1} alignItems="center"><Psychology color="primary" /><Typography variant="h6">Why This Feels New</Typography></Stack>
                                    {['My ET personalizes the newsroom by user intent.', 'Navigator compresses fragmented coverage into one briefing.', 'Story Arc makes evolving business stories explorable.', 'Vernacular output adds context, not literal translation.', 'Video Studio creates a ready-to-produce rundown.'].map((copy) => (
                                        <Card key={copy} variant="outlined" sx={{ borderRadius: 4, backgroundColor: alpha('#0B1627', 0.92) }}><CardContent><Typography variant="body2" color="text.secondary">{copy}</Typography></CardContent></Card>
                                    ))}
                                    <Stack direction="row" spacing={1} flexWrap="wrap" useFlexGap>
                                        {QUICK_PROMPTS.map((prompt) => <Chip key={prompt} label={prompt} onClick={() => void generate(prompt)} variant="outlined" />)}
                                    </Stack>
                                </Stack>
                            </Paper>
                        </Box>

                        {experience ? (
                            <>
                                <Paper sx={panelSx}>
                                    <Stack direction="row" spacing={1} alignItems="center" sx={{ mb: 2 }}><Psychology color="primary" /><Typography variant="h6">{experience.headline}</Typography></Stack>
                                    <Stack spacing={2}>
                                        <Stack direction="row" spacing={1} flexWrap="wrap" useFlexGap>
                                            <Chip label={experience.persona_label} color="primary" />
                                            <Chip label={experience.briefing_mode_label} variant="outlined" />
                                            <Chip label="AI-native" variant="outlined" />
                                        </Stack>
                                        <Typography>{experience.dek}</Typography>
                                        <Alert severity="info">{experience.user_angle}</Alert>
                                        <Alert severity="warning">{experience.contrarian_view}</Alert>
                                    </Stack>
                                </Paper>

                                <Box sx={{ display: 'grid', gap: 3, gridTemplateColumns: { xs: '1fr', xl: '1.12fr 0.88fr' } }}>
                                    <Paper sx={panelSx}>
                                        <Stack direction="row" spacing={1} alignItems="center" sx={{ mb: 2 }}><TravelExplore color="primary" /><Typography variant="h6">Navigator Briefing</Typography></Stack>
                                        <Stack spacing={1.5}>
                                            {experience.sections.map((section) => <Card key={section.title} variant="outlined" sx={{ borderRadius: 4, backgroundColor: alpha('#0B1627', 0.92) }}><CardContent><Typography variant="h6">{section.title}</Typography><Typography sx={{ mt: 1 }}>{section.summary}</Typography><Typography variant="body2" color="text.secondary" sx={{ mt: 1 }}>{section.insight}</Typography></CardContent></Card>)}
                                        </Stack>
                                    </Paper>
                                    <Paper sx={panelSx}>
                                        <Stack direction="row" spacing={1} alignItems="center" sx={{ mb: 2 }}><AutoGraph color="primary" /><Typography variant="h6">Signals</Typography></Stack>
                                        <Stack spacing={1.5}>
                                            {experience.signals.map((signal) => <Card key={signal.label} variant="outlined" sx={{ borderRadius: 4, backgroundColor: alpha('#0B1627', 0.92) }}><CardContent><Stack direction="row" justifyContent="space-between"><Typography variant="subtitle1">{signal.label}</Typography><Chip label={signal.change} color="primary" size="small" /></Stack><Typography variant="h4" sx={{ mt: 1 }}>{signal.value}</Typography><Typography variant="body2" color="text.secondary" sx={{ mt: 1 }}>{signal.implication}</Typography></CardContent></Card>)}
                                        </Stack>
                                    </Paper>
                                </Box>

                                <Box sx={{ display: 'grid', gap: 3, gridTemplateColumns: { xs: '1fr', lg: '1fr 1fr' } }}>
                                    <Paper sx={panelSx}>
                                        <Stack direction="row" spacing={1} alignItems="center" sx={{ mb: 2 }}><Timeline color="primary" /><Typography variant="h6">Story Arc Tracker</Typography></Stack>
                                        <Stack spacing={1.5}>
                                            {experience.timeline.map((event) => <Card key={`${event.label}-${event.timestamp}`} variant="outlined" sx={{ borderRadius: 4, backgroundColor: alpha('#0B1627', 0.92) }}><CardContent><Stack direction="row" justifyContent="space-between" spacing={1}><Typography variant="subtitle1">{event.label}</Typography><Stack direction="row" spacing={1}><Chip label={event.timestamp} size="small" variant="outlined" /><Chip label={event.sentiment} size="small" color={chipColor(event.sentiment)} /></Stack></Stack><Typography variant="body2" color="text.secondary" sx={{ mt: 1.2 }}>{event.detail}</Typography></CardContent></Card>)}
                                        </Stack>
                                    </Paper>
                                    <Paper sx={panelSx}>
                                        <Stack direction="row" spacing={1} alignItems="center" sx={{ mb: 2 }}><Language color="primary" /><Typography variant="h6">Vernacular Engine</Typography></Stack>
                                        {experience.translations.length > 0 ? (
                                            <Stack spacing={2}>
                                                <Stack direction="row" spacing={1} flexWrap="wrap" useFlexGap>
                                                    {experience.translations.map((item, index) => <Chip key={item.language} label={item.language} color={translationIndex === index ? 'primary' : 'default'} variant={translationIndex === index ? 'filled' : 'outlined'} onClick={() => setTranslationIndex(index)} />)}
                                                </Stack>
                                                {selectedTranslation ? <Card variant="outlined" sx={{ borderRadius: 4, backgroundColor: alpha('#0B1627', 0.92) }}><CardContent><Typography variant="h6">{selectedTranslation.headline}</Typography><Typography sx={{ mt: 1 }}>{selectedTranslation.summary}</Typography></CardContent></Card> : null}
                                            </Stack>
                                        ) : <Typography color="text.secondary">Pick languages above to localize the briefing.</Typography>}
                                    </Paper>
                                </Box>

                                <Box sx={{ display: 'grid', gap: 3, gridTemplateColumns: { xs: '1fr', xl: '1.12fr 0.88fr' } }}>
                                    <Paper sx={panelSx}>
                                        <Stack direction="row" spacing={1} alignItems="center" sx={{ mb: 2 }}><Psychology color="primary" /><Typography variant="h6">Deep Briefing</Typography></Stack>
                                        <Box sx={{ '& p': { color: 'text.secondary', lineHeight: 1.75 }, '& ul': { pl: 3 } }}><ReactMarkdown>{result?.content || ''}</ReactMarkdown></Box>
                                        <Stack direction="row" spacing={1} sx={{ mt: 2 }}><IconButton color="success" onClick={() => void sendFeedback('positive')}><ThumbUp /></IconButton><IconButton color="error" onClick={() => void sendFeedback('negative')}><ThumbDown /></IconButton></Stack>
                                    </Paper>
                                    <Stack spacing={3}>
                                        <Paper sx={panelSx}>
                                            <Stack direction="row" spacing={1} alignItems="center" sx={{ mb: 2 }}><PlayCircleOutline color="primary" /><Typography variant="h6">Video Studio</Typography></Stack>
                                            <Stack spacing={1.5}>{experience.video_scenes.map((scene) => <Card key={scene.scene} variant="outlined" sx={{ borderRadius: 4, backgroundColor: alpha('#0B1627', 0.92) }}><CardContent><Typography variant="subtitle1">{scene.scene}</Typography><Typography variant="body2" sx={{ mt: 1 }}><strong>Visual:</strong> {scene.visual}</Typography><Typography variant="body2" color="text.secondary" sx={{ mt: 1 }}><strong>Narration:</strong> {scene.narration}</Typography></CardContent></Card>)}</Stack>
                                        </Paper>
                                        <Paper sx={panelSx}>
                                            <Stack direction="row" spacing={1} alignItems="center" sx={{ mb: 2 }}><AutoGraph color="primary" /><Typography variant="h6">What To Watch Next</Typography></Stack>
                                            <Stack spacing={1.2}>{experience.watch_next.map((item) => <Alert key={item} severity="warning">{item}</Alert>)}</Stack>
                                            <Stack spacing={1.2} sx={{ mt: 2 }}>{experience.follow_up_questions.map((question) => <Button key={question} variant="outlined" onClick={() => void generate(question)} sx={{ justifyContent: 'flex-start', borderRadius: 3 }}>{question}</Button>)}</Stack>
                                        </Paper>
                                    </Stack>
                                </Box>
                            </>
                        ) : (
                            <Paper sx={panelSx}>
                                <Typography variant="h6" sx={{ mb: 2 }}>Preview</Typography>
                                <Box sx={{ display: 'grid', gap: 2, gridTemplateColumns: { xs: '1fr', md: 'repeat(3, 1fr)' } }}>
                                    {PERSONAS.map(([value, label, blurb]) => <Card key={value} variant="outlined" sx={{ borderRadius: 4, backgroundColor: alpha('#0B1627', 0.92) }}><CardContent><Typography variant="h6">{label}</Typography><Typography variant="body2" color="text.secondary" sx={{ mt: 1 }}>{blurb}</Typography></CardContent></Card>)}
                                </Box>
                            </Paper>
                        )}
                    </Stack>
                ) : (
                    <Stack spacing={3}>
                        <Stack direction="row" justifyContent="space-between" alignItems="center">
                            <Box><Typography variant="h4">Memory Graph</Typography><Typography variant="body2" color="text.secondary">Feedback traces that can tune later briefings.</Typography></Box>
                            <Button startIcon={<Refresh />} onClick={() => void fetchProfile()}>Refresh</Button>
                        </Stack>
                        {memories.length > 0 ? (
                            <Box sx={{ display: 'grid', gap: 2, gridTemplateColumns: { xs: '1fr', md: 'repeat(2, 1fr)', xl: 'repeat(3, 1fr)' } }}>
                                {memories.map((memory) => <Card key={memory.id} variant="outlined" sx={{ borderRadius: 5, backgroundColor: alpha('#0B1627', 0.92) }}><CardContent><Stack direction="row" justifyContent="space-between" spacing={1} alignItems="center"><Chip label={String(memory.metadata.sentiment || 'memory')} color={chipColor(String(memory.metadata.sentiment || ''))} size="small" /><Typography variant="caption" color="text.secondary">{String(memory.metadata.topic || 'User signal')}</Typography></Stack><Typography sx={{ mt: 2 }}>{memory.document}</Typography></CardContent></Card>)}
                            </Box>
                        ) : <Paper sx={panelSx}><Typography align="center" color="text.secondary">No memory yet. Generate a few briefings and send feedback to start shaping the newsroom profile.</Typography></Paper>}
                    </Stack>
                )}
            </Container>
            <Snackbar open={Boolean(snackbar)} autoHideDuration={4000} onClose={() => setSnackbar('')} message={snackbar} />
        </Box>
    );
}
