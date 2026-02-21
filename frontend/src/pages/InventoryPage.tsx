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
import TablePagination from '@mui/material/TablePagination';
import Box from '@mui/material/Box';
import MenuItem from '@mui/material/MenuItem';
import FormControl from '@mui/material/FormControl';
import InputLabel from '@mui/material/InputLabel';
import Select from '@mui/material/Select';
import InputAdornment from '@mui/material/InputAdornment';
import IconButton from '@mui/material/IconButton';
import Tooltip from '@mui/material/Tooltip';
import Inventory2OutlinedIcon from '@mui/icons-material/Inventory2Outlined';
import SearchOutlinedIcon from '@mui/icons-material/SearchOutlined';
import CloudDownloadOutlinedIcon from '@mui/icons-material/CloudDownloadOutlined';
import { alpha } from '@mui/material/styles';

const API_BASE = 'http://localhost:5000/api';

interface LocationItem {
  name: string;
}

interface CategoryItem {
  name: string;
}

interface InventoryItem {
  inventory_id: string;
  product_name: string;
  quantity: number;
  location: string;
  category?: string | null;
  batch_number: string;
  updated_at: string;
}

interface ShipmentBatchLookup {
  shipment_id: string;
  product_name: string;
  quantity: number;
  batch_number: string;
  warehouse_location: string;
}

