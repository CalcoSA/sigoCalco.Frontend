import { Alert, Box, Button, Checkbox, Chip, CircularProgress, Container, FormControl, InputAdornment, InputLabel, ListItemText, MenuItem, Paper, Select, Table, TableBody, TableCell, TableContainer, TableHead, TableRow, TextField, Typography, } from "@mui/material";
import { ResponseModal, type ResponseModalData, } from "../../components/common/ResponseModal";
import AdminPanelSettingsOutlinedIcon from "@mui/icons-material/AdminPanelSettingsOutlined";
import type { LibraryPermissionRoles } from "../../models/library-permission.model";
import { libraryPermissionService } from "../../services/libraryPermissionService";
import SecurityOutlinedIcon from "@mui/icons-material/SecurityOutlined";
import CloseOutlinedIcon from "@mui/icons-material/CloseOutlined";
import LockOutlinedIcon from "@mui/icons-material/LockOutlined";
import EditOutlinedIcon from "@mui/icons-material/EditOutlined";
import SaveOutlinedIcon from "@mui/icons-material/SaveOutlined";
import InfoOutlinedIcon from "@mui/icons-material/InfoOutlined";
import { getErrorMessage } from "../../services/errorService";
import { useEffect, useMemo, useRef, useState } from "react";
import { roleService } from "../../services/roleService";
import type { Role } from "../../models/role.model";

const DARK = "#4B2E1F";
const BORDER = "#E0CDBB";
const PAPER = "#FFFDF8";

const outlinedButtonSx = {
  borderColor: "#8B6A55",
  color: DARK,
  bgcolor: PAPER,
  borderRadius: "13px",
  textTransform: "none" as const,
  fontWeight: 600,
  "&:hover": { borderColor: DARK, bgcolor: "#F7E8D8" },
};

const containedButtonSx = {
  bgcolor: DARK,
  color: "#FFFFFF",
  borderRadius: "13px",
  textTransform: "none" as const,
  fontWeight: 700,
  "&:hover": { bgcolor: "#3A2318" },
};

