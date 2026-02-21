import { useEffect, useMemo, useState } from 'react';
import axios from 'axios';
import { motion } from 'framer-motion';
import Grid from '@mui/material/Grid';
import Paper from '@mui/material/Paper';
import Typography from '@mui/material/Typography';
import Skeleton from '@mui/material/Skeleton';
import Box from '@mui/material/Box';
import Stack from '@mui/material/Stack';
import Alert from '@mui/material/Alert';
import Dialog from '@mui/material/Dialog';
import DialogTitle from '@mui/material/DialogTitle';
import DialogContent from '@mui/material/DialogContent';
import Chip from '@mui/material/Chip';
import Table from '@mui/material/Table';
import TableBody from '@mui/material/TableBody';
import TableCell from '@mui/material/TableCell';
import TableContainer from '@mui/material/TableContainer';
import TableHead from '@mui/material/TableHead';
import TableRow from '@mui/material/TableRow';
import Inventory2OutlinedIcon from '@mui/icons-material/Inventory2Outlined';
import WarningAmberOutlinedIcon from '@mui/icons-material/WarningAmberOutlined';
import DoNotDisturbAltOutlinedIcon from '@mui/icons-material/DoNotDisturbAltOutlined';
import WidgetsOutlinedIcon from '@mui/icons-material/WidgetsOutlined';
import WarehouseOutlinedIcon from '@mui/icons-material/WarehouseOutlined';
import TodayOutlinedIcon from '@mui/icons-material/TodayOutlined';
import HandshakeOutlinedIcon from '@mui/icons-material/HandshakeOutlined';
import LocalShippingOutlinedIcon from '@mui/icons-material/LocalShippingOutlined';

const API_BASE = 'http://localhost:5000/api';

interface RecentInbound {
  shipment_id: string;
  product_name: string;
  quantity: number | string;
  supplier: string;
  vehicle_number: string;
  created_at: string;
}

interface InventoryInsightItem {
  inventory_id: string;
  product_name: string;
  quantity: number | string;
  location: string;
  batch_number: string;
  updated_at: string;
}

interface TopLocation {
  location: string;
  product_count: number | string;
  total_units: number | string;
}

interface TopSupplier {
  supplier: string;
  inbound_shipments: number | string;
  total_units: number | string;
}

interface LocationItem {
  name: string;
}

interface DashboardData {
  totalProducts: number | string;
  totalStockUnits: number | string;
  lowStock: number | string;
  outOfStock: number | string;
  totalLocations: number | string;
  shipmentsToday: number | string;
  activeSuppliers: number | string;
  recentInbound: RecentInbound[];
  lowStockItems: InventoryInsightItem[];
  outOfStockItems: InventoryInsightItem[];
  topLocations: TopLocation[];
  topSuppliers: TopSupplier[];
  recentUpdatedProducts: InventoryInsightItem[];
  locationList?: LocationItem[];
}

type InsightKey =
  | 'totalProducts'
  | 'lowStock'
  | 'outOfStock'
  | 'totalStockUnits'
  | 'totalLocations'
  | 'shipmentsToday'
  | 'activeSuppliers'
  | 'recentInbound';

const toNumber = (value: number | string | undefined) => Number(value || 0);

