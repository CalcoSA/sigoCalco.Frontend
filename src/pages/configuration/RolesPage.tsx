import { Alert, Box, Button, ButtonBase, Checkbox, Chip, CircularProgress, Container, Dialog, DialogActions, DialogContent, DialogTitle, FormControl, InputLabel, ListItemText, MenuItem, Paper, Select, Stack, Table, TableBody, TableCell, TableContainer, TableHead, TableRow, TextField, Typography, useMediaQuery, } from "@mui/material";
import { ResponseModal, type ResponseModalData, } from "../../components/common/ResponseModal";
import AdminPanelSettingsOutlinedIcon from "@mui/icons-material/AdminPanelSettingsOutlined";
import type { Role, RoleDetail, CreateRoleRequest } from "../../models/role.model";
import PersonAddAlt1OutlinedIcon from "@mui/icons-material/PersonAddAlt1Outlined";
import VisibilityOutlinedIcon from "@mui/icons-material/VisibilityOutlined";
import { menuOptionService } from "../../services/menuOptionService";
import CloseOutlinedIcon from "@mui/icons-material/CloseOutlined";
import { useCallback, useEffect, useMemo, useState } from "react";
import type { MenuOption } from "../../models/menu-option.model";
import CheckRoundedIcon from "@mui/icons-material/CheckRounded";
import EditOutlinedIcon from "@mui/icons-material/EditOutlined";
import SaveOutlinedIcon from "@mui/icons-material/SaveOutlined";
import { getErrorMessage } from "../../services/errorService";
import { roleService } from "../../services/roleService";

type RoleForm = {
  nameRole: string;
  statusRole: number;
  menuOptionIds: number[];
};

const initialForm: RoleForm = {
  nameRole: "",
  statusRole: 1,
  menuOptionIds: [],
};

const outlineButtonSx = {
  border: "1px solid #8B6A55",
  color: "#4B2E1F",
  bgcolor: "#FFFDF8",
  borderRadius: "13px",
  textTransform: "none",
  fontWeight: 600,
  whiteSpace: "nowrap",
  "&:hover": { borderColor: "#4B2E1F", bgcolor: "#F7E8D8" },
};

const solidButtonSx = {
  bgcolor: "#4B2E1F",
  color: "#FFFFFF",
  borderRadius: "13px",
  textTransform: "none",
  fontWeight: 700,
  "&:hover": { bgcolor: "#3A2318" },
};

function organizeOptions(options: MenuOption[]) {
  const ordered = [...options].sort((a, b) => a.orderMenuOption - b.orderMenuOption || a.idMenuOption - b.idMenuOption);
  const visited = new Set<number>();
  const rows: { option: MenuOption; level: number }[] = [];

  const addBranch = (parent: number | null, level: number) => {
    ordered
      .filter((item) => item.parentMenuOption === parent)
      .forEach((item) => {
        if (visited.has(item.idMenuOption)) return;

        visited.add(item.idMenuOption);
        rows.push({ option: item, level });

        addBranch(item.idMenuOption, level + 1);
      });
  };

  addBranch(null, 0);

  for (const item of ordered) {
    if (!visited.has(item.idMenuOption)) {
      visited.add(item.idMenuOption);
      rows.push({ option: item, level: 0 });

      addBranch(item.idMenuOption, 1);
    }
  }

  return rows;
}

function normalizeSelection(nextIds: number[], previousIds: number[], options: MenuOption[]): number[] {
  const selected = new Set(nextIds);
  const removed = new Set(previousIds.filter((id) => !selected.has(id)));
  const byId = new Map(options.map((option) => [option.idMenuOption, option]));

  let changed = true;

  while (changed) {
    changed = false;
    for (const option of options) {
      if (option.parentMenuOption !== null && removed.has(option.parentMenuOption) && selected.delete(option.idMenuOption)) {
        removed.add(option.idMenuOption);
        changed = true;
      }
    }
  }

  for (const id of [...selected]) {
    let parent = byId.get(id)?.parentMenuOption ?? null;
    const visited = new Set<number>();

    while (parent !== null && !visited.has(parent)) {
      visited.add(parent);
      const parentOption = byId.get(parent);

      if (!parentOption || parentOption.statusMenuOption !== 1) {
        selected.delete(id);
        break;
      }

      selected.add(parent);
      parent = parentOption.parentMenuOption;
    }
  }

  return [...selected].sort((a, b) => a - b);
}

