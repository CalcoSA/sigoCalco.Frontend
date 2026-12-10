import { Alert, Box, Button, ButtonBase, CircularProgress, Container, Dialog, DialogActions, DialogContent, DialogTitle, Paper, Typography, } from "@mui/material";
import { ResponseModal, type ResponseModalData, } from "../../components/common/ResponseModal";
import AccountCircleOutlinedIcon from "@mui/icons-material/AccountCircleOutlined";
import DeleteOutlineOutlinedIcon from "@mui/icons-material/DeleteOutlineOutlined";
import FileDownloadOutlinedIcon from "@mui/icons-material/FileDownloadOutlined";
import DescriptionOutlinedIcon from "@mui/icons-material/DescriptionOutlined";
import AccessTimeOutlinedIcon from "@mui/icons-material/AccessTimeOutlined";
import VisibilityOutlinedIcon from "@mui/icons-material/VisibilityOutlined";
import UploadFileOutlinedIcon from "@mui/icons-material/UploadFileOutlined";
import ArrowBackOutlinedIcon from "@mui/icons-material/ArrowBackOutlined";
import HistoryOutlinedIcon from "@mui/icons-material/HistoryOutlined";
import FolderOutlinedIcon from "@mui/icons-material/FolderOutlined";
import type { DocumentVersion } from "../../models/document.model";
import type { DocumentDetail } from "../../models/document.model";
import CloseOutlinedIcon from "@mui/icons-material/CloseOutlined";
import { documentService } from "../../services/documentService";
import AddOutlinedIcon from "@mui/icons-material/AddOutlined";
import { getErrorMessage } from "../../services/errorService";
import { folderService } from "../../services/folderService";
import { useEffect, useMemo, useRef, useState } from "react";
import useMediaQuery from "@mui/material/useMediaQuery";
import { useNavigate, useParams } from "react-router";

const brown = "#4B2E1F";
const border = "#E0CDBB";

const panelSx = {
  bgcolor: "#FFFDF8",
  border: `1px solid ${border}`,
  borderRadius: 3,
  overflow: "hidden",
};

type AccessStatus = "loading" | "allowed" | "denied" | "error";
type PreviewType = "pdf" | "image" | "text" | "unsupported";

function getPreviewType(contentType: string): PreviewType {
  const mime = contentType.toLowerCase().split(";")[0].trim();

  if (mime === "application/pdf") return "pdf";

  if (["image/jpeg", "image/png", "image/gif", "image/webp"].includes(mime)) {
    return "image";
  }

  if (mime === "text/plain") return "text";

  return "unsupported";
}

function formatFileSize(bytes: number): string {
  if (bytes < 1024) return `${bytes} B`;

  if (bytes < 1024 * 1024) {
    return `${(bytes / 1024).toLocaleString("es-CO", {
      maximumFractionDigits: 1,
    })} KB`;
  }

  return `${(bytes / (1024 * 1024)).toLocaleString("es-CO", {
    maximumFractionDigits: 1,
  })} MB`;
}

function formatDate(value: string | null): string {
  if (!value) return "Sin registrar";

  const [date, time = ""] = value.split("T");
  const [year, month, day] = date.split("-");

  if (!year || !month || !day) return value;

  return `${day}/${month}/${year}${
    time ? ` · ${time.slice(0, 5)}` : ""
  }`;
}