const InventoryPage = () => {
  const [form, setForm] = useState({
    product_name: '',
    quantity: '',
    location: '',
    category: '',
    batch_number: '',
  });
  const [locations, setLocations] = useState<LocationItem[]>([]);
  const [categories, setCategoriesList] = useState<CategoryItem[]>([]);
  const [items, setItems] = useState<InventoryItem[]>([]);
  const [search, setSearch] = useState('');
  const [page, setPage] = useState(0);
  const [rowsPerPage, setRowsPerPage] = useState(10);
  const [total, setTotal] = useState(0);
  const [loading, setLoading] = useState(false);
  const [batchLookupLoading, setBatchLookupLoading] = useState(false);
  const [batchLookupInfo, setBatchLookupInfo] = useState('');
  const [success, setSuccess] = useState('');
  const [error, setError] = useState('');

  useEffect(() => {
    const fetchLocations = async () => {
      try {
        const res = await axios.get<LocationItem[]>(`${API_BASE}/locations`);
        setLocations(Array.isArray(res?.data) ? res.data : []);
      } catch (e) {
        console.error(e);
        setLocations([]);
      }
    };
    fetchLocations();
  }, []);

  useEffect(() => {
    const fetchCategories = async () => {
      try {
        const res = await axios.get<CategoryItem[]>(`${API_BASE}/categories`);
        setCategoriesList(Array.isArray(res?.data) ? res.data : []);
      } catch (e) {
        console.error(e);
        setCategoriesList([]);
      }
    };
    fetchCategories();
  }, []);

  const fetchData = async (pageIndex = page, pageSize = rowsPerPage) => {
    try {
      const res = await axios.get(`${API_BASE}/inventory`, {
        params: {
          search,
          page: pageIndex + 1,
          pageSize,
        },
      });
      const data = res?.data;
      setItems(Array.isArray(data?.items) ? data.items : []);
      setTotal(Number(data?.total) || 0);
    } catch (e) {
      console.error(e);
      setError('Failed to load inventory');
      setItems([]);
      setTotal(0);
    }
  };

  useEffect(() => {
    fetchData();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const handleChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    setForm((prev) => ({ ...prev, [e.target.name]: e.target.value }));
  };

  const handleLocationChange = (value: string) => {
    setForm((prev) => ({ ...prev, location: value }));
  };

  const handleCategoryChange = (value: string) => {
    setForm((prev) => ({ ...prev, category: value }));
  };

  const handleBatchLookup = async () => {
    const batch = form.batch_number.trim();
    if (!batch) return;

    setBatchLookupLoading(true);
    setBatchLookupInfo('');
    setError('');

    try {
      const res = await axios.get<ShipmentBatchLookup>(
        `${API_BASE}/shipments/batch/${encodeURIComponent(batch)}`
      );
      const shipment = res?.data;
      setForm((prev) => ({
        ...prev,
        batch_number: shipment?.batch_number || batch,
        product_name: shipment?.product_name ?? prev.product_name,
        quantity:
          shipment?.quantity !== undefined && shipment?.quantity !== null
            ? String(shipment.quantity)
            : prev.quantity,
        location: shipment?.warehouse_location ?? prev.location,
      }));
      if (shipment?.shipment_id) {
        setBatchLookupInfo(`Fetched from shipment: ${shipment.shipment_id}`);
      }
    } catch (err: any) {
      setError(err?.response?.data?.message || 'Failed to fetch shipment by batch number');
    } finally {
      setBatchLookupLoading(false);
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);
    setError('');
    setSuccess('');
    try {
      await axios.post(`${API_BASE}/inventory`, {
        ...form,
        quantity: Number(form.quantity),
        category: form.category || undefined,
      });
      setForm({
        product_name: '',
        quantity: '',
        location: '',
        category: '',
        batch_number: '',
      });
      setSuccess('Inventory item added');
      fetchData(0, rowsPerPage);
      setPage(0);
    } catch (err: any) {
      setError(err?.response?.data?.message || 'Failed to save inventory');
    } finally {
      setLoading(false);
    }
  };

  const handleSearch = async (e: React.FormEvent) => {
    e.preventDefault();
    setPage(0);
    fetchData(0, rowsPerPage);
  };

  const handleChangePage = (_event: unknown, newPage: number) => {
    setPage(newPage);
    fetchData(newPage, rowsPerPage);
  };

  const handleChangeRowsPerPage = (event: React.ChangeEvent<HTMLInputElement>) => {
    const newSize = parseInt(event.target.value, 10);
    setRowsPerPage(newSize);
    setPage(0);
    fetchData(0, newSize);
  };

  return (
    <Box>
      <Box sx={{ mb: 3 }}>
        <Typography variant="h5" sx={{ fontWeight: 700 }}>
          Inventory Control
        </Typography>
        <Typography variant="body2" color="text.secondary">
          Add new stock, track quantities, and audit updates.
        </Typography>
      </Box>
      <Grid container spacing={3}>
      <Grid size={{ xs: 12, md: 4 }}>
        <Paper
          sx={{
            p: 3,
            borderRadius: 3,
            background: 'linear-gradient(180deg, rgba(14,165,233,0.08), rgba(14,116,144,0.02))',
            border: '1px solid rgba(14,165,233,0.2)',
          }}
        >
          <Stack direction="row" spacing={1} alignItems="center" sx={{ mb: 2 }}>
            <Inventory2OutlinedIcon color="primary" />
            <Typography variant="h6">Add Inventory</Typography>
          </Stack>
          <Stack spacing={2} component="form" onSubmit={handleSubmit}>
            {error && <Alert severity="error">{error}</Alert>}
            {success && <Alert severity="success">{success}</Alert>}
            {batchLookupInfo && <Alert severity="info">{batchLookupInfo}</Alert>}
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
            <FormControl fullWidth required size="small">
              <InputLabel id="inventory-location-label">Location</InputLabel>
              <Select
                labelId="inventory-location-label"
                label="Location"
                value={form.location}
                onChange={(e) => handleLocationChange(e.target.value)}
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
            <FormControl fullWidth size="small">
              <InputLabel id="inventory-category-label">Category</InputLabel>
              <Select
                labelId="inventory-category-label"
                label="Category"
                value={form.category}
                onChange={(e) => handleCategoryChange(e.target.value)}
              >
                <MenuItem value="">
                  <em>None</em>
                </MenuItem>
                {categories.map((cat) => (
                  <MenuItem key={cat.name} value={cat.name}>
                    {cat.name}
                  </MenuItem>
                ))}
                {categories.length === 0 && (
                  <MenuItem value="" disabled>
                    No categories. Add in Settings.
                  </MenuItem>
                )}
              </Select>
            </FormControl>
            <TextField
              label="Batch Number"
              name="batch_number"
              value={form.batch_number}
              onChange={handleChange}
              onBlur={() => void handleBatchLookup()}
              required
              helperText="Tip: enter batch number to auto-fill from Shipments"
              InputProps={{
                endAdornment: (
                  <InputAdornment position="end">
                    <Tooltip title="Fetch shipment details by batch number">
                      <span>
                        <IconButton
                          edge="end"
                          onClick={() => void handleBatchLookup()}
                          disabled={batchLookupLoading || !form.batch_number.trim()}
                          size="small"
                        >
                          <CloudDownloadOutlinedIcon fontSize="small" />
                        </IconButton>
                      </span>
                    </Tooltip>
                  </InputAdornment>
                ),
              }}
            />
            <Button
              type="submit"
              variant="contained"
              disabled={loading}
              sx={{
                background: 'linear-gradient(135deg, #0ea5e9, #10b981)',
                boxShadow: '0 10px 24px rgba(16,185,129,0.2)',
              }}
            >
              {loading ? 'Saving...' : 'Save'}
            </Button>
          </Stack>
        </Paper>
      </Grid>
      <Grid size={{ xs: 12, md: 8 }}>
        <Paper
          variant="outlined"
          sx={(theme) => ({
            p: 3,
            borderRadius: 3,
            backgroundColor: alpha(theme.palette.background.paper, theme.palette.mode === 'light' ? 0.92 : 0.82),
            backdropFilter: 'blur(10px)',
          })}
        >
          <Stack
            direction={{ xs: 'column', sm: 'row' }}
            spacing={2}
            sx={{ mb: 2 }}
            component="form"
            onSubmit={handleSearch}
          >
            <TextField
              label="Search inventory"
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
                  <TableCell>Product</TableCell>
                  <TableCell>Quantity</TableCell>
                  <TableCell>Location</TableCell>
                  <TableCell>Category</TableCell>
                  <TableCell>Batch</TableCell>
                  <TableCell>Last Updated</TableCell>
                </TableRow>
              </TableHead>
              <TableBody>
                {items.map((row) => (
                  <TableRow key={row.inventory_id}>
                    <TableCell>{row.product_name}</TableCell>
                    <TableCell>{row.quantity}</TableCell>
                    <TableCell>{row.location}</TableCell>
                    <TableCell>{row.category ?? '—'}</TableCell>
                    <TableCell>{row.batch_number}</TableCell>
                    <TableCell>
                      {new Date(row.updated_at).toLocaleString(undefined, {
                        dateStyle: 'short',
                        timeStyle: 'short',
                      })}
                    </TableCell>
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
          <TablePagination
            component="div"
            count={total}
            page={page}
            onPageChange={handleChangePage}
            rowsPerPage={rowsPerPage}
            onRowsPerPageChange={handleChangeRowsPerPage}
            rowsPerPageOptions={[5, 10, 25]}
          />
        </Paper>
      </Grid>
    </Grid>
    </Box>
  );
};

export default InventoryPage;


