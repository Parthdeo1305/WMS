import { useEffect, useState } from 'react';
import axios from 'axios';
import Grid from '@mui/material/Grid';
import Paper from '@mui/material/Paper';
import TextField from '@mui/material/TextField';
import Button from '@mui/material/Button';
import Typography from '@mui/material/Typography';
import Table from '@mui/material/Table';
import TableBody from '@mui/material/TableBody';
import TableCell from '@mui/material/TableCell';
import TableContainer from '@mui/material/TableContainer';
import TableHead from '@mui/material/TableHead';
import TableRow from '@mui/material/TableRow';
import Alert from '@mui/material/Alert';
import Stack from '@mui/material/Stack';
import FormControl from '@mui/material/FormControl';
import InputLabel from '@mui/material/InputLabel';
import Select from '@mui/material/Select';
import MenuItem from '@mui/material/MenuItem';
import SearchOutlinedIcon from '@mui/icons-material/SearchOutlined';

const API_BASE = 'http://localhost:5000/api';

interface LocationItem {
  name: string;
}

interface Shipment {
  gate_in_id: string;
  shipment_id: string;
  product_name: string;
  quantity: number;
  batch_number: string;
  warehouse_location: string;
}

const ShipmentsPage = () => {
  const [form, setForm] = useState({
    gate_in_id: '',
    shipment_id: '',
    product_name: '',
    quantity: '',
    warehouse_location: '',
  });
  const [locations, setLocations] = useState<LocationItem[]>([]);
  const [items, setItems] = useState<Shipment[]>([]);
  const [search, setSearch] = useState('');
  const [loading, setLoading] = useState(false);
  const [success, setSuccess] = useState('');
  const [error, setError] = useState('');

  useEffect(() => {
    const fetchLocations = async () => {
      try {
        const res = await axios.get<LocationItem[]>(`${API_BASE}/locations`);
        setLocations(res.data);
      } catch (e) {
        console.error(e);
      }
    };
    fetchLocations();
  }, []);

  const fetchData = async (searchValue = search) => {
    try {
      const res = await axios.get(`${API_BASE}/shipments`, {
        params: searchValue ? { search: searchValue } : {},
      });
      setItems(res.data);
    } catch (e) {
      console.error(e);
      setError('Failed to load shipments');
    }
  };

  useEffect(() => {
    fetchData();
  }, []);

  const handleChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    setForm((prev) => ({ ...prev, [e.target.name]: e.target.value }));
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);
    setError('');
    setSuccess('');
    try {
      const res = await axios.post(`${API_BASE}/shipments`, {
        ...form,
        gate_in_id: form.gate_in_id.trim(),
        quantity: Number(form.quantity),
      });
      setForm({
        gate_in_id: '',
        shipment_id: '',
        product_name: '',
        quantity: '',
        warehouse_location: '',
      });
      const batch = res?.data?.shipment?.batch_number;
      setSuccess(batch ? `Shipment created (Batch: ${batch})` : 'Shipment created');
      fetchData();
    } catch (err: any) {
      setError(err?.response?.data?.message || 'Failed to save shipment');
    } finally {
      setLoading(false);
    }
  };

  const handleSearch = (e: React.FormEvent) => {
    e.preventDefault();
    fetchData(search);
  };

  return (
    <Grid container spacing={3}>
      <Grid size={{ xs: 12, md: 4 }}>
        <Paper sx={{ p: 3, borderRadius: 3 }}>
          <Typography variant="h6" sx={{ mb: 2 }}>
            Inbound Shipment
          </Typography>
          <Stack spacing={2} component="form" onSubmit={handleSubmit}>
            {error && <Alert severity="error">{error}</Alert>}
            {success && <Alert severity="success">{success}</Alert>}
            <TextField
              label="Gate-In ID"
              name="gate_in_id"
              value={form.gate_in_id}
              onChange={handleChange}
              required
            />
            <TextField
              label="Shipment ID"
              name="shipment_id"
              value={form.shipment_id}
              onChange={handleChange}
              required
            />
            <TextField
              label="Product Name"
              name="product_name"
              value={form.product_name}
              onChange={handleChange}
              required
            />
            <TextField
              label="Quantity"
              name="quantity"
              value={form.quantity}
              onChange={handleChange}
              required
            />
            <TextField
              label="Batch Number"
              value="Auto-generated (sequential)"
              helperText="Batch number is generated automatically when you save."
              disabled
            />
            <FormControl fullWidth required size="small">
              <InputLabel id="shipment-warehouse-location-label">Warehouse Location</InputLabel>
              <Select
                labelId="shipment-warehouse-location-label"
                label="Warehouse Location"
                value={form.warehouse_location}
                onChange={(e) => setForm((prev) => ({ ...prev, warehouse_location: e.target.value }))}
              >
                <MenuItem value="">
                  <em>Select location</em>
                </MenuItem>
                {locations.map((loc) => (
                  <MenuItem key={loc.name} value={loc.name}>
                    {loc.name}
                  </MenuItem>
                ))}
                {locations.length === 0 && (
                  <MenuItem value="" disabled>
                    No locations. Add in Settings.
                  </MenuItem>
                )}
              </Select>
            </FormControl>
            <Button type="submit" variant="contained" disabled={loading}>
              {loading ? 'Saving...' : 'Save'}
            </Button>
          </Stack>
        </Paper>
      </Grid>
      <Grid size={{ xs: 12, md: 8 }}>
        <Paper sx={{ p: 3, borderRadius: 3 }}>
          <Typography variant="h6" sx={{ mb: 2 }}>
            Shipments
          </Typography>
          <Stack
            direction={{ xs: 'column', sm: 'row' }}
            spacing={2}
            sx={{ mb: 2 }}
            component="form"
            onSubmit={handleSearch}
          >
            <TextField
              label="Search shipment, product, batch, location, or gate-in"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              fullWidth
            />
            <Button type="submit" variant="outlined" startIcon={<SearchOutlinedIcon />}>
              Search
            </Button>
          </Stack>
          <TableContainer>
            <Table size="small">
              <TableHead>
                <TableRow>
                  <TableCell>Shipment ID</TableCell>
                  <TableCell>Product</TableCell>
                  <TableCell>Qty</TableCell>
                  <TableCell>Batch</TableCell>
                  <TableCell>Location</TableCell>
                  <TableCell>Gate-In</TableCell>
                </TableRow>
              </TableHead>
              <TableBody>
                {items.map((row) => (
                  <TableRow key={row.shipment_id}>
                    <TableCell>{row.shipment_id}</TableCell>
                    <TableCell>{row.product_name}</TableCell>
                    <TableCell>{row.quantity}</TableCell>
                    <TableCell>{row.batch_number}</TableCell>
                    <TableCell>{row.warehouse_location}</TableCell>
                    <TableCell>{row.gate_in_id}</TableCell>
                  </TableRow>
                ))}
                {items.length === 0 && (
                  <TableRow>
                    <TableCell colSpan={6} align="center">
                      No records
                    </TableCell>
                  </TableRow>
                )}
              </TableBody>
            </Table>
          </TableContainer>
        </Paper>
      </Grid>
    </Grid>
  );
};

export default ShipmentsPage;


