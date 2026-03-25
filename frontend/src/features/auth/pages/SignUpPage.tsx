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

export default function SignUpPage() {
    const navigate = useNavigate();
    const { signup } = useAuth();
    const [fullName, setFullName] = useState('');
    const [email, setEmail] = useState('');
    const [password, setPassword] = useState('');
    const [confirmPassword, setConfirmPassword] = useState('');
    const [rememberSession, setRememberSession] = useState(true);
    const [error, setError] = useState('');
    const [submitting, setSubmitting] = useState(false);

    async function handleSubmit(event: React.FormEvent<HTMLFormElement>) {
        event.preventDefault();
        setError('');

        if (!fullName.trim()) {
            setError('Enter your full name.');
            return;
        }
        if (!email.trim() || !/\S+@\S+\.\S+/.test(email)) {
            setError('Enter a valid email address.');
            return;
        }
        if (password.length < 8) {
            setError('Use a password with at least 8 characters.');
            return;
        }
        if (password !== confirmPassword) {
            setError('Passwords do not match.');
            return;
        }

        setSubmitting(true);
        try {
            await signup(fullName.trim(), email.trim(), password, rememberSession);
            navigate('/');
        } catch (submitError) {
            const message = submitError instanceof Error ? submitError.message : 'Unable to create account.';
            setError(message);
        } finally {
            setSubmitting(false);
        }
    }

    return (
        <Box sx={{ minHeight: '100dvh', background: 'radial-gradient(circle at top right, rgba(249,115,22,0.16), transparent 24%), radial-gradient(circle at bottom left, rgba(59,130,246,0.16), transparent 28%), linear-gradient(180deg, #08111c 0%, #0a1625 100%)', display: 'flex', alignItems: 'center', py: 6 }}>
            <Container maxWidth="lg">
                <Box sx={{ display: 'grid', gap: 3, gridTemplateColumns: { xs: '1fr', lg: '1fr 1fr' } }}>
                    <Paper sx={{ ...panelSx, p: { xs: 3, md: 5 }, color: 'common.white' }}>
                        <Stack spacing={2.5}>
                            <Typography variant="overline" sx={{ letterSpacing: '0.24em', color: alpha('#fff', 0.7) }}>
                                ACCOUNT CREATION
                            </Typography>
                            <Typography variant="h2" sx={{ fontSize: { xs: '2.1rem', md: '3.25rem' }, lineHeight: 1.04 }}>
                                Create the identity your newsroom learns from.
                            </Typography>
                            <Typography sx={{ color: alpha('#fff', 0.8), maxWidth: 560 }}>
                                Sign up once, then connect the extension only for the domains you approve. The app uses those signals to rank stories, change explanations, and adapt the newsroom around what you actually track.
                            </Typography>
                            <Alert severity="warning" sx={{ bgcolor: alpha('#fff', 0.08), color: 'inherit', border: '1px solid rgba(255,255,255,0.12)' }}>
                                The extension captures metadata only. It does not scrape full article bodies by default.
                            </Alert>
                        </Stack>
                    </Paper>

                    <Paper sx={{ ...panelSx, p: { xs: 3, md: 4 } }}>
                        <Stack component="form" spacing={2.2} onSubmit={handleSubmit}>
                            <Box>
                                <Typography variant="h4">Create account</Typography>
                                <Typography variant="body2" color="text.secondary" sx={{ mt: 1 }}>
                                    This immediately signs you in and prepares the extension setup flow.
                                </Typography>
                            </Box>
                            <TextField
                                label="Full name"
                                value={fullName}
                                onChange={(event) => setFullName(event.target.value)}
                                disabled={submitting}
                                fullWidth
                            />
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
                                autoComplete="new-password"
                                value={password}
                                onChange={(event) => setPassword(event.target.value)}
                                disabled={submitting}
                                fullWidth
                            />
                            <TextField
                                label="Confirm password"
                                type="password"
                                autoComplete="new-password"
                                value={confirmPassword}
                                onChange={(event) => setConfirmPassword(event.target.value)}
                                disabled={submitting}
                                fullWidth
                            />
                            <FormControlLabel
                                control={<Checkbox checked={rememberSession} onChange={(event) => setRememberSession(event.target.checked)} />}
                                label="Keep me signed in on this device"
                            />
                            {error ? <Alert severity="error">{error}</Alert> : null}
                            <Button type="submit" variant="contained" size="large" disabled={submitting}>
                                {submitting ? 'Creating account...' : 'Create account'}
                            </Button>
                            <Typography variant="body2" color="text.secondary">
                                Already signed up?{' '}
                                <Link component={RouterLink} to="/signin" underline="hover">
                                    Sign in
                                </Link>
                            </Typography>
                        </Stack>
                    </Paper>
                </Box>
            </Container>
        </Box>
    );
}
