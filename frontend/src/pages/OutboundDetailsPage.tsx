import { useEffect, useState } from 'react';
import axios from 'axios';
import { useNavigate, useParams } from 'react-router-dom';
import Box from '@mui/material/Box';
import Button from '@mui/material/Button';
import Chip from '@mui/material/Chip';
import Paper from '@mui/material/Paper';
import Stack from '@mui/material/Stack';
import Typography from '@mui/material/Typography';
import Alert from '@mui/material/Alert';
import Table from '@mui/material/Table';
import TableBody from '@mui/material/TableBody';
import TableCell from '@mui/material/TableCell';
import TableContainer from '@mui/material/TableContainer';
import TableHead from '@mui/material/TableHead';
import TableRow from '@mui/material/TableRow';
import ArrowBackOutlinedIcon from '@mui/icons-material/ArrowBackOutlined';
import { alpha } from '@mui/material/styles';

const API_BASE = 'http://localhost:5000/api';

interface AllocationRow {
  outbound_item_id: string;
  inventory_id: string;
  batch_number: string;
  location: string;
  deducted_quantity: number;
  created_at: string;
}

interface OutboundOrderDetails {
  outbound_id: string;
  order_number: string | null;
  customer_name: string | null;
  dispatch_date: string | null;
  status: string;
  product_name: string;
  requested_quantity: number;
  fulfilled_quantity: number;
  reference?: string | null;
  destination?: string | null;
  created_at: string;
  allocations: AllocationRow[];
}

const statusChip = (status: string) => {
  const normalized = String(status || '').toLowerCase();
  if (normalized === 'dispatched') return <Chip size="small" label="Dispatched" color="success" />;
  if (normalized === 'cancelled') return <Chip size="small" label="Cancelled" color="default" />;
  if (normalized === 'allocated') return <Chip size="small" label="Allocated" color="info" />;
  return <Chip size="small" label={status || 'Created'} color="warning" />;
};

const OutboundDetailsPage = () => {
  const navigate = useNavigate();
  const { outbound_id } = useParams();
  const [data, setData] = useState<OutboundOrderDetails | null>(null);
  const [error, setError] = useState('');

  useEffect(() => {
    const fetchDetails = async () => {
      if (!outbound_id) return;
      try {
        setError('');
        const res = await axios.get(`${API_BASE}/outbound/${outbound_id}`);
        setData(res?.data || null);
      } catch (e: any) {
        console.error(e);
        setError(e?.response?.data?.message || 'Failed to load outbound order');
        setData(null);
      }
    };
    fetchDetails();
  }, [outbound_id]);

  return (
    <Box>
      <Stack direction="row" spacing={2} sx={{ mb: 2 }} alignItems="center">
        <Button
          startIcon={<ArrowBackOutlinedIcon />}
          variant="outlined"
          onClick={() => navigate('/outbound')}
        >
          Back
        </Button>
        <Box sx={{ flex: 1 }}>
          <Typography variant="h5">Outbound Details</Typography>
          <Typography variant="body2" sx={{ opacity: 0.75 }}>
            Batch-level FIFO deductions
          </Typography>
        </Box>
      </Stack>

      {error && (
        <Alert severity="error" sx={{ mb: 2 }}>
          {error}
        </Alert>
      )}

      {data && (
        <Paper
          variant="outlined"
          sx={(theme) => ({
            p: 3,
            borderRadius: 3,
            backgroundColor: alpha(theme.palette.background.paper, theme.palette.mode === 'light' ? 0.92 : 0.82),
            backdropFilter: 'blur(10px)',
          })}
        >
          <Stack spacing={1.25} sx={{ mb: 2 }}>
            <Stack direction={{ xs: 'column', sm: 'row' }} spacing={2} alignItems={{ sm: 'center' }}>
              <Typography variant="h6" sx={{ flex: 1 }}>
                {data.order_number || data.outbound_id}
              </Typography>
              {statusChip(data.status)}
            </Stack>
            <Typography variant="body2">
              <strong>Customer:</strong> {data.customer_name || '—'}
            </Typography>
            <Typography variant="body2">
              <strong>Dispatch date:</strong>{' '}
              {data.dispatch_date ? new Date(data.dispatch_date).toLocaleDateString() : '—'}
            </Typography>
            <Typography variant="body2">
              <strong>Product:</strong> {data.product_name}
            </Typography>
            <Typography variant="body2">
              <strong>Quantity:</strong> {data.requested_quantity}
            </Typography>
            <Typography variant="body2">
              <strong>Reference:</strong> {data.reference || '—'}
            </Typography>
            <Typography variant="body2">
              <strong>Destination:</strong> {data.destination || '—'}
            </Typography>
            <Typography variant="body2">
              <strong>Created:</strong>{' '}
              {new Date(data.created_at).toLocaleString(undefined, {
                dateStyle: 'short',
                timeStyle: 'short',
              })}
            </Typography>
          </Stack>

          <Typography variant="h6" sx={{ mb: 1 }}>
            Allocations
          </Typography>
          <TableContainer>
            <Table size="small">
              <TableHead>
                <TableRow>
                  <TableCell>Batch</TableCell>
                  <TableCell>Location</TableCell>
                  <TableCell>Deducted</TableCell>
                  <TableCell>Timestamp</TableCell>
                </TableRow>
              </TableHead>
              <TableBody>
                {(data.allocations || []).map((a) => (
                  <TableRow key={a.outbound_item_id}>
                    <TableCell>{a.batch_number}</TableCell>
                    <TableCell>{a.location}</TableCell>
                    <TableCell>{a.deducted_quantity}</TableCell>
                    <TableCell>
                      {new Date(a.created_at).toLocaleString(undefined, {
                        dateStyle: 'short',
                        timeStyle: 'short',
                      })}
                    </TableCell>
                  </TableRow>
                ))}
                {(data.allocations || []).length === 0 && (
                  <TableRow>
                    <TableCell colSpan={4} align="center">
                      No allocations
                    </TableCell>
                  </TableRow>
                )}
              </TableBody>
            </Table>
          </TableContainer>
        </Paper>
      )}
    </Box>
  );
};

export default OutboundDetailsPage;
