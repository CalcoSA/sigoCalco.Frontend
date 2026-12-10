import { Alert, Box, Button, ButtonBase, Chip, CircularProgress, Container, Dialog, DialogActions, DialogContent, DialogTitle, FormControl, IconButton, InputAdornment, InputLabel, MenuItem, Paper, Select, Stack, Table, TableBody, TableCell, TableContainer, TableHead, TablePagination, TableRow, TextField, Tooltip, Typography, useMediaQuery, } from "@mui/material";
import { ResponseModal, type ResponseModalData, } from "../../components/common/ResponseModal";
import AdminPanelSettingsOutlinedIcon from "@mui/icons-material/AdminPanelSettingsOutlined";
import CleaningServicesOutlinedIcon from "@mui/icons-material/CleaningServicesOutlined";
import type { User, UserCreateForm, UserUpdateForm, } from "../../models/user.model";
import ManageAccountsOutlinedIcon from "@mui/icons-material/ManageAccountsOutlined";
import PersonAddAlt1OutlinedIcon from "@mui/icons-material/PersonAddAlt1Outlined";
import PersonSearchOutlinedIcon from "@mui/icons-material/PersonSearchOutlined";
import { solutionCenterService } from "../../services/solutionCenterService";
import StorefrontOutlinedIcon from "@mui/icons-material/StorefrontOutlined";
import type { SolutionCenter } from "../../models/solution-center.model";
import type { PaginatedResult } from "../../models/pagination.model";
import SearchOutlinedIcon from "@mui/icons-material/SearchOutlined";
import CloseOutlinedIcon from "@mui/icons-material/CloseOutlined";
import EditOutlinedIcon from "@mui/icons-material/EditOutlined";
import SaveOutlinedIcon from "@mui/icons-material/SaveOutlined";
import CheckRoundedIcon from "@mui/icons-material/CheckRounded";
import InfoOutlinedIcon from "@mui/icons-material/InfoOutlined";
import { getErrorMessage } from "../../services/errorService";
import { roleService } from "../../services/roleService";
import { userService } from "../../services/userService";
import type { Role } from "../../models/role.model";
import { useEffect, useState } from "react";

const outlineButtonSx = {
  borderColor: "#8B6A55",
  color: "#4B2E1F",
  bgcolor: "#FFFDF8",
  borderRadius: "13px",
  textTransform: "none",
  fontWeight: 600,
  "&:hover": {
    borderColor: "#4B2E1F",
    bgcolor: "#F7E8D8",
  },
};

