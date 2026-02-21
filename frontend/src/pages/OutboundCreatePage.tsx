import { useEffect, useMemo, useState } from 'react';
import axios from 'axios';
import { useNavigate } from 'react-router-dom';
import Box from '@mui/material/Box';
import Button from '@mui/material/Button';
import Divider from '@mui/material/Divider';
import FormControl from '@mui/material/FormControl';
import InputLabel from '@mui/material/InputLabel';
import MenuItem from '@mui/material/MenuItem';
import Paper from '@mui/material/Paper';
import Select from '@mui/material/Select';
import Stack from '@mui/material/Stack';
import TextField from '@mui/material/TextField';
import Typography from '@mui/material/Typography';
import Alert from '@mui/material/Alert';
import Table from '@mui/material/Table';
import TableBody from '@mui/material/TableBody';
import TableCell from '@mui/material/TableCell';
import TableContainer from '@mui/material/TableContainer';
import TableHead from '@mui/material/TableHead';
import TableRow from '@mui/material/TableRow';
import RefreshOutlinedIcon from '@mui/icons-material/RefreshOutlined';
import { alpha } from '@mui/material/styles';

const API_BASE = 'http://localhost:5000/api';

interface ProductOption {
  product_name: string;
  available_quantity: number;
}

interface AvailabilityBatch {
  inventory_id: string;
  batch_number: string;
  location: string;
  quantity: number;
  created_at: string;
}

interface AvailabilityResponse {
  product_name: string;
  total_available: number;
  batches: AvailabilityBatch[];
}