export function DocumentHistoryPage() {

  const navigate = useNavigate();

  const { folderId, documentId } = useParams<{
    folderId: string;
    documentId: string;
  }>();

  const [deleteVersionTarget, setDeleteVersionTarget] = useState<DocumentVersion | null>(null);
  const [loadedPreviewVersionId, setLoadedPreviewVersionId] = useState<number | null>(null);
  const [responseModal, setResponseModal] = useState<ResponseModalData | null>(null);
  const [documentDetail, setDocumentDetail] = useState<DocumentDetail | null>(null);
  const [selectedVersionId, setSelectedVersionId] = useState<number | null>(null);
  const [createVersionFile, setCreateVersionFile] = useState<File | null>(null);
  const [accessStatus, setAccessStatus] = useState<AccessStatus>("loading");
  const [previewFileUrl, setPreviewFileUrl] = useState<string | null>(null);
  const versionFileInputRef = useRef<HTMLInputElement | null>(null);
  const preferredVersionIdRef = useRef<number | null>(null);

  const [createVersionError, setCreateVersionError] = useState("");
  const [downloadError, setDownloadError] = useState("");
  const [previewError, setPreviewError] = useState("");
  const [previewText, setPreviewText] = useState("");
  const [pageError, setPageError] = useState("");

  const [createVersionSaving, setCreateVersionSaving] = useState(false);
  const [deleteVersionSaving, setDeleteVersionSaving] = useState(false);
  const [canManageDocuments, setCanManageDocuments] = useState(false);
  const [createVersionOpen, setCreateVersionOpen] = useState(false);
  const [downloadLoading, setDownloadLoading] = useState(false);
  const [previewLoading, setPreviewLoading] = useState(false);  

  const [historyRefreshKey, setHistoryRefreshKey] = useState(0);

  const isMobile = useMediaQuery("(max-width:599.95px)");

  useEffect(() => {
    let active = true;

    const currentFolderId = Number(folderId);
    const currentDocumentId = Number(documentId);

    setAccessStatus("loading");
    setDocumentDetail(null);
    setSelectedVersionId(null);
    setPageError("");
    setCanManageDocuments(false);

    const loadDocument = async () => {
      if (!Number.isSafeInteger(currentFolderId) || currentFolderId <= 0 || !Number.isSafeInteger(currentDocumentId) || currentDocumentId <= 0) {
        setPageError("La dirección del documento no es válida.");
        setAccessStatus("error");
        return;
      }

      try {
        const foldersResponse = await folderService.getAll();

        if (!active) return;

        if (!foldersResponse.isSuccess || !Array.isArray(foldersResponse.result)) {
          throw new Error(foldersResponse.message || "No fue posible consultar los permisos.");
        }

        const folder = foldersResponse.result.find((item) => item.folder_id === currentFolderId);
        const effectivePermissions = folder?.effective_permissions ?? [];
        const hasManagePermission = effectivePermissions.includes("GESTIONAR_DOCUMENTO");
        const hasViewPermission = effectivePermissions.includes("VER_DOCUMENTO");

        if (!hasManagePermission && !hasViewPermission) {
          setAccessStatus("denied");
          return;
        }

        setCanManageDocuments(hasManagePermission);

        const response = await documentService.getById(currentDocumentId);

        if (!active) return;

        if (!response.isSuccess || !response.result) {
          throw new Error(response.message || "No fue posible consultar el documento.");
        }

        const detail = response.result;

        if (detail.document_id !== currentDocumentId || detail.folder_id !== currentFolderId) {
          throw new Error("El documento no pertenece a la carpeta indicada.");
        }

        if (!Array.isArray(detail.versions)) {
          throw new Error("El servicio no devolvió las versiones del documento.");
        }

        if (!Array.isArray(detail.trashed_versions)) {
          throw new Error("El servicio no devolvió la información de versiones en papelera.");
        }
        
        const preferredVersion = detail.versions.find((version) => version.document_version_id === preferredVersionIdRef.current);
        const currentVersion = detail.versions.find((version) => version.version_number === detail.current_version_number);
        const mostRecent = [...detail.versions].sort((a, b) => b.version_number - a.version_number)[0];

        preferredVersionIdRef.current = null;

        setDocumentDetail(detail);
        setSelectedVersionId(preferredVersion?.document_version_id ?? currentVersion?.document_version_id ?? mostRecent?.document_version_id ?? null);
        setAccessStatus("allowed");
      } catch (err) {
        if (!active) return;

        setPageError(getErrorMessage(err));
        setAccessStatus("error");
      }
    };

    void loadDocument();

    return () => {
      active = false;
    };
  }, [folderId, documentId, historyRefreshKey]);

  const versions = useMemo(
    () =>
      [...(documentDetail?.versions ?? [])].sort(
        (a, b) =>
          b.created_at.localeCompare(a.created_at) ||
          b.version_number - a.version_number
      ),
    [documentDetail]
  );


  const trashedVersions = useMemo(
    () =>
      [...(documentDetail?.trashed_versions ?? [])].sort(
        (a, b) =>
          b.deleted_at.localeCompare(a.deleted_at)
      ),
    [documentDetail]
  );

  const selectedVersion = useMemo(
    () =>
      versions.find(
        (version) =>
          version.document_version_id === selectedVersionId
      ) ?? null,
    [versions, selectedVersionId]
  );

  const selectedPreviewType = selectedVersion ? getPreviewType(selectedVersion.content_type) : "unsupported";

  useEffect(() => {
    let active = true;
    let objectUrl: string | null = null;

    const controller = new AbortController();

    setPreviewFileUrl(null);
    setPreviewText("");
    setPreviewError("");
    setLoadedPreviewVersionId(null);

    if (!selectedVersion || getPreviewType(selectedVersion.content_type) === "unsupported") {
      setPreviewLoading(false);

      return () => {
        active = false;
        controller.abort();
      };
    }

    setPreviewLoading(true);

    const loadPreview = async () => {
      try {
        const blob = await documentService.getPreview(selectedVersion.document_version_id, controller.signal);

        if (!active) return;

        const typedBlob = new Blob([blob], {
          type: selectedVersion.content_type,
        });

        if (getPreviewType(selectedVersion.content_type) === "text") {
          const content = await typedBlob.text();

          if (!active) return;

          setPreviewText(content);
        } else {
          objectUrl = URL.createObjectURL(typedBlob);
          setPreviewFileUrl(objectUrl);
        }

        setLoadedPreviewVersionId(selectedVersion.document_version_id);
      } catch (err) {
        if (!active || controller.signal.aborted) return;

        setPreviewError(getErrorMessage(err));
      } finally {
        if (active) {
          setPreviewLoading(false);
        }
      }
    };

    void loadPreview();

    return () => {
      active = false;
      controller.abort();

      if (objectUrl) {
        URL.revokeObjectURL(objectUrl);
      }
    };
  }, [selectedVersion]);

  const handleBack = () => {
    const id = Number(folderId);

    navigate(Number.isSafeInteger(id) && id > 0 ? `/biblioteca/biblioteca?folderId=${id}` : "/biblioteca/biblioteca");
  };

  const infoItems = documentDetail
    ? [
        {
          label: "Creado por",
          value: documentDetail.created_by_name,
        },
        {
          label: "Fecha de creación",
          value: formatDate(documentDetail.created_at),
        },
        {
          label: "Última modificación",
          value: formatDate(documentDetail.updated_at),
        },
        {
          label: "Modificado por",
          value: documentDetail.updated_by_name ?? "Sin modificaciones",
        },
        {
          label: "Total de versiones",
          value: String(documentDetail.total_versions),
        },
        {
          label: "Versión actual",
          value: `Versión ${documentDetail.current_version_number}`,
        },
      ]
    : [];

  const handleDownload = async () => {
    if (!selectedVersion || downloadLoading) return;

    setDownloadLoading(true);
    setDownloadError("");

    try {
      const blob = await documentService.download(selectedVersion.document_version_id);

      const url = URL.createObjectURL(blob);
      const link = document.createElement("a");

      link.href = url;
      link.download = selectedVersion.document_name;

      document.body.appendChild(link);

      link.click();
      link.remove();

      window.setTimeout(() => URL.revokeObjectURL(url), 1000);
    } catch (err) {
      setDownloadError(getErrorMessage(err));
    } finally {
      setDownloadLoading(false);
    }
  };

  const handleOpenCreateVersion = () => {
    if (!canManageDocuments || accessStatus !== "allowed" || !documentDetail || createVersionSaving || deleteVersionSaving) {
      return;
    }

    setCreateVersionFile(null);
    setCreateVersionError("");
    setCreateVersionOpen(true);
  };

  const handleCloseCreateVersion = () => {
    if (createVersionSaving) return;

    setCreateVersionOpen(false);
    setCreateVersionFile(null);
    setCreateVersionError("");
  };

  const handleCreateVersion = async () => {
    if (!canManageDocuments || accessStatus !== "allowed" || !documentDetail || createVersionSaving || deleteVersionSaving) {
      return;
    }

    if (!createVersionFile) {
      setCreateVersionError("Debes seleccionar un archivo.");
      return;
    }

    if (createVersionFile.size === 0) {
      setCreateVersionError("El archivo seleccionado está vacío.");
      return;
    }

    const currentDocumentId = documentDetail.document_id;
    const file = createVersionFile;

    setCreateVersionSaving(true);
    setCreateVersionError("");

    try {
      const response = await documentService.createVersion(currentDocumentId, { file });

      if (!response.isSuccess || !response.result || response.result.document_id !== currentDocumentId || response.result.document_version_id <= 0) {
        throw new Error(response.message || "No fue posible crear la versión.");
      }

      preferredVersionIdRef.current = response.result.document_version_id;

      setCreateVersionOpen(false);
      setCreateVersionFile(null);
      setResponseModal({ type: "success", title: "Versión creada", message: response.message || `La versión ${response.result.version_number} ` + "se cargó correctamente.", });
      setHistoryRefreshKey((current) => current + 1);
    } catch (err) {
      const message = getErrorMessage(err);
      setCreateVersionError(message);
      setResponseModal({ type: "error", title: "No fue posible crear la versión", message, });
    } finally {
      setCreateVersionSaving(false);
    }
  };

  const handleRequestDeleteVersion = () => {
    if (!canManageDocuments || accessStatus !== "allowed" || !selectedVersion || deleteVersionSaving || createVersionSaving) {
      return;
    }

    setDeleteVersionTarget(selectedVersion);
    setResponseModal({
      type: "warning",
      title: "Enviar versión a la papelera",
      message:
        `¿Estás seguro de que deseas enviar la versión ` +
        `${selectedVersion.version_number} del documento ` +
        `"${selectedVersion.document_name}" a la papelera? ` +
        "Dejará de aparecer entre las versiones activas.",
      buttonText: "Cancelar",
      confirmText: "Enviar a la papelera",
    });
  };

  const handleCloseVersionResponse = () => {
    if (deleteVersionSaving) return;

    setResponseModal(null);
    setDeleteVersionTarget(null);
  };

  const handleConfirmDeleteVersion = async () => {
    if (!canManageDocuments || accessStatus !== "allowed" || !documentDetail || !deleteVersionTarget || deleteVersionSaving || createVersionSaving) {
      return;
    }

    const versionId = deleteVersionTarget.document_version_id;
    const versionNumber = deleteVersionTarget.version_number;
    const currentFolderId = documentDetail.folder_id;
    const isLastActiveVersion = versions.length === 1 && versions[0].document_version_id === versionId;

    setDeleteVersionSaving(true);

    try {
      const response = await documentService.deleteVersion(versionId);

      if (!response.isSuccess || !response.result || response.result.document_version_id !== versionId || response.result.trash_id <= 0) {
        throw new Error(response.message || "No fue posible enviar la versión a la papelera.");
      }

      setDeleteVersionTarget(null);

      preferredVersionIdRef.current = null;

      if (isLastActiveVersion) {
        setResponseModal(null);
        navigate(`/biblioteca/biblioteca?folderId=${currentFolderId}`, { replace: true });
        return;
      }

      setResponseModal({ type: "success", title: "Versión enviada a la papelera", message: response.message || `La versión ${versionNumber} se envió ` + "correctamente a la papelera.", });
      setHistoryRefreshKey((current) => current + 1);
    } catch (err) {
      setDeleteVersionTarget(null);
      setResponseModal({ type: "error", title: "No fue posible eliminar la versión", message: getErrorMessage(err), });
    } finally {
      setDeleteVersionSaving(false);
    }
  };

  return (
    <Container maxWidth={false} sx={{ width: "100%", maxWidth: 1320, mx: "auto", px: { xs: 2, sm: 3 }, pb: 4, }}>
      <Box sx={{ display: "flex", alignItems: "center", justifyContent: "space-between", flexWrap: "wrap", gap: 2, mb: 3, }}>
        <Box sx={{ display: "flex", alignItems: "center", gap: 1.3, minWidth: 0, }}>
          <HistoryOutlinedIcon sx={{ color: brown, fontSize: { xs: 29, sm: 34 }, flexShrink: 0, }} />
          <Typography component="h1" sx={{ color: brown, fontWeight: 800, fontSize: { xs: 24, sm: 28 }, overflowWrap: "anywhere", }}>
            Historial de versiones
          </Typography>
        </Box>
        <Button
          type="button"
          variant="outlined"
          startIcon={<ArrowBackOutlinedIcon />}
          onClick={handleBack}
          sx={{
            borderColor: "#8B6A55",
            color: brown,
            bgcolor: "#FFFDF8",
            borderRadius: "9px",
            textTransform: "none",
            fontWeight: 600,
            fontSize: 13,
            minHeight: 36,
            px: 2,
            "&:hover": {
              bgcolor: "#F7E8D8",
              borderColor: brown,
            },
          }}
        >
          Volver
        </Button>
      </Box>
      {accessStatus === "loading" && (
        <Box sx={{ display: "flex", alignItems: "center", justifyContent: "center", gap: 2, py: 7, flexWrap: "wrap", }}>
          <CircularProgress size={28} sx={{ color: brown }} />
          <Typography sx={{ color: "#8B6A55" }}>
            Consultando información del documento...
          </Typography>
        </Box>
      )}
      {accessStatus === "denied" && (
        <Alert severity="warning">
          No tienes permisos para consultar el historial de documentos de esta carpeta.
        </Alert>
      )}
      {accessStatus === "error" && (
        <Alert severity="error">{pageError}</Alert>
      )}
      {accessStatus === "allowed" && documentDetail && (
        <Box sx={{ display: "flex", flexDirection: "column", gap: 2.5, }}>
          <Paper elevation={0} sx={{ ...panelSx, p: { xs: 2, sm: 3 },}}>
            <Box sx={{ display: "flex", alignItems: "flex-start", gap: 1.5, minWidth: 0, mb: 2.5, }}>
              <Box sx={{ width: 52, height: 52, flexShrink: 0, bgcolor: "#F7E8D8", borderRadius: 2, display: "grid", placeItems: "center", }}>
                <DescriptionOutlinedIcon sx={{ color: "#A87947", fontSize: 30, }} />
              </Box>
              <Typography component="h2" sx={{ color: brown, fontSize: { xs: 17, sm: 21 }, fontWeight: 800, overflowWrap: "anywhere", minWidth: 0, alignSelf: "center", }}>
                {documentDetail.document_name}
              </Typography>
            </Box>
            <Box sx={{ display: "flex", alignItems: "flex-start", gap: 1, bgcolor: "#FAF6F1", border: "1px solid #EAD9C9", borderRadius: 2, p: 1.5, mb: 2.5, }}>
              <FolderOutlinedIcon sx={{ color: "#A87947", fontSize: 20, flexShrink: 0, }} />
              <Typography sx={{ color: "#6B4A3A", fontSize: 13, overflowWrap: "anywhere", }}>
                {documentDetail.folder_path}
              </Typography>
            </Box>
            <Box sx={{ display: "grid", gridTemplateColumns: { xs: "minmax(0, 1fr)", sm: "repeat(2, minmax(0, 1fr))", lg: "repeat(3, minmax(0, 1fr))", }, gap: 1.5, }}>
              {infoItems.map((item) => (
                <Box key={item.label} sx={{ bgcolor: "#FFFBF7", border: "1px solid #F0E5D9", borderRadius: 2, p: 1.5, minWidth: 0, }}>
                  <Typography sx={{ color: "#8B6A55", fontSize: 11, fontWeight: 700, mb: 0.7, }}>
                    {item.label}
                  </Typography>
                  <Typography sx={{ color: brown, fontSize: 13, fontWeight: 700, overflowWrap: "anywhere", }}>
                    {item.value}
                  </Typography>
                </Box>
              ))}
            </Box>
          </Paper>
          <Box sx={{ display: "grid", gridTemplateColumns: { xs: "minmax(0, 1fr)", lg: "400px minmax(0, 1fr)", }, gap: 2.5, alignItems: "start", }}>
            <Box sx={{ display: "flex", flexDirection: "column", gap: 2.5, minWidth: 0, }}>
              <Paper elevation={0} sx={{ ...panelSx, minWidth: 0, }}>
                <Box sx={{ display: "flex", flexWrap: "wrap", alignItems: "center", gap: 1, bgcolor: "#F7E8D8", px: 2, py: 2, borderBottom: `1px solid ${border}`, }}>
                  <HistoryOutlinedIcon sx={{ color: brown, fontSize: 22, }} />
                  <Typography sx={{ color: brown, fontSize: 15, fontWeight: 800, flex: 1, }}>
                    Línea de tiempo
                  </Typography>
                  <Typography sx={{ color: "#8B6A55", fontSize: 12, fontWeight: 800, }}>
                    {documentDetail.total_versions}
                  </Typography>
                  {canManageDocuments && (
                    <Button
                      type="button"
                      variant="contained"
                      size="small"
                      startIcon={<AddOutlinedIcon />}
                      onClick={handleOpenCreateVersion}
                      disabled={createVersionSaving || deleteVersionSaving}
                      sx={{
                        bgcolor: brown,
                        color: "#FFFFFF",
                        borderRadius: "8px",
                        textTransform: "none",
                        fontWeight: 600,
                        fontSize: 12,
                        boxShadow: "none",
                        "&:hover": {
                          bgcolor: "#6B4A3A",
                          boxShadow: "none",
                        },
                      }}
                    >
                      Crear versión
                    </Button>
                  )}
                </Box>                
                <Box sx={{ p: { xs: 1.5, sm: 2 }, maxHeight: { xs: 380, sm: 480, lg: 560, }, overflowY: "auto", overflowX: "hidden", overscrollBehavior: "contain", scrollbarGutter: "stable", }}>
                  {versions.length === 0 ? (
                    <Typography sx={{ color: "#8B6A55", fontSize: 13, textAlign: "center", py: 4, }}>
                      No hay versiones disponibles.
                    </Typography>
                  ) : (
                    <Box component="ol" sx={{ listStyle: "none", p: 0, m: 0, }}>
                      {versions.map((version, index) => {
                        const selected = selectedVersionId === version.document_version_id;
                        const current = version.version_number === documentDetail.current_version_number;

                        return (
                          <Box component="li" key={version.document_version_id} sx={{ display: "flex", gap: 1, minWidth: 0, pb: index === versions.length - 1 ? 0 : 2, }}>
                            <Box sx={{ width: 23, flexShrink: 0, position: "relative", display: "flex", justifyContent: "center", }}>
                              {index < versions.length - 1 && (
                                <Box sx={{ position: "absolute", top: 22, bottom: -16, width: 2, bgcolor: "#E0CDBB", }} />
                              )}
                              <Box sx={{ width: 14, height: 14, mt: 2, borderRadius: "50%", bgcolor: selected ? brown : "#FFFDF8", border: "3px solid #A87947", boxShadow: selected ? "0 0 0 4px #F7E8D8" : "none", zIndex: 1, }} />
                            </Box>
                            <ButtonBase
                              type="button"
                              aria-pressed={selected}
                              aria-label={`Ver versión ${version.version_number} de ${version.document_name}`}
                              onClick={() =>
                                setSelectedVersionId(version.document_version_id)
                              }
                              sx={{
                                display: "flex",
                                alignItems: "flex-start",
                                gap: 1.3,
                                width: "100%",
                                minWidth: 0,
                                p: { xs: 1.4, sm: 1.8 },
                                textAlign: "left",
                                borderRadius: 2.5,
                                bgcolor: selected
                                  ? "#F7E8D8"
                                  : "#FFFDF8",
                                border: selected
                                  ? "1px solid #A87947"
                                  : `1px solid ${border}`,
                                transition:
                                  "background-color 0.15s ease",
                                "&:hover": {
                                  bgcolor: "#F7E8D8",
                                },
                                "&:focus-visible": {
                                  outline: "2px solid #4B2E1F",
                                  outlineOffset: 2,
                                },
                              }}
                            >
                              <Box sx={{ width: 40, height: 40, flexShrink: 0, borderRadius: "50%", bgcolor: selected ? brown : "#F7E8D8", color: selected ? "#FFFFFF" : brown, display: "grid", placeItems: "center", fontWeight: 800, fontSize: 12, }}>
                                V{version.version_number}
                              </Box>
                              <Box sx={{ minWidth: 0, flex: 1, }}>
                                <Typography sx={{ color: brown, fontSize: 14, fontWeight: 800, }}>
                                  Versión {version.version_number} {current ? " · Actual" : ""}
                                </Typography>
                                <Typography sx={{ color: brown, fontSize: 12, mt: 0.8, lineHeight: 1.5, overflowWrap: "anywhere", }}>
                                  {version.document_name}
                                </Typography>
                                <Typography sx={{ color: "#8B6A55", fontSize: 11, mt: 0.5, }}>
                                  {formatFileSize(version.file_size)} {" · "} {version.format.toUpperCase()}
                                </Typography>
                                <Box sx={{ display: "flex", alignItems: "flex-start", gap: 0.7, mt: 1.1, }}>
                                  <AccountCircleOutlinedIcon sx={{ color: "#A87947", fontSize: 16, flexShrink: 0, }} />
                                  <Typography sx={{ color: "#6B4A3A", fontSize: 11, overflowWrap: "anywhere", }}>
                                    {version.created_by_name}
                                  </Typography>
                                </Box>
                                <Box sx={{ display: "flex", alignItems: "center", gap: 0.7, mt: 0.8, }}>
                                  <AccessTimeOutlinedIcon sx={{ color: "#A87947", fontSize: 16, flexShrink: 0, }} />
                                  <Typography sx={{ color: "#8B6A55", fontSize: 11, }}>
                                    {formatDate(version.created_at)}
                                  </Typography>
                                </Box>
                              </Box>
                            </ButtonBase>
                          </Box>
                        );
                      })}
                    </Box>
                  )}
                </Box>
              </Paper>
              <Paper elevation={0} sx={{ ...panelSx, minWidth: 0, }}>
                <Box sx={{ display: "flex", alignItems: "center", gap: 1, px: 2, py: 2, bgcolor: "#F7E8D8", borderBottom: `1px solid ${border}`, }}>
                  <DeleteOutlineOutlinedIcon sx={{ color: brown, fontSize: 22, flexShrink: 0, }} />
                  <Typography sx={{ color: brown, fontSize: 15, fontWeight: 800, flex: 1, }}>
                    Versiones en papelera
                  </Typography>
                  <Typography sx={{ color: "#8B6A55", fontSize: 12, fontWeight: 800, }}>
                    {trashedVersions.length}
                  </Typography>
                </Box>
                <Box sx={{ p: { xs: 1.5, sm: 2 }, maxHeight: { xs: 320, sm: 400 }, overflowY: "auto", overscrollBehavior: "contain", }}>
                  {trashedVersions.length === 0 ? (
                    <Box sx={{ display: "flex", flexDirection: "column", alignItems: "center", justifyContent: "center", gap: 1.5, py: 4, px: 2, }}>
                      <DeleteOutlineOutlinedIcon sx={{ color: "#C9AC91", fontSize: 37, }} />
                      <Typography sx={{ color: "#8B6A55", fontSize: 12, textAlign: "center", }}>
                        No hay versiones en la papelera.
                      </Typography>
                    </Box>
                  ) : (
                    <Box component="ul" sx={{ listStyle: "none", display: "flex", flexDirection: "column", gap: 1.5, p: 0, m: 0, }}>
                      {trashedVersions.map((version) => (
                        <Box component="li" key={version.trash_id} sx={{ bgcolor: "#FAF6F1", border: `1px solid ${border}`, borderRadius: 2.5, p: { xs: 1.5, sm: 2 }, minWidth: 0, }}>
                          <Box sx={{ display: "flex", justifyContent: "space-between", alignItems: "flex-start", gap: 1, flexWrap: "wrap", mb: 1, }}>
                            <Typography sx={{ color: brown, fontSize: 13, fontWeight: 800, }}>
                              Versión {version.version_number}
                            </Typography>
                            <Typography sx={{ color: "#8B6A55", bgcolor: "#EFE2D6", borderRadius: 2, px: 1, py: 0.4, fontSize: 10, fontWeight: 800, }}>
                              En papelera
                            </Typography>
                          </Box>
                          <Typography sx={{ color: brown, fontSize: 12, fontWeight: 700, overflowWrap: "anywhere", lineHeight: 1.6, }}>
                            {version.document_name}
                          </Typography>
                          <Typography sx={{ color: "#8B6A55", fontSize: 11, mt: 0.5, mb: 1.5, }}>
                            {formatFileSize(version.file_size)} {" · "} {version.format.toUpperCase()}
                          </Typography>
                          <Box sx={{ display: "flex", flexDirection: "column", gap: 0.8, pt: 1.5, borderTop: "1px solid #EAD9C9", }}>
                            <Typography sx={{ color: "#6B4A3A", fontSize: 11, overflowWrap: "anywhere", }}>
                              <strong>
                                Creada por:
                              </strong>{" "}
                              {version.created_by_name}
                            </Typography>
                            <Typography sx={{ color: "#8B6A55", fontSize: 11, }}>
                              <strong>
                                Creación:
                              </strong>{" "}
                              {formatDate(version.created_at)}
                            </Typography>
                            <Typography sx={{ color: "#6B4A3A", fontSize: 11, overflowWrap: "anywhere", }}>
                              <strong>
                                Eliminada por:
                              </strong>{" "}
                              {version.deleted_by_name}
                            </Typography>
                            <Typography sx={{ color: "#8B6A55", fontSize: 11, }}>
                              <strong>
                                Eliminación:
                              </strong>{" "}
                              {formatDate(version.deleted_at)}
                            </Typography>
                            <Typography sx={{ color: "#8B6A55", fontSize: 11, }}>
                              <strong>Vencimiento:</strong>{" "} {formatDate(version.expires_at)}
                            </Typography>
                          </Box>
                        </Box>
                      ))}
                    </Box>
                  )}
                </Box>
              </Paper>
            </Box>
            <Paper elevation={0} sx={{ ...panelSx, minWidth: 0, minHeight: { xs: 450, lg: 600 }, display: "flex", flexDirection: "column", }}>
              <Box sx={{ display: "flex", alignItems: "center", flexWrap: "wrap", gap: 1, px: 2.5, py: 2, borderBottom: "1px solid #EAD9C9", }}>
                <VisibilityOutlinedIcon sx={{ color: brown, fontSize: 23 }} />
                <Typography sx={{ color: brown, fontSize: 15, fontWeight: 800, flex: 1, }}>
                  Vista previa
                </Typography>
                <Button
                  type="button"
                  variant="outlined"
                  size="small"
                  disabled={!selectedVersion || downloadLoading}
                  onClick={handleDownload}
                  startIcon={
                    downloadLoading
                      ? <CircularProgress size={16} color="inherit" />
                      : <FileDownloadOutlinedIcon />
                  }
                  sx={{
                    borderColor: "#8B6A55",
                    color: brown,
                    borderRadius: "8px",
                    textTransform: "none",
                    fontWeight: 600,
                    fontSize: 12,
                    "&:hover": {
                      bgcolor: "#F7E8D8",
                      borderColor: brown,
                    },
                  }}
                >
                  {downloadLoading ? "Descargando..." : "Descargar"}
                </Button>
                {canManageDocuments && (
                  <Button
                    type="button"
                    variant="outlined"
                    color="error"
                    size="small"
                    startIcon={<DeleteOutlineOutlinedIcon />}                  
                    onClick={handleRequestDeleteVersion}
                    disabled={ !selectedVersion || deleteVersionSaving || createVersionSaving }
                    sx={{
                      borderRadius: "8px",
                      textTransform: "none",
                      fontWeight: 600,
                      fontSize: 12,
                    }}
                  >
                    Eliminar versión
                  </Button>
                )}
              </Box>
              {downloadError && (
                <Alert severity="error" onClose={() => setDownloadError("")} sx={{ mx: 2, mt: 2 }}>
                  {downloadError}
                </Alert>
              )}
              <Box sx={{ flex: 1, p: { xs: 1.5, sm: 2.5 }, bgcolor: "#FAF6F1", minWidth: 0, display: "flex", flexDirection: "column", gap: 2, }}>
                {!selectedVersion ? (
                  <Box sx={{ flex: 1, minHeight: 350, display: "flex", flexDirection: "column", alignItems: "center", justifyContent: "center", gap: 2, bgcolor: "#FFFFFF", border: `1px solid ${border}`, borderRadius: 2, p: 3, }}>
                    <DescriptionOutlinedIcon sx={{ color: "#A87947", fontSize: 52, }} />
                    <Typography sx={{ color: "#8B6A55", fontSize: 13, textAlign: "center", }}>
                      Ninguna versión seleccionada
                    </Typography>
                  </Box>
                ) : (
                  <>
                    <Typography sx={{ color: brown, fontSize: 14, fontWeight: 800, overflowWrap: "anywhere", px: 1, }}>
                      {selectedVersion.document_name}
                    </Typography>
                    {selectedPreviewType === "unsupported" ? (
                      <Box sx={{ minHeight: 350, bgcolor: "#FFFFFF", border: `1px solid ${border}`, borderRadius: 2, p: 3, display: "flex", alignItems: "center", justifyContent: "center", flexDirection: "column", gap: 2, }}>
                        <DescriptionOutlinedIcon sx={{ fontSize: 56, color: "#A87947", }} />
                        <Typography sx={{ color: brown, fontWeight: 800, fontSize: 14, textAlign: "center", }}>
                          Vista previa no disponible
                        </Typography>
                        <Typography sx={{ color: "#8B6A55", fontSize: 12, textAlign: "center", lineHeight: 1.7, }}>
                          Este formato no tiene vista previa integrada. Puedes descargar el documento.
                        </Typography>
                      </Box>
                    ) : previewError ? (
                      <Alert severity="error">
                        {previewError}
                      </Alert>
                    ) : previewLoading || loadedPreviewVersionId !== selectedVersion.document_version_id ? (
                      <Box sx={{ minHeight: 350, display: "flex", alignItems: "center", justifyContent: "center", flexDirection: "column", gap: 2, }}>
                        <CircularProgress size={30} sx={{ color: brown }} />
                        <Typography sx={{ color: "#8B6A55", fontSize: 13, }}>
                          Cargando vista previa...
                        </Typography>
                      </Box>
                    ) : selectedPreviewType === "pdf" &&
                      previewFileUrl ? (
                      <Box component="iframe" src={previewFileUrl} title={`Vista previa de ${selectedVersion.document_name}`} sx={{ display: "block", width: "100%", height: { xs: "65dvh", sm: "75dvh", lg: "800px", }, minHeight: 400, border: "none", borderRadius: 1, bgcolor: "#FFFFFF", }} />
                    ) : selectedPreviewType === "image" &&
                      previewFileUrl ? (
                      <Box sx={{ display: "flex", alignItems: "center", justifyContent: "center", bgcolor: "#FFFFFF", border: `1px solid ${border}`, borderRadius: 2, p: { xs: 1, sm: 2 }, minWidth: 0, }}>
                        <Box component="img" src={previewFileUrl} alt={selectedVersion.document_name} sx={{ display: "block", maxWidth: "100%", maxHeight: "75dvh", width: "auto", height: "auto", objectFit: "contain", }} />
                      </Box>
                    ) : selectedPreviewType === "text" ? (
                      <Box component="pre" sx={{ bgcolor: "#FFFFFF", border: `1px solid ${border}`, borderRadius: 2, p: { xs: 2, sm: 3 }, m: 0, minHeight: 350, maxHeight: "75dvh", overflow: "auto", whiteSpace: "pre-wrap", overflowWrap: "anywhere", fontFamily: "monospace", fontSize: 12, lineHeight: 1.7, color: brown, }}>
                        {previewText || "El archivo no contiene texto."}
                      </Box>
                    ) : (
                      <Alert severity="warning">
                        No fue posible mostrar esta versión.
                      </Alert>
                    )}
                  </>
                )}
              </Box>
            </Paper>
          </Box>
        </Box>
      )}

      <Dialog open={createVersionOpen} onClose={ createVersionSaving ? undefined : handleCloseCreateVersion } fullWidth fullScreen={isMobile} maxWidth="sm" aria-labelledby="create-version-title" slotProps={{ paper: { sx: { bgcolor: "#FFFDF8", borderRadius: isMobile ? 0 : "18px", maxWidth: isMobile ? "100%" : 640, maxHeight: isMobile ? "100dvh" : "calc(100dvh - 32px)", boxShadow: "0 20px 55px rgba(34,20,12,0.24)", },},}}>
        <DialogTitle id="create-version-title" sx={{ px: { xs: 2.5, sm: 3.5 }, pt: { xs: 3, sm: 3.5 }, pb: 1.2, color: brown, }}>
          <Box sx={{ display: "flex", alignItems: "center", gap: 1.3, }}>
            <AddOutlinedIcon sx={{ fontSize: 28 }} />
            <Typography component="span" sx={{ fontSize: { xs: 22, sm: 26 }, fontWeight: 800, }}>
              Crear versión
            </Typography>
          </Box>
        </DialogTitle>
        <Box component="form" noValidate onSubmit={(event) => { event.preventDefault(); void handleCreateVersion(); }} sx={{ display: "flex", flexDirection: "column", minHeight: 0, flex: 1, }}>
          <DialogContent sx={{ px: { xs: 2.5, sm: 3.5 }, pb: 1.5, overflowY: "auto", }}>
            <Box sx={{ display: "flex", flexDirection: "column", gap: { xs: 2.4, sm: 2.8 }, pt: 1, }}>
              <Typography sx={{ color: "#7A6252", fontSize: { xs: 14, sm: 15 }, lineHeight: 1.7, }}>
                Selecciona el archivo que deseas cargar como una nueva versión del documento.
              </Typography>
              <Box sx={{ border: `1px solid ${border}`, borderRadius: "13px", bgcolor: "#FAF6F1", p: 2, }}>
                <Typography sx={{ color: "#8B6A55", fontSize: 11, fontWeight: 800, mb: 0.8, }}>
                  DOCUMENTO
                </Typography>
                <Box sx={{ display: "flex", alignItems: "flex-start", gap: 1, }}>
                  <DescriptionOutlinedIcon sx={{ color: "#A87947", fontSize: 22, flexShrink: 0, }} />
                  <Typography sx={{ color: brown, fontSize: 14, fontWeight: 700, overflowWrap: "anywhere", }}>
                    {documentDetail?.document_name}
                  </Typography>
                </Box>
              </Box>
              {createVersionError && (
                <Alert severity="warning">
                  {createVersionError}
                </Alert>
              )}
              <Box sx={{ display: "flex", flexDirection: "column", gap: 1.5, }}>
                <Typography sx={{ color: brown, fontSize: 15, fontWeight: 800, }}>
                  Archivo de la nueva versión
                </Typography>
                <Box sx={{ display: "flex", flexDirection: { xs: "column", sm: "row", }, alignItems: { xs: "stretch", sm: "center", }, gap: 2, minWidth: 0, }}>
                  <Button
                    type="button"
                    variant="outlined"
                    startIcon={<UploadFileOutlinedIcon />}
                    disabled={createVersionSaving}
                    onClick={() => {
                      versionFileInputRef.current?.click();
                    }}
                    sx={{
                      borderColor: "#8B6A55",
                      color: brown,
                      borderRadius: "13px",
                      textTransform: "none",
                      fontWeight: 600,
                      minHeight: 48,
                      px: 2,
                      flexShrink: 0,
                      "&:hover": {
                        borderColor: brown,
                        bgcolor: "#F7E8D8",
                      },
                    }}
                  >
                    Seleccionar archivo
                  </Button>
                  <input
                    ref={versionFileInputRef}
                    type="file"
                    hidden
                    disabled={createVersionSaving}
                    onClick={(event) => {
                      event.currentTarget.value = "";
                    }}
                    onChange={(event) => {
                      const file =
                        event.currentTarget.files?.[0] ?? null;

                      setCreateVersionFile(file);
                      setCreateVersionError("");
                    }}
                  />
                  <Box sx={{ minWidth: 0, flex: 1, }}>
                    <Typography sx={{ color: createVersionFile ? brown : "#8B6A55", fontSize: 13, fontWeight: createVersionFile ? 700 : 400, overflowWrap: "anywhere", lineHeight: 1.6, }}>
                      {createVersionFile ? createVersionFile.name : "Ningún archivo seleccionado"}
                    </Typography>
                    {createVersionFile && (
                      <Typography sx={{ color: "#8B6A55", fontSize: 12, mt: 0.5, }}>
                        Tamaño:{" "} {formatFileSize(createVersionFile.size)}
                      </Typography>
                    )}
                  </Box>
                </Box>
              </Box>
            </Box>
          </DialogContent>
          <DialogActions sx={{ px: { xs: 2.5, sm: 3.5 }, pb: 3, pt: 2, gap: 1, flexWrap: "wrap", }}>
            <Button
              type="button"
              variant="outlined"
              startIcon={<CloseOutlinedIcon />}
              onClick={handleCloseCreateVersion}
              disabled={createVersionSaving}
              sx={{
                border: "1px solid #8B6A55",
                color: brown,
                bgcolor: "#FFFDF8",
                borderRadius: "13px",
                textTransform: "none",
                fontWeight: 600,
                px: 2,
                py: 1,
                "&:hover": {
                  borderColor: brown,
                  bgcolor: "#F7E8D8",
                },
              }}
            >
              Cancelar
            </Button>
            <Button
              type="submit"
              variant="contained"
              disabled={ createVersionSaving || !createVersionFile || createVersionFile.size === 0 }
              startIcon={
                createVersionSaving ? (
                  <CircularProgress size={16} color="inherit" />
                ) : (
                  <UploadFileOutlinedIcon />
                )
              }
              sx={{
                bgcolor: brown,
                color: "#FFFFFF",
                borderRadius: "13px",
                textTransform: "none",
                fontWeight: 700,
                px: 2,
                py: 1,
                "&:hover": {
                  bgcolor: "#3A2318",
                },
              }}
            >
              {createVersionSaving ? "Cargando..." : "Crear versión"}
            </Button>
          </DialogActions>
        </Box>
      </Dialog>

      <ResponseModal data={responseModal} onClose={handleCloseVersionResponse} onConfirm={ deleteVersionTarget ? () => void handleConfirmDeleteVersion() : undefined } confirmLoading={deleteVersionSaving} />
    </Container>
  );
}