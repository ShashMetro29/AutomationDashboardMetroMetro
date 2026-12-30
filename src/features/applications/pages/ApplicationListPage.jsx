import { useEffect, useMemo, useState } from "react";
import {
  Alert,
  Box,
  Button,
  Card,
  CardContent,
  Chip,
  CircularProgress,
  Dialog,
  DialogActions,
  DialogContent,
  DialogTitle,
  FormControl,
  Grid,
  IconButton,
  InputAdornment,
  InputLabel,
  Link,
  MenuItem,
  Select,
  Stack,
  TextField,
  Typography,
} from "@mui/material";
import {
  Add,
  Apps,
  Business,
  DescriptionOutlined,
  OpenInNew,
  Search,
} from "@mui/icons-material";
import { useNavigate, useParams } from "react-router-dom";

import { countries } from "../../../data/dummyData";
import { getCountryIdFromSession, getStoredAuthSession } from "../../../services/authService";
import {
  createApplication,
  getApplicationsByCountry,
} from "../../../services/applicationService";
import { buildApplicationCreatePayload } from "../utils/applicationPayloads";
import { getHealthStatusMeta, summarizeApplicationHealth } from "../utils/health";

const normalizeApplication = (application) => ({
  ...application,
  id: application.id ?? application.applicationId,
  countryId: Number(application.country_id ?? application.countryId ?? 0),
  ownerTeam: application.owner_team ?? application.ownerTeam ?? application.owner ?? "Operations",
  documentationUrl: application.documentation_url ?? application.documentationUrl ?? "",
  environments: Array.isArray(application.environments) ? application.environments : [],
  isActive: application.is_active ?? application.isActive ?? true,
});

