import { Alert, Box, Button, Checkbox, Chip, CircularProgress, Container, FormControl, InputAdornment, InputLabel, ListItemText, MenuItem, Paper, Select, Table, TableBody, TableCell, TableContainer, TableHead, TableRow, TextField, Typography, } from "@mui/material";
import { ResponseModal, type ResponseModalData, } from "../../components/common/ResponseModal";
import AdminPanelSettingsOutlinedIcon from "@mui/icons-material/AdminPanelSettingsOutlined";
import { actaPermissionService } from "../../services/actaPermissionService";
import type { ActaPermission } from "../../models/acta-permission.model";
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

const outlinedButtonSx = {
  borderColor: "#8B6A55",
  color: "#4B2E1F",
  bgcolor: "#FFFDF8",
  borderRadius: "13px",
  textTransform: "none" as const,
  fontWeight: 600,

  "&:hover": {
    borderColor: "#4B2E1F",
    bgcolor: "#F7E8D8",
  },
};

const containedButtonSx = {
  bgcolor: "#4B2E1F",
  color: "#FFFFFF",
  borderRadius: "13px",
  textTransform: "none" as const,
  fontWeight: 700,

  "&:hover": {
    bgcolor: "#3A2318",
  },
};

const fieldSx = {
  "& .MuiOutlinedInput-root": {
    borderRadius: "13px",
  },
};

function normalizeRoleName(name: string): string {
  return name.trim().toLocaleUpperCase("es-CO");
}

function canonicalRoleNames(names: string[], availableRoles: Role[]): string[] {
  const result = new Map<string, string>();

  for (const name of names) {
    const normalized = normalizeRoleName(name);

    if (!normalized) {
      continue;
    }

    const match = availableRoles.find((role) => normalizeRoleName(role.nameRole) === normalized);

    result.set(normalized, match?.nameRole ?? name);
  }

  return [...result.values()];
}

