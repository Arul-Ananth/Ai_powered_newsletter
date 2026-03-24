import React from 'react';
import { AppBar, Toolbar, Typography, Container, Tabs, Tab, Button, Box, Chip, Stack } from '@mui/material';
import { AutoAwesome as SparkIcon, Psychology as BrainIcon, Newspaper as NewsIcon, Settings as SettingsIcon } from '@mui/icons-material';

import { useAuth } from '../features/auth/AuthProvider';
import SettingsDialog from './SettingsDialog';

interface CustomAppBarProps {
    tabIndex: number;
    setTabIndex: (index: number) => void;
}

export default function CustomAppBar({ tabIndex, setTabIndex }: CustomAppBarProps) {
    const [settingsOpen, setSettingsOpen] = React.useState(false);
    const { status, logout } = useAuth();
    const trustedLan = status?.trusted_lan_mode;

    return (
        <>
            <AppBar position="static" color="transparent" elevation={0} sx={{ borderBottom: '1px solid', borderColor: 'divider' }}>
                <Container maxWidth="xl">
                    <Toolbar disableGutters sx={{ gap: 2, py: 1.5, alignItems: 'center' }}>
                        <Stack direction="row" spacing={1.5} sx={{ flexGrow: 1, alignItems: 'center', minWidth: 0 }}>
                            <Box
                                sx={{
                                    width: 44,
                                    height: 44,
                                    borderRadius: '14px',
                                    display: 'grid',
                                    placeItems: 'center',
                                    bgcolor: 'primary.main',
                                    color: 'primary.contrastText',
                                    boxShadow: '0 16px 32px rgba(15, 23, 42, 0.18)',
                                }}
                            >
                                <SparkIcon />
                            </Box>
                            <Box sx={{ minWidth: 0 }}>
                                <Typography variant="h6" noWrap component="div">
                                    Lumeward AI Newsroom
                                </Typography>
                                <Typography variant="body2" color="text.secondary" noWrap>
                                    Personalized business intelligence, live synthesis, and explainers built for how you think
                                </Typography>
                            </Box>
                        </Stack>

                        <Tabs value={tabIndex} onChange={(_e, val) => setTabIndex(val)} textColor="primary" indicatorColor="primary">
                            <Tab icon={<NewsIcon />} label="Experience" />
                            <Tab icon={<BrainIcon />} label="Memory" />
                        </Tabs>

                        <Box sx={{ ml: 2, display: 'flex', gap: 1 }}>
                            <Chip
                                label={trustedLan ? 'Trusted LAN' : status?.provider || 'Interactive Auth'}
                                color="primary"
                                variant="outlined"
                            />
                            {!trustedLan && (
                                <Button color="inherit" onClick={() => void logout()}>
                                    Sign out
                                </Button>
                            )}
                            <Button color="inherit" startIcon={<SettingsIcon />} onClick={() => setSettingsOpen(true)}>
                                Settings
                            </Button>
                        </Box>
                    </Toolbar>
                </Container>
            </AppBar>
            <SettingsDialog open={settingsOpen} onClose={() => setSettingsOpen(false)} />
        </>
    );
}