function ApplicationListPage() {
  const navigate = useNavigate();
  const { countryId } = useParams();
  const session = getStoredAuthSession();

  const [applications, setApplications] = useState([]);
  const [search, setSearch] = useState("");
  const [statusFilter, setStatusFilter] = useState("ALL");
  const [dialogOpen, setDialogOpen] = useState(false);
  const [loading, setLoading] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [errorMessage, setErrorMessage] = useState("");
  const [successMessage, setSuccessMessage] = useState("");
  const [formData, setFormData] = useState({
    countryId: "",
    name: "",
    code: "",
    description: "",
    ownerTeam: "",
    documentationUrl: "",
  });

  const rawCountryId =
    countryId && countryId !== "all" && countryId !== "ALL"
      ? countryId
      : getCountryIdFromSession(session);

  const resolvedCountryId = Number(rawCountryId);
  const hasResolvedCountry = Number.isFinite(resolvedCountryId) && resolvedCountryId > 0;

  const selectedCountry =
    (typeof session?.country === "object" && session.country?.name) ||
    countries.find((country) => String(country.id) === String(resolvedCountryId))?.name ||
    "Country";

  const fetchApplications = async () => {
    if (!hasResolvedCountry) {
      setApplications([]);
      return;
    }

    setLoading(true);
    setErrorMessage("");

    try {
      const response = await getApplicationsByCountry(resolvedCountryId);
      const normalized = Array.isArray(response)
        ? response.map((application) => normalizeApplication(application))
        : [];

      setApplications(normalized);
    } catch (error) {
      setErrorMessage(
        error?.response?.data?.message || "Unable to load applications for this country."
      );
      setApplications([]);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchApplications();
  }, [resolvedCountryId]);

  useEffect(() => {
    setFormData((prev) => ({
      ...prev,
      countryId: hasResolvedCountry ? String(resolvedCountryId) : "",
    }));
  }, [hasResolvedCountry, resolvedCountryId]);

  const filteredApplications = useMemo(() => {
    return applications.filter((application) => {
      const countryMatches = !countryId || Number(application.countryId) === resolvedCountryId;
      const appName = String(application.name || "").toLowerCase();
      const ownerName = String(application.ownerTeam || "").toLowerCase();
      const searchText = search.toLowerCase();
      const searchMatches = appName.includes(searchText) || ownerName.includes(searchText);
      const healthStatus = summarizeApplicationHealth(application).status;
      const statusMatches = statusFilter === "ALL" || healthStatus === statusFilter;

      return countryMatches && searchMatches && statusMatches;
    });
  }, [applications, countryId, resolvedCountryId, search, statusFilter]);

  const handleMainFieldChange = (event) => {
    const { name, value } = event.target;
    setFormData((prev) => ({
      ...prev,
      [name]: value,
    }));
  };

  const resetForm = () => {
    setFormData({
      countryId: resolvedCountryId ? String(resolvedCountryId) : "",
      name: "",
      code: "",
      description: "",
      ownerTeam: "",
      documentationUrl: "",
    });
  };

  const handleApplicationSubmit = async (event) => {
    event.preventDefault();

    if (!resolvedCountryId) {
      setErrorMessage("No country is linked to this user. Please log in again.");
      return;
    }

    const trimmedName = formData.name.trim();
    const trimmedCode = formData.code.trim();
    const trimmedDescription = formData.description.trim();
    const trimmedOwnerTeam = formData.ownerTeam.trim();
    const trimmedDocumentation = formData.documentationUrl.trim();

    if (!trimmedName || !trimmedCode || !trimmedDescription || !trimmedOwnerTeam || !trimmedDocumentation) {
      setErrorMessage("Please fill in all application details before creating this record.");
      return;
    }

    setSubmitting(true);
    setErrorMessage("");
    setSuccessMessage("");

    try {
      const applicationPayload = buildApplicationCreatePayload({
        countryId: resolvedCountryId,
        name: trimmedName,
        code: trimmedCode,
        description: trimmedDescription,
        ownerTeam: trimmedOwnerTeam,
        documentationUrl: trimmedDocumentation,
      });

      const createdApplication = await createApplication(applicationPayload);
      const applicationId = createdApplication?.id ?? createdApplication?.applicationId ?? createdApplication?.data?.id;

      if (!applicationId) {
        throw new Error("Application was created without a valid identifier.");
      }

      setSuccessMessage("Application created successfully. Add environments and components from the application details page.");
      setDialogOpen(false);
      resetForm();
      await fetchApplications();
    } catch (error) {
      setErrorMessage(
        error?.response?.data?.message ||
          error?.message ||
          "Unable to create the application. Please review the values and try again."
      );
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <Box sx={{ pb: 4 }}>
      <Stack direction={{ xs: "column", md: "row" }} justifyContent="space-between" alignItems={{ xs: "flex-start", md: "center" }} spacing={2} sx={{ mb: 3 }}>
        <Box>
          <Typography variant="h4" fontWeight={800}>
            {selectedCountry ? `${selectedCountry} Applications` : "Applications"}
          </Typography>
          <Typography variant="body2" color="text.secondary" sx={{ mt: 0.6 }}>
            Country-scoped application inventory and environment health overview.
          </Typography>
        </Box>

        <Button variant="contained" size="large" startIcon={<Add />} onClick={() => setDialogOpen(true)}>
          New application
        </Button>
      </Stack>

      {errorMessage ? (
        <Alert severity="error" sx={{ mb: 2, borderRadius: 2 }}>
          {errorMessage}
        </Alert>
      ) : null}

      {successMessage ? (
        <Alert severity="success" sx={{ mb: 2, borderRadius: 2 }}>
          {successMessage}
        </Alert>
      ) : null}

      <Card sx={{ p: 2.2, mb: 3, borderRadius: 3, boxShadow: "0 12px 26px rgba(15, 23, 42, 0.04)" }}>
        <Stack direction={{ xs: "column", md: "row" }} spacing={2}>
          <TextField
            fullWidth
            size="small"
            placeholder="Search application or team name"
            value={search}
            onChange={(event) => setSearch(event.target.value)}
            InputProps={{
              startAdornment: (
                <InputAdornment position="start">
                  <Search fontSize="small" />
                </InputAdornment>
              ),
            }}
          />

          <FormControl size="small" sx={{ minWidth: 190 }}>
            <InputLabel>Status</InputLabel>
            <Select label="Status" value={statusFilter} onChange={(event) => setStatusFilter(event.target.value)}>
              <MenuItem value="ALL">All statuses</MenuItem>
              <MenuItem value="UP">Healthy</MenuItem>
              <MenuItem value="DEGRADED">Degraded</MenuItem>
              <MenuItem value="DOWN">Down</MenuItem>
            </Select>
          </FormControl>
        </Stack>
      </Card>

      {loading ? (
        <Box sx={{ py: 8, display: "flex", justifyContent: "center" }}>
          <CircularProgress />
        </Box>
      ) : (
        <Grid container spacing={2.5}>
          {filteredApplications.map((application) => {
            const componentCount = (application.environments || []).reduce(
              (total, environment) => total + (environment.components || []).length,
              0
            );
            const environmentCount = (application.environments || []).length;
            const healthSummary = summarizeApplicationHealth(application);
            const healthMeta = getHealthStatusMeta(healthSummary.status);
            const activeStatus = application.isActive ? "ACTIVE" : "INACTIVE";

            return (
              <Grid key={application.id} size={{ xs: 12, xl: 6 }}>
                <Card sx={{ height: "100%", borderRadius: 3, overflow: "hidden", boxShadow: "0 18px 34px rgba(15, 23, 42, 0.08)", border: "1px solid rgba(148, 163, 184, 0.2)" }}>
                  <CardContent sx={{ p: 2.6 }}>
                    <Stack direction={{ xs: "column", sm: "row" }} justifyContent="space-between" spacing={2}>
                      <Stack direction="row" spacing={2} alignItems="center">
                        <Box sx={{ width: 52, height: 52, borderRadius: 3, background: "linear-gradient(135deg, #1769aa 0%, #42a5f5 100%)", display: "grid", placeItems: "center", color: "#fff" }}>
                          <Apps />
                        </Box>

                        <Box>
                          <Typography
                            variant="h6"
                            fontWeight={800}
                            sx={{ cursor: "pointer" }}
                            onClick={() => navigate(`/applications/${application.id}?countryId=${resolvedCountryId}`)}
                          >
                            {application.name}
                          </Typography>
                          <Typography variant="body2" color="text.secondary">
                            {application.ownerTeam}
                          </Typography>
                        </Box>
                      </Stack>

                      <Stack direction="row" spacing={1} alignItems="center" flexWrap="wrap" justifyContent="flex-end">
                        <Chip
                          label={healthMeta.label}
                          color={healthMeta.color}
                          size="small"
                          sx={{
                            backgroundColor: healthMeta.backgroundColor,
                            color: healthMeta.textColor,
                            fontWeight: 700,
                          }}
                        />
                        <Chip label={activeStatus} color={application.isActive ? "success" : "default"} size="small" />
                        <IconButton
                          color="primary"
                          onClick={() => navigate(`/applications/${application.id}?countryId=${resolvedCountryId}`)}
                          aria-label="Open application details"
                        >
                          <OpenInNew />
                        </IconButton>
                      </Stack>
                    </Stack>

                    <Typography variant="body2" color="text.secondary" sx={{ mt: 2.2, minHeight: 42 }}>
                      {healthSummary.message || application.description || "No description provided."}
                    </Typography>

                    <Grid container spacing={2} sx={{ mt: 0.2 }}>
                      <Grid size={{ xs: 12, sm: 6 }}>
                        <Box sx={{ p: 1.4, borderRadius: 2, backgroundColor: "rgba(25, 118, 210, 0.05)", border: "1px solid rgba(25,118,210,0.12)" }}>
                          <Stack direction="row" spacing={1} alignItems="center">
                            <Business fontSize="small" color="primary" />
                            <Typography variant="caption" color="text.secondary">Code</Typography>
                          </Stack>
                          <Typography variant="subtitle2" sx={{ mt: 0.6 }}>
                            {application.code || "-"}
                          </Typography>
                        </Box>
                      </Grid>

                      <Grid size={{ xs: 12, sm: 6 }}>
                        <Box sx={{ p: 1.4, borderRadius: 2, backgroundColor: "rgba(76, 175, 80, 0.06)", border: "1px solid rgba(76,175,80,0.12)" }}>
                          <Stack direction="row" spacing={1} alignItems="center">
                            <DescriptionOutlined fontSize="small" color="success" />
                            <Typography variant="caption" color="text.secondary">Environment health</Typography>
                          </Stack>
                          <Typography variant="subtitle2" sx={{ mt: 0.6 }}>
                            {environmentCount} configured · {healthSummary.healthyEnvironmentCount}/{environmentCount} healthy
                          </Typography>
                        </Box>
                      </Grid>
                    </Grid>

                    <Stack direction={{ xs: "column", sm: "row" }} justifyContent="space-between" alignItems={{ xs: "flex-start", sm: "center" }} spacing={1} sx={{ mt: 2.2 }}>
                      <Typography variant="body2" color="text.secondary">
                        Components: <strong>{componentCount}</strong>
                      </Typography>

                      {application.documentationUrl ? (
                        <Link href={application.documentationUrl} target="_blank" rel="noreferrer" underline="hover" sx={{ fontSize: 13 }}>
                          View documentation
                        </Link>
                      ) : (
                        <Typography variant="body2" color="text.secondary">
                          No docs link
                        </Typography>
                      )}
                    </Stack>
                  </CardContent>
                </Card>
              </Grid>
            );
          })}
        </Grid>
      )}

      {!loading && filteredApplications.length === 0 && (
        <Card sx={{ p: 4, textAlign: "center", borderRadius: 3, border: "1px dashed rgba(148,163,184,0.6)" }}>
          <Typography variant="h6" fontWeight={700}>No applications found</Typography>
          <Typography variant="body2" color="text.secondary" sx={{ mt: 1 }}>
            Create the first application for this country using the button above.
          </Typography>
        </Card>
      )}

      <Dialog open={dialogOpen} onClose={() => setDialogOpen(false)} fullWidth maxWidth="md">
        <DialogTitle sx={{ pb: 1.5 }}>Create application</DialogTitle>

        <DialogContent>
          <Box component="form" id="create-application-form" onSubmit={handleApplicationSubmit} noValidate>
            <Stack spacing={2.5} sx={{ mt: 1 }}>
              <Box sx={{ p: 1.5, borderRadius: 2, backgroundColor: "rgba(25, 118, 210, 0.04)", border: "1px solid rgba(25,118,210,0.12)" }}>
                <Typography variant="caption" color="text.secondary" sx={{ display: "block", mb: 1 }}>
                  Create the application record first. After that, add the environment and component records from the details page using the dedicated actions.
                </Typography>
              </Box>

              <Stack direction={{ xs: "column", md: "row" }} spacing={2}>
                <TextField label="Application name" name="name" value={formData.name} onChange={handleMainFieldChange} fullWidth required />
                <TextField label="Application code" name="code" value={formData.code} onChange={handleMainFieldChange} fullWidth required />
              </Stack>

              <TextField label="Description" name="description" value={formData.description} onChange={handleMainFieldChange} fullWidth multiline rows={3} required />

              <Stack direction={{ xs: "column", md: "row" }} spacing={2}>
                <TextField label="Owner team" name="ownerTeam" value={formData.ownerTeam} onChange={handleMainFieldChange} fullWidth required />
                <TextField label="Documentation URL" name="documentationUrl" value={formData.documentationUrl} onChange={handleMainFieldChange} fullWidth required />
              </Stack>
            </Stack>
          </Box>
        </DialogContent>

        <DialogActions sx={{ px: 3, pb: 2.5 }}>
          <Button onClick={() => setDialogOpen(false)} disabled={submitting}>
            Cancel
          </Button>
          <Button type="submit" form="create-application-form" variant="contained" disabled={submitting}>
            {submitting ? <CircularProgress size={18} color="inherit" /> : "Create application"}
          </Button>
        </DialogActions>
      </Dialog>
    </Box>
  );
}

export default ApplicationListPage;