export function ActaPermissionsPage() {

  const [selectedPermissionKey, setSelectedPermissionKey] = useState<string | null>(null);
  const [responseModal, setResponseModal] = useState<ResponseModalData | null>(null);
  const [permissions, setPermissions] = useState<ActaPermission[]>([]);
  const [selectedRoles, setSelectedRoles] = useState<string[]>([]);
  const formRef = useRef<HTMLDivElement | null>(null);  
  const [roles, setRoles] = useState<Role[]>([]);

  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);

  const [formError, setFormError] = useState("");
  const [loadError, setLoadError] = useState("");

  useEffect(() => {
    let active = true;

    async function loadData() {
      setLoading(true);
      setLoadError("");

      try {
        const [permissionsResponse, rolesResponse] = await Promise.all([ actaPermissionService.getAll(), roleService.getAll(), ]);

        if (!permissionsResponse.isSuccess) {
          throw new Error(permissionsResponse.message || "No fue posible consultar los permisos.");
        }

        if (!rolesResponse.isSuccess) {
          throw new Error(rolesResponse.message || "No fue posible consultar los roles.");
        }

        if (!active) {
          return;
        }

        setPermissions(permissionsResponse.result ?? []);
        setRoles(rolesResponse.result ?? []);
      } catch (error) {
        if (active) {
          setLoadError(getErrorMessage(error));
        }
      } finally {
        if (active) {
          setLoading(false);
        }
      }
    }

    void loadData();

    return () => {
      active = false;
    };
  }, []);

  const sortedRoles = useMemo(() => [...roles].sort((a, b) => a.nameRole.localeCompare(b.nameRole, "es")), [roles]);
  const sortedPermissions = useMemo(() => [...permissions].sort((a, b) => a.permissionId - b.permissionId), [permissions]);
  const selectedPermission = permissions.find((permission) => permission.permissionKey === selectedPermissionKey) ?? null;
  const unknownRoles = selectedRoles.filter((name) => !roles.some((role) => normalizeRoleName(role.nameRole) === normalizeRoleName(name)));

  const handleSelectPermission = (permission: ActaPermission) => {
    if (saving) {
      return;
    }

    setSelectedPermissionKey(permission.permissionKey);
    setSelectedRoles(canonicalRoleNames(permission.roles, roles));
    setFormError("");

    formRef.current?.scrollIntoView({
      behavior: "smooth",
      block: "start",
    });
  };

  const handleCancel = () => {
    if (saving) {
      return;
    }

    setSelectedPermissionKey(null);
    setSelectedRoles([]);
    setFormError("");
  };

  const handleSave = async () => {
    if (!selectedPermission || saving || loading) {
      return;
    }

    setSaving(true);
    setFormError("");

    try {
      const response =
        await actaPermissionService.update(
          selectedPermission.permissionKey,
          {
            roles: canonicalRoleNames(
              selectedRoles,
              roles
            ),
          }
        );

      if (!response.isSuccess || !response.result) {
        throw new Error(response.message || "No fue posible actualizar los roles del permiso.");
      }

      const updatedPermission = response.result;

      setPermissions((current) => current.map((permission) => permission.permissionKey === updatedPermission.permissionKey ? updatedPermission : permission));
      setSelectedRoles(canonicalRoleNames(updatedPermission.roles, roles));
      setResponseModal({ type: "success", title: "Permiso actualizado", message: response.message, });
    } catch (error) {
      setFormError(getErrorMessage(error));
    } finally {
      setSaving(false);
    }
  };

  const renderUpdateButton = (permission: ActaPermission) => (
    <Button variant="outlined" size="small" startIcon={<EditOutlinedIcon />} disabled={ loading || saving || Boolean(loadError) } onClick={() => handleSelectPermission(permission) } sx={{ ...outlinedButtonSx, whiteSpace: "nowrap", px: 2, }}>
      Actualizar
    </Button>
  );

  const renderAssignedRoles = (permission: ActaPermission) => {
    if (permission.roles.length === 0) {
      return (
        <Chip label="Sin roles asignados" size="small" sx={{ bgcolor: "#FFF4E5", color: "#9A5915", fontWeight: 600, }} />);
    }

    return (
      <Box sx={{ display: "flex", flexWrap: "wrap", alignItems: "center", gap: 0.7, }}>
        {canonicalRoleNames(permission.roles, roles).map((roleName) => (
          <Chip key={roleName} label={roleName} size="small" sx={{ bgcolor: "#E8F5E9", color: "#2E7D32", fontWeight: 600, maxWidth: "100%", "& .MuiChip-label": { overflow: "hidden", textOverflow: "ellipsis", },}} />
          ))
        }
      </Box>
    );
  };

  return (
    <Container maxWidth={false} sx={{ width: "100%", maxWidth: 960, mx: "auto", px: { xs: 2, sm: 3, }, pb: 3, }}>
      <Box sx={{ display: "flex", alignItems: "center", gap: 1.3, mb: 3, }}>
        <SecurityOutlinedIcon sx={{ color: "#4B2E1F", fontSize: { xs: 28, sm: 32, },}} />
        <Typography component="h1" sx={{ color: "#4B2E1F", fontWeight: 750, fontSize: { xs: 24, sm: 28, },}}>
          Permisos de Actas
        </Typography>
      </Box>
      {loadError && (
        <Alert severity="error" sx={{ mb: 3, borderRadius: 2, }}>
          {loadError}
        </Alert>
      )}
      <Paper ref={formRef} elevation={0} sx={{ border: "1px solid #E0CDBB", bgcolor: "#FFFDF8", borderRadius: 3, p: { xs: 2, sm: 3, }, mb: 3, scrollMarginTop: 16, }}>
        <Typography sx={{ color: "#4B2E1F", fontWeight: 800, fontSize: { xs: 17, sm: 19, }, mb: 2.5, }}>
          Permisos Actas
        </Typography>
        {formError && (
          <Alert severity="warning" sx={{ mb: 2, borderRadius: 2, }}>
            {formError}
          </Alert>
        )}
        <Box component="form" noValidate onSubmit={(event) => { event.preventDefault(); void handleSave(); }}>
          <Box sx={{ display: "grid", gridTemplateColumns: { xs: "minmax(0, 1fr)", md: "minmax(0, 1fr) minmax(0, 1.2fr)", }, gap: 2, alignItems: "start", }}>
            <TextField
              label="Nombre del permiso"
              fullWidth
              value={ selectedPermission?.permissionKey ?? "" }
              disabled={ !selectedPermission || saving }
              sx={fieldSx}
              slotProps={{
                input: {
                  readOnly: true,
                  startAdornment: (
                    <InputAdornment position="start">
                      <LockOutlinedIcon sx={{ color: "#8B6A55", }} />
                    </InputAdornment>
                  ),
                },
              }}
            />
            <FormControl fullWidth disabled={ !selectedPermission || loading || saving || Boolean(loadError) }>
              <InputLabel id="acta-permission-role-label" shrink>
                Roles autorizados
              </InputLabel>
              <Select<string[]>
                labelId="acta-permission-role-label"
                label="Roles autorizados"
                multiple
                displayEmpty
                value={selectedRoles}
                onChange={(event) => {
                  const value = event.target.value;
                  const nextRoles = typeof value === "string" ? value.split(",") : value;

                  setSelectedRoles(canonicalRoleNames(nextRoles, roles));
                  setFormError("");
                }}
                startAdornment={
                  <InputAdornment position="start">
                    <AdminPanelSettingsOutlinedIcon sx={{ color: "#8B6A55", ml: 1, }} />
                  </InputAdornment>
                }
                renderValue={(values) => (
                  <Typography component="span" sx={{ display: "block", overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap", color: values.length ? "#4B2E1F" : "#7A6252", }}>
                    {values.length ? values.join(", ") : "Ningún rol seleccionado"}
                  </Typography>
                )}
                sx={{
                  borderRadius: "13px",
                }}
                MenuProps={{
                  slotProps: {
                    paper: {
                      sx: {
                        maxHeight: 350,
                      },
                    },
                  },
                }}
              >
                {sortedRoles.map((role) => {
                  const checked = selectedRoles.some((name) => normalizeRoleName(name) === normalizeRoleName(role.nameRole ));

                  return (
                    <MenuItem key={role.idRole} value={role.nameRole} disabled={ role.statusRole !== 1 && !checked }>
                      <Checkbox size="small" checked={checked} sx={{ color: "#8B6A55", "&.Mui-checked": { color: "#4B2E1F", },}} />
                      <ListItemText primary={role.nameRole} secondary={ role.statusRole !== 1 ? "Rol inactivo" : undefined } />
                    </MenuItem>
                  );
                })}
                {unknownRoles.map((name) => (
                  <MenuItem key={`unknown-${name}`} value={name}>
                    <Checkbox checked size="small" sx={{ "&.Mui-checked": { color: "#4B2E1F", },}} />
                    <ListItemText primary={name} secondary="No disponible en el catálogo actual" />
                  </MenuItem>
                ))}
              </Select>
            </FormControl>
          </Box>
          <Box sx={{ display: "flex", justifyContent: "flex-end", flexWrap: "wrap", gap: 1.5, mt: 3, }}>
            <Button type="button" variant="outlined" startIcon={<CloseOutlinedIcon />} disabled={ !selectedPermission || saving } onClick={handleCancel} sx={outlinedButtonSx}>
              Cancelar
            </Button>
            <Button
              type="submit"
              variant="contained"
              disabled={ !selectedPermission || saving || loading || Boolean(loadError) }
              startIcon={
                saving ? (
                  <CircularProgress size={17} color="inherit" />
                ) : (
                  <SaveOutlinedIcon />
                )
              }
              sx={containedButtonSx}
            >
              {saving ? "Actualizando..." : "Actualizar permiso"}
            </Button>
          </Box>
        </Box>
      </Paper>
      <Paper elevation={0} sx={{ bgcolor: "#FFFDF8", border: "1px solid #E0CDBB", borderRadius: 3, overflow: "hidden", }}>
        <TableContainer sx={{ display: { xs: "none", md: "block", },}}>
          <Table>
            <TableHead>
              <TableRow sx={{ bgcolor: "#F7E8D8", }}>
                <TableCell sx={{ fontWeight: 800, color: "#4B2E1F", }}>
                  Nombre del permiso
                </TableCell>
                <TableCell sx={{ fontWeight: 800, color: "#4B2E1F", }}>
                  Roles autorizados
                </TableCell>
                <TableCell align="right" sx={{ fontWeight: 800, color: "#4B2E1F", }}>
                  Acciones
                </TableCell>
              </TableRow>
            </TableHead>
            <TableBody>
              {!loading && !loadError && sortedPermissions.map(
                  (permission) => (
                    <TableRow key={permission.permissionId} hover sx={{ bgcolor: selectedPermissionKey === permission.permissionKey ? "#FFF5E9" : "transparent", }}>
                      <TableCell sx={{ color: "#4B2E1F", fontWeight: 600, overflowWrap: "anywhere", }}>
                        {permission.permissionKey}
                      </TableCell>
                      <TableCell>
                        {renderAssignedRoles(permission)}
                      </TableCell>
                      <TableCell align="right">
                        {renderUpdateButton(permission)}
                      </TableCell>
                    </TableRow>
                  )
                )
              }
            </TableBody>
          </Table>
        </TableContainer>
        {!loading && !loadError && sortedPermissions.length > 0 && (
            <Box sx={{ display: { xs: "flex", md: "none", }, flexDirection: "column", gap: 1.5, p: 2, }}>
              {sortedPermissions.map(
                (permission) => (
                  <Box key={permission.permissionId} sx={{ border: "1px solid #E0CDBB", borderRadius: 2, p: 2, minWidth: 0, bgcolor: selectedPermissionKey === permission.permissionKey ? "#FFF5E9" : "#FFFDF8", }}>
                    <Typography sx={{ color: "#4B2E1F", fontSize: 14, fontWeight: 800, overflowWrap: "anywhere", mb: 1.5, }}>
                      {permission.permissionKey}
                    </Typography>
                    {renderAssignedRoles(permission)}
                    <Box sx={{ display: "flex", justifyContent: "flex-end", mt: 2, }}>
                      {renderUpdateButton(permission)}
                    </Box>
                  </Box>
                )
              )}
            </Box>
          )
        }
        {loading && (
          <Box sx={{ display: "flex", alignItems: "center", justifyContent: "center", gap: 1.5, py: 6, }}>
            <CircularProgress size={25} sx={{ color: "#4B2E1F", }} />
            <Typography color="text.secondary">
              Consultando permisos...
            </Typography>
          </Box>
        )}
        {!loading && !loadError && sortedPermissions.length === 0 && (
            <Box sx={{ display: "flex", flexDirection: "column", alignItems: "center", gap: 1.5, py: 6, px: 2, }}>
              <InfoOutlinedIcon sx={{ color: "#8B6A55", fontSize: 34, }} />
              <Typography sx={{ color: "text.secondary", textAlign: "center", }}>
                No hay permisos registrados.
              </Typography>
            </Box>
          )
        }
      </Paper>

      <ResponseModal data={responseModal} onClose={() => setResponseModal(null) } />
    </Container>
  );
}