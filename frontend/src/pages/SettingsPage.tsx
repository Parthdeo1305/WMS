import { useEffect, useState } from 'react';
import type { Dispatch, SetStateAction } from 'react';
import axios from 'axios';
import Box from '@mui/material/Box';
import Grid from '@mui/material/Grid';
import Paper from '@mui/material/Paper';
import Typography from '@mui/material/Typography';
import TextField from '@mui/material/TextField';
import Button from '@mui/material/Button';
import Stack from '@mui/material/Stack';
import Chip from '@mui/material/Chip';
import Divider from '@mui/material/Divider';
import Alert from '@mui/material/Alert';
import LocationOnOutlinedIcon from '@mui/icons-material/LocationOnOutlined';
import CategoryOutlinedIcon from '@mui/icons-material/CategoryOutlined';
import WarehouseOutlinedIcon from '@mui/icons-material/WarehouseOutlined';
import CloseIcon from '@mui/icons-material/Close';

const API_BASE = 'http://localhost:5000/api';

interface LocationItem {
  name: string;
}

interface CategoryItem {
  name: string;
}

const SettingsPage = () => {
  const [locationInput, setLocationInput] = useState('');
  const [categoryInput, setCategoryInput] = useState('');
  const [zoneInput, setZoneInput] = useState('');
  const [locations, setLocations] = useState<LocationItem[]>([]);
  const [locationsLoading, setLocationsLoading] = useState(true);
  const [locationsError, setLocationsError] = useState('');
  const [categories, setCategories] = useState<CategoryItem[]>([]);
  const [categoriesLoading, setCategoriesLoading] = useState(true);
  const [categoriesError, setCategoriesError] = useState('');
  const [zones, setZones] = useState<string[]>(['Cold Storage', 'Fast Moving']);

  useEffect(() => {
    const fetchLocations = async () => {
      setLocationsLoading(true);
      setLocationsError('');
      try {
        const res = await axios.get<LocationItem[]>(`${API_BASE}/locations`);
        setLocations(res.data);
      } catch (e) {
        console.error(e);
        setLocationsError('Failed to load locations');
      } finally {
        setLocationsLoading(false);
      }
    };
    fetchLocations();
  }, []);

  useEffect(() => {
    const fetchCategories = async () => {
      setCategoriesLoading(true);
      setCategoriesError('');
      try {
        const res = await axios.get<CategoryItem[]>(`${API_BASE}/categories`);
        setCategories(res.data);
      } catch (e) {
        console.error(e);
        setCategoriesError('Failed to load categories');
      } finally {
        setCategoriesLoading(false);
      }
    };
    fetchCategories();
  }, []);

  const addLocation = async () => {
    const trimmed = locationInput.trim();
    if (!trimmed) return;
    if (locations.some((l) => l.name === trimmed)) {
      setLocationInput('');
      return;
    }
    setLocationsError('');
    try {
      const res = await axios.post<LocationItem>(`${API_BASE}/locations`, { name: trimmed });
      setLocations((prev) => [...prev, res.data].sort((a, b) => a.name.localeCompare(b.name)));
      setLocationInput('');
    } catch (err: any) {
      setLocationsError(err?.response?.data?.message || 'Failed to add location');
    }
  };

  const removeLocation = async (name: string) => {
    setLocationsError('');
    try {
      await axios.delete(`${API_BASE}/locations/${encodeURIComponent(name)}`);
      setLocations((prev) => prev.filter((l) => l.name !== name));
    } catch (err: any) {
      setLocationsError(err?.response?.data?.message || 'Failed to delete location');
    }
  };

  const addCategory = async () => {
    const trimmed = categoryInput.trim();
    if (!trimmed) return;
    if (categories.some((c) => c.name === trimmed)) {
      setCategoryInput('');
      return;
    }
    setCategoriesError('');
    try {
      const res = await axios.post<CategoryItem>(`${API_BASE}/categories`, { name: trimmed });
      setCategories((prev) => [...prev, res.data].sort((a, b) => a.name.localeCompare(b.name)));
      setCategoryInput('');
    } catch (err: any) {
      setCategoriesError(err?.response?.data?.message || 'Failed to add category');
    }
  };

  const removeCategory = async (name: string) => {
    setCategoriesError('');
    try {
      await axios.delete(`${API_BASE}/categories/${encodeURIComponent(name)}`);
      setCategories((prev) => prev.filter((c) => c.name !== name));
    } catch (err: any) {
      setCategoriesError(err?.response?.data?.message || 'Failed to delete category');
    }
  };

  const addItem = (
    value: string,
    setter: (v: string) => void,
    list: string[],
    setList: Dispatch<SetStateAction<string[]>>
  ) => {
    const trimmed = value.trim();
    if (!trimmed) return;
    if (list.includes(trimmed)) {
      setter('');
      return;
    }
    setList([...list, trimmed]);
    setter('');
  };

  const removeItem = (
    value: string,
    list: string[],
    setList: Dispatch<SetStateAction<string[]>>
  ) => {
    setList(list.filter((item) => item !== value));
  };

  return (
    <Box>
      <Box sx={{ mb: 3 }}>
        <Typography variant="h5" sx={{ fontWeight: 700 }}>
          Settings & Master Data
        </Typography>
        <Typography variant="body2" sx={{ color: 'text.secondary' }}>
          Configure locations, item categories, and storage zones used across the system.
        </Typography>
      </Box>

      <Grid container spacing={3}>
        <Grid size={{ xs: 12, md: 4 }}>
          <Paper
            sx={{
              p: 3,
              borderRadius: 3,
              background:
                'linear-gradient(180deg, rgba(14,165,233,0.08), rgba(14,116,144,0.02))',
              border: '1px solid rgba(14,165,233,0.2)',
            }}
          >
            <Stack direction="row" spacing={1} alignItems="center" sx={{ mb: 2 }}>
              <LocationOnOutlinedIcon color="primary" />
              <Typography variant="h6">Locations</Typography>
            </Stack>
            {locationsError && (
              <Alert severity="error" sx={{ mb: 2 }} onClose={() => setLocationsError('')}>
                {locationsError}
              </Alert>
            )}
            <Stack spacing={2}>
              <TextField
                label="Add location"
                value={locationInput}
                onChange={(e) => setLocationInput(e.target.value)}
                onKeyDown={(e) => e.key === 'Enter' && (e.preventDefault(), addLocation())}
                size="small"
                placeholder="e.g. A1, LOC-001"
              />
              <Button
                variant="contained"
                onClick={addLocation}
                disabled={locationsLoading || !locationInput.trim()}
              >
                Add Location
              </Button>
              <Divider />
              {locationsLoading ? (
                <Typography variant="body2" color="text.secondary">
                  Loading locations…
                </Typography>
              ) : (
                <Stack direction="row" spacing={1} flexWrap="wrap" useFlexGap>
                  {locations.map((loc) => (
                    <Chip
                      key={loc.name}
                      label={loc.name}
                      onDelete={() => removeLocation(loc.name)}
                      deleteIcon={<CloseIcon />}
                      sx={{ mb: 1 }}
                    />
                  ))}
                  {locations.length === 0 && (
                    <Typography variant="body2" color="text.secondary">
                      No locations added yet. Add locations here to use them in Inventory and Shipments.
                    </Typography>
                  )}
                </Stack>
              )}
            </Stack>
          </Paper>
        </Grid>

        <Grid size={{ xs: 12, md: 4 }}>
          <Paper
            sx={{
              p: 3,
              borderRadius: 3,
              background: 'linear-gradient(180deg, rgba(16,185,129,0.1), rgba(16,185,129,0))',
              border: '1px solid rgba(16,185,129,0.2)',
            }}
          >
            <Stack direction="row" spacing={1} alignItems="center" sx={{ mb: 2 }}>
              <CategoryOutlinedIcon sx={{ color: '#10b981' }} />
              <Typography variant="h6">Item Categories</Typography>
            </Stack>
            {categoriesError && (
              <Alert severity="error" sx={{ mb: 2 }} onClose={() => setCategoriesError('')}>
                {categoriesError}
              </Alert>
            )}
            <Stack spacing={2}>
              <TextField
                label="Add category"
                value={categoryInput}
                onChange={(e) => setCategoryInput(e.target.value)}
                onKeyDown={(e) => e.key === 'Enter' && (e.preventDefault(), addCategory())}
                size="small"
                placeholder="e.g. Electronics, Furniture"
              />
              <Button
                variant="contained"
                sx={{
                  bgcolor: '#10b981',
                  '&:hover': { bgcolor: '#34d399' },
                }}
                onClick={addCategory}
                disabled={categoriesLoading || !categoryInput.trim()}
              >
                Add Category
              </Button>
              <Divider />
              {categoriesLoading ? (
                <Typography variant="body2" color="text.secondary">
                  Loading categories…
                </Typography>
              ) : (
                <Stack direction="row" spacing={1} flexWrap="wrap" useFlexGap>
                  {categories.map((cat) => (
                    <Chip
                      key={cat.name}
                      label={cat.name}
                      onDelete={() => removeCategory(cat.name)}
                      deleteIcon={<CloseIcon />}
                      sx={{ mb: 1 }}
                    />
                  ))}
                  {categories.length === 0 && (
                    <Typography variant="body2" color="text.secondary">
                      No categories added yet. Add categories here to use them in Inventory.
                    </Typography>
                  )}
                </Stack>
              )}
            </Stack>
          </Paper>
        </Grid>

        <Grid size={{ xs: 12, md: 4 }}>
          <Paper
            sx={{
              p: 3,
              borderRadius: 3,
              background: 'linear-gradient(180deg, rgba(59,130,246,0.1), rgba(59,130,246,0))',
              border: '1px solid rgba(59,130,246,0.2)',
            }}
          >
            <Stack direction="row" spacing={1} alignItems="center" sx={{ mb: 2 }}>
              <WarehouseOutlinedIcon sx={{ color: '#3b82f6' }} />
              <Typography variant="h6">Storage Zones</Typography>
            </Stack>
            <Stack spacing={2}>
              <TextField
                label="Add storage zone"
                value={zoneInput}
                onChange={(e) => setZoneInput(e.target.value)}
                size="small"
              />
              <Button
                variant="contained"
                sx={{
                  bgcolor: '#3b82f6',
                  '&:hover': { bgcolor: '#60a5fa' },
                }}
                onClick={() => addItem(zoneInput, setZoneInput, zones, setZones)}
              >
                Add Zone
              </Button>
              <Divider />
              <Stack direction="row" spacing={1} flexWrap="wrap" useFlexGap>
                {zones.map((zone) => (
                  <Chip
                    key={zone}
                    label={zone}
                    onDelete={() => removeItem(zone, zones, setZones)}
                    deleteIcon={<CloseIcon />}
                    sx={{ mb: 1 }}
                  />
                ))}
                {zones.length === 0 && (
                  <Typography variant="body2" color="text.secondary">
                    No zones added yet.
                  </Typography>
                )}
              </Stack>
            </Stack>
          </Paper>
        </Grid>
      </Grid>
    </Box>
  );
};

export default SettingsPage;