export function LibraryPermissionsPage() {  
  
  const [selectedPermissionId, setSelectedPermissionId] = useState<number | null>(null);  
  const [responseModal, setResponseModal] = useState<ResponseModalData | null>(null);
  const [permissions, setPermissions] = useState<LibraryPermissionRoles[]>([]);
  const [selectedRoleIds, setSelectedRoleIds] = useState<number[]>([]);
  const formRef = useRef<HTMLDivElement | null>(null);
  const [roles, setRoles] = useState<Role[]>([]);

  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);

  const [loadError, setLoadError] = useState("");
  const [formError, setFormError] = useState("");  

  useEffect(() => {
    let active = true;

    async function loadData() {
      setLoading(true);
      setLoadError("");

      try {
        const [permissionsResponse, rolesResponse] = await Promise.all([libraryPermissionService.getRoles(), roleService.getAll(),]);

        if (!permissionsResponse.isSuccess || !Array.isArray(permissionsResponse.result)) {
          throw new Error(permissionsResponse.message || "No fue posible consultar los permisos de Biblioteca.");
        }
        if (!rolesResponse.isSuccess || !Array.isArray(rolesResponse.result)) {
          throw new Error(rolesResponse.message || "No fue posible consultar los roles.");
        }
        if (!active) return;

        setPermissions(permissionsResponse.result);
        setRoles(rolesResponse.result);
      } catch (error) {
        if (active) setLoadError(getErrorMessage(error));
      } finally {
        if (active) setLoading(false);
      }
    }

    void loadData();
    return () => { active = false; };
  }, []);

  const sortedRoles = useMemo(
    () => [...roles].sort((a, b) => a.nameRole.localeCompare(b.nameRole, "es")),
    [roles]
  );

  const sortedPermissions = useMemo(
    () => [...permissions].sort((a, b) => a.permission_id - b.permission_id),
    [permissions]
  );

  const selectedPermission = permissions.find((permission) => permission.permission_id === selectedPermissionId) ?? null;
  const unknownRoleIds = selectedRoleIds.filter((id) => !roles.some((role) => role.idRole === id));

  const roleName = (id: number) =>
    roles.find((role) => role.idRole === id)?.nameRole ?? `Rol ID ${id} (no disponible)`;

  const handleSelectPermission = (permission: LibraryPermissionRoles) => {
    if (saving) return;

    setSelectedPermissionId(permission.permission_id);
    setSelectedRoleIds([...permission.role_ids]);
    setFormError("");

    formRef.current?.scrollIntoView({ behavior: "smooth", block: "start" });
  };

  const handleCancel = () => {
    if (saving) return;

    setSelectedPermissionId(null);
    setSelectedRoleIds([]);
    setFormError("");
  };

  const handleSave = async () => {
    if (!selectedPermission || loading || saving || loadError) return;

    setSaving(true);
    setFormError("");

    try {
      const response = await libraryPermissionService.updateRoles(selectedPermission.permission_id, { role_ids: selectedRoleIds });

      if (!response.isSuccess || !response.result || response.result.permission_id !== selectedPermission.permission_id || !Array.isArray(response.result.role_ids)) {
        throw new Error(response.message || "No fue posible actualizar los roles del permiso.");
      }

      const updated = response.result;

      setPermissions((current) =>
        current.map((permission) =>
          permission.permission_id === updated.permission_id
            ? { ...permission, role_ids: [...updated.role_ids] }
            : permission
        )
      );

      setSelectedRoleIds([...updated.role_ids]);
      setResponseModal({ type: "success", title: "Permiso actualizado", message: response.message || "Roles asociados al permiso actualizados correctamente.", });
    } catch (error) {
      setFormError(getErrorMessage(error));
    } finally {
      setSaving(false);
    }
  };

  const renderUpdateButton = (permission: LibraryPermissionRoles) => (
    <Button type="button" variant="outlined" size="small" startIcon={<EditOutlinedIcon />} onClick={() => handleSelectPermission(permission)} disabled={loading || saving || Boolean(loadError)} sx={{ ...outlinedButtonSx, px: 2, whiteSpace: "nowrap" }}>
      Actualizar
    </Button>
  );

  const renderAssignedRoles = (permission: LibraryPermissionRoles) => {
    if (permission.role_ids.length === 0) {
      return (
        <Chip size="small" label="Sin roles asignados" sx={{ bgcolor: "#FFF4E5", color: "#9A5915", fontWeight: 600 }} />
      );
    }

    return (
      <Box sx={{ display: "flex", flexWrap: "wrap", gap: 0.7, alignItems: "center" }}>
        {permission.role_ids.map((id) => (
          <Chip key={id} size="small" label={roleName(id)} sx={{ bgcolor: "#E8F5E9", color: "#2E7D32", fontWeight: 600, maxWidth: "100%", "& .MuiChip-label": { overflow: "hidden", textOverflow: "ellipsis" },}} />
        ))}
      </Box>
    );
  };

  return (
    <Container maxWidth={false} sx={{ width: "100%", maxWidth: 960, mx: "auto", px: { xs: 2, sm: 3 }, pb: 3 }}>
      <Box sx={{ display: "flex", alignItems: "center", gap: 1.3, mb: 3 }}>
        <SecurityOutlinedIcon sx={{ color: DARK, fontSize: { xs: 28, sm: 32 } }} />
        <Typography component="h1" sx={{ color: DARK, fontWeight: 750, fontSize: { xs: 24, sm: 28 } }}>
          Permisos de Biblioteca
        </Typography>
      </Box>
      {loadError &&
        <Alert severity="error" sx={{ mb: 3, borderRadius: 2 }}>
          {loadError}
        </Alert>
      }
      <Paper ref={formRef} elevation={0} sx={{ border: `1px solid ${BORDER}`, bgcolor: PAPER, borderRadius: 3, p: { xs: 2, sm: 3 }, mb: 3, scrollMarginTop: 16 }}>
        <Typography sx={{ color: DARK, fontWeight: 800, fontSize: { xs: 17, sm: 19 }, mb: 2.5 }}>
          Permisos Biblioteca
        </Typography>
        {formError &&
          <Alert severity="warning" sx={{ mb: 2, borderRadius: 2 }}>
            {formError}
          </Alert>
        }
        <Box component="form" noValidate onSubmit={(event) => { event.preventDefault(); void handleSave(); }}>
          <Box sx={{ display: "grid", gridTemplateColumns: { xs: "minmax(0, 1fr)", md: "minmax(0, 1fr) minmax(0, 1.2fr)" }, gap: 2, alignItems: "start", }}>
            <TextField
              label="Nombre del permiso"
              fullWidth
              value={selectedPermission?.permission_name ?? ""}
              disabled={!selectedPermission || saving}
              sx={{ "& .MuiOutlinedInput-root": { borderRadius: "13px" } }}
              slotProps={{
                input: {
                  readOnly: true,
                  startAdornment: (
                    <InputAdornment position="start">
                      <LockOutlinedIcon sx={{ color: "#8B6A55" }} />
                    </InputAdornment>
                  ),
                },
              }}
            />
            <FormControl fullWidth disabled={!selectedPermission || loading || saving || Boolean(loadError)}>
              <InputLabel id="library-permission-roles-label" shrink>Roles autorizados</InputLabel>
              <Select<number[]>
                labelId="library-permission-roles-label"
                label="Roles autorizados"
                multiple
                displayEmpty
                value={selectedRoleIds}
                onChange={(event) => {
                  const value = event.target.value;
                  const ids = typeof value === "string" ? value.split(",").map(Number) : value;
                  setSelectedRoleIds([...new Set(ids)]);
                  setFormError("");
                }}
                startAdornment={
                  <InputAdornment position="start">
                    <AdminPanelSettingsOutlinedIcon sx={{ color: "#8B6A55", ml: 1 }} />
                  </InputAdornment>
                }
                renderValue={(ids) => (
                  <Typography component="span" sx={{ display: "block", overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap", color: ids.length ? DARK : "#7A6252", }}>
                    {ids.length ? ids.map(roleName).join(", ") : "Ningún rol seleccionado"}
                  </Typography>
                )}
                sx={{ borderRadius: "13px" }}
                MenuProps={{ slotProps: { paper: { sx: { maxHeight: 350 } } } }}
              >
                {sortedRoles.map((role) => {
                  const checked = selectedRoleIds.includes(role.idRole);
                  return (
                    <MenuItem key={role.idRole} value={role.idRole} disabled={role.statusRole !== 1 && !checked}>
                      <Checkbox size="small" checked={checked} sx={{ color: "#8B6A55", "&.Mui-checked": { color: DARK } }} />
                      <ListItemText primary={role.nameRole} secondary={role.statusRole !== 1 ? "Rol inactivo" : undefined} />
                    </MenuItem>
                  );
                })}
                {unknownRoleIds.map((id) => (
                  <MenuItem key={`unknown-${id}`} value={id}>
                    <Checkbox size="small" checked sx={{ "&.Mui-checked": { color: DARK } }} />
                    <ListItemText primary={`Rol ID ${id}`} secondary="No disponible en el catálogo actual" />
                  </MenuItem>
                ))}
              </Select>
            </FormControl>
          </Box>
          <Box sx={{ display: "flex", justifyContent: "flex-end", flexWrap: "wrap", gap: 1.5, mt: 3 }}>
            <Button
              type="button"
              variant="outlined"
              startIcon={<CloseOutlinedIcon />}
              disabled={!selectedPermission || saving}
              onClick={handleCancel}
              sx={outlinedButtonSx}
            >
              Cancelar
            </Button>
            <Button
              type="submit"
              variant="contained"
              disabled={!selectedPermission || saving || loading || Boolean(loadError)}
              startIcon={saving ? <CircularProgress size={17} color="inherit" /> : <SaveOutlinedIcon />}
              sx={containedButtonSx}
            >
              {saving ? "Actualizando..." : "Actualizar permiso"}
            </Button>
          </Box>
        </Box>
      </Paper>
      <Paper elevation={0} sx={{ bgcolor: PAPER, border: `1px solid ${BORDER}`, borderRadius: 3, overflow: "hidden" }}>
        <TableContainer sx={{ display: { xs: "none", md: "block" } }}>
          <Table>
            <TableHead>
              <TableRow sx={{ bgcolor: "#F7E8D8" }}>
                <TableCell sx={{ fontWeight: 800, color: DARK }}>
                  Nombre del permiso
                </TableCell>
                <TableCell sx={{ fontWeight: 800, color: DARK }}>
                  Roles autorizados
                </TableCell>
                <TableCell align="right" sx={{ fontWeight: 800, color: DARK }}>
                  Acciones
                </TableCell>
              </TableRow>
            </TableHead>
            <TableBody>
              {!loading && !loadError && sortedPermissions.map((permission) => (
                <TableRow key={permission.permission_id} hover sx={{ bgcolor: selectedPermissionId === permission.permission_id ? "#FFF5E9" : "transparent" }}>
                  <TableCell sx={{ color: DARK, fontWeight: 600, overflowWrap: "anywhere" }}>
                    {permission.permission_name}
                  </TableCell>
                  <TableCell>
                    {renderAssignedRoles(permission)}
                  </TableCell>
                  <TableCell align="right">
                    {renderUpdateButton(permission)}
                  </TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
        </TableContainer>
        {!loading && !loadError && sortedPermissions.length > 0 && (
          <Box sx={{ display: { xs: "flex", md: "none" }, flexDirection: "column", gap: 1.5, p: 2 }}>
            {sortedPermissions.map((permission) => (
              <Box key={permission.permission_id} sx={{ border: `1px solid ${BORDER}`, borderRadius: 2, p: 2, minWidth: 0, bgcolor: selectedPermissionId === permission.permission_id ? "#FFF5E9" : PAPER, }}>
                <Typography sx={{ color: DARK, fontSize: 14, fontWeight: 800, overflowWrap: "anywhere", mb: 1.5 }}>
                  {permission.permission_name}
                </Typography>
                {renderAssignedRoles(permission)}
                <Box sx={{ display: "flex", justifyContent: "flex-end", mt: 2 }}>
                  {renderUpdateButton(permission)}
                </Box>
              </Box>
            ))}
          </Box>
        )}
        {loading && (
          <Box sx={{ display: "flex", alignItems: "center", justifyContent: "center", gap: 1.5, py: 6 }}>
            <CircularProgress size={25} sx={{ color: DARK }} />
            <Typography color="text.secondary">
              Consultando permisos...
            </Typography>
          </Box>
        )}
        {!loading && !loadError && sortedPermissions.length === 0 && (
          <Box sx={{ display: "flex", flexDirection: "column", alignItems: "center", gap: 1.5, py: 6, px: 2 }}>
            <InfoOutlinedIcon sx={{ color: "#8B6A55", fontSize: 34 }} />
            <Typography sx={{ color: "text.secondary", textAlign: "center" }}>
              No hay permisos registrados.
            </Typography>
          </Box>
        )}
      </Paper>

      <ResponseModal data={responseModal} onClose={() => setResponseModal(null)} />
    </Container>
  );
}