import { useEffect, useState } from 'react';
import axios from 'axios';
import { Link as RouterLink, useNavigate } from 'react-router-dom';
import Box from '@mui/material/Box';
import Button from '@mui/material/Button';
import Chip from '@mui/material/Chip';
import Paper from '@mui/material/Paper';
import Stack from '@mui/material/Stack';
import TextField from '@mui/material/TextField';
import Typography from '@mui/material/Typography';
import Table from '@mui/material/Table';
import TableBody from '@mui/material/TableBody';
import TableCell from '@mui/material/TableCell';
import TableContainer from '@mui/material/TableContainer';
import TableHead from '@mui/material/TableHead';
import TableRow from '@mui/material/TableRow';
import TablePagination from '@mui/material/TablePagination';
import Alert from '@mui/material/Alert';
import SearchOutlinedIcon from '@mui/icons-material/SearchOutlined';
import AddOutlinedIcon from '@mui/icons-material/AddOutlined';
import { alpha } from '@mui/material/styles';

const API_BASE = 'http://localhost:5000/api';

interface OutboundOrderRow {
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
}

const statusChip = (status: string) => {
  const normalized = String(status || '').toLowerCase();
  if (normalized === 'dispatched') return <Chip size="small" label="Dispatched" color="success" />;
  if (normalized === 'cancelled') return <Chip size="small" label="Cancelled" color="default" />;
  if (normalized === 'allocated') return <Chip size="small" label="Allocated" color="info" />;
  return <Chip size="small" label={status || 'Created'} color="warning" />;
};

const OutboundDashboardPage = () => {
  const navigate = useNavigate();
  const [items, setItems] = useState<OutboundOrderRow[]>([]);
  const [search, setSearch] = useState('');
  const [page, setPage] = useState(0);
  const [rowsPerPage, setRowsPerPage] = useState(10);
  const [total, setTotal] = useState(0);
  const [error, setError] = useState('');

  const fetchData = async (pageIndex = page, pageSize = rowsPerPage) => {
    try {
      setError('');
      const res = await axios.get(`${API_BASE}/outbound`, {
        params: {
          search: search || undefined,
          page: pageIndex + 1,
          pageSize,
        },
      });
      const data = res?.data;
      setItems(Array.isArray(data?.items) ? data.items : []);
      setTotal(Number(data?.total) || 0);
    } catch (e) {
      console.error(e);
      setError('Failed to load outbound orders');
      setItems([]);
      setTotal(0);
    }
  };

  useEffect(() => {
    fetchData();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const handleSearch = (e: React.FormEvent) => {
    e.preventDefault();
    setPage(0);
    fetchData(0, rowsPerPage);
  };

  const handleChangePage = (_event: unknown, newPage: number) => {
    setPage(newPage);
    fetchData(newPage, rowsPerPage);
  };

  const handleChangeRowsPerPage = (event: React.ChangeEvent<HTMLInputElement>) => {
    const next = parseInt(event.target.value, 10);
    setRowsPerPage(next);
    setPage(0);
    fetchData(0, next);
  };

  return (
    <Box>
      <Stack
        direction={{ xs: 'column', sm: 'row' }}
        spacing={2}
        sx={{ mb: 2 }}
        alignItems={{ sm: 'center' }}
        justifyContent="space-between"
      >
        <Box>
          <Typography variant="h5">Outbound</Typography>
          <Typography variant="body2" sx={{ opacity: 0.75 }}>
            FIFO dispatch orders with batch-level allocations
          </Typography>
        </Box>
        <Button
          component={RouterLink}
          to="/outbound/new"
          variant="contained"
          startIcon={<AddOutlinedIcon />}
          sx={{
            background: 'linear-gradient(135deg, #0ea5e9, #10b981)',
            boxShadow: '0 10px 24px rgba(16,185,129,0.2)',
          }}
        >
          Create Order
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
        <Stack
          direction={{ xs: 'column', sm: 'row' }}
          spacing={2}
          sx={{ mb: 2 }}
          component="form"
          onSubmit={handleSearch}
        >
          <TextField
            label="Search order, customer, product, reference, status"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            fullWidth
          />
          <Button type="submit" variant="outlined" startIcon={<SearchOutlinedIcon />}>
            Search
          </Button>
        </Stack>

        {error && (
          <Alert severity="error" sx={{ mb: 2 }}>
            {error}
          </Alert>
        )}

        <TableContainer>
          <Table size="small">
            <TableHead>
              <TableRow>
                <TableCell>Order #</TableCell>
                <TableCell>Customer</TableCell>
                <TableCell>Dispatch</TableCell>
                <TableCell>Product</TableCell>
                <TableCell>Qty</TableCell>
                <TableCell>Status</TableCell>
                <TableCell>Created</TableCell>
              </TableRow>
            </TableHead>
            <TableBody>
              {items.map((row) => (
                <TableRow
                  key={row.outbound_id}
                  hover
                  sx={{ cursor: 'pointer' }}
                  onClick={() => navigate(`/outbound/${row.outbound_id}`)}
                >
                  <TableCell>{row.order_number || row.outbound_id}</TableCell>
                  <TableCell>{row.customer_name || '—'}</TableCell>
                  <TableCell>
                    {row.dispatch_date
                      ? new Date(row.dispatch_date).toLocaleDateString()
                      : '—'}
                  </TableCell>
                  <TableCell>{row.product_name}</TableCell>
                  <TableCell>{row.requested_quantity}</TableCell>
                  <TableCell>{statusChip(row.status)}</TableCell>
                  <TableCell>
                    {new Date(row.created_at).toLocaleString(undefined, {
                      dateStyle: 'short',
                      timeStyle: 'short',
                    })}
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
    </Box>
  );
};

export default OutboundDashboardPage;
