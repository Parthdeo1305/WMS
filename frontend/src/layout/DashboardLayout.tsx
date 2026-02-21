import { Outlet, Link, useLocation, useNavigate } from 'react-router-dom';
import AppBar from '@mui/material/AppBar';
import Box from '@mui/material/Box';
import Divider from '@mui/material/Divider';
import Drawer from '@mui/material/Drawer';
import IconButton from '@mui/material/IconButton';
import InboxIcon from '@mui/icons-material/MoveToInbox';
import List from '@mui/material/List';
import ListItem from '@mui/material/ListItem';
import ListItemButton from '@mui/material/ListItemButton';
import ListItemIcon from '@mui/material/ListItemIcon';
import ListItemText from '@mui/material/ListItemText';
import Toolbar from '@mui/material/Toolbar';
import Typography from '@mui/material/Typography';
import MenuIcon from '@mui/icons-material/Menu';
import LocalShippingIcon from '@mui/icons-material/LocalShipping';
import InventoryIcon from '@mui/icons-material/Inventory2';
import DashboardIcon from '@mui/icons-material/Dashboard';
import LogoutIcon from '@mui/icons-material/Logout';
import SettingsIcon from '@mui/icons-material/Settings';
import SendOutlinedIcon from '@mui/icons-material/SendOutlined';
import Avatar from '@mui/material/Avatar';
import Chip from '@mui/material/Chip';
import LocalShippingOutlinedIcon from '@mui/icons-material/LocalShippingOutlined';
import DarkModeOutlinedIcon from '@mui/icons-material/DarkModeOutlined';
import LightModeOutlinedIcon from '@mui/icons-material/LightModeOutlined';
import Tooltip from '@mui/material/Tooltip';
import { useState } from 'react';
import { useAuth } from '../context/AuthContext';
import { alpha, useTheme } from '@mui/material/styles';
import { useColorMode } from '../theme/colorMode';

const drawerWidth = 240;