const solidButtonSx = {
  bgcolor: "#4B2E1F",
  color: "#FFFFFF",
  borderRadius: "13px",
  textTransform: "none",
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

const initialCreate: UserCreateForm = {
  userLogin: "",
  idRole: "",
  solutionCenterId: "",
};

export function UsersPage() {
  
  const [responseModal, setResponseModal] = useState<ResponseModalData | null>(null);
  const [pageData, setPageData] = useState<PaginatedResult<User> | null>(null);
  const [createForm, setCreateForm] = useState<UserCreateForm>(initialCreate);
  const [editingUser, setEditingUser] = useState<User | null>(null);
  const [centers, setCenters] = useState<SolutionCenter[]>([]);
  const [roles, setRoles] = useState<Role[]>([]);
  
  const [catalogLoading, setCatalogLoading] = useState(true);
  const [listLoading, setListLoading] = useState(true);
  const [updating, setUpdating] = useState(false);
  const [editOpen, setEditOpen] = useState(false);
  const [creating, setCreating] = useState(false);  

  const [appliedSearch, setAppliedSearch] = useState("");
  const [catalogError, setCatalogError] = useState("");
  const [searchInput, setSearchInput] = useState("");
  const [createError, setCreateError] = useState("");
  const [editError, setEditError] = useState("");
  const [listError, setListError] = useState("");
  
  const [reloadKey, setReloadKey] = useState(0);
  const [take, setTake] = useState(10);
  const [page, setPage] = useState(1);
  
  const isMobile = useMediaQuery("(max-width:599.95px)");

  const [editForm, setEditForm] =
    useState<UserUpdateForm>({
      idRole: "",
      solutionCenterId: "",
      statusUser: true,
    });  

  useEffect(() => {
    let active = true;

    async function loadCatalogs() {
      setCatalogLoading(true);
      setCatalogError("");

      try {
        const [rolesResponse, centersResponse] = await Promise.all([roleService.getAll(), solutionCenterService.getAll(),]);

        if (!rolesResponse.isSuccess) {
          throw new Error(rolesResponse.message);
        }

        if (!centersResponse.isSuccess) {
          throw new Error(centersResponse.message);
        }

        if (!active) return;

        setRoles(rolesResponse.result ?? []);
        setCenters(centersResponse.result ?? []);
      } catch (error) {
        if (active) {
          setCatalogError(getErrorMessage(error));
        }
      } finally {
        if (active) {
          setCatalogLoading(false);
        }
      }
    }

    void loadCatalogs();

    return () => {
      active = false;
    };
  }, []);

  useEffect(() => {
    let active = true;

    async function loadUsers() {
      setListLoading(true);
      setListError("");

      try {
        const response = await userService.getAll(page, take, appliedSearch);

        if (!active) return;

        if (!response.isSuccess || !response.result) {
          throw new Error(response.message || "No fue posible consultar los usuarios.");
        }

        setPageData(response.result);
      } catch (error) {
        if (active) {
          setPageData(null);
          setListError(getErrorMessage(error));
        }
      } finally {
        if (active) {
          setListLoading(false);
        }
      }
    }

    void loadUsers();

    return () => {
      active = false;
    };
  }, [page, take, appliedSearch, reloadKey]);

  const refreshList = () => {
    setReloadKey((current) => current + 1);
  };

  const items = pageData?.items ?? [];
  const total = pageData?.total ?? 0;

  const submitSearch = () => {
    const nextSearch = searchInput.trim();

    setPage(1);
    setAppliedSearch(nextSearch);

    if (nextSearch === appliedSearch && page === 1) {
      refreshList();
    }
  };

  const clearSearch = () => {
    setSearchInput("");
    setAppliedSearch("");
    setPage(1);
    refreshList();
  };

  const createUser = async () => {
    if (creating) return;

    const userLogin = createForm.userLogin.trim();

    if (!userLogin) {
      setCreateError("El usuario de intranet es obligatorio.");
      return;
    }

    if (createForm.idRole === "") {
      setCreateError("Debes seleccionar un rol.");
      return;
    }

    if (createForm.solutionCenterId === "") {
      setCreateError("Debes seleccionar un centro de soluciones.");
      return;
    }

    setCreateError("");
    setCreating(true);

    try {
      const wpResponse = await userService.getWordpressUser(userLogin);

      if (!wpResponse.isSuccess || !wpResponse.result) {
        throw new Error(wpResponse.message || "No se encontró el usuario en intranet.");
      }

      const wp = wpResponse.result;

      if (!wp.wordpressUserId || !wp.wordpressUserLogin || !wp.wordpressDisplayName || !wp.wordpressUserEmail) {
        throw new Error("WordPress no devolvió todos los datos necesarios para crear el usuario.");
      }

      const response = await userService.create({
        wordpressUserId: wp.wordpressUserId,
        userLogin: wp.wordpressUserLogin,
        userName: wp.wordpressDisplayName,
        email: wp.wordpressUserEmail,
        statusUser: true,
        idRole: Number(createForm.idRole),
        solutionCenterId: Number(createForm.solutionCenterId),
      });

      if (!response.isSuccess) {
        throw new Error(response.message || "No fue posible crear el usuario.");
      }

      setResponseModal({
        type: "success",
        title: "Usuario creado",
        message: response.message,
      });

      setCreateForm({ ...initialCreate });
      setSearchInput("");
      setAppliedSearch("");
      setPage(1);
      refreshList();
    } catch (error) {
      setResponseModal({
        type: "error",
        title: "No fue posible crear el usuario",
        message: getErrorMessage(error),
      });
    } finally {
      setCreating(false);
    }
  };

  const openEdit = (user: User) => {
    setEditingUser(user);

    setEditForm({
      idRole: user.idRole,
      solutionCenterId: user.solutionCenterId,
      statusUser: user.statusUser,
    });

    setEditError("");
    setEditOpen(true);
  };

  const closeEdit = () => {
    if (!updating) {
      setEditOpen(false);
    }
  };

  const updateUser = async () => {
    if (!editingUser || updating) return;

    if (editForm.idRole === "" || editForm.solutionCenterId === "") {
      setEditError("Selecciona un rol y un centro de soluciones.");
      return;
    }

    setEditError("");
    setUpdating(true);

    try {
      const response = await userService.update({
        idUser: editingUser.idUser,
        statusUser: editForm.statusUser,
        idRole: Number(editForm.idRole),
        solutionCenterId: Number(editForm.solutionCenterId),
        email: editingUser.email,
      });

      if (!response.isSuccess) {
        throw new Error(response.message || "No fue posible actualizar el usuario.");
      }

      setEditOpen(false);

      setResponseModal({
        type: "success",
        title: "Usuario actualizado",
        message: response.message,
      });

      refreshList();
    } catch (error) {
      setResponseModal({
        type: "error",
        title: "No fue posible actualizar el usuario",
        message: getErrorMessage(error),
      });
    } finally {
      setUpdating(false);
    }
  };

  const statusBadge = (active: boolean) => (
    <Chip size="small" label={active ? "Activo" : "Inactivo"} sx={{ minWidth: 78, fontWeight: 700, bgcolor: active ? "#E8F5E9" : "#FFEBEE", color: active ? "#2E7D32" : "#C62828", }} />
  );

  const updateButton = (user: User) => (
    <Button size="small" variant="outlined" startIcon={<EditOutlinedIcon />} onClick={() => openEdit(user)} disabled={catalogLoading || !!catalogError} sx={{ ...outlineButtonSx, px: 1.8, whiteSpace: "nowrap", }}>
      Actualizar
    </Button>
  );

  return (
    <Container maxWidth={false} sx={{ width: "100%", maxWidth: 1320, mx: "auto", px: { xs: 2, sm: 3 }, pb: 3, }}>
      <Stack direction="row" sx={{ alignItems: "center", gap: 1.3, mb: 3, }}>
        <ManageAccountsOutlinedIcon sx={{ color: "#4B2E1F", fontSize: { xs: 28, sm: 33 }, }} />
        <Typography component="h1" sx={{ fontWeight: 750, fontSize: { xs: 24, sm: 28 }, color: "#4B2E1F", }}>
          Usuarios
        </Typography>
      </Stack>
      <Paper elevation={0} sx={{ border: "1px solid #E0CDBB", bgcolor: "#FFFDF8", borderRadius: 3, p: { xs: 2, sm: 2.5 }, mb: 3, }}>
        <Typography sx={{ fontWeight: 800, color: "#4B2E1F", mb: 2, }}>
          Autorizar usuario de intranet
        </Typography>
        {catalogError && (
          <Alert severity="error" sx={{ mb: 2 }}>
            {catalogError}
          </Alert>
        )}
        {createError && (
          <Alert severity="warning" sx={{ mb: 2 }}>
            {createError}
          </Alert>
        )}
        <Box component="form" noValidate onSubmit={(event) => { event.preventDefault(); void createUser(); }} sx={{ display: "grid", alignItems: "start", gap: 2, gridTemplateColumns: { xs: "minmax(0, 1fr)", sm: "repeat(2, minmax(0, 1fr))", lg: "1.15fr 1fr 1.25fr auto", },}}>
          <TextField
            label="Usuario de intranet"
            value={createForm.userLogin}
            fullWidth
            required
            disabled={
              creating ||
              catalogLoading ||
              !!catalogError
            }
            onChange={(event) => {
              setCreateForm((old) => ({
                ...old,
                userLogin: event.target.value,
              }));

              setCreateError("");
            }}
            autoComplete="off"
            sx={fieldSx}
            slotProps={{
              input: {
                startAdornment: (
                  <InputAdornment position="start">
                    <PersonSearchOutlinedIcon sx={{ color: "#8B6A55" }} />
                  </InputAdornment>
                ),
              },
              htmlInput: {
                maxLength: 60,
              },
            }}
          />
          <FormControl fullWidth disabled={ creating || catalogLoading || !!catalogError }>
            <InputLabel id="create-user-role-label">
              Rol *
            </InputLabel>
            <Select<number | "">
              labelId="create-user-role-label"
              label="Rol *"
              value={createForm.idRole}
              startAdornment={
                <InputAdornment position="start">
                  <AdminPanelSettingsOutlinedIcon sx={{ color: "#8B6A55", ml: 1, }} />
                </InputAdornment>
              }
              onChange={(event) => {
                setCreateForm((old) => ({
                  ...old,
                  idRole: Number(event.target.value),
                }));

                setCreateError("");
              }}
              sx={{ borderRadius: "13px" }}
              MenuProps={{
                slotProps: {
                  paper: {
                    sx: { maxHeight: 320 },
                  },
                },
              }}
            >
              {roles.map((role) => (
                <MenuItem key={role.idRole} value={role.idRole} disabled={role.statusRole !== 1}>
                  {role.nameRole} {role.statusRole !== 1 ? " (Inactivo)" : ""}
                </MenuItem>
              ))}
            </Select>
          </FormControl>
          <FormControl fullWidth disabled={ creating || catalogLoading || !!catalogError }>
            <InputLabel id="create-user-center-label">
              Centro de soluciones *
            </InputLabel>
            <Select<number | "">
              labelId="create-user-center-label"
              label="Centro de soluciones *"
              value={createForm.solutionCenterId}
              onChange={(event) => {
                setCreateForm((old) => ({
                  ...old,
                  solutionCenterId: Number(
                    event.target.value
                  ),
                }));

                setCreateError("");
              }}
              startAdornment={
                <InputAdornment position="start">
                  <StorefrontOutlinedIcon sx={{ color: "#8B6A55", ml: 1, }} />
                </InputAdornment>
              }
              sx={{ borderRadius: "13px" }}
              MenuProps={{
                slotProps: {
                  paper: {
                    sx: { maxHeight: 350 },
                  },
                },
              }}
            >
              {centers.map((center) => (
                <MenuItem key={center.solutionCenterId} value={center.solutionCenterId}>
                  {center.solutionCenterCode} -{" "} {center.solutionCenterName}
                </MenuItem>
              ))}
            </Select>
          </FormControl>
          <Button
            type="submit"
            variant="outlined"
            startIcon={
              creating ? (
                <CircularProgress size={16} />
              ) : (
                <PersonAddAlt1OutlinedIcon />
              )
            }
            disabled={ creating || catalogLoading || !!catalogError }
            sx={{
              ...outlineButtonSx,
              minHeight: 56,
              px: 2.4,
              whiteSpace: "nowrap",
              width: { xs: "100%", lg: "auto" },
            }}
          >
            {creating ? "Creando..." : "Crear usuario"}
          </Button>
        </Box>
      </Paper>
      <Box component="form" onSubmit={(event) => { event.preventDefault(); submitSearch(); }} sx={{ display: "flex", justifyContent: "flex-end", gap: 1, mb: 2.5, width: "100%", }}>
        <TextField
          label="Buscar usuario"
          size="small"
          value={searchInput}
          onChange={(event) =>
            setSearchInput(event.target.value)
          }
          sx={{
            ...fieldSx,
            width: { xs: "100%", sm: 300 },
            maxWidth: "100%",
          }}
          slotProps={{
            input: {
              startAdornment: (
                <InputAdornment position="start">
                  <PersonSearchOutlinedIcon sx={{ color: "#8B6A55" }} />
                </InputAdornment>
              ),
            },
          }}
        />
        <Tooltip title="Buscar" arrow>
          <span>
            <IconButton type="submit" aria-label="Buscar usuarios" disabled={listLoading} sx={{ border: "1px solid #8B6A55", color: "#4B2E1F", bgcolor: "#FFFDF8", }}>
              <SearchOutlinedIcon />
            </IconButton>
          </span>
        </Tooltip>
        <Tooltip title="Limpiar búsqueda" arrow>
          <span>
            <IconButton type="button" aria-label="Limpiar búsqueda" onClick={clearSearch} sx={{ border: "1px solid #8B6A55", color: "#4B2E1F", bgcolor: "#FFFDF8", }}>
              <CleaningServicesOutlinedIcon />
            </IconButton>
          </span>
        </Tooltip>
      </Box>
      {listError && (
        <Alert severity="error" sx={{ mb: 2 }}>
          {listError}
        </Alert>
      )}
      <Paper elevation={0} sx={{ border: "1px solid #E0CDBB", bgcolor: "#FFFDF8", borderRadius: 3, overflow: "hidden", }}>
        <TableContainer sx={{ display: { xs: "none", md: "block", }, overflowX: "auto", }}>
          <Table sx={{ minWidth: 970 }}>
            <TableHead>
              <TableRow sx={{ bgcolor: "#F7E8D8", }}>
                {[ "Usuario intranet", "Nombre", "Rol", "Centro de soluciones", "Estado", "Acciones", ].map((heading) => (
                  <TableCell key={heading} sx={{ fontWeight: 800, color: "#4B2E1F", fontSize: 13, }}>
                    {heading}
                  </TableCell>
                ))}
              </TableRow>
            </TableHead>
            <TableBody>
              {!listLoading && !listError && items.map((user) => (
                  <TableRow key={user.idUser} hover>
                    <TableCell sx={{ color: "#4B2E1F" }}>
                      {user.userLogin}
                    </TableCell>
                    <TableCell sx={{ color: "#4B2E1F", overflowWrap: "anywhere", }}>
                      {user.userName}
                    </TableCell>
                    <TableCell>
                      {user.nameRole}
                    </TableCell>
                    <TableCell>
                      {user.solutionCenterCode} -{" "} {user.solutionCenterName}
                    </TableCell>
                    <TableCell>
                      {statusBadge(user.statusUser)}
                    </TableCell>
                    <TableCell align="right">
                      {updateButton(user)}
                    </TableCell>
                  </TableRow>
                ))
              }
            </TableBody>
          </Table>
        </TableContainer>
        {!listLoading && !listError && items.length > 0 && (
            <Stack sx={{ display: { xs: "flex", md: "none", }, p: 2, gap: 1.5, }}>
              {items.map((user) => (
                <Box key={user.idUser} sx={{ p: 2, borderRadius: 2, border: "1px solid #E0CDBB", }}>
                  <Stack sx={{ flexDirection: "row", alignItems: "center", gap: 1.3, mb: 3, }}>
                    <Box sx={{ minWidth: 0 }}>
                      <Typography sx={{ color: "#4B2E1F", fontWeight: 800, overflowWrap: "anywhere", }}>
                        {user.userLogin}
                      </Typography>
                      <Typography sx={{ fontSize: 13, color: "text.secondary", overflowWrap: "anywhere", }}>
                        {user.userName}
                      </Typography>
                    </Box>
                    {statusBadge(user.statusUser)}
                  </Stack>
                  <Typography sx={{ fontSize: 13, mt: 1.5 }}>
                    **Rol:** {user.nameRole}
                  </Typography>
                  <Typography sx={{ fontSize: 13, mt: 0.5 }}>
                    **Centro:** {user.solutionCenterCode} -{" "}
                    {user.solutionCenterName}
                  </Typography>
                  <Box sx={{ mt: 2, display: "flex", justifyContent: "flex-end", }}>
                    {updateButton(user)}
                  </Box>
                </Box>
              ))}
            </Stack>
          )}
        {(listLoading || (!listError && items.length === 0)) && (
          <Stack sx={{ alignItems: "center", gap: 1.5, py: 6, px: 2, }}>
            {listLoading ? (
              <CircularProgress size={28} sx={{ color: "#4B2E1F" }} />
            ) : (
              <InfoOutlinedIcon sx={{ color: "#8B6A55", fontSize: 32, }} />
            )}
            <Typography sx={{ color: "#6B4A3A", textAlign: "center", }}>
              {listLoading ? "Consultando usuarios..." : appliedSearch ? "No se encontraron usuarios para esa búsqueda." : "No hay usuarios registrados."}
            </Typography>
          </Stack>
        )}
        {!listLoading && !listError && (
          <TablePagination
            component="div"
            count={total}
            page={Math.min(page - 1, Math.max(0, Math.ceil(total / take) - 1))}
            rowsPerPage={take}
            rowsPerPageOptions={[10, 20, 50]}
            onPageChange={(_event, newPage) => {
              setPage(newPage + 1);
            }}
            onRowsPerPageChange={(event) => {
              setTake(Number(event.target.value));
              setPage(1);
            }}
            labelRowsPerPage="Filas por página"
            labelDisplayedRows={({ from, to, count, }) => `${from}–${to} de ${count}`}
            sx={{
              borderTop: "1px solid #EAD9C9",
              color: "#4B2E1F",

              "& .MuiTablePagination-toolbar": {
                display: "flex",
                alignItems: "center",
                flexWrap: "wrap",
                justifyContent: "flex-end",
                minHeight: 56,
                py: 1,
                rowGap: 1,
              },

              "& .MuiTablePagination-selectLabel": {
                margin: 0,
                lineHeight: "24px",
              },

              "& .MuiTablePagination-input": {
                display: "inline-flex",
                alignItems: "center",
                height: 36,
              },

              "& .MuiTablePagination-select": {
                display: "flex",
                alignItems: "center",
                minHeight: "0 !important",
                lineHeight: "24px",
                paddingTop: "0 !important",
                paddingBottom: "0 !important",
              },

              "& .MuiTablePagination-displayedRows": {
                margin: 0,
                lineHeight: "24px",
              },

              "& .MuiTablePagination-spacer": {
                display: {
                  xs: "none",
                  sm: "block",
                },
              },
            }}
          />
        )}
      </Paper>

      <Dialog open={editOpen} onClose={ updating ? undefined : closeEdit } fullWidth fullScreen={isMobile} maxWidth="sm" aria-labelledby="user-edit-title" slotProps={{ paper: { sx: { bgcolor: "#FFFDF8", borderRadius: isMobile ? 0 : "18px", maxWidth: isMobile ? "100%" : 600, maxHeight: isMobile ? "100dvh" : "calc(100dvh - 32px)", },},}}>
        <DialogTitle id="user-edit-title" sx={{ px: { xs: 2.5, sm: 3.5 }, pt: 3, pb: 1, color: "#4B2E1F", }}>
          <Stack direction="row" sx={{ alignItems: "center", gap: 1, }}>
            <EditOutlinedIcon sx={{ fontSize: 27 }} />
            <Typography component="span" sx={{ fontWeight: 800, fontSize: { xs: 21, sm: 25, },}}>
              Actualizar usuario
            </Typography>
          </Stack>
        </DialogTitle>
        <Box component="form" noValidate onSubmit={(event) => { event.preventDefault(); void updateUser(); }} sx={{ display: "flex", flexDirection: "column", minHeight: 0, flex: 1, }}>
          <DialogContent sx={{ px: { xs: 2.5, sm: 3.5 }, overflowY: "auto", }}>
            <Stack sx={{ gap: 2.5, pt: 1, }}>
              <Typography sx={{ fontSize: 14, color: "#7A6252", }}>
                Modifica el rol, el centro de soluciones o el estado del usuario autorizado.
              </Typography>
              {editError && (
                <Alert severity="warning">
                  {editError}
                </Alert>
              )}
              <TextField label="Usuario de intranet" fullWidth disabled value={ editingUser?.userLogin ?? "" } sx={fieldSx} />
              <FormControl fullWidth disabled={updating}>
                <InputLabel id="edit-user-role-label">
                  Rol *
                </InputLabel>
                <Select<number | "">
                  labelId="edit-user-role-label"
                  label="Rol *"
                  value={editForm.idRole}
                  startAdornment={
                    <InputAdornment position="start">
                      <AdminPanelSettingsOutlinedIcon
                        sx={{
                          color: "#8B6A55",
                          ml: 1,
                        }}
                      />
                    </InputAdornment>
                  }
                  onChange={(event) => {
                    setEditForm((old) => ({
                      ...old,
                      idRole: Number(
                        event.target.value
                      ),
                    }));
                    setEditError("");
                  }}
                  sx={{
                    borderRadius: "13px",
                  }}
                  MenuProps={{
                    slotProps: {
                      paper: {
                        sx: { maxHeight: 320 },
                      },
                    },
                  }}
                >
                  {roles.map((role) => (
                    <MenuItem key={role.idRole} value={role.idRole} disabled={ role.statusRole !== 1 && role.idRole !== editForm.idRole }>
                      {role.nameRole} {role.statusRole !== 1 ? " (Inactivo)" : ""}
                    </MenuItem>
                  ))}
                </Select>
              </FormControl>
              <FormControl fullWidth disabled={updating}>
                <InputLabel id="edit-user-center-label">
                  Centro de soluciones *
                </InputLabel>
                <Select<number | "">
                  labelId="edit-user-center-label"
                  label="Centro de soluciones *"
                  value={editForm.solutionCenterId}
                  onChange={(event) => {
                    setEditForm((old) => ({
                      ...old,
                      solutionCenterId: Number(
                        event.target.value
                      ),
                    }));
                    setEditError("");
                  }}
                  startAdornment={
                    <InputAdornment position="start">
                      <StorefrontOutlinedIcon
                        sx={{
                          color: "#8B6A55",
                          ml: 1,
                        }}
                      />
                    </InputAdornment>
                  }
                  sx={{
                    borderRadius: "13px",
                  }}
                  MenuProps={{
                    slotProps: {
                      paper: {
                        sx: { maxHeight: 350 },
                      },
                    },
                  }}
                >
                  {centers.map((center) => (
                    <MenuItem key={center.solutionCenterId} value={center.solutionCenterId}>
                      {center.solutionCenterCode} -{" "} {center.solutionCenterName}
                    </MenuItem>
                  ))}
                </Select>
              </FormControl>
              <Stack direction="row" sx={{ alignItems: "center", gap: 1.2, }}>
                <ButtonBase
                  role="switch"
                  aria-checked={ editForm.statusUser }
                  aria-label="Activar o inactivar usuario"
                  disabled={updating}
                  onClick={() =>
                    setEditForm((old) => ({
                      ...old,
                      statusUser: !old.statusUser,
                    }))
                  }
                  sx={{
                    width: 53,
                    height: 30,
                    borderRadius: "999px",
                    p: "3px",
                    flexShrink: 0,

                    justifyContent: editForm.statusUser
                      ? "flex-end"
                      : "flex-start",

                    bgcolor: editForm.statusUser
                      ? "#4B2E1F"
                      : "#AFA19A",

                    "&:focus-visible": {
                      outline:
                        "3px solid #DDA665",
                      outlineOffset: 2,
                    },
                  }}
                >
                  <Box sx={{ width: 24, height: 24, bgcolor: "#FFFDF8", borderRadius: "50%", display: "grid", placeItems: "center", }}>
                    {editForm.statusUser && (
                      <CheckRoundedIcon sx={{ color: "#4B2E1F", fontSize: 19, }} />
                    )}
                  </Box>
                </ButtonBase>
                <Typography sx={{ color: "#4B2E1F", fontSize: 15, }}>
                  {editForm.statusUser ? "Activo" : "Inactivo"}
                </Typography>
              </Stack>
            </Stack>
          </DialogContent>
          <DialogActions sx={{ px: { xs: 2.5, sm: 3.5 }, py: 2.5, gap: 1, flexWrap: "wrap", }}>
            <Button type="button" variant="outlined" startIcon={ <CloseOutlinedIcon /> } onClick={closeEdit} disabled={updating} sx={{ ...outlineButtonSx, px: 2, }}>
              Cancelar
            </Button>
            <Button
              type="submit"
              variant="contained"
              disabled={updating}
              startIcon={
                updating ? (
                  <CircularProgress size={16} color="inherit" />
                ) : (
                  <SaveOutlinedIcon />
                )
              }
              sx={{
                ...solidButtonSx,
                px: 2,
              }}
            >
              {updating ? "Actualizando..." : "Actualizar"}
            </Button>
          </DialogActions>
        </Box>
      </Dialog>

      <ResponseModal data={responseModal} onClose={() => setResponseModal(null) } />
    </Container>
  );
}