const OutboundCreatePage = () => {
  const navigate = useNavigate();
  const [products, setProducts] = useState<ProductOption[]>([]);
  const [availability, setAvailability] = useState<AvailabilityResponse | null>(null);
  const [loadingProducts, setLoadingProducts] = useState(false);
  const [loadingAvailability, setLoadingAvailability] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState('');
  const [success, setSuccess] = useState('');

  const [form, setForm] = useState({
    product_name: '',
    quantity: '',
    dispatch_date: '',
    customer_name: '',
    reference: '',
    destination: '',
  });

  const requestedQty = useMemo(() => Number(form.quantity || 0), [form.quantity]);
  const availableQty = availability?.total_available ?? 0;
  const qtyTooHigh = requestedQty > 0 && requestedQty > availableQty;
  const qtyInvalid = !Number.isFinite(requestedQty) || requestedQty <= 0;

  const fetchProducts = async () => {
    try {
      setLoadingProducts(true);
      const res = await axios.get<ProductOption[]>(`${API_BASE}/outbound/products`);
      setProducts(Array.isArray(res?.data) ? res.data : []);
    } catch (e) {
      console.error(e);
      setProducts([]);
    } finally {
      setLoadingProducts(false);
    }
  };

  const fetchAvailability = async (product_name: string) => {
    if (!product_name) {
      setAvailability(null);
      return;
    }
    try {
      setLoadingAvailability(true);
      const res = await axios.get<AvailabilityResponse>(`${API_BASE}/outbound/availability`, {
        params: { product_name },
      });
      setAvailability(res?.data || null);
    } catch (e) {
      console.error(e);
      setAvailability(null);
    } finally {
      setLoadingAvailability(false);
    }
  };

  useEffect(() => {
    fetchProducts();
  }, []);

  useEffect(() => {
    fetchAvailability(form.product_name);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [form.product_name]);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    setSuccess('');

    if (!form.product_name) return setError('Product is required');
    if (!form.customer_name.trim()) return setError('Customer name is required');
    if (!form.dispatch_date) return setError('Dispatch date is required');
    if (qtyInvalid) return setError('Quantity must be at least 1');
    if (qtyTooHigh) return setError('Quantity cannot exceed available stock');

    try {
      setSubmitting(true);
      const res = await axios.post(`${API_BASE}/outbound`, {
        product_name: form.product_name,
        quantity: requestedQty,
        dispatch_date: form.dispatch_date,
        customer_name: form.customer_name.trim(),
        reference: form.reference.trim() || undefined,
        destination: form.destination.trim() || undefined,
      });
      const created = res?.data;
      setSuccess('Outbound order created');
      if (created?.outbound_id) {
        navigate(`/outbound/${created.outbound_id}`);
      } else {
        navigate('/outbound');
      }
    } catch (err: any) {
      setError(err?.response?.data?.message || 'Failed to create outbound order');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <Box>
      <Stack direction={{ xs: 'column', sm: 'row' }} spacing={2} sx={{ mb: 2 }}>
        <Box sx={{ flex: 1 }}>
          <Typography variant="h5">Create Outbound Order</Typography>
          <Typography variant="body2" sx={{ opacity: 0.75 }}>
            Deducts inventory using strict FIFO (oldest batches first)
          </Typography>
        </Box>
        <Button
          variant="outlined"
          startIcon={<RefreshOutlinedIcon />}
          onClick={() => {
            fetchProducts();
            fetchAvailability(form.product_name);
          }}
          disabled={loadingProducts || loadingAvailability}
        >
          Refresh Stock
        </Button>
      </Stack>

      <Paper
        variant="outlined"
        sx={(theme) => ({
          p: 3,
          borderRadius: 3,
          backgroundColor: alpha(theme.palette.background.paper, theme.palette.mode === 'light' ? 0.92 : 0.82),
          backdropFilter: 'blur(10px)',
        })}
      >
        <Stack spacing={2} component="form" onSubmit={handleSubmit}>
          {error && <Alert severity="error">{error}</Alert>}
          {success && <Alert severity="success">{success}</Alert>}

          <FormControl fullWidth required size="small">
            <InputLabel id="outbound-product-label">Product</InputLabel>
            <Select
              labelId="outbound-product-label"
              label="Product"
              value={form.product_name}
              onChange={(e) => setForm((p) => ({ ...p, product_name: e.target.value }))}
              disabled={loadingProducts}
            >
              <MenuItem value="">
                <em>Select product</em>
              </MenuItem>
              {products.map((p) => (
                <MenuItem key={p.product_name} value={p.product_name}>
                  {p.product_name} ({p.available_quantity})
                </MenuItem>
              ))}
              {products.length === 0 && (
                <MenuItem value="" disabled>
                  No products found in inventory
                </MenuItem>
              )}
            </Select>
          </FormControl>

          <Stack direction={{ xs: 'column', sm: 'row' }} spacing={2}>
            <TextField
              label="Required Quantity"
              value={form.quantity}
              onChange={(e) => setForm((p) => ({ ...p, quantity: e.target.value }))}
              fullWidth
              inputMode="numeric"
              error={qtyTooHigh}
              helperText={
                form.product_name
                  ? `Available: ${availableQty}${qtyTooHigh ? ' (exceeds available)' : ''}`
                  : 'Select a product to see available stock'
              }
            />
            <TextField
              label="Dispatch Date"
              type="date"
              value={form.dispatch_date}
              onChange={(e) => setForm((p) => ({ ...p, dispatch_date: e.target.value }))}
              fullWidth
              InputLabelProps={{ shrink: true }}
              required
            />
          </Stack>

          <Stack direction={{ xs: 'column', sm: 'row' }} spacing={2}>
            <TextField
              label="Customer Name"
              value={form.customer_name}
              onChange={(e) => setForm((p) => ({ ...p, customer_name: e.target.value }))}
              fullWidth
              required
            />
            <TextField
              label="Reference Number"
              value={form.reference}
              onChange={(e) => setForm((p) => ({ ...p, reference: e.target.value }))}
              fullWidth
            />
          </Stack>

          <TextField
            label="Destination"
            value={form.destination}
            onChange={(e) => setForm((p) => ({ ...p, destination: e.target.value }))}
            fullWidth
          />

          <Divider />

          <Typography variant="h6">FIFO batches (oldest first)</Typography>
          <Typography variant="body2" sx={{ opacity: 0.75 }}>
            {loadingAvailability
              ? 'Loading batch stock...'
              : form.product_name
                ? `Total available: ${availableQty}`
                : 'Select a product to preview batch-wise stock'}
          </Typography>

          <TableContainer>
            <Table size="small">
              <TableHead>
                <TableRow>
                  <TableCell>Batch</TableCell>
                  <TableCell>Location</TableCell>
                  <TableCell>Qty</TableCell>
                  <TableCell>Created</TableCell>
                </TableRow>
              </TableHead>
              <TableBody>
                {(availability?.batches || []).map((b) => (
                  <TableRow key={b.inventory_id}>
                    <TableCell>{b.batch_number}</TableCell>
                    <TableCell>{b.location}</TableCell>
                    <TableCell>{b.quantity}</TableCell>
                    <TableCell>
                      {new Date(b.created_at).toLocaleString(undefined, {
                        dateStyle: 'short',
                        timeStyle: 'short',
                      })}
                    </TableCell>
                  </TableRow>
                ))}
                {(availability?.batches || []).length === 0 && (
                  <TableRow>
                    <TableCell colSpan={4} align="center">
                      {form.product_name ? 'No available batches' : '—'}
                    </TableCell>
                  </TableRow>
                )}
              </TableBody>
            </Table>
          </TableContainer>

          <Stack direction={{ xs: 'column', sm: 'row' }} spacing={2} justifyContent="flex-end">
            <Button variant="outlined" onClick={() => navigate('/outbound')}>
              Cancel
            </Button>
            <Button
              type="submit"
              variant="contained"
              disabled={submitting || !form.product_name || qtyInvalid || qtyTooHigh}
              sx={{
                background: 'linear-gradient(135deg, #0ea5e9, #10b981)',
                boxShadow: '0 10px 24px rgba(16,185,129,0.2)',
              }}
            >
              {submitting ? 'Creating...' : 'Create Order'}
            </Button>
          </Stack>
        </Stack>
      </Paper>
    </Box>
  );
};

export default OutboundCreatePage;