const DashboardLayout = () => {
  const [mobileOpen, setMobileOpen] = useState(false);
  const location = useLocation();
  const { user, logout } = useAuth();
  const navigate = useNavigate();
  const theme = useTheme();
  const { mode, toggle } = useColorMode();

  const handleDrawerToggle = () => {
    setMobileOpen(!mobileOpen);
  };

  const menuItems = [
    { label: 'Dashboard', icon: <DashboardIcon />, path: '/' },
    { label: 'Gate-In', icon: <LocalShippingIcon />, path: '/gate-in' },
    { label: 'Shipments', icon: <InboxIcon />, path: '/shipments' },
    { label: 'Inventory', icon: <InventoryIcon />, path: '/inventory' },
    { label: 'Outbound', icon: <SendOutlinedIcon />, path: '/outbound' },
    { label: 'Settings', icon: <SettingsIcon />, path: '/settings' },
  ];

  const drawer = (
    <Box sx={{ height: '100%', display: 'flex', flexDirection: 'column' }}>
      <Toolbar>
        <Box sx={{ display: 'flex', alignItems: 'center', gap: 1.5 }}>
          <Avatar
            sx={{
              bgcolor: alpha(theme.palette.primary.main, theme.palette.mode === 'light' ? 0.14 : 0.22),
              color: theme.palette.primary.main,
              border: `1px solid ${alpha(theme.palette.divider, 0.45)}`,
              width: 40,
              height: 40,
              animation: 'logoPulse 4s ease-in-out infinite',
              '@keyframes logoPulse': {
                '0%, 100%': { transform: 'translateY(0px) scale(1)' },
                '50%': { transform: 'translateY(-2px) scale(1.03)' },
              },
            }}
          >
            <LocalShippingOutlinedIcon />
          </Avatar>
          <Box>
            <Typography variant="h6" noWrap component="div" sx={{ lineHeight: 1.1 }}>
              WMS Console
            </Typography>
            <Typography variant="caption" sx={{ color: alpha(theme.palette.text.secondary, 0.9) }}>
              Operations Center
            </Typography>
          </Box>
        </Box>
      </Toolbar>
      <Divider />
      <List sx={{ px: 1, pt: 1 }}>
        {menuItems.map((item) => {
          const selected =
            item.path === '/'
              ? location.pathname === '/'
              : location.pathname === item.path ||
                location.pathname.startsWith(`${item.path}/`);
          return (
            <ListItem key={item.label} disablePadding sx={{ mb: 0.5 }}>
              <ListItemButton
                component={Link}
                to={item.path}
                selected={selected}
                sx={{
                  borderRadius: 2,
                  transition: 'all 200ms ease',
                  '&.Mui-selected': {
                    background: `linear-gradient(135deg, ${alpha(theme.palette.primary.main, 0.22)}, ${alpha(
                      theme.palette.secondary.main,
                      0.18
                    )})`,
                    border: `1px solid ${alpha(theme.palette.primary.main, 0.42)}`,
                  },
                  '&:hover': {
                    background: alpha(theme.palette.action.hover, theme.palette.mode === 'light' ? 1 : 0.55),
                  },
                }}
              >
                <ListItemIcon sx={{ color: selected ? theme.palette.primary.main : 'inherit' }}>
                  {item.icon}
                </ListItemIcon>
                <ListItemText primary={item.label} />
              </ListItemButton>
            </ListItem>
          );
        })}
      </List>
      <Box sx={{ mt: 'auto', p: 2 }}>
        <Chip
          label="Live Ops"
          size="small"
          sx={{
            bgcolor: alpha(theme.palette.success.main, theme.palette.mode === 'light' ? 0.14 : 0.18),
            color: theme.palette.success.main,
            border: `1px solid ${alpha(theme.palette.success.main, 0.32)}`,
          }}
        />
      </Box>
    </Box>
  );

  const handleLogout = () => {
    logout();
    navigate('/login');
  };

  return (
    <Box sx={{ display: 'flex' }}>
      <AppBar
        position="fixed"
        sx={{
          width: { sm: `calc(100% - ${drawerWidth}px)` },
          ml: { sm: `${drawerWidth}px` },
          color: theme.palette.mode === 'light' ? 'common.white' : theme.palette.text.primary,
          background:
            theme.palette.mode === 'light'
              ? `linear-gradient(90deg, ${theme.palette.primary.main}, ${theme.palette.secondary.main})`
              : `linear-gradient(90deg, ${alpha(theme.palette.background.paper, 0.92)}, ${alpha(
                  theme.palette.background.paper,
                  0.72
                )})`,
          borderBottom: `1px solid ${alpha(theme.palette.divider, theme.palette.mode === 'light' ? 0.25 : 0.45)}`,
          backdropFilter: 'blur(14px)',
          boxShadow:
            theme.palette.mode === 'light'
              ? '0 10px 24px rgba(15,23,42,0.15)'
              : '0 10px 30px rgba(0,0,0,0.45)',
        }}
      >
        <Toolbar>
          <IconButton
            color="inherit"
            aria-label="open drawer"
            edge="start"
            onClick={handleDrawerToggle}
            sx={{ mr: 2, display: { sm: 'none' } }}
          >
            <MenuIcon />
          </IconButton>
          <Box sx={{ flexGrow: 1 }}>
            <Typography variant="h6" noWrap component="div">
              Warehouse Management
            </Typography>
            <Typography variant="caption" sx={{ opacity: 0.8 }}>
              Smart inventory, inbound, and dispatch control
            </Typography>
          </Box>
          <Tooltip title={mode === 'dark' ? 'Switch to light mode' : 'Switch to dark mode'} arrow>
            <IconButton color="inherit" onClick={toggle} aria-label="Toggle dark mode">
              {mode === 'dark' ? <LightModeOutlinedIcon /> : <DarkModeOutlinedIcon />}
            </IconButton>
          </Tooltip>
          {user && (
            <Box sx={{ display: 'flex', alignItems: 'center', gap: 1.5 }}>
              <Chip
                label={user.role}
                size="small"
                sx={{
                  bgcolor: alpha(
                    theme.palette.mode === 'light' ? theme.palette.common.white : theme.palette.text.primary,
                    theme.palette.mode === 'light' ? 0.18 : 0.09
                  ),
                  color: 'inherit',
                  border: `1px solid ${alpha(theme.palette.divider, 0.35)}`,
                }}
              />
              <Typography variant="body2">{user.name}</Typography>
              <IconButton color="inherit" onClick={handleLogout}>
                <LogoutIcon />
              </IconButton>
            </Box>
          )}
        </Toolbar>
      </AppBar>
      <Box
        component="nav"
        sx={{ width: { sm: drawerWidth }, flexShrink: { sm: 0 } }}
        aria-label="mailbox folders"
      >
        <Drawer
          variant="temporary"
          open={mobileOpen}
          onClose={handleDrawerToggle}
          ModalProps={{
            keepMounted: true,
          }}
          sx={{
            display: { xs: 'block', sm: 'none' },
            '& .MuiDrawer-paper': {
              boxSizing: 'border-box',
              width: drawerWidth,
              background:
                theme.palette.mode === 'light'
                  ? `linear-gradient(180deg, ${alpha(theme.palette.background.paper, 0.96)}, ${alpha(
                      theme.palette.background.paper,
                      0.86
                    )})`
                  : 'linear-gradient(180deg, #0b1120, #0f172a)',
              color: theme.palette.mode === 'light' ? theme.palette.text.primary : 'white',
              borderRight: `1px solid ${alpha(theme.palette.divider, theme.palette.mode === 'light' ? 0.7 : 0.2)}`,
              backdropFilter: 'blur(12px)',
            },
          }}
        >
          {drawer}
        </Drawer>
        <Drawer
          variant="permanent"
          sx={{
            display: { xs: 'none', sm: 'block' },
            '& .MuiDrawer-paper': {
              boxSizing: 'border-box',
              width: drawerWidth,
              background:
                theme.palette.mode === 'light'
                  ? `linear-gradient(180deg, ${alpha(theme.palette.background.paper, 0.96)}, ${alpha(
                      theme.palette.background.paper,
                      0.86
                    )})`
                  : 'linear-gradient(180deg, #0b1120, #0f172a)',
              color: theme.palette.mode === 'light' ? theme.palette.text.primary : 'white',
              borderRight: `1px solid ${alpha(theme.palette.divider, theme.palette.mode === 'light' ? 0.75 : 0.2)}`,
              backdropFilter: 'blur(12px)',
            },
          }}
          open
        >
          {drawer}
        </Drawer>
      </Box>
      <Box
        component="main"
        sx={{
          flexGrow: 1,
          p: 3,
          width: { sm: `calc(100% - ${drawerWidth}px)` },
          bgcolor: 'background.default',
          minHeight: '100vh',
          position: 'relative',
        }}
      >
        <Toolbar />
        <Outlet />
      </Box>
    </Box>
  );
};

export default DashboardLayout;


