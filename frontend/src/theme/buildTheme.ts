import { alpha, createTheme, type PaletteMode, type Theme } from '@mui/material/styles';

export function buildTheme(mode: PaletteMode) {
  const isLight = mode === 'light';

  const base = createTheme({
    palette: {
      mode,
      primary: {
        main: isLight ? '#2563eb' : '#3b82f6', // More vibrant blue
        light: isLight ? '#dbeafe' : '#1e3a8a',
        dark: isLight ? '#1e40af' : '#60a5fa',
      },
      secondary: {
        main: isLight ? '#7c3aed' : '#a78bfa', // Modern violet
      },
      success: { main: '#10b981' },
      warning: { main: '#f59e0b' },
      error: { main: '#ef4444' },
      background: {
        default: isLight ? '#f8fafc' : '#020617', // Slate backgrounds
        paper: isLight ? '#ffffff' : '#0f172a',
      },
      divider: isLight ? 'rgba(0,0,0,0.08)' : 'rgba(255,255,255,0.08)',
    },
    shape: { borderRadius: 16 }, // Smoother corners
    typography: {
      fontFamily: "'Inter', 'Outfit', sans-serif",
      h5: { fontWeight: 800, letterSpacing: '-0.02em' },
      h6: { fontWeight: 700, letterSpacing: '-0.01em' },
      button: { textTransform: 'none', fontWeight: 600, letterSpacing: '0.01em' },
      body1: { lineHeight: 1.6 },
    },
  });

  return createTheme(base, {
    components: {
      MuiCssBaseline: {
        styleOverrides: {
          html: { colorScheme: mode },
          body: {
            backgroundImage: isLight
              ? 'radial-gradient(at 0% 0%, hsla(210,100%,98%,1) 0, transparent 50%), radial-gradient(at 50% 0%, hsla(220,100%,95%,1) 0, transparent 50%), radial-gradient(at 100% 0%, hsla(230,100%,98%,1) 0, transparent 50%)'
              : 'radial-gradient(at 0% 0%, hsla(222,47%,11%,1) 0, transparent 50%), radial-gradient(at 50% 0%, hsla(222,47%,5%,1) 0, transparent 50%), radial-gradient(at 100% 0%, hsla(222,47%,11%,1) 0, transparent 50%)',
            backgroundAttachment: 'fixed',
            transition: 'background-color 0.3s ease-in-out',
          },
        },
      },
      MuiPaper: {
        defaultProps: { elevation: 0 },
        styleOverrides: {
          root: ({ theme }: { theme: Theme }) => ({
            backgroundImage: 'none',
            border: `1px solid ${theme.palette.divider}`,
          }),
        },
      },
      MuiCard: {
        styleOverrides: {
          root: ({ theme }: { theme: Theme }) => ({
            border: `1px solid ${theme.palette.divider}`,
            backgroundColor: alpha(theme.palette.background.paper, theme.palette.mode === 'light' ? 0.8 : 0.6),
            backdropFilter: 'blur(12px)', // Increased blur for better glass effect
            boxShadow: isLight 
              ? '0 4px 6px -1px rgb(0 0 0 / 0.1), 0 2px 4px -2px rgb(0 0 0 / 0.1)'
              : '0 4px 6px -1px rgb(0 0 0 / 0.3), 0 2px 4px -2px rgb(0 0 0 / 0.3)',
            transition: 'transform 0.2s ease-in-out, box-shadow 0.2s ease-in-out',
            "&:hover": {
              transform: 'translateY(-4px)',
              boxShadow: isLight
                ? '0 10px 15px -3px rgb(0 0 0 / 0.1), 0 4px 6px -4px rgb(0 0 0 / 0.1)'
                : '0 10px 15px -3px rgb(0 0 0 / 0.4), 0 4px 6px -4px rgb(0 0 0 / 0.4)',
            }
          }),
        },
      },
      MuiButton: {
        defaultProps: { disableElevation: true },
        styleOverrides: {
          root: { 
            borderRadius: 12,
            padding: '8px 20px',
            transition: 'all 0.2s ease-in-out',
          },
          containedPrimary: {
            background: `linear-gradient(45deg, ${base.palette.primary.main} 30%, ${base.palette.primary.light} 90%)`,
            '&:hover': {
              filter: 'brightness(1.1)',
            },
          },
        },
      },
      MuiTextField: {
        defaultProps: { size: 'small' },
        styleOverrides: {
          root: {
            '& .MuiOutlinedInput-root': {
              borderRadius: 12,
              transition: 'all 0.2s ease-in-out',
              backgroundColor: alpha(base.palette.background.paper, 0.4),
              '&:hover': {
                backgroundColor: alpha(base.palette.background.paper, 0.6),
              },
            },
          },
        },
      },
      MuiTableCell: {
        styleOverrides: {
          head: ({ theme }: { theme: Theme }) => ({
            fontWeight: 800,
            color: theme.palette.text.secondary,
            backgroundColor: alpha(theme.palette.background.paper, 0.5),
            borderBottom: `2px solid ${theme.palette.divider}`,
          }),
        },
      },
    },
  });
}

