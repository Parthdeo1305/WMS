import { useEffect, useMemo, useState } from 'react';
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
import IconButton from '@mui/material/IconButton';
import EditIcon from '@mui/icons-material/Edit';
import Alert from '@mui/material/Alert';
import Stack from '@mui/material/Stack';
import Dialog from '@mui/material/Dialog';
import DialogTitle from '@mui/material/DialogTitle';
import DialogContent from '@mui/material/DialogContent';
import DialogActions from '@mui/material/DialogActions';
import CircularProgress from '@mui/material/CircularProgress';
import Box from '@mui/material/Box';

const API_BASE = 'http://localhost:5000/api';

interface GateIn {
  gate_in_id: string;
  vehicle_number: string;
  driver_name: string;
  supplier: string;
  material_type: string;
  gate_in_time: string;
}

type DetailType = 'driver' | 'supplier';

const GateInPage = () => {
  const [form, setForm] = useState({
    vehicle_number: '',
    driver_name: '',
    supplier: '',
    material_type: '',
  });
  const [items, setItems] = useState<GateIn[]>([]);
  const [search, setSearch] = useState('');
  const [loading, setLoading] = useState(false);
  const [success, setSuccess] = useState('');
  const [error, setError] = useState('');
  const [editDialogOpen, setEditDialogOpen] = useState(false);
  const [editLoading, setEditLoading] = useState(false);
  const [editingRecord, setEditingRecord] = useState<GateIn | null>(null);
  const [editForm, setEditForm] = useState({
    vehicle_number: '',
    driver_name: '',
    supplier: '',
    material_type: '',
  });

  const [detailDialogOpen, setDetailDialogOpen] = useState(false);
  const [detailLoading, setDetailLoading] = useState(false);
  const [detailError, setDetailError] = useState('');
  const [detailType, setDetailType] = useState<DetailType>('driver');
  const [detailValue, setDetailValue] = useState('');
  const [detailRows, setDetailRows] = useState<GateIn[]>([]);

  const fetchData = async (searchValue = search) => {
    try {
      const res = await axios.get<GateIn[]>(`${API_BASE}/gate-in`, {
        params: searchValue ? { search: searchValue } : {},
      });
      setItems(res.data);
    } catch (e) {
      console.error(e);
      setError('Failed to load Gate-In records');
    }
  };

  useEffect(() => {
    fetchData();
    // eslint-disable-next-line react-hooks/exhaustive-deps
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
      const res = await axios.post(`${API_BASE}/gate-in`, form);
      setForm({ vehicle_number: '', driver_name: '', supplier: '', material_type: '' });
      const id = res?.data?.gate_in_id;
      setSuccess(id ? `Gate-In record saved (ID: ${id})` : 'Gate-In record saved');
      await fetchData();
    } catch (err: any) {
      setError(err?.response?.data?.message || 'Failed to save Gate-In');
    } finally {
      setLoading(false);
    }
  };

  const handleSearch = (e: React.FormEvent) => {
    e.preventDefault();
    fetchData(search);
  };

  const openEditDialog = (row: GateIn) => {
    setEditingRecord(row);
    setEditForm({
      vehicle_number: row.vehicle_number,
      driver_name: row.driver_name,
      supplier: row.supplier,
      material_type: row.material_type,
    });
    setEditDialogOpen(true);
    setError('');
    setSuccess('');
  };

  const closeEditDialog = () => {
    setEditDialogOpen(false);
    setEditingRecord(null);
  };

  const handleEditChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    setEditForm((prev) => ({ ...prev, [e.target.name]: e.target.value }));
  };

  const handleEditSave = async () => {
    if (!editingRecord) return;
    setEditLoading(true);
    setError('');
    setSuccess('');
    try {
      await axios.put(`${API_BASE}/gate-in/${encodeURIComponent(editingRecord.gate_in_id)}`, editForm);
      setSuccess('Gate-In record updated');
      closeEditDialog();
      await fetchData();
    } catch (err: any) {
      setError(err?.response?.data?.message || 'Failed to update Gate-In');
    } finally {
      setEditLoading(false);
    }
  };

  const openDetailDialog = async (type: DetailType, value: string) => {
    setDetailType(type);
    setDetailValue(value);
    setDetailDialogOpen(true);
    setDetailLoading(true);
    setDetailError('');
    setDetailRows([]);

    try {
      const params = type === 'driver' ? { driver_name: value } : { supplier: value };
      const res = await axios.get<GateIn[]>(`${API_BASE}/gate-in`, { params });
      setDetailRows(res.data);
    } catch (e) {
      console.error(e);
      setDetailError(`Failed to load ${type} details`);
    } finally {
      setDetailLoading(false);
    }
  };

  const closeDetailDialog = () => {
    setDetailDialogOpen(false);
    setDetailRows([]);
    setDetailError('');
  };

  const formatDateTime = (value: string) =>
    new Date(value).toLocaleString(undefined, {
      dateStyle: 'short',
      timeStyle: 'short',
    });

  const detailSummary = useMemo(() => {
    const uniqueVehicles = new Set(detailRows.map((row) => row.vehicle_number)).size;
    const uniqueMaterials = new Set(detailRows.map((row) => row.material_type)).size;
    const uniqueDrivers = new Set(detailRows.map((row) => row.driver_name)).size;
    const uniqueSuppliers = new Set(detailRows.map((row) => row.supplier)).size;

    return {
      deliveries: detailRows.length,
      uniqueVehicles,
      uniqueMaterials,
      uniqueDrivers,
      uniqueSuppliers,
    };
  }, [detailRows]);

  return (
    <>
      <Grid container spacing={3}>
        <Grid size={{ xs: 12, md: 4 }}>
          <Paper sx={{ p: 3, borderRadius: 3 }}>
            <Typography variant="h6" sx={{ mb: 2 }}>
              Gate-In Entry
            </Typography>
            <Stack spacing={2} component="form" onSubmit={handleSubmit}>
              {error && <Alert severity="error">{error}</Alert>}
              {success && <Alert severity="success">{success}</Alert>}
              <TextField
                label="Vehicle Number"
                name="vehicle_number"
                value={form.vehicle_number}
                onChange={handleChange}
                required
              />
              <TextField
                label="Driver Name"
                name="driver_name"
                value={form.driver_name}
                onChange={handleChange}
                required
              />
              <TextField
                label="Supplier"
                name="supplier"
                value={form.supplier}
                onChange={handleChange}
                required
              />
              <TextField
                label="Material Type"
                name="material_type"
                value={form.material_type}
                onChange={handleChange}
                required
              />
              <Button type="submit" variant="contained" disabled={loading}>
                {loading ? 'Saving...' : 'Save'}
              </Button>
            </Stack>
          </Paper>
        </Grid>
        <Grid size={{ xs: 12, md: 8 }}>
          <Paper sx={{ p: 3, borderRadius: 3 }}>
            <Stack
              direction={{ xs: 'column', sm: 'row' }}
              spacing={2}
              sx={{ mb: 2 }}
              component="form"
              onSubmit={handleSearch}
            >
              <TextField
                label="Search by vehicle, driver, or supplier"
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                fullWidth
              />
              <Button type="submit" variant="outlined">
                Search
              </Button>
            </Stack>
            <Typography variant="body2" color="text.secondary" sx={{ mb: 2 }}>
              Click a driver or supplier name to view detailed records.
            </Typography>
            <TableContainer>
              <Table size="small">
                <TableHead>
                  <TableRow>
                    <TableCell>Gate-In ID</TableCell>
                    <TableCell>Vehicle</TableCell>
                    <TableCell>Driver</TableCell>
                    <TableCell>Supplier</TableCell>
                    <TableCell>Material</TableCell>
                    <TableCell>Gate-In Time</TableCell>
                    <TableCell align="right">Actions</TableCell>
                  </TableRow>
                </TableHead>
                <TableBody>
                  {items.map((row) => (
                    <TableRow key={row.gate_in_id}>
                      <TableCell>{row.gate_in_id}</TableCell>
                      <TableCell>{row.vehicle_number}</TableCell>
                      <TableCell>
                        <Button
                          size="small"
                          variant="text"
                          onClick={() => openDetailDialog('driver', row.driver_name)}
                          sx={{ p: 0, minWidth: 0, textTransform: 'none' }}
                        >
                          {row.driver_name}
                        </Button>
                      </TableCell>
                      <TableCell>
                        <Button
                          size="small"
                          variant="text"
                          onClick={() => openDetailDialog('supplier', row.supplier)}
                          sx={{ p: 0, minWidth: 0, textTransform: 'none' }}
                        >
                          {row.supplier}
                        </Button>
                      </TableCell>
                      <TableCell>{row.material_type}</TableCell>
                      <TableCell>{formatDateTime(row.gate_in_time)}</TableCell>
                      <TableCell align="right">
                        <IconButton size="small" onClick={() => openEditDialog(row)}>
                          <EditIcon fontSize="small" />
                        </IconButton>
                      </TableCell>
                    </TableRow>
                  ))}
                    {items.length === 0 && (
                      <TableRow>
                        <TableCell colSpan={7} align="center">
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

      <Dialog open={editDialogOpen} onClose={closeEditDialog} fullWidth maxWidth="sm">
        <DialogTitle>Edit Gate-In Record</DialogTitle>
        <DialogContent>
          <Stack spacing={2} sx={{ pt: 1 }}>
            <TextField
              label="Vehicle Number"
              name="vehicle_number"
              value={editForm.vehicle_number}
              onChange={handleEditChange}
              required
            />
            <TextField
              label="Driver Name"
              name="driver_name"
              value={editForm.driver_name}
              onChange={handleEditChange}
              required
            />
            <TextField
              label="Supplier"
              name="supplier"
              value={editForm.supplier}
              onChange={handleEditChange}
              required
            />
            <TextField
              label="Material Type"
              name="material_type"
              value={editForm.material_type}
              onChange={handleEditChange}
              required
            />
          </Stack>
        </DialogContent>
        <DialogActions>
          <Button onClick={closeEditDialog} disabled={editLoading}>
            Cancel
          </Button>
          <Button onClick={handleEditSave} variant="contained" disabled={editLoading}>
            {editLoading ? 'Updating...' : 'Update'}
          </Button>
        </DialogActions>
      </Dialog>

      <Dialog open={detailDialogOpen} onClose={closeDetailDialog} fullWidth maxWidth="md">
        <DialogTitle>
          {detailType === 'driver' ? 'Driver Details' : 'Supplier Details'}: {detailValue}
        </DialogTitle>
        <DialogContent>
          {detailError && (
            <Alert severity="error" sx={{ mb: 2 }}>
              {detailError}
            </Alert>
          )}
          {detailLoading && (
            <Box sx={{ display: 'flex', justifyContent: 'center', py: 3 }}>
              <CircularProgress size={28} />
            </Box>
          )}
          {!detailLoading && !detailError && (
            <Stack spacing={2}>
              <Stack direction={{ xs: 'column', sm: 'row' }} spacing={2}>
                <Typography variant="body2">Total Deliveries: {detailSummary.deliveries}</Typography>
                <Typography variant="body2">Unique Vehicles: {detailSummary.uniqueVehicles}</Typography>
                <Typography variant="body2">Material Types: {detailSummary.uniqueMaterials}</Typography>
                {detailType === 'driver' ? (
                  <Typography variant="body2">Suppliers: {detailSummary.uniqueSuppliers}</Typography>
                ) : (
                  <Typography variant="body2">Drivers: {detailSummary.uniqueDrivers}</Typography>
                )}
              </Stack>

              <TableContainer>
                <Table size="small">
                  <TableHead>
                    <TableRow>
                      <TableCell>Vehicle</TableCell>
                      <TableCell>Driver</TableCell>
                      <TableCell>Supplier</TableCell>
                      <TableCell>Material</TableCell>
                      <TableCell>Gate-In Time</TableCell>
                    </TableRow>
                  </TableHead>
                  <TableBody>
                    {detailRows.map((row) => (
                      <TableRow key={row.gate_in_id}>
                        <TableCell>{row.vehicle_number}</TableCell>
                        <TableCell>{row.driver_name}</TableCell>
                        <TableCell>{row.supplier}</TableCell>
                        <TableCell>{row.material_type}</TableCell>
                        <TableCell>{formatDateTime(row.gate_in_time)}</TableCell>
                      </TableRow>
                    ))}
                    {detailRows.length === 0 && (
                      <TableRow>
                        <TableCell colSpan={5} align="center">
                          No records found
                        </TableCell>
                      </TableRow>
                    )}
                  </TableBody>
                </Table>
              </TableContainer>
            </Stack>
          )}
        </DialogContent>
        <DialogActions>
          <Button onClick={closeDetailDialog}>Close</Button>
        </DialogActions>
      </Dialog>
    </>
  );
};

export default GateInPage;
