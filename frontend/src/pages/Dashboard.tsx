import { useEffect, useMemo, useState } from 'react';
import ReactMarkdown from 'react-markdown';
import {
    Alert,
    AppBar,
    Box,
    Button,
    Card,
    CardContent,
    Chip,
    Container,
    IconButton,
    LinearProgress,
    Paper,
    Snackbar,
    Stack,
    TextField,
    ToggleButton,
    ToggleButtonGroup,
    Toolbar,
    Typography,
    type ChipProps,
} from '@mui/material';
import { alpha } from '@mui/material/styles';
import { AutoGraph, ContentCopy, Language, Logout, PauseCircleOutline, PlayCircleOutline, Psychology, Send, ThumbDown, ThumbUp, Timeline, TravelExplore } from '@mui/icons-material';

import { useAuth } from '../features/auth/AuthProvider';
import { getApiBaseUrl } from '../services/http';
import { api } from '../services/api';
import type { BrowserTelemetryStatus, NewsletterResponse } from '../services/api';

const PERSONAS = [['investor', 'Investor'], ['founder', 'Founder'], ['student', 'Student']] as const;
const MODES = [['newsroom', 'My ET'], ['navigator', 'Navigator'], ['story_arc', 'Story Arc'], ['video', 'Video Studio'], ['vernacular', 'Vernacular']] as const;
const LANGUAGES = ['hindi', 'tamil', 'telugu', 'bengali'] as const;
const QUICK_PROMPTS = ['Union Budget 2026 impact on Indian middle-class consumption', 'AI chip race and what it means for Indian manufacturing', 'Indian fintech funding recovery and who benefits next', 'EV battery supply chain shifts after new policy incentives'] as const;
const panelSx = { p: { xs: 2.5, md: 3 }, borderRadius: 6, border: '1px solid', borderColor: alpha('#96A2B9', 0.16), backgroundColor: alpha('#0A1526', 0.82), backdropFilter: 'blur(18px)' };
const LANGUAGE_LABELS: Record<string, string> = { hindi: 'हिंदी', tamil: 'தமிழ்', telugu: 'తెలుగు', bengali: 'বাংলা' };

function chipColor(value?: string): ChipProps['color'] {
    const normalized = (value || '').toLowerCase();
    if (normalized.includes('positive')) return 'success';
    if (normalized.includes('negative')) return 'error';
    if (normalized.includes('mixed')) return 'warning';
    if (normalized.includes('watch')) return 'info';
    return 'default';
}

function formatDate(value?: string | null) {
    if (!value) return 'No extension data yet';
    const parsed = new Date(value);
    return Number.isNaN(parsed.getTime()) ? value : parsed.toLocaleString();
}

