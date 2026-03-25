import { useState } from 'react';
import {
    Alert,
    Box,
    Button,
    Checkbox,
    Container,
    FormControlLabel,
    Link,
    Paper,
    Stack,
    TextField,
    Typography,
} from '@mui/material';
import { alpha } from '@mui/material/styles';
import { Link as RouterLink, useNavigate } from 'react-router-dom';

import { useAuth } from '../AuthProvider';

const panelSx = {
    borderRadius: 8,
    border: '1px solid',
    borderColor: alpha('#9FB1CA', 0.18),
    background: 'linear-gradient(180deg, rgba(7,18,31,0.98), rgba(10,24,42,0.94))',
    boxShadow: '0 28px 80px rgba(0, 0, 0, 0.28)',
};

export default function SignInPage() {
    const navigate = useNavigate();
    const { login } = useAuth();
    const [email, setEmail] = useState('');
    const [password, setPassword] = useState('');
    const [rememberSession, setRememberSession] = useState(true);
    const [error, setError] = useState('');
    const [submitting, setSubmitting] = useState(false);

    async function handleSubmit(event: React.FormEvent<HTMLFormElement>) {
        event.preventDefault();
        setError('');

        if (!email.trim() || !/\S+@\S+\.\S+/.test(email)) {
            setError('Enter a valid email address.');
            return;
        }
        if (!password) {
            setError('Enter your password.');
            return;
        }

        setSubmitting(true);
        try {
            await login(email.trim(), password, rememberSession);
            navigate('/');
        } catch (submitError) {
            const message = submitError instanceof Error ? submitError.message : 'Unable to sign in.';
            setError(message);
        } finally {
            setSubmitting(false);
        }
    }

    return (
        <Box sx={{ minHeight: '100dvh', background: 'radial-gradient(circle at top left, rgba(56,189,248,0.18), transparent 28%), radial-gradient(circle at bottom right, rgba(34,197,94,0.16), transparent 24%), linear-gradient(180deg, #08111c 0%, #0a1625 100%)', display: 'flex', alignItems: 'center', py: 6 }}>
            <Container maxWidth="lg">
                <Box sx={{ display: 'grid', gap: 3, gridTemplateColumns: { xs: '1fr', lg: '1.05fr 0.95fr' } }}>
                    <Paper sx={{ ...panelSx, p: { xs: 3, md: 5 }, color: 'common.white' }}>
                        <Stack spacing={2.5}>
                            <Typography variant="overline" sx={{ letterSpacing: '0.24em', color: alpha('#fff', 0.7) }}>
                                LUMEWARD AI NEWSROOM
                            </Typography>
                            <Typography variant="h2" sx={{ fontSize: { xs: '2.2rem', md: '3.4rem' }, lineHeight: 1.02 }}>
                                Sign in to your adaptive business newsroom.
                            </Typography>
                            <Typography sx={{ color: alpha('#fff', 0.8), maxWidth: 560 }}>
                                Your account keeps the newsroom, the extension signals, and the story graph working together. Sessions can stay remembered on trusted devices without forcing you through a login wall every visit.
                            </Typography>
                            <Stack direction="row" spacing={1} flexWrap="wrap" useFlexGap>
                                <Box sx={{ px: 1.5, py: 0.75, borderRadius: 99, bgcolor: alpha('#fff', 0.08) }}>Personalized feed</Box>
                                <Box sx={{ px: 1.5, py: 0.75, borderRadius: 99, bgcolor: alpha('#fff', 0.08) }}>Extension data signals</Box>
                                <Box sx={{ px: 1.5, py: 0.75, borderRadius: 99, bgcolor: alpha('#fff', 0.08) }}>Remembered session</Box>
                            </Stack>
                            <Alert severity="info" sx={{ bgcolor: alpha('#fff', 0.08), color: 'inherit', border: '1px solid rgba(255,255,255,0.12)' }}>
                                For internet deployment, run the backend in `interactive` auth mode behind HTTPS so the session cookie is protected in transit.
                            </Alert>
                        </Stack>
                    </Paper>

                    <Paper sx={{ ...panelSx, p: { xs: 3, md: 4 } }}>
                        <Stack component="form" spacing={2.2} onSubmit={handleSubmit}>
                            <Box>
                                <Typography variant="h4">Sign in</Typography>
                                <Typography variant="body2" color="text.secondary" sx={{ mt: 1 }}>
                                    Use the same account you will connect to the browser extension.
                                </Typography>
                            </Box>
                            <TextField
                                label="Email"
                                type="email"
                                autoComplete="email"
                                value={email}
                                onChange={(event) => setEmail(event.target.value)}
                                disabled={submitting}
                                fullWidth
                            />
                            <TextField
                                label="Password"
                                type="password"
                                autoComplete="current-password"
                                value={password}
                                onChange={(event) => setPassword(event.target.value)}
                                disabled={submitting}
                                fullWidth
                            />
                            <FormControlLabel
                                control={<Checkbox checked={rememberSession} onChange={(event) => setRememberSession(event.target.checked)} />}
                                label="Remember this session on this device"
                            />
                            {error ? <Alert severity="error">{error}</Alert> : null}
                            <Button type="submit" variant="contained" size="large" disabled={submitting}>
                                {submitting ? 'Signing in...' : 'Sign in'}
                            </Button>
                            <Typography variant="body2" color="text.secondary">
                                Need an account?{' '}
                                <Link component={RouterLink} to="/signup" underline="hover">
                                    Create one
                                </Link>
                            </Typography>
                        </Stack>
                    </Paper>
                </Box>
            </Container>
        </Box>
    );
}