export function RolesPage() {

  const [responseModal, setResponseModal] = useState<ResponseModalData | null>(null);
  const [editingRoleId, setEditingRoleId] = useState<number | null>(null);
  const [busyRoleId, setBusyRoleId] = useState<number | null>(null);
  const [menuOptions, setMenuOptions] = useState<MenuOption[]>([]);
  const [viewRole, setViewRole] = useState<RoleDetail | null>(null);
  const [form, setForm] = useState<RoleForm>(initialForm);
  const [roles, setRoles] = useState<Role[]>([]);

  const [viewRoleName, setViewRoleName] = useState("");
  const [formError, setFormError] = useState("");
  const [listError, setListError] = useState("");

  const [formOpen, setFormOpen] = useState(false);
  const [viewOpen, setViewOpen] = useState(false);
  const [opening, setOpening] = useState(false);
  const [loading, setLoading] = useState(true);  
  const [saving, setSaving] = useState(false);
  
  const isMobile = useMediaQuery("(max-width:599.95px)");
  
  const isEditing = editingRoleId !== null;

  const optionNames = useMemo(() => new Map(menuOptions.map((option) => [option.idMenuOption, option.nameMenuOption])), [menuOptions]);
  const orderedOptions = useMemo(() => organizeOptions(menuOptions), [menuOptions]);  

  const loadRoles = useCallback(async () => {
    setLoading(true);
    setListError("");

    try {
      const response = await roleService.getAll();

      if (!response.isSuccess) {
        setListError(response.message || "No fue posible consultar los roles.");
        setRoles([]);
        return;
      }

      setRoles(response.result ?? []);
    } catch (error) {
      setRoles([]);
      setListError(getErrorMessage(error));
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    void loadRoles();
  }, [loadRoles]);

  const showError = (title: string, error: unknown) => {
    setResponseModal({ type: "error", title, message: getErrorMessage(error) });
  };

  const openCreate = async () => {
    if (opening || busyRoleId !== null) return;

    setOpening(true);

    try {
      const response = await menuOptionService.getAll();

      if (!response.isSuccess) throw new Error(response.message);

      setMenuOptions(response.result ?? []);
      setEditingRoleId(null);
      setForm({ ...initialForm, menuOptionIds: [] });
      setFormError("");
      setFormOpen(true);
    } catch (error) {
      showError("Error al consultar opciones", error);
    } finally {
      setOpening(false);
    }
  };

  const openEdit = async (idRole: number) => {
    if (opening || busyRoleId !== null) return;

    setBusyRoleId(idRole);

    try {
      const [detailResponse, menuResponse] = await Promise.all([roleService.getById(idRole), menuOptionService.getAll(),]);
      
      if (!detailResponse.isSuccess) throw new Error(detailResponse.message);
      if (!menuResponse.isSuccess) throw new Error(menuResponse.message);

      const detail = detailResponse.result;

      setMenuOptions(menuResponse.result ?? []);
      setEditingRoleId(detail.idRole);
      setForm({
        nameRole: detail.nameRole,
        statusRole: detail.statusRole,
        menuOptionIds: (detail.menuOptions ?? []).map((option) => option.idMenuOption),
      });
      setFormError("");
      setFormOpen(true);
    } catch (error) {
      showError("Error al consultar el rol", error);
    } finally {
      setBusyRoleId(null);
    }
  };
  
  const openView = async (role: Role) => {
    if (opening || busyRoleId !== null) return;

    setViewRoleName(role.nameRole);
    setViewRole(null);
    setViewOpen(true);
    setBusyRoleId(role.idRole);

    try {
      const response = await roleService.getById(role.idRole);

      if (!response.isSuccess) {
        throw new Error(response.message);
      }

      setViewRole(response.result);
    } catch (error) {
      setViewOpen(false);
      showError("Error al visualizar el rol", error);
    } finally {
      setBusyRoleId(null);
    }
  };

  const closeView = () => {
    if (busyRoleId !== null) return;

    setViewOpen(false);
  };

  const closeForm = () => {
    if (saving) return;
    setFormOpen(false);
  };

  const saveRole = async () => {
    if (saving) return;

    const nameRole = form.nameRole.trim();

    if (!nameRole) {
      setFormError("El nombre del rol es obligatorio.");
      return;
    }

    if (nameRole.length > 100) {
      setFormError("El nombre del rol no puede superar los 100 caracteres.");
      return;
    }

    const payload: CreateRoleRequest = {
      nameRole,
      statusRole: form.statusRole,
      menuOptionIds: form.menuOptionIds,
    };

    setSaving(true);
    setFormError("");

    try {
      const wasEditing = editingRoleId !== null;
      const response = wasEditing ? await roleService.update({ idRole: editingRoleId, ...payload }) : await roleService.create(payload);
      
      if (!response.isSuccess) {
        setResponseModal({ type: "error", title: "No fue posible guardar", message: response.message || "No fue posible guardar el rol.", });
        return;
      }

      setFormOpen(false);
      setResponseModal({
        type: "success",
        title: wasEditing ? "Rol actualizado" : "Rol creado",
        message: response.message,
      });

      void loadRoles();
    } catch (error) {
      showError("Error al guardar el rol", error);
    } finally {
      setSaving(false);
    }
  };

  const actionButtons = (role: Role) => (
    <Stack sx={{ flexDirection: "row", justifyContent: { xs: "flex-start", md: "flex-end" }, flexWrap: "wrap", gap: 1 }}>
      <Button size="small" variant="outlined" startIcon={busyRoleId === role.idRole ? <CircularProgress size={15} /> : <VisibilityOutlinedIcon />} onClick={() => void openView(role)} disabled={opening || busyRoleId !== null} sx={{ ...outlineButtonSx, px: 1.5, py: 0.7 }}>
        Visualizar
      </Button>
      <Button size="small" variant="outlined" startIcon={<EditOutlinedIcon />} onClick={() => void openEdit(role.idRole)} disabled={opening || busyRoleId !== null} sx={{ ...outlineButtonSx, px: 1.5, py: 0.7 }}>
        Actualizar
      </Button>
    </Stack>
  );

  const statusBadge = (status: number) => (
    <Chip size="small" label={status === 1 ? "Activo" : "Inactivo"} sx={{ minWidth: 84, fontWeight: 700, bgcolor: status === 1 ? "#E8F5E9" : "#FFEBEE", color: status === 1 ? "#2E7D32" : "#C62828", border: `1px solid ${status === 1 ? "#A5D6A7" : "#E6B5B9"}`, }} />
  );

  return (
    <Container maxWidth={false} sx={{ width: "100%", maxWidth: 960, mx: "auto", px: { xs: 2, sm: 3 }, pb: 3 }}>
      <Stack sx={{ flexDirection: "row", justifyContent: "space-between", alignItems: "center", flexWrap: "wrap", gap: 2, mb: 3 }}>
        <Stack sx={{ flexDirection: "row", alignItems: "center", gap: 1.3 }}>
          <AdminPanelSettingsOutlinedIcon sx={{ color: "#4B2E1F", fontSize: { xs: 27, sm: 32 } }} />
          <Typography component="h1" sx={{ fontSize: { xs: 24, sm: 28 }, fontWeight: 750, color: "#4B2E1F" }}>
            Roles
          </Typography>
        </Stack>
        <Button variant="outlined" startIcon={opening ? <CircularProgress size={16} /> : <PersonAddAlt1OutlinedIcon />} onClick={() => void openCreate()} disabled={opening || busyRoleId !== null} sx={{ ...outlineButtonSx, px: 2.2, py: 1 }}>
          Crear rol
        </Button>
      </Stack>
      {listError && <Alert severity="error" sx={{ mb: 2 }}>{listError}</Alert>}
      {loading ? (
        <Paper elevation={0} sx={{ border: "1px solid #E0CDBB", borderRadius: 2, py: 7, textAlign: "center" }}>
          <CircularProgress size={28} sx={{ color: "#4B2E1F" }} />
          <Typography sx={{ mt: 1.5, color: "text.secondary", fontSize: 13 }}>Consultando roles...</Typography>
        </Paper>
      ) : roles.length === 0 && !listError ? (
        <Paper elevation={0} sx={{ border: "1px solid #E0CDBB", borderRadius: 2, p: 5, textAlign: "center" }}>
          <Typography sx={{ fontWeight: 700, color: "#4B2E1F" }}>No hay roles registrados.</Typography>
          <Typography sx={{ mt: 1, color: "text.secondary" }}>Utiliza «Crear rol» para agregar el primero.</Typography>
        </Paper>
      ) : (
        <>
          <TableContainer component={Paper} elevation={0} sx={{ display: { xs: "none", md: "block" }, border: "1px solid #E0CDBB", borderRadius: 2, bgcolor: "#FFFDF8" }}>
            <Table sx={{ minWidth: 760 }}>
              <TableHead>
                <TableRow sx={{ bgcolor: "#F7E8D8" }}>
                  <TableCell sx={{ width: 80, fontWeight: 700, color: "#4B2E1F" }}>ID</TableCell>
                  <TableCell sx={{ fontWeight: 700, color: "#4B2E1F" }}>Nombre</TableCell>
                  <TableCell sx={{ width: 120, fontWeight: 700, color: "#4B2E1F" }}>Estado</TableCell>
                  <TableCell align="right" sx={{ width: 295, fontWeight: 700, color: "#4B2E1F" }}>Acciones</TableCell>
                </TableRow>
              </TableHead>
              <TableBody>
                {roles.map((role) => (
                  <TableRow key={role.idRole} hover>
                    <TableCell sx={{ color: "#4B2E1F" }}>{role.idRole}</TableCell>
                    <TableCell sx={{ color: "#4B2E1F", fontWeight: 500, overflowWrap: "anywhere" }}>{role.nameRole}</TableCell>
                    <TableCell>{statusBadge(role.statusRole)}</TableCell>
                    <TableCell align="right">{actionButtons(role)}</TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          </TableContainer>
          <Stack sx={{ display: { xs: "flex", md: "none" }, gap: 1.5 }}>
            {roles.map((role) => (
              <Paper key={role.idRole} elevation={0} sx={{ border: "1px solid #E0CDBB", borderRadius: 2.5, bgcolor: "#FFFDF8", p: 2 }}>
                <Stack sx={{ flexDirection: "row", justifyContent: "space-between", alignItems: "flex-start", gap: 1.5, mb: 2 }}>
                  <Box sx={{ minWidth: 0 }}>
                    <Typography sx={{ fontSize: 11, color: "text.secondary" }}>Rol #{role.idRole}</Typography>
                    <Typography sx={{ color: "#4B2E1F", fontWeight: 700, overflowWrap: "anywhere" }}>{role.nameRole}</Typography>
                  </Box>
                  {statusBadge(role.statusRole)}
                </Stack>
                {actionButtons(role)}
              </Paper>
            ))}
          </Stack>
        </>
      )}

      <Dialog
        open={formOpen}
        onClose={saving ? undefined : closeForm}
        fullWidth
        fullScreen={isMobile}
        maxWidth="sm"
        aria-labelledby="role-form-title"
        slotProps={{
          paper: {
            sx: {
              bgcolor: "#FFFDF8",
              borderRadius: isMobile ? 0 : "18px",
              maxWidth: isMobile ? "100%" : 640,
              maxHeight: isMobile ? "100dvh" : "calc(100dvh - 32px)",
              boxShadow: "0 20px 55px rgba(34,20,12,0.24)",
            },
          },
        }}
      >
        <DialogTitle id="role-form-title" sx={{ px: { xs: 2.5, sm: 3.5 }, pt: { xs: 3, sm: 3.5 }, pb: 1.2, color: "#4B2E1F" }}>
          <Stack sx={{ flexDirection: "row", alignItems: "center", gap: 1.3 }}>
            {isEditing ? <EditOutlinedIcon sx={{ fontSize: 28 }} /> : <PersonAddAlt1OutlinedIcon sx={{ fontSize: 28 }} />}
            <Typography component="span" sx={{ fontSize: { xs: 22, sm: 26 }, fontWeight: 800 }}>
              {isEditing ? "Actualizar rol" : "Crear rol"}
            </Typography>
          </Stack>
        </DialogTitle>
        <Box component="form" noValidate onSubmit={(event) => { event.preventDefault(); void saveRole(); }} sx={{ display: "flex", flexDirection: "column", minHeight: 0, flex: 1 }}>
          <DialogContent sx={{ px: { xs: 2.5, sm: 3.5 }, pb: 1.5, overflowY: "auto" }}>
            <Stack sx={{ gap: { xs: 2.4, sm: 2.8 }, pt: 1 }}>
              <Typography sx={{ color: "#7A6252", fontSize: { xs: 14, sm: 15 } }}>
                {isEditing ? "Modifica la información del rol seleccionado." : "Completa la información para crear un nuevo rol."}
              </Typography>
              {formError && <Alert severity="warning">{formError}</Alert>}
              <TextField
                label="Nombre del rol"
                fullWidth
                required
                autoFocus
                disabled={saving}
                value={form.nameRole}
                onChange={(event) => {
                  setForm((old) => ({ ...old, nameRole: event.target.value }));
                  setFormError("");
                }}
                slotProps={{ htmlInput: { maxLength: 100 } }}
                sx={{ "& .MuiOutlinedInput-root": { borderRadius: "13px", minHeight: 56 } }}
              />
              <FormControl fullWidth disabled={saving}>
                <InputLabel id="role-menu-options-label">Opciones del menú</InputLabel>
                <Select<number[]>
                  labelId="role-menu-options-label"
                  label="Opciones del menú"
                  multiple
                  value={form.menuOptionIds}
                  onChange={(event) => {
                    const value = event.target.value;
                    const next = typeof value === "string" ? value.split(",").map(Number) : value;
                    setForm((old) => ({
                      ...old,
                      menuOptionIds: normalizeSelection(next, old.menuOptionIds, menuOptions),
                    }));
                  }}
                  renderValue={(ids) => (
                    <Typography noWrap sx={{ color: "#4B2E1F", fontSize: 14 }}>
                      {ids.map((id) => optionNames.get(id) ?? `#${id}`).join(", ")}
                    </Typography>
                  )}
                  sx={{ borderRadius: "13px", minHeight: 56 }}
                  MenuProps={{
                    slotProps: {
                      paper: {
                        sx: {
                          maxHeight: "min(420px, 55dvh)",
                          bgcolor: "#FFFDF8",
                          "& .MuiMenuItem-root.Mui-selected": { bgcolor: "#F1EBE5" },
                          "& .MuiMenuItem-root.Mui-selected:hover": { bgcolor: "#E9DDD2" },
                        },
                      },
                    },
                  }}
                >
                  {orderedOptions.map(({ option, level }) => (
                    <MenuItem key={option.idMenuOption} value={option.idMenuOption} disabled={option.statusMenuOption !== 1 && !form.menuOptionIds.includes(option.idMenuOption)} sx={{ pl: 2 + level * 2, py: 1, whiteSpace: "normal" }}>
                      <Checkbox size="small" checked={form.menuOptionIds.includes(option.idMenuOption)} sx={{ color: "#8B6A55", "&.Mui-checked": { color: "#4B2E1F" } }} />
                      <ListItemText
                        primary={option.nameMenuOption}
                        secondary={option.pathMenuOption ?? "Menú principal"}
                        slotProps={{
                          primary: { sx: { fontWeight: level === 0 ? 700 : 500, color: "#4B2E1F" } },
                          secondary: { sx: { fontSize: 12, color: "#7A6252", overflowWrap: "anywhere" } },
                        }}
                      />
                    </MenuItem>
                  ))}
                </Select>
              </FormControl>
              {menuOptions.length === 0 && (
                <Alert severity="info">No hay opciones de menú disponibles.</Alert>
              )}
              <Stack sx={{ flexDirection: "row", alignItems: "center", gap: 1.2, mt: 0.5, }}>
                <ButtonBase
                  role="switch"
                  aria-checked={form.statusRole === 1}
                  aria-label="Activar o inactivar rol"
                  disabled={saving}
                  onClick={() =>
                    setForm((old) => ({
                      ...old,
                      statusRole: old.statusRole === 1 ? 0 : 1,
                    }))
                  }
                  sx={{
                    width: 53,
                    height: 30,
                    borderRadius: "999px",
                    p: "3px",
                    flexShrink: 0,

                    justifyContent:
                      form.statusRole === 1
                        ? "flex-end"
                        : "flex-start",

                    bgcolor:
                      form.statusRole === 1
                        ? "#4B2E1F"
                        : "#AFA19A",

                    "&:focus-visible": {
                      outline: "3px solid #DDA665",
                      outlineOffset: 2,
                    },
                  }}
                >
                  <Box sx={{ width: 24, height: 24, bgcolor: "#FFFDF8", borderRadius: "50%", display: "grid", placeItems: "center", }}>
                    {form.statusRole === 1 && (
                      <CheckRoundedIcon sx={{ color: "#4B2E1F", fontSize: 19, }} />
                    )}
                  </Box>
                </ButtonBase>
                <Typography sx={{ color: "#4B2E1F", fontSize: 15, }}>
                  {form.statusRole === 1 ? "Activo" : "Inactivo"}
                </Typography>
              </Stack>
            </Stack>
          </DialogContent>
          <DialogActions sx={{ px: { xs: 2.5, sm: 3.5 }, pb: 3, pt: 2, gap: 1, flexWrap: "wrap" }}>
            <Button variant="outlined" type="button" startIcon={<CloseOutlinedIcon />} onClick={closeForm} disabled={saving} sx={{ ...outlineButtonSx, px: 2, py: 1 }}>
              Cancelar
            </Button>
            <Button variant="contained" type="submit" startIcon={saving ? <CircularProgress size={16} color="inherit" /> : <SaveOutlinedIcon />} disabled={saving} sx={{ ...solidButtonSx, px: 2, py: 1 }}>
              {saving ? "Guardando..." : isEditing ? "Actualizar" : "Crear"}
            </Button>
          </DialogActions>
        </Box>
      </Dialog>

      <Dialog
        open={viewOpen}
        onClose={busyRoleId !== null ? undefined : closeView}
        fullWidth
        fullScreen={isMobile}
        maxWidth="md"
        aria-labelledby="role-view-title"
        slotProps={{
          paper: {
            sx: {
              bgcolor: "#FFFDF8",
              borderRadius: isMobile ? 0 : "18px",
              maxHeight: isMobile
                ? "100dvh"
                : "calc(100dvh - 32px)",
            },
          },
        }}
      >
        <DialogTitle id="role-view-title" sx={{ display: "flex", alignItems: "center", gap: 1, color: "#4B2E1F", fontWeight: 700, fontSize: { xs: 18, sm: 21 }, px: { xs: 2, sm: 3 }, pt: 3, }}>
          <VisibilityOutlinedIcon />
          <Typography component="span" sx={{ fontSize: "inherit", fontWeight: "inherit", overflowWrap: "anywhere", }}>
            Permisos del rol: {viewRole?.nameRole ?? viewRoleName}
          </Typography>
        </DialogTitle>
        <DialogContent sx={{ px: { xs: 2, sm: 3 }, minHeight: 0, }}>
          {busyRoleId !== null ? (
            <Box sx={{ py: 6, display: "flex", justifyContent: "center", }}>
              <CircularProgress sx={{ color: "#4B2E1F" }} />
            </Box>
          ) : (
            <Paper elevation={0} sx={{ border: "1px solid #E0CDBB", borderRadius: 2, overflowX: "auto", mt: 1, }}>
              <Table size="small" sx={{ minWidth: { xs: 440, sm: 0 }, width: "100%", }}>
                <TableHead>
                  <TableRow sx={{ bgcolor: "#F7E8D8" }}>
                    <TableCell sx={{ fontWeight: 700, color: "#4B2E1F", }}>
                      Opción
                    </TableCell>
                    <TableCell sx={{ fontWeight: 700, color: "#4B2E1F", }}>
                      Ruta
                    </TableCell>
                    <TableCell sx={{ fontWeight: 700, color: "#4B2E1F", }}>
                      Estado
                    </TableCell>
                  </TableRow>
                </TableHead>
                <TableBody>
                  {(viewRole?.menuOptions ?? []).map((item) => (
                    <TableRow key={item.idMenuOption} hover>
                      <TableCell sx={{ overflowWrap: "anywhere", color: "#4B2E1F", }}>
                        {item.nameMenuOption}
                      </TableCell>
                      <TableCell sx={{ overflowWrap: "anywhere", color: "#6B4A3A", }}>
                        {item.pathMenuOption ?? "Menú principal"}
                      </TableCell>
                      <TableCell>
                        <Chip
                          label={
                            item.statusMenuOption === 1
                              ? "Activo"
                              : "Inactivo"
                          }
                          size="small"
                          sx={{
                            bgcolor:
                              item.statusMenuOption === 1
                                ? "#E8F5E9"
                                : "#FFEBEE",

                            color:
                              item.statusMenuOption === 1
                                ? "#2E7D32"
                                : "#C62828",

                            fontWeight: 600,
                          }}
                        />
                      </TableCell>
                    </TableRow>
                  ))}
                  {(viewRole?.menuOptions ?? []).length === 0 && (
                    <TableRow>
                      <TableCell colSpan={3} align="center" sx={{ py: 4 }}>
                        Este rol no tiene opciones de menú asignadas.
                      </TableCell>
                    </TableRow>
                  )}
                </TableBody>
              </Table>
            </Paper>
          )}
        </DialogContent>
        <DialogActions sx={{ px: { xs: 2, sm: 3 }, pb: 2, }}>
          <Button variant="outlined" startIcon={<CloseOutlinedIcon />} onClick={closeView} disabled={busyRoleId !== null} sx={{ ...outlineButtonSx, px: 2, }}>
            Cerrar
          </Button>
        </DialogActions>
      </Dialog>

      <ResponseModal data={responseModal} onClose={() => setResponseModal(null)} />
    </Container>
  );
}