export default function Dashboard() {
    const { status, logout, createExtensionToken } = useAuth();
    const [topic, setTopic] = useState<string>(QUICK_PROMPTS[0]);
    const [persona, setPersona] = useState('investor');
    const [mode, setMode] = useState('newsroom');
    const [notes, setNotes] = useState('Focus on Indian business implications and second-order effects.');
    const [languages, setLanguages] = useState<string[]>(['hindi', 'tamil', 'telugu', 'bengali']);
    const [result, setResult] = useState<NewsletterResponse | null>(null);
    const [telemetryStatus, setTelemetryStatus] = useState<BrowserTelemetryStatus | null>(null);
    const [loading, setLoading] = useState(false);
    const [errorMsg, setErrorMsg] = useState('');
    const [snackbar, setSnackbar] = useState('');
    const [activeLanguage, setActiveLanguage] = useState(0);
    const [activeScene, setActiveScene] = useState(0);
    const [playing, setPlaying] = useState(false);
    const [extensionToken, setExtensionToken] = useState('');
    const [extensionExpiry, setExtensionExpiry] = useState('');

    const experience = result?.experience || null;
    const extensionStatus = experience?.extension_status || telemetryStatus;
    const currentScene = experience?.video_studio.scenes?.[activeScene] || null;
    const currentVernacular = experience?.vernacular?.[activeLanguage] || experience?.vernacular?.[0] || null;
    const userLabel = status?.full_name || status?.email || 'Trusted user';
    const interactiveAuth = status?.auth_mode === 'interactive';
    const personaLabel = useMemo(() => PERSONAS.find(([value]) => value === persona)?.[1] || 'Investor', [persona]);

    useEffect(() => {
        void api.getBrowserTelemetryStatus().then(setTelemetryStatus).catch(() => undefined);
    }, []);

    useEffect(() => {
        if (!playing || !experience?.video_studio.scenes?.length) return;
        const timer = window.setInterval(() => setActiveScene((current) => (current + 1) % experience.video_studio.scenes.length), 2600);
        return () => window.clearInterval(timer);
    }, [playing, experience?.video_studio.scenes]);

    async function generate(nextTopic?: string) {
        const effectiveTopic = (nextTopic || topic).trim();
        if (!effectiveTopic) return;
        if (nextTopic) setTopic(nextTopic);
        setLoading(true);
        setErrorMsg('');
        try {
            const data = await api.generateBriefing(effectiveTopic, { persona, briefingMode: mode, preferredLanguages: languages, contextNotes: notes });
            setResult(data);
            setActiveLanguage(0);
            setActiveScene(0);
            setPlaying(false);
            if (data.experience?.extension_status) setTelemetryStatus(data.experience.extension_status);
        } catch (error) {
            setErrorMsg(error instanceof Error ? error.message : 'Generation failed.');
        } finally {
            setLoading(false);
        }
    }

    async function issueExtensionToken() {
        try {
            const token = await createExtensionToken();
            setExtensionToken(token.token);
            setExtensionExpiry(token.expires_at);
            setSnackbar('Extension token generated.');
        } catch (error) {
            setSnackbar(error instanceof Error ? error.message : 'Unable to generate token.');
        }
    }

    async function copyExtensionToken() {
        if (!extensionToken) return;
        await navigator.clipboard.writeText(extensionToken);
        setSnackbar('Extension token copied.');
    }

    return (
        <Box sx={{ minHeight: '100dvh', background: 'radial-gradient(circle at top left, rgba(20,184,166,0.16), transparent 28%), radial-gradient(circle at top right, rgba(59,130,246,0.14), transparent 24%), linear-gradient(180deg, #07121f 0%, #091625 100%)' }}>
            <AppBar position="sticky" color="transparent" elevation={0} sx={{ borderBottom: '1px solid', borderColor: alpha('#96A2B9', 0.18), backdropFilter: 'blur(18px)' }}>
                <Container maxWidth="xl">
                    <Toolbar disableGutters sx={{ gap: 2, py: 1.5 }}>
                        <Stack direction="row" spacing={1.5} sx={{ flexGrow: 1, alignItems: 'center' }}>
                            <Box sx={{ width: 44, height: 44, borderRadius: '14px', display: 'grid', placeItems: 'center', bgcolor: 'primary.main', color: 'primary.contrastText' }}><Psychology /></Box>
                            <Box><Typography variant="h6">SignalDesk AI Newsroom</Typography><Typography variant="body2" color="text.secondary">Signed in as {userLabel}</Typography></Box>
                        </Stack>
                        <Chip label={interactiveAuth ? 'Interactive auth' : 'Trusted LAN'} color="primary" variant="outlined" />
                        {interactiveAuth ? <Button color="inherit" startIcon={<Logout />} onClick={() => void logout()}>Sign out</Button> : null}
                    </Toolbar>
                </Container>
            </AppBar>
            <Container maxWidth="xl" sx={{ py: { xs: 3, md: 5 } }}>
                <Stack spacing={3}>
                    <Box sx={{ display: 'grid', gap: 3, gridTemplateColumns: { xs: '1fr', lg: '1.15fr 0.85fr' } }}>
                        <Paper sx={{ ...panelSx, p: { xs: 2.5, md: 4 }, background: 'linear-gradient(135deg, rgba(15,118,110,0.82), rgba(15,23,42,0.94) 58%, rgba(37,99,235,0.84))', color: 'common.white' }}>
                            <Stack spacing={2}>
                                <Stack direction="row" spacing={1} flexWrap="wrap" useFlexGap><Chip label="AI-Native News Experience" sx={{ bgcolor: alpha('#FFF', 0.14), color: 'common.white' }} /><Chip label="My ET + Navigator + Story Arc + Video + Vernacular" sx={{ bgcolor: alpha('#FFF', 0.1), color: 'common.white' }} /></Stack>
                                <Typography variant="h2" sx={{ fontSize: { xs: '2rem', md: '3.1rem' }, lineHeight: 1 }}>A newsroom that adapts to the reader and the browser trail.</Typography>
                                <Typography sx={{ color: alpha('#FFF', 0.82) }}>One business story becomes a personalized feed, an explorable briefing, a visual narrative, a short video script, and contextual vernacular explainers.</Typography>
                                <TextField fullWidth multiline minRows={2} label="What business story should SignalDesk build?" value={topic} onChange={(event) => setTopic(event.target.value)} disabled={loading} sx={{ '& .MuiOutlinedInput-root': { bgcolor: alpha('#08111F', 0.42) } }} />
                                <ToggleButtonGroup value={persona} exclusive onChange={(_event, value) => value && setPersona(value)} sx={{ flexWrap: 'wrap', gap: 1 }}>{PERSONAS.map(([value, label]) => <ToggleButton key={value} value={value} sx={{ borderRadius: '999px !important' }}>{label}</ToggleButton>)}</ToggleButtonGroup>
                                <ToggleButtonGroup value={mode} exclusive onChange={(_event, value) => value && setMode(value)} sx={{ flexWrap: 'wrap', gap: 1 }}>{MODES.map(([value, label]) => <ToggleButton key={value} value={value} sx={{ borderRadius: '999px !important' }}>{label}</ToggleButton>)}</ToggleButtonGroup>
                                <Stack direction="row" spacing={1} flexWrap="wrap" useFlexGap>{LANGUAGES.map((language) => <Chip key={language} label={LANGUAGE_LABELS[language] || language} color={languages.includes(language) ? 'primary' : 'default'} variant={languages.includes(language) ? 'filled' : 'outlined'} onClick={() => setLanguages((current) => current.includes(language) ? current.filter((item) => item !== language) : [...current, language])} />)}</Stack>
                                <TextField fullWidth label="Context notes" value={notes} onChange={(event) => setNotes(event.target.value)} sx={{ '& .MuiOutlinedInput-root': { bgcolor: alpha('#08111F', 0.42) } }} />
                                <Stack direction={{ xs: 'column', sm: 'row' }} spacing={1.5}><Button variant="contained" size="large" startIcon={<Send />} onClick={() => void generate()} disabled={loading || !topic.trim()}>{loading ? 'Building newsroom...' : 'Build AI-native newsroom'}</Button><Button variant="outlined" size="large" onClick={() => void generate(QUICK_PROMPTS[1])}>Load demo story</Button></Stack>
                                {errorMsg ? <Alert severity="error">{errorMsg}</Alert> : null}
                            </Stack>
                        </Paper>
                        <Paper sx={panelSx}>
                            <Stack spacing={2}>
                                <Stack direction="row" spacing={1} alignItems="center"><TravelExplore color="primary" /><Typography variant="h6">Extension Setup</Typography></Stack>
                                <Alert severity={extensionStatus?.connected ? 'success' : 'info'}>{extensionStatus?.connected ? `${extensionStatus.event_count} metadata signals are shaping story ranking.` : 'Install the extension, opt in per domain, and send metadata-only signals.'}</Alert>
                                <Typography variant="body2" color="text.secondary">Backend URL: {getApiBaseUrl()}</Typography>
                                <Typography variant="body2" color="text.secondary">Last seen: {formatDate(extensionStatus?.last_seen)}</Typography>
                                <Typography variant="body2" color="text.secondary">1. Load unpacked `browser-extension` in Chrome.</Typography>
                                <Typography variant="body2" color="text.secondary">2. Paste the backend URL and, for interactive auth, generate a token here and paste it into the popup.</Typography>
                                <Typography variant="body2" color="text.secondary">3. Enable capture only on the domains you approve.</Typography>
                                {interactiveAuth ? <Button variant="contained" onClick={() => void issueExtensionToken()}>Generate extension token</Button> : <Alert severity="info">Trusted LAN mode does not require an extension token for local testing.</Alert>}
                                <TextField label="Extension token" value={extensionToken} placeholder="Generate a token, then paste it into the extension popup." InputProps={{ readOnly: true, endAdornment: <IconButton edge="end" onClick={() => void copyExtensionToken()} disabled={!extensionToken}><ContentCopy fontSize="small" /></IconButton> }} />
                                {extensionExpiry ? <Typography variant="caption" color="text.secondary">Token valid until {formatDate(extensionExpiry)}</Typography> : null}
                                <Stack direction="row" spacing={1} flexWrap="wrap" useFlexGap>{(extensionStatus?.recent_domains || []).map((domain) => <Chip key={domain} label={domain} variant="outlined" />)}</Stack>
                            </Stack>
                        </Paper>
                    </Box>
                    {!experience ? <Paper sx={panelSx}><Typography variant="h6" sx={{ mb: 2 }}>Preview</Typography><Box sx={{ display: 'grid', gap: 2, gridTemplateColumns: { xs: '1fr', md: 'repeat(3, 1fr)' } }}>{PERSONAS.map(([value, label]) => <Card key={value} variant="outlined" sx={{ borderRadius: 4, backgroundColor: alpha('#0B1627', 0.92) }}><CardContent><Typography variant="h6">{label}</Typography><Typography variant="body2" color="text.secondary" sx={{ mt: 1 }}>This persona gets a materially different newsroom, not a filtered copy of the same article grid.</Typography></CardContent></Card>)}</Box></Paper> : <>
                        <Paper sx={panelSx}><Stack spacing={1.5}><Stack direction="row" spacing={1} flexWrap="wrap" useFlexGap><Chip label={experience.persona_label} color="primary" /><Chip label={experience.briefing_mode_label} variant="outlined" /><Chip label={personaLabel} variant="outlined" /></Stack><Typography variant="h3" sx={{ fontSize: { xs: '1.8rem', md: '2.4rem' } }}>{experience.hero.headline}</Typography><Typography color="text.secondary">{experience.hero.dek}</Typography><Alert severity="info">{experience.hero.why_it_matters}</Alert><Alert severity="warning">{experience.hero.why_for_you}</Alert></Stack></Paper>
                        <Box sx={{ display: 'grid', gap: 3, gridTemplateColumns: { xs: '1fr', xl: '1.1fr 0.9fr' } }}>
                            <Paper sx={panelSx}><Stack direction="row" spacing={1} alignItems="center" sx={{ mb: 2 }}><TravelExplore color="primary" /><Typography variant="h6">My ET Personalized Feed</Typography></Stack><Box sx={{ display: 'grid', gap: 2, gridTemplateColumns: { xs: '1fr', md: 'repeat(2, 1fr)' } }}>{experience.personalized_feed.map((card) => <Card key={card.id} variant="outlined" sx={{ borderRadius: 4, backgroundColor: alpha('#0B1627', 0.92) }}><CardContent><Stack spacing={1.2}><Stack direction="row" justifyContent="space-between"><Typography variant="h6">{card.title}</Typography><Chip label={card.urgency} size="small" color="primary" /></Stack><Typography>{card.why_it_matters}</Typography><Typography variant="body2" color="text.secondary">{card.relevance_reason}</Typography><Button variant="outlined" onClick={() => void generate(card.business_angle)}>{card.action_label}</Button></Stack></CardContent></Card>)}</Box></Paper>
                            <Paper sx={panelSx}><Stack direction="row" spacing={1} alignItems="center" sx={{ mb: 2 }}><AutoGraph color="primary" /><Typography variant="h6">Signals Snapshot + Next Questions</Typography></Stack><Stack spacing={1.5}><Typography variant="body2" color="text.secondary">Signals are quick health checks for the story. The buttons below are follow-up prompts that re-run the same pipeline from a sharper angle.</Typography>{experience.signals.map((signal) => <Card key={signal.label} variant="outlined" sx={{ borderRadius: 4, backgroundColor: alpha('#0B1627', 0.92) }}><CardContent><Stack direction="row" justifyContent="space-between"><Typography variant="subtitle1">{signal.label}</Typography><Chip label={signal.change} size="small" color="primary" /></Stack><Typography variant="h4" sx={{ mt: 1 }}>{signal.value}</Typography><Typography variant="body2" color="text.secondary" sx={{ mt: 1 }}>{signal.implication}</Typography></CardContent></Card>)}<Typography variant="body2" color="text.secondary">Follow-up prompts</Typography>{experience.follow_up_questions.map((question) => <Button key={question} variant="outlined" onClick={() => void generate(question)} sx={{ justifyContent: 'flex-start', borderRadius: 3 }}>{question}</Button>)}</Stack></Paper>
                        </Box>
                        <Box sx={{ display: 'grid', gap: 3, gridTemplateColumns: { xs: '1fr', lg: '1fr 1fr' } }}>
                            <Paper sx={panelSx}><Stack direction="row" spacing={1} alignItems="center" sx={{ mb: 2 }}><Psychology color="primary" /><Typography variant="h6">News Navigator</Typography></Stack><Stack spacing={1.5}><Alert severity="info">{experience.navigator.overview}</Alert><Typography variant="body2" color="text.secondary">{experience.navigator.what_changed}</Typography>{experience.navigator.second_order_effects.map((item) => <Alert key={item} severity="success">{item}</Alert>)}<Typography variant="body2" color="text.secondary">{experience.navigator.contrarian_perspective}</Typography>{experience.navigator.risk_matrix.map((risk) => <Card key={risk.risk} variant="outlined" sx={{ borderRadius: 4, backgroundColor: alpha('#0B1627', 0.92) }}><CardContent><Stack direction="row" justifyContent="space-between"><Typography variant="subtitle1">{risk.risk}</Typography><Chip label={risk.severity} color={chipColor(risk.severity)} size="small" /></Stack><Typography variant="body2" color="text.secondary" sx={{ mt: 1 }}>{risk.signal}</Typography></CardContent></Card>)}</Stack></Paper>
                            <Paper sx={panelSx}><Stack direction="row" spacing={1} alignItems="center" sx={{ mb: 2 }}><Timeline color="primary" /><Typography variant="h6">Story Arc Timeline</Typography></Stack><Stack spacing={2}><Typography variant="body2" color="text.secondary">This section shows how the story is evolving over time: what changed first, what shifted next, and what SignalDesk thinks is likely to happen next.</Typography><Alert severity="warning">{experience.story_arc.narrative_shift}</Alert>{experience.story_arc.timeline.map((event) => <Card key={`${event.label}-${event.timestamp}`} variant="outlined" sx={{ borderRadius: 4, backgroundColor: alpha('#0B1627', 0.92) }}><CardContent><Stack direction="row" justifyContent="space-between"><Typography variant="subtitle1">{event.label}</Typography><Chip label={event.sentiment} size="small" color={chipColor(event.sentiment)} /></Stack><Typography variant="body2" color="text.secondary" sx={{ mt: 1 }}>{event.detail}</Typography></CardContent></Card>)}{experience.story_arc.sentiment_points.map((point) => <Box key={point.label}><Stack direction="row" justifyContent="space-between"><Typography variant="body2">{point.label}</Typography><Typography variant="body2" color="text.secondary">{point.score}</Typography></Stack><LinearProgress variant="determinate" value={(point.score + 100) / 2} sx={{ mt: 0.8, height: 10, borderRadius: 999 }} /></Box>)}{experience.story_arc.predictions.map((prediction) => <Alert key={prediction.label} severity="info">{prediction.label} ({prediction.probability}) - {prediction.rationale}</Alert>)}</Stack></Paper>
                        </Box>
                        <Box sx={{ display: 'grid', gap: 3, gridTemplateColumns: { xs: '1fr', xl: '1.05fr 0.95fr' } }}>
                            <Paper sx={panelSx}><Stack direction="row" spacing={1} alignItems="center" sx={{ mb: 2 }}><PlayCircleOutline color="primary" /><Typography variant="h6">AI News Video Studio</Typography></Stack><Stack spacing={2}><Stack direction="row" spacing={1} alignItems="center"><Button variant="contained" startIcon={playing ? <PauseCircleOutline /> : <PlayCircleOutline />} onClick={() => setPlaying((current) => !current)}>{playing ? 'Pause preview' : 'Play preview'}</Button><Typography variant="body2" color="text.secondary">{experience.video_studio.playback_label}</Typography></Stack>{currentScene ? <Paper sx={{ p: 2.5, borderRadius: 4, backgroundColor: alpha('#10233C', 0.85) }}><Typography variant="overline" color="primary.main">{currentScene.start_second}s - {currentScene.end_second}s</Typography><Typography variant="h5">{currentScene.scene}</Typography><Typography sx={{ mt: 1 }}><strong>Overlay:</strong> {currentScene.overlay_text}</Typography><Typography sx={{ mt: 1 }}><strong>Narration:</strong> {currentScene.narration}</Typography></Paper> : null}</Stack></Paper>
                            <Paper sx={panelSx}><Stack direction="row" spacing={1} alignItems="center" sx={{ mb: 2 }}><Language color="primary" /><Typography variant="h6">Native Language Briefs</Typography></Stack><Stack spacing={2}><Typography variant="body2" color="text.secondary">This section should read like a native-language explainer, not just English text with translated labels.</Typography><Stack direction="row" spacing={1} flexWrap="wrap" useFlexGap>{experience.vernacular.map((item, index) => <Chip key={item.language} label={item.language} color={activeLanguage === index ? 'primary' : 'default'} variant={activeLanguage === index ? 'filled' : 'outlined'} onClick={() => setActiveLanguage(index)} />)}</Stack>{currentVernacular ? <Card variant="outlined" sx={{ borderRadius: 4, backgroundColor: alpha('#0B1627', 0.92) }}><CardContent><Typography variant="h5">{currentVernacular.headline}</Typography><Typography sx={{ mt: 1.5 }}>{currentVernacular.explainer}</Typography><Alert severity="info" sx={{ mt: 2 }}>{currentVernacular.local_context}</Alert><Alert severity="success" sx={{ mt: 2 }}>{currentVernacular.takeaway}</Alert></CardContent></Card> : null}</Stack></Paper>
                        </Box>
                        <Paper sx={panelSx}><Typography variant="h6" sx={{ mb: 2 }}>Raw Briefing Companion</Typography><Box sx={{ '& p': { color: 'text.secondary', lineHeight: 1.75 }, '& ul': { pl: 3 } }}><ReactMarkdown>{experience.raw_briefing_markdown}</ReactMarkdown></Box><Stack direction="row" spacing={1} sx={{ mt: 2 }}><IconButton color="success" onClick={() => void api.sendFeedback(result!.topic, 'Useful newsroom experience', 'positive').then(() => setSnackbar('Positive feedback sent.')).catch(() => setSnackbar('Failed to send feedback.'))}><ThumbUp /></IconButton><IconButton color="error" onClick={() => void api.sendFeedback(result!.topic, 'Needs sharper synthesis', 'negative').then(() => setSnackbar('Negative feedback sent.')).catch(() => setSnackbar('Failed to send feedback.'))}><ThumbDown /></IconButton></Stack></Paper>
                    </>}
                </Stack>
            </Container>
            <Snackbar open={Boolean(snackbar)} autoHideDuration={4000} onClose={() => setSnackbar('')} message={snackbar} />
        </Box>
    );
}
