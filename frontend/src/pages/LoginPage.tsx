import { useState } from 'react';
import axios from 'axios';
import Avatar from '@mui/material/Avatar';
import Button from '@mui/material/Button';
import TextField from '@mui/material/TextField';
import Link from '@mui/material/Link';
import Grid from '@mui/material/Grid';
import Box from '@mui/material/Box';
import LockOutlinedIcon from '@mui/icons-material/LockOutlined';
import Typography from '@mui/material/Typography';
import Container from '@mui/material/Container';
import Alert from '@mui/material/Alert';
import CircularProgress from '@mui/material/CircularProgress';
import Paper from '@mui/material/Paper';
import IconButton from '@mui/material/IconButton';
import InputAdornment from '@mui/material/InputAdornment';
import LocalShippingOutlinedIcon from '@mui/icons-material/LocalShippingOutlined';
import Visibility from '@mui/icons-material/Visibility';
import VisibilityOff from '@mui/icons-material/VisibilityOff';
import DarkModeOutlinedIcon from '@mui/icons-material/DarkModeOutlined';
import LightModeOutlinedIcon from '@mui/icons-material/LightModeOutlined';
import Tooltip from '@mui/material/Tooltip';
import { useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import { alpha, useTheme } from '@mui/material/styles';
import { useColorMode } from '../theme/colorMode';

const API_BASE = 'http://localhost:5000/api';

const LoginPage = () => {
  const { login } = useAuth();
  const navigate = useNavigate();
  const [mode, setMode] = useState<'login' | 'signup'>('login');
  const theme = useTheme();
  const { mode: paletteMode, toggle: toggleColorMode } = useColorMode();
  const isDark = paletteMode === 'dark';
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');

  const handleSubmit = async (event: React.FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    setError('');
    setLoading(true);
    try {
      if (mode === 'login') {
        await login(email, password);
        navigate('/');
      } else {
        await axios.post(`${API_BASE}/auth/register`, {
          name,
          email,
          password,
          role: 'staff',
        });
        // After successful signup, log user in
        await login(email, password);
        navigate('/');
      }
    } catch (err: any) {
      const msg = err?.response?.data?.message;
      if (msg) {
        setError(msg);
      } else if (err?.code === 'ERR_NETWORK' || err?.message?.includes('Network Error')) {
        setError(
          'Request was blocked or backend unreachable. If http://localhost:5000/api/health works in the browser, try a hard refresh (Ctrl+Shift+R) or open the app in a new tab. Otherwise start the backend from project root: npm run dev'
        );
      } else {
        setError(err?.message || 'Request failed');
      }
    } finally {
      setLoading(false);
    }
  };

  return (
    <Box
      sx={{
        minHeight: '100vh',
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'center',
        position: 'relative',
        overflow: 'hidden',
        bgcolor: 'background.default',
        backgroundImage: isDark
          ? 'radial-gradient(circle at 15% 20%, rgba(34,211,238,0.16), transparent 35%), radial-gradient(circle at 85% 80%, rgba(16,185,129,0.14), transparent 40%)'
          : 'radial-gradient(circle at 15% 20%, rgba(59,130,246,0.14), transparent 35%), radial-gradient(circle at 85% 80%, rgba(16,185,129,0.14), transparent 40%)',
        '&::before': {
          content: '""',
          position: 'absolute',
          inset: '-20% 20% auto auto',
          width: 380,
          height: 380,
          borderRadius: '50%',
          background: `radial-gradient(circle, ${alpha(theme.palette.primary.main, 0.32)}, transparent 65%)`,
          filter: 'blur(2px)',
          animation: 'floatA 10s ease-in-out infinite',
        },
        '&::after': {
          content: '""',
          position: 'absolute',
          inset: 'auto auto -25% -10%',
          width: 420,
          height: 420,
          borderRadius: '50%',
          background: `radial-gradient(circle, ${alpha(theme.palette.secondary.main, 0.22)}, transparent 70%)`,
          filter: 'blur(1px)',
          animation: 'floatB 12s ease-in-out infinite',
        },
        '@keyframes floatA': {
          '0%, 100%': { transform: 'translateY(0px) translateX(0px)' },
          '50%': { transform: 'translateY(18px) translateX(-12px)' },
        },
        '@keyframes floatB': {
          '0%, 100%': { transform: 'translateY(0px) translateX(0px)' },
          '50%': { transform: 'translateY(-20px) translateX(14px)' },
        },
      }}
    >
      <Box sx={{ position: 'absolute', top: 16, right: 16, zIndex: 2 }}>
        <Tooltip title={paletteMode === 'dark' ? 'Switch to light mode' : 'Switch to dark mode'} arrow>
          <IconButton
            onClick={toggleColorMode}
            aria-label="Toggle dark mode"
            sx={{
              color: isDark ? 'rgba(255,255,255,0.85)' : 'text.primary',
              border: `1px solid ${alpha(theme.palette.divider, isDark ? 0.35 : 0.6)}`,
              backgroundColor: alpha(theme.palette.background.paper, isDark ? 0.22 : 0.6),
              backdropFilter: 'blur(10px)',
            }}
          >
            {paletteMode === 'dark' ? <LightModeOutlinedIcon /> : <DarkModeOutlinedIcon />}
          </IconButton>
        </Tooltip>
      </Box>
      <Container component="main" maxWidth="xs">
        <Paper
          variant="outlined"
          sx={{
            p: 4,
            borderRadius: 3,
            background: isDark
              ? `radial-gradient(circle at top, ${alpha(theme.palette.primary.main, 0.22)}, transparent 60%), ${alpha(
                  theme.palette.background.paper,
                  0.86
                )}`
              : `radial-gradient(circle at top, ${alpha(theme.palette.primary.main, 0.14)}, transparent 70%), ${alpha(
                  theme.palette.background.paper,
                  0.92
                )}`,
            color: isDark ? 'common.white' : 'text.primary',
            position: 'relative',
            zIndex: 1,
            backdropFilter: 'blur(10px)',
            animation: 'cardIn 700ms ease-out',
            '@keyframes cardIn': {
              from: { opacity: 0, transform: 'translateY(12px)' },
              to: { opacity: 1, transform: 'translateY(0px)' },
            },
          }}
        >
          <Box
            sx={{
              display: 'flex',
              flexDirection: 'column',
              alignItems: 'center',
            }}
          >
            <Box
              sx={{
                display: 'flex',
                alignItems: 'center',
                gap: 1.5,
                mb: 1.5,
              }}
            >
              <Avatar
                sx={{
                  bgcolor: 'transparent',
                  border: `1px solid ${alpha(theme.palette.divider, 0.55)}`,
                  color: 'primary.main',
                  width: 44,
                  height: 44,
                }}
              >
                <LocalShippingOutlinedIcon />
              </Avatar>
              <Box>
                <Typography variant="h6" sx={{ lineHeight: 1, fontWeight: 700 }}>
                  WMS Control
                </Typography>
                <Typography variant="caption" sx={{ color: 'grey.400' }}>
                  Warehouse Operations Suite
                </Typography>
              </Box>
            </Box>
            <Avatar sx={{ m: 1, bgcolor: 'primary.main' }}>
              <LockOutlinedIcon />
            </Avatar>
            <Typography component="h1" variant="h5" sx={{ mb: 1 }}>
              {mode === 'login' ? 'WMS Login' : 'Create WMS Account'}
            </Typography>
            <Typography variant="body2" color="grey.400" sx={{ mb: 3, textAlign: 'center' }}>
              {mode === 'login'
                ? 'Secure access to your warehouse operations dashboard.'
                : 'Register a new staff account for warehouse operations.'}
            </Typography>
            {error && (
              <Alert severity="error" sx={{ width: '100%', mb: 2 }}>
                {error}
              </Alert>
            )}
            <Box component="form" onSubmit={handleSubmit} sx={{ mt: 1 }}>
              {mode === 'signup' && (
                <TextField
                  margin="normal"
                  required
                  fullWidth
                  id="name"
                  label="Full Name"
                  name="name"
                  autoComplete="name"
                  autoFocus
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  InputLabelProps={isDark ? { sx: { color: 'grey.300' } } : undefined}
                  InputProps={isDark ? { sx: { color: 'common.white' } } : undefined}
                />
              )}
              <TextField
                margin="normal"
                required
                fullWidth
                id="email"
                label="Email Address"
                name="email"
                autoComplete="email"
                autoFocus
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                InputLabelProps={isDark ? { sx: { color: 'grey.300' } } : undefined}
                InputProps={isDark ? { sx: { color: 'common.white' } } : undefined}
              />
              <TextField
                margin="normal"
                required
                fullWidth
                name="password"
                label="Password"
                type={showPassword ? 'text' : 'password'}
                id="password"
                autoComplete="current-password"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                InputLabelProps={isDark ? { sx: { color: 'grey.300' } } : undefined}
                InputProps={{
                  sx: isDark ? { color: 'common.white' } : undefined,
                  endAdornment: (
                    <InputAdornment position="end">
                      <IconButton
                        aria-label={showPassword ? 'Hide password' : 'Show password'}
                        onClick={() => setShowPassword((prev) => !prev)}
                        edge="end"
                        sx={{ color: isDark ? 'grey.300' : 'text.secondary' }}
                      >
                        {showPassword ? <VisibilityOff /> : <Visibility />}
                      </IconButton>
                    </InputAdornment>
                  ),
                }}
              />
              <Button
                type="submit"
                fullWidth
                variant="contained"
                sx={{
                  mt: 3,
                  mb: 1,
                  background: 'linear-gradient(135deg, #0ea5e9, #10b981)',
                  boxShadow: '0 10px 24px rgba(16,185,129,0.2)',
                  transition: 'transform 200ms ease, box-shadow 200ms ease',
                  '&:hover': {
                    background: 'linear-gradient(135deg, #38bdf8, #34d399)',
                    transform: 'translateY(-1px)',
                    boxShadow: '0 14px 28px rgba(14,165,233,0.25)',
                  },
                }}
                disabled={loading}
              >
                {loading ? (
                  <CircularProgress size={24} color="inherit" />
                ) : mode === 'login' ? (
                  'Sign In'
                ) : (
                  'Sign Up'
                )}
              </Button>
              <Grid container justifyContent="space-between" alignItems="center">
                <Grid>
                  <Link
                    component="button"
                    type="button"
                    variant="body2"
                    sx={{ color: isDark ? 'grey.400' : 'text.secondary' }}
                    onClick={() => {
                      setError('');
                      setMode(mode === 'login' ? 'signup' : 'login');
                    }}
                  >
                    {mode === 'login'
                      ? "Don't have an account? Sign up"
                      : 'Already have an account? Sign in'}
                  </Link>
                </Grid>
              </Grid>
            </Box>
          </Box>
        </Paper>
      </Container>
    </Box>
  );
};

export default LoginPage;