const DashboardHome = () => {
  const [data, setData] = useState<DashboardData | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [selectedInsight, setSelectedInsight] = useState<InsightKey | null>(null);

  useEffect(() => {
    const fetchData = async () => {
      setLoading(true);
      setError('');
      try {
        const res = await axios.get<DashboardData>(`${API_BASE}/inventory/dashboard/summary`);
        setData(res.data);
      } catch (e: any) {
        console.error(e);
        setError(e?.response?.data?.message || 'Failed to load dashboard summary');
      } finally {
        setLoading(false);
      }
    };
    fetchData();
  }, []);

  const metrics = useMemo(
    () => [
      {
        key: 'totalProducts' as InsightKey,
        title: 'Total Products',
        value: toNumber(data?.totalProducts),
        icon: <Inventory2OutlinedIcon />,
        color: '#0284c7',
        bg: 'linear-gradient(135deg, rgba(14,116,144,0.16), rgba(14,165,233,0.05))',
      },
      {
        key: 'lowStock' as InsightKey,
        title: 'Low Stock Alerts',
        value: toNumber(data?.lowStock),
        icon: <WarningAmberOutlinedIcon />,
        color: '#dc2626',
        bg: 'linear-gradient(135deg, rgba(248,113,113,0.18), rgba(248,113,113,0.05))',
      },
      {
        key: 'outOfStock' as InsightKey,
        title: 'Out Of Stock',
        value: toNumber(data?.outOfStock),
        icon: <DoNotDisturbAltOutlinedIcon />,
        color: '#b91c1c',
        bg: 'linear-gradient(135deg, rgba(239,68,68,0.18), rgba(239,68,68,0.05))',
      },
      {
        key: 'totalStockUnits' as InsightKey,
        title: 'Total Units',
        value: toNumber(data?.totalStockUnits),
        icon: <WidgetsOutlinedIcon />,
        color: '#7c3aed',
        bg: 'linear-gradient(135deg, rgba(124,58,237,0.18), rgba(124,58,237,0.05))',
      },
      {
        key: 'totalLocations' as InsightKey,
        title: 'Storage Locations',
        value: toNumber(data?.totalLocations),
        icon: <WarehouseOutlinedIcon />,
        color: '#0f766e',
        bg: 'linear-gradient(135deg, rgba(13,148,136,0.18), rgba(45,212,191,0.05))',
      },
      {
        key: 'shipmentsToday' as InsightKey,
        title: 'Inbound Today',
        value: toNumber(data?.shipmentsToday),
        icon: <TodayOutlinedIcon />,
        color: '#2563eb',
        bg: 'linear-gradient(135deg, rgba(37,99,235,0.18), rgba(59,130,246,0.05))',
      },
      {
        key: 'activeSuppliers' as InsightKey,
        title: 'Active Suppliers (30d)',
        value: toNumber(data?.activeSuppliers),
        icon: <HandshakeOutlinedIcon />,
        color: '#16a34a',
        bg: 'linear-gradient(135deg, rgba(22,163,74,0.18), rgba(74,222,128,0.05))',
      },
      {
        key: 'recentInbound' as InsightKey,
        title: 'Recent Inbound Activity',
        value: data?.recentInbound?.length || 0,
        icon: <LocalShippingOutlinedIcon />,
        color: '#0891b2',
        bg: 'linear-gradient(135deg, rgba(8,145,178,0.18), rgba(34,211,238,0.05))',
      },
    ],
    [data]
  );

  const formatDateTime = (value: string) =>
    new Date(value).toLocaleString(undefined, {
      dateStyle: 'short',
      timeStyle: 'short',
    });

  const renderInventoryTable = (rows: InventoryInsightItem[], emptyText: string) => {
    if (rows.length === 0) {
      return <Typography variant="body2" color="text.secondary">{emptyText}</Typography>;
    }

    return (
      <TableContainer>
        <Table size="small">
          <TableHead>
            <TableRow>
              <TableCell>Product</TableCell>
              <TableCell>Qty</TableCell>
              <TableCell>Location</TableCell>
              <TableCell>Batch</TableCell>
              <TableCell>Updated</TableCell>
            </TableRow>
          </TableHead>
          <TableBody>
            {rows.map((row) => (
              <TableRow key={row.inventory_id}>
                <TableCell>{row.product_name}</TableCell>
                <TableCell>{toNumber(row.quantity)}</TableCell>
                <TableCell>{row.location}</TableCell>
                <TableCell>{row.batch_number}</TableCell>
                <TableCell>{formatDateTime(row.updated_at)}</TableCell>
              </TableRow>
            ))}
          </TableBody>
        </Table>
      </TableContainer>
    );
  };

  const renderInboundTable = (rows: RecentInbound[], emptyText: string) => {
    if (rows.length === 0) {
      return <Typography variant="body2" color="text.secondary">{emptyText}</Typography>;
    }

    return (
      <TableContainer>
        <Table size="small">
          <TableHead>
            <TableRow>
              <TableCell>Shipment</TableCell>
              <TableCell>Product</TableCell>
              <TableCell>Qty</TableCell>
              <TableCell>Supplier</TableCell>
              <TableCell>Vehicle</TableCell>
              <TableCell>Created</TableCell>
            </TableRow>
          </TableHead>
          <TableBody>
            {rows.map((row) => (
              <TableRow key={row.shipment_id}>
                <TableCell>{row.shipment_id}</TableCell>
                <TableCell>{row.product_name}</TableCell>
                <TableCell>{toNumber(row.quantity)}</TableCell>
                <TableCell>{row.supplier}</TableCell>
                <TableCell>{row.vehicle_number}</TableCell>
                <TableCell>{formatDateTime(row.created_at)}</TableCell>
              </TableRow>
            ))}
          </TableBody>
        </Table>
      </TableContainer>
    );
  };

  const getInsightTitle = () => {
    switch (selectedInsight) {
      case 'totalProducts':
        return 'Total Products Insight';
      case 'lowStock':
        return 'Low Stock Insight';
      case 'outOfStock':
        return 'Out Of Stock Insight';
      case 'totalStockUnits':
        return 'Total Units Insight';
      case 'totalLocations':
        return 'Storage Locations Insight';
      case 'shipmentsToday':
        return 'Inbound Today Insight';
      case 'activeSuppliers':
        return 'Active Suppliers Insight';
      case 'recentInbound':
        return 'Recent Inbound Insight';
      default:
        return 'Insight';
    }
  };

  const renderInsightContent = () => {
    if (!data || !selectedInsight) {
      return null;
    }

    if (selectedInsight === 'totalProducts') {
      return (
        <Stack spacing={2}>
          <Typography variant="body2" color="text.secondary">
            Total unique inventory records: {toNumber(data.totalProducts)}
          </Typography>
          {renderInventoryTable(data.recentUpdatedProducts || [], 'No recently updated products found.')}
        </Stack>
      );
    }

    if (selectedInsight === 'lowStock') {
      return (
        <Stack spacing={2}>
          <Chip label={`Low stock items: ${toNumber(data.lowStock)}`} color="warning" sx={{ width: 'fit-content' }} />
          {renderInventoryTable(data.lowStockItems || [], 'No low stock items right now.')}
        </Stack>
      );
    }

    if (selectedInsight === 'outOfStock') {
      return (
        <Stack spacing={2}>
          <Chip label={`Out of stock items: ${toNumber(data.outOfStock)}`} color="error" sx={{ width: 'fit-content' }} />
          {renderInventoryTable(data.outOfStockItems || [], 'No out of stock items right now.')}
        </Stack>
      );
    }

    if (selectedInsight === 'totalStockUnits') {
      return (
        <Stack spacing={2}>
          <Typography variant="body2" color="text.secondary">
            Total quantity across all inventory records: {toNumber(data.totalStockUnits)}
          </Typography>
          <TableContainer>
            <Table size="small">
              <TableHead>
                <TableRow>
                  <TableCell>Location</TableCell>
                  <TableCell>Products</TableCell>
                  <TableCell>Total Units</TableCell>
                </TableRow>
              </TableHead>
              <TableBody>
                {(data.topLocations || []).map((row) => (
                  <TableRow key={row.location}>
                    <TableCell>{row.location}</TableCell>
                    <TableCell>{toNumber(row.product_count)}</TableCell>
                    <TableCell>{toNumber(row.total_units)}</TableCell>
                  </TableRow>
                ))}
                {(data.topLocations || []).length === 0 && (
                  <TableRow>
                    <TableCell colSpan={3} align="center">
                      No location summary available.
                    </TableCell>
                  </TableRow>
                )}
              </TableBody>
            </Table>
          </TableContainer>
        </Stack>
      );
    }

    if (selectedInsight === 'totalLocations') {
      const list = data.locationList || [];
      return (
        <Stack spacing={2}>
          <Typography variant="body2" color="text.secondary">
            Total configured locations: {toNumber(data.totalLocations)}
          </Typography>
          <TableContainer>
            <Table size="small">
              <TableHead>
                <TableRow>
                  <TableCell>#</TableCell>
                  <TableCell>Location name</TableCell>
                </TableRow>
              </TableHead>
              <TableBody>
                {list.map((row, index) => (
                  <TableRow key={row.name}>
                    <TableCell>{index + 1}</TableCell>
                    <TableCell>{row.name}</TableCell>
                  </TableRow>
                ))}
                {list.length === 0 && (
                  <TableRow>
                    <TableCell colSpan={2} align="center">
                      No locations configured. Add locations in Settings.
                    </TableCell>
                  </TableRow>
                )}
              </TableBody>
            </Table>
          </TableContainer>
        </Stack>
      );
    }

    if (selectedInsight === 'shipmentsToday') {
      return (
        <Stack spacing={2}>
          <Chip label={`Shipments created today: ${toNumber(data.shipmentsToday)}`} color="info" sx={{ width: 'fit-content' }} />
          {renderInboundTable(data.recentInbound || [], 'No recent inbound records found.')}
        </Stack>
      );
    }

    if (selectedInsight === 'activeSuppliers') {
      return (
        <Stack spacing={2}>
          <Typography variant="body2" color="text.secondary">
            Suppliers active in the last 30 days: {toNumber(data.activeSuppliers)}
          </Typography>
          <TableContainer>
            <Table size="small">
              <TableHead>
                <TableRow>
                  <TableCell>Supplier</TableCell>
                  <TableCell>Inbound Shipments</TableCell>
                  <TableCell>Total Units</TableCell>
                </TableRow>
              </TableHead>
              <TableBody>
                {(data.topSuppliers || []).map((row) => (
                  <TableRow key={row.supplier}>
                    <TableCell>{row.supplier}</TableCell>
                    <TableCell>{toNumber(row.inbound_shipments)}</TableCell>
                    <TableCell>{toNumber(row.total_units)}</TableCell>
                  </TableRow>
                ))}
                {(data.topSuppliers || []).length === 0 && (
                  <TableRow>
                    <TableCell colSpan={3} align="center">
                      No supplier summary available.
                    </TableCell>
                  </TableRow>
                )}
              </TableBody>
            </Table>
          </TableContainer>
        </Stack>
      );
    }

    return renderInboundTable(data.recentInbound || [], 'No recent inbound shipments.');
  };

  return (
    <Box>
      <Box sx={{ mb: 3 }}>
        <Typography variant="h5" sx={{ fontWeight: 700 }}>
          Live Warehouse Overview
        </Typography>
        <Typography variant="body2" color="text.secondary">
          Click any card for detailed insight.
        </Typography>
      </Box>

      {error && (
        <Alert severity="error" sx={{ mb: 2 }}>
          {error}
        </Alert>
      )}

      <Grid container spacing={3}>
        {metrics.map((metric, index) => (
          <Grid size={{ xs: 12, sm: 6, lg: 3 }} key={metric.key}>
            <motion.div
              initial={{ opacity: 0, scale: 0.95, y: 15 }}
              animate={{ opacity: 1, scale: 1, y: 0 }}
              transition={{
                duration: 0.4,
                delay: index * 0.05,
                ease: [0.22, 1, 0.36, 1]
              }}
            >
              <Paper
                onClick={() => setSelectedInsight(metric.key)}
                sx={{
                  p: 3,
                  borderRadius: 4, // More rounded as per theme update
                  background: metric.bg,
                  border: `1px solid ${metric.color}22`,
                  cursor: 'pointer',
                  overflow: 'hidden',
                  position: 'relative',
                  '&:hover': {
                    '& .metric-icon-bg': {
                      transform: 'scale(1.1) rotate(5deg)',
                    }
                  }
                }}
              >
                <Stack direction="row" spacing={2} alignItems="center">
                  <Box
                    className="metric-icon-bg"
                    sx={{
                      width: 52,
                      height: 52,
                      borderRadius: 3,
                      display: 'grid',
                      placeItems: 'center',
                      bgcolor: `${metric.color}18`,
                      color: metric.color,
                      transition: 'transform 0.3s cubic-bezier(0.34, 1.56, 0.64, 1)',
                    }}
                  >
                    {metric.icon}
                  </Box>
                  <Box>
                    <Typography variant="subtitle2" sx={{ color: 'text.secondary', fontWeight: 600 }}>
                      {metric.title}
                    </Typography>
                    {loading ? (
                      <Skeleton variant="text" width={80} height={40} />
                    ) : (
                      <Typography variant="h4" sx={{ fontWeight: 800 }}>{metric.value}</Typography>
                    )}
                  </Box>
                </Stack>
              </Paper>
            </motion.div>
          </Grid>
        ))}
      </Grid>


      <Dialog
        open={Boolean(selectedInsight)}
        onClose={() => setSelectedInsight(null)}
        fullWidth
        maxWidth="lg"
      >
        <DialogTitle>{getInsightTitle()}</DialogTitle>
        <DialogContent>{renderInsightContent()}</DialogContent>
      </Dialog>
    </Box>
  );
};

export default DashboardHome;
