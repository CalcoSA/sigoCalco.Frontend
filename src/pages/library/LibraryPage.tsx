import { Alert, Box, Breadcrumbs, Button, ButtonBase, Checkbox, CircularProgress, Container, Dialog, DialogActions, DialogContent, DialogTitle, FormControl, IconButton, InputLabel, ListItemText, MenuItem, Paper, Select, TextField, Typography, } from "@mui/material";
import type { CreateFolderRequest, Folder, FolderAccessMode, FolderPermissionInput, MoveFolderRequest, UpdateFolderRequest } from "../../models/folder.model";
import { ResponseModal, type ResponseModalData, } from "../../components/common/ResponseModal";
import CreateNewFolderOutlinedIcon from "@mui/icons-material/CreateNewFolderOutlined";
import { libraryPermissionService } from "../../services/libraryPermissionService";
import DriveFileMoveOutlinedIcon from "@mui/icons-material/DriveFileMoveOutlined";
import ChevronRightOutlinedIcon from "@mui/icons-material/ChevronRightOutlined";
import type { LibraryPermission } from "../../models/library-permission.model";
import DescriptionOutlinedIcon from "@mui/icons-material/DescriptionOutlined";
import AccountTreeOutlinedIcon from "@mui/icons-material/AccountTreeOutlined";
import FolderOpenOutlinedIcon from "@mui/icons-material/FolderOpenOutlined";
import FolderCopyOutlinedIcon from "@mui/icons-material/FolderCopyOutlined";
import VisibilityOutlinedIcon from "@mui/icons-material/VisibilityOutlined";
import UploadFileOutlinedIcon from "@mui/icons-material/UploadFileOutlined";
import FolderOutlinedIcon from "@mui/icons-material/FolderOutlined";
import DeleteOutlinedIcon from "@mui/icons-material/DeleteOutlined";
import type { LibraryDocument } from "../../models/document.model";
import RemoveRoundedIcon from "@mui/icons-material/RemoveRounded";
import CloseOutlinedIcon from "@mui/icons-material/CloseOutlined";
import { documentService } from "../../services/documentService";
import EditOutlinedIcon from "@mui/icons-material/EditOutlined";
import SaveOutlinedIcon from "@mui/icons-material/SaveOutlined";
import { getErrorMessage } from "../../services/errorService";
import { folderService } from "../../services/folderService";
import { useEffect, useMemo, useRef, useState } from "react";
import { useNavigate, useSearchParams, } from "react-router";
import AddRoundedIcon from "@mui/icons-material/AddRounded";
import { roleService } from "../../services/roleService";
import useMediaQuery from "@mui/material/useMediaQuery";
import type { Role } from "../../models/role.model";

const brown = "#4B2E1F";
const border = "#E0CDBB";

const panelSx = {
  bgcolor: "#FFFDF8",
  border: `1px solid ${border}`,
  borderRadius: 3,
};

const permissionLabels: Record<string, string> = {
  GESTIONAR_CARPETA: "Gestionar carpetas",
  GESTIONAR_DOCUMENTO: "Gestionar documentos",
  VER_CARPETA: "Ver carpetas",
  VER_DOCUMENTO: "Ver documentos",
  GESTIONAR_PERMISOS_DE_CARPETA: "Gestionar permisos de carpetas",
};

function getPermissionLabel(permissionName: string): string {
  return permissionLabels[permissionName] ?? permissionName;
}

function getFolderPath(folder: Folder, foldersById: Map<number, Folder>): Folder[] {
  const path: Folder[] = [];
  const visited = new Set<number>();

  let current: Folder | undefined = folder;

  while (current && !visited.has(current.folder_id)) {
    visited.add(current.folder_id);
    path.unshift(current);

    current =
      current.parent_folder_id === null
        ? undefined
        : foldersById.get(current.parent_folder_id);
  }

  return path;
}

function formatFileSize(bytes: number): string {
  if (bytes < 1024) {
    return `${bytes} B`;
  }

  if (bytes < 1024 * 1024) {
    return `${(bytes / 1024).toLocaleString("es-CO", {
      maximumFractionDigits: 1,
    })} KB`;
  }

  return `${(bytes / (1024 * 1024)).toLocaleString("es-CO", {
    maximumFractionDigits: 1,
  })} MB`;
}

type NativePreviewType =
  | "pdf"
  | "image"
  | "text"
  | "unsupported";

function getNativePreviewType(contentType: string): NativePreviewType {
  const mimeType = contentType.toLowerCase().split(";")[0].trim();

  if (mimeType === "application/pdf") {
    return "pdf";
  }

  if ([ "image/jpeg", "image/png", "image/gif", "image/webp", ].includes(mimeType)) {
    return "image";
  }

  if (mimeType === "text/plain") {
    return "text";
  }

  return "unsupported";
}

interface FolderTreeNodeProps {
  folder: Folder;
  level: number;
  ancestors: number[];
  childrenByParent: Map<number, Folder[]>;
  expandedIds: Set<number>;
  selectedFolderId: number | null;
  onToggle: (folderId: number) => void;
  onSelect: (folderId: number) => void;
}

function FolderTreeNode({ folder, level, ancestors, childrenByParent, expandedIds, selectedFolderId, onToggle, onSelect, }: FolderTreeNodeProps) {

  if (ancestors.includes(folder.folder_id)) {
    return null;
  }

  const children = childrenByParent.get(folder.folder_id) ?? [];
  const hasChildren = children.length > 0;
  const expanded = expandedIds.has(folder.folder_id);
  const selected = selectedFolderId === folder.folder_id;

  return (
    <Box>
      <Box sx={{ display: "flex", alignItems: "center", gap: 0.5, pl: `${12 + level * 18}px`, pr: 1, py: 0.5, my: 0.4, bgcolor: selected ? brown : "transparent", borderRadius: 2, transition: "background-color 0.15s ease", "&:hover": { bgcolor: selected ? brown : "#F7E8D8", },}}>
        {hasChildren ? (
          <IconButton size="small" onClick={() => onToggle(folder.folder_id)} aria-label={ expanded ? `Contraer ${folder.folder_name}` : `Expandir ${folder.folder_name}` } aria-expanded={expanded} sx={{ color: selected ? "#FFFFFF" : brown, p: 0.5, flexShrink: 0, }}>
            {expanded ? (
              <RemoveRoundedIcon fontSize="small" />
            ) : (
              <AddRoundedIcon fontSize="small" />
            )}
          </IconButton>
        ) : (
          <Box sx={{ width: 28, flexShrink: 0 }} />
        )}
        <ButtonBase onClick={() => onSelect(folder.folder_id)} aria-current={selected ? "location" : undefined} sx={{ flex: 1, minWidth: 0, minHeight: 38, display: "flex", alignItems: "center", justifyContent: "flex-start", gap: 1, textAlign: "left", borderRadius: 1.5, px: 0.5, }}>
          {expanded ? (
            <FolderOpenOutlinedIcon sx={{ fontSize: 21, color: selected ? "#FFFFFF" : "#A87947", flexShrink: 0, }} />
          ) : (
            <FolderOutlinedIcon sx={{ fontSize: 21, color: selected ? "#FFFFFF" : "#A87947", flexShrink: 0, }} />
          )}
          <Typography sx={{ flex: 1, minWidth: 0, fontSize: 13, fontWeight: selected ? 800 : 500, color: selected ? "#FFFFFF" : brown, overflowWrap: "anywhere", lineHeight: 1.4, }}>
            {folder.folder_name}
          </Typography>
          {hasChildren && (
            <Box sx={{ fontSize: 10, fontWeight: 800, color: selected ? "#FFFFFF" : "#8B6A55", bgcolor: selected ? "rgba(255,255,255,0.15)" : "#F7E8D8", borderRadius: 2, minWidth: 22, textAlign: "center", px: 0.7, py: 0.25, }}>
              {children.length}
            </Box>
          )}
        </ButtonBase>
      </Box>
      {hasChildren && expanded && (
        <Box sx={{ ml: `${25 + level * 18}px`, borderLeft: "1px solid #EAD9C9", }}>
          <Box sx={{ ml: `-${25 + level * 18}px`, }}>
            {children.map((child) => (
              <FolderTreeNode key={child.folder_id} folder={child} level={level + 1} ancestors={[...ancestors, folder.folder_id]} childrenByParent={childrenByParent} expandedIds={expandedIds} selectedFolderId={selectedFolderId} onToggle={onToggle} onSelect={onSelect} />
            ))}
          </Box>
        </Box>
      )}
    </Box>
  );
}

export function LibraryPage() {

  const navigate = useNavigate();
  const [searchParams] = useSearchParams();
  const requestedFolderId = Number(searchParams.get("folderId"));

  const [selectedFolderId, setSelectedFolderId] = useState<number | null>(Number.isSafeInteger(requestedFolderId) && requestedFolderId > 0 ? requestedFolderId : null);
  const [selectedPreviewDocument, setSelectedPreviewDocument] = useState<LibraryDocument | null>(null);
  const [uploadDocumentFolderId, setUploadDocumentFolderId] =  useState<number | null>(null);
  const [availablePermissions, setAvailablePermissions] = useState<LibraryPermission[]>([]);
  const [editingPermissions, setEditingPermissions] = useState<FolderPermissionInput[]>([]);
  const [downloadingVersionId, setDownloadingVersionId] = useState<number | null>(null);
  const [responseModal, setResponseModal] = useState<ResponseModalData | null>(null);
  const [deleteFolderTarget, setDeleteFolderTarget] = useState<Folder | null>(null);
  const [selectedPermissionIds, setSelectedPermissionIds] = useState<number[]>([]);
  const [uploadDocumentFile, setUploadDocumentFile] = useState<File | null>(null);
  const [expandedIds, setExpandedIds] = useState<Set<number>>(() => new Set());
  const [editingFolderId, setEditingFolderId] = useState<number | null>(null);
  const [moveDestinationId, setMoveDestinationId] = useState<number | "">("");
  const [accessMode, setAccessMode] = useState<FolderAccessMode>("INHERIT");
  const [previewFileUrl, setPreviewFileUrl] = useState<string | null>(null);
  const [selectedRoleIds, setSelectedRoleIds] = useState<number[]>([]);
  const [documents, setDocuments] = useState<LibraryDocument[]>([]);
  const [availableRoles, setAvailableRoles] = useState<Role[]>([]);
  const uploadFileInputRef = useRef<HTMLInputElement | null>(null);
  const [folders, setFolders] = useState<Folder[]>([]);  

  const [folderDialogMode, setFolderDialogMode] = useState<"create" | "edit">("create");

  const [permissionOptionsLoading, setPermissionOptionsLoading] = useState(false);
  const [uploadDocumentSaving, setUploadDocumentSaving] = useState(false);
  const [deleteFolderSaving, setDeleteFolderSaving] = useState(false);
  const [uploadDocumentOpen, setUploadDocumentOpen] = useState(false);
  const [createFolderSaving, setCreateFolderSaving] = useState(false);
  const [moveFolderSaving, setMoveFolderSaving] = useState(false);
  const [createFolderOpen, setCreateFolderOpen] = useState(false);
  const [documentsLoading, setDocumentsLoading] = useState(false);
  const [previewLoading, setPreviewLoading] = useState(false);
  const [moveFolderOpen, setMoveFolderOpen] = useState(false);
  const [loading, setLoading] = useState(true);

  const [documentsRefreshKey, setDocumentsRefreshKey] = useState(0);
  const [previewRequestKey, setPreviewRequestKey] = useState(0);

  const [uploadDocumentError, setUploadDocumentError] = useState("");
  const [createFolderError, setCreateFolderError] = useState("");
  const [moveFolderError, setMoveFolderError] = useState("");
  const [documentsError, setDocumentsError] = useState("");
  const [previewError, setPreviewError] = useState("");
  const [previewText, setPreviewText] = useState("");  
  const [folderName, setFolderName] = useState("");
  const [error, setError] = useState("");
  
  const isMobile = useMediaQuery("(max-width:599.95px)"); 

  useEffect(() => {
    let active = true;

    const loadFolders = async () => {
      setLoading(true);
      setError("");

      try {
        const response = await folderService.getAll();

        if (!active) return;

        if (!response.isSuccess || !Array.isArray(response.result)
        ) {
          throw new Error(response.message || "No fue posible consultar las carpetas.");
        }

        const data = response.result;

        setFolders(data);

        const root = data.find((folder) => folder.parent_folder_id === null && folder.folder_name.toLowerCase() === "biblioteca") ?? data.find((folder) => folder.parent_folder_id === null);

        setSelectedFolderId((previous) => previous !== null && data.some((folder) => folder.folder_id === previous) ? previous : root?.folder_id ?? null);

        setExpandedIds((previous) => {
          const validIds = new Set(data.map((folder) => folder.folder_id));

          const next = new Set([...previous].filter((id) => validIds.has(id)));

          if (root) {
            next.add(root.folder_id);
          }

          return next;
        });
      } catch (err) {
        if (!active) return;

        setError(getErrorMessage(err));
        setFolders([]);
      } finally {
        if (active) {
          setLoading(false);
        }
      }
    };

    void loadFolders();

    return () => {
      active = false;
    };
  }, []);

  useEffect(() => {
    let active = true;

    const folderId = selectedFolderId;

    setSelectedPreviewDocument(null);

    if (folderId === null) {
      setDocuments([]);
      setDocumentsError("");
      setDocumentsLoading(false);
      return;
    }

    setDocuments([]);
    setDocumentsError("");
    setDocumentsLoading(true);

    const loadDocuments = async () => {
      try {
        const response = await documentService.getByFolder(folderId);

        if (!active) return;

        if (!response.isSuccess || !Array.isArray(response.result)) {
          throw new Error(response.message || "No fue posible consultar los documentos.");
        }

        setDocuments(response.result);

      } catch (err) {
        if (!active) return;

        setDocuments([]);
        setDocumentsError(getErrorMessage(err));

      } finally {
        if (active) {
          setDocumentsLoading(false);
        }
      }
    };

    void loadDocuments();

    return () => {
      active = false;
    };

  }, [selectedFolderId, documentsRefreshKey]);

  useEffect(() => {
    let active = true;
    let objectUrl: string | null = null;

    const controller = new AbortController();

    setPreviewFileUrl(null);
    setPreviewText("");
    setPreviewError("");

    const currentDocument = selectedPreviewDocument;

    if (!currentDocument || currentDocument.folder_id !== selectedFolderId) {
      setPreviewLoading(false);

      return () => {
        active = false;
        controller.abort();
      };
    }

    const previewType = getNativePreviewType(currentDocument.content_type);

    if (previewType === "unsupported") {
      setPreviewLoading(false);

      return () => {
        active = false;
        controller.abort();
      };
    }

    setPreviewLoading(true);

    const loadPreview = async () => {
      try {
        const fileBlob = await documentService.getPreview(currentDocument.document_version_id, controller.signal);

        if (!active) return;

        const typedBlob = new Blob([fileBlob], { type: currentDocument.content_type });

        if (previewType === "text") {
          const content = await typedBlob.text();

          if (active) {
            setPreviewText(content);
          }
        } else {
          objectUrl = URL.createObjectURL(typedBlob);

          if (active) {
            setPreviewFileUrl(objectUrl);
          }
        }

      } catch (err) {
        if (!active || controller.signal.aborted) {
          return;
        }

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

  }, [selectedPreviewDocument, selectedFolderId, previewRequestKey,]);

  const foldersById = useMemo(() => new Map<number, Folder>(folders.map((folder) => [folder.folder_id, folder])), [folders]);

  const childrenByParent = useMemo(() => {
    const map = new Map<number, Folder[]>();

    folders.forEach((folder) => {
      if (folder.parent_folder_id === null) return;

      const siblings = map.get(folder.parent_folder_id) ?? [];

      siblings.push(folder);
      map.set(folder.parent_folder_id, siblings);
    });

    map.forEach((items) => {
      items.sort((a, b) =>
        a.folder_name.localeCompare(b.folder_name, "es")
      );
    });

    return map;
  }, [folders]);

  const rootFolders = useMemo(() => {
    return folders
      .filter((folder) => folder.parent_folder_id === null || !foldersById.has(folder.parent_folder_id))
      .sort((a, b) => a.folder_name.localeCompare(b.folder_name, "es"));
  }, [folders, foldersById]);

  const selectedFolder = selectedFolderId === null ? rootFolders[0] ?? null : foldersById.get(selectedFolderId) ?? null;
  const canManageFolders = selectedFolder?.effective_permissions.includes("GESTIONAR_CARPETA") ?? false;
  const canManageFolderPermissions = selectedFolder?.effective_permissions.includes("GESTIONAR_PERMISOS_DE_CARPETA") ?? false;
  const canManageDocuments = selectedFolder?.effective_permissions.includes("GESTIONAR_DOCUMENTO") ?? false;
  const canViewDocumentHistory = selectedFolder?.effective_permissions.some((permission) => permission === "GESTIONAR_DOCUMENTO" || permission === "VER_DOCUMENTO") ?? false;
  const canMoveSelectedFolder = selectedFolder !== null && selectedFolder.parent_folder_id !== null && canManageFolders;
  const canShowDeleteFolder = selectedFolder !== null && selectedFolder.parent_folder_id !== null && canManageFolders;
  const selectedPath = selectedFolder ? getFolderPath(selectedFolder, foldersById) : [];
  const visiblePreviewDocument = selectedPreviewDocument?.folder_id === selectedFolderId ? selectedPreviewDocument : null;
  const visiblePreviewType = visiblePreviewDocument ? getNativePreviewType(visiblePreviewDocument.content_type) : "unsupported";

  const moveDestinations = useMemo(() => {

    if (!selectedFolder || selectedFolder.parent_folder_id === null) {
      return [];
    }

    const originPath = getFolderPath(selectedFolder, foldersById);
    const originRootId = originPath[0]?.folder_id;

    return folders
      .filter((candidate) => {

        if (!candidate.effective_permissions.includes("GESTIONAR_CARPETA")) {
          return false;
        }

        if (candidate.folder_id === selectedFolder.folder_id) {
          return false;
        }

        if (candidate.folder_id === selectedFolder.parent_folder_id) {
          return false;
        }

        const destinationPath = getFolderPath(candidate, foldersById);

        if (destinationPath[0]?.folder_id !== originRootId) {
          return false;
        }

        if (destinationPath.some((item) => item.folder_id === selectedFolder.folder_id)) {
          return false;
        }

        return true;
      })
      .sort((a, b) => {
        const pathA = getFolderPath(a, foldersById)
          .map((item) => item.folder_name)
          .join(" / ");

        const pathB = getFolderPath(b, foldersById)
          .map((item) => item.folder_name)
          .join(" / ");

        return pathA.localeCompare(pathB, "es");
      });
  }, [folders, foldersById, selectedFolder]);

  const selectedMoveDestination = moveDestinationId === "" ? null : moveDestinations.find((folder) => folder.folder_id === moveDestinationId) ?? null;

  const toggleFolder = (folderId: number) => {
    const isExpanded = expandedIds.has(folderId);

    setExpandedIds((current) => {
      const next = new Set(current);

      if (next.has(folderId)) {
        next.delete(folderId);
      } else {
        next.add(folderId);
      }

      return next;
    });

    if (isExpanded && selectedFolder) {
      const pathIds = getFolderPath(selectedFolder, foldersById).map((folder) => folder.folder_id);

      if (selectedFolder.folder_id !== folderId && pathIds.includes(folderId)) {
        setSelectedFolderId(folderId);
      }
    }
  };

  const selectFolder = (folderId: number) => {
    const folder = foldersById.get(folderId);

    if (!folder) return;

    setSelectedFolderId(folderId);

    const path = getFolderPath(folder, foldersById);

    setExpandedIds((current) => {
      const next = new Set(current);

      path.forEach((item) => {
        next.add(item.folder_id);
      });

      return next;
    });
  };

  const handleOpenCreateFolder = async () => {
    if (!selectedFolder || !canManageFolders) return;

    setFolderDialogMode("create");
    setEditingFolderId(null);
    setEditingPermissions([]);
    setFolderName("");
    setAccessMode("INHERIT");
    setSelectedPermissionIds([]);
    setSelectedRoleIds([]);
    setAvailablePermissions([]);
    setAvailableRoles([]);
    setCreateFolderError("");

    setCreateFolderOpen(true);

    if (!canManageFolderPermissions) return;

    setPermissionOptionsLoading(true);

    try {
      const [permissionsResponse, rolesResponse] =
        await Promise.all([ libraryPermissionService.getAll(), roleService.getAll(), ]);

      if (!permissionsResponse.isSuccess || !Array.isArray(permissionsResponse.result)) {
        throw new Error(permissionsResponse.message || "No fue posible consultar los permisos.");
      }

      if (!rolesResponse.isSuccess || !Array.isArray(rolesResponse.result)) {
        throw new Error(rolesResponse.message || "No fue posible consultar los roles.");
      }

      setAvailablePermissions(permissionsResponse.result);

      setAvailableRoles(rolesResponse.result.filter((role) => role.statusRole === 1));
    } catch (err) {
      setCreateFolderError(getErrorMessage(err));
    } finally {
      setPermissionOptionsLoading(false);
    }
  };

  const handleOpenEditFolder = async () => {
    if (!selectedFolder || !canManageFolderPermissions || createFolderSaving) {
      return;
    }

    const folderId = selectedFolder.folder_id;

    setFolderDialogMode("edit");
    setEditingFolderId(folderId);
    setFolderName(selectedFolder.folder_name);
    setEditingPermissions([]);
    setAvailablePermissions([]);
    setAvailableRoles([]);
    setCreateFolderError("");
    setCreateFolderOpen(true);
    setPermissionOptionsLoading(true);

    try {
      const [ folderResponse, permissionsResponse, rolesResponse, ] = await Promise.all([
        folderService.getById(folderId),
        libraryPermissionService.getAll(),
        roleService.getAll(),
      ]);

      if (!folderResponse.isSuccess || !folderResponse.result) {
        throw new Error(folderResponse.message || "No fue posible consultar la carpeta.");
      }

      if (!permissionsResponse.isSuccess || !Array.isArray(permissionsResponse.result)) {
        throw new Error(permissionsResponse.message || "No fue posible consultar los permisos.");
      }

      if (!rolesResponse.isSuccess || !Array.isArray(rolesResponse.result)) {
        throw new Error(rolesResponse.message || "No fue posible consultar los roles.");
      }

      const detail = folderResponse.result;

      if (!Array.isArray(detail.permissions) || detail.permissions.length === 0) {
        throw new Error("La carpeta no devolvió su configuración de permisos.");
      }

      const configuredIds = new Set(detail.permissions.map((item) => item.permission_id));
      const missingPermissions = permissionsResponse.result.filter((item) => !configuredIds.has(item.permission_id));

      if (missingPermissions.length > 0) {
        throw new Error("La configuración de permisos está incompleta. No es seguro actualizar esta carpeta.");
      }

      setFolderName(detail.folder_name);

      setEditingPermissions(
        detail.permissions.map((permission) => ({
          permission_id: permission.permission_id,
          access_mode: permission.access_mode,
          role_ids: [...permission.role_ids],
        }))
      );

      setAvailablePermissions(permissionsResponse.result);
      setAvailableRoles(rolesResponse.result);

    } catch (err) {
      setEditingPermissions([]);
      setCreateFolderError(getErrorMessage(err));
    } finally {
      setPermissionOptionsLoading(false);
    }
  };

  const handleCreateFolder = async () => {

    if (!selectedFolder || !canManageFolders || createFolderSaving) {
      return;
    }

    const name = folderName.trim();

    if (!name) {
      setCreateFolderError("Debes ingresar el nombre de la carpeta.");
      return;
    }

    if (accessMode !== "INHERIT") {
      if (!canManageFolderPermissions) {
        setCreateFolderError("No tienes permiso para configurar permisos de carpeta.");
        return;
      }

      if (selectedPermissionIds.length === 0) {
        setCreateFolderError("Debes seleccionar al menos un permiso.");
        return;
      }

      if (accessMode === "SELECTED" && selectedRoleIds.length === 0) {
        setCreateFolderError("Debes seleccionar al menos un rol.");
        return;
      }
    }

    const request: CreateFolderRequest = {
      parent_folder_id: selectedFolder.folder_id,
      folder_name: name,

      permissions:
        accessMode === "INHERIT"
          ? []
          : selectedPermissionIds.map((permissionId) => ({
              permission_id: permissionId,
              access_mode: accessMode,
              role_ids:
                accessMode === "SELECTED"
                  ? selectedRoleIds
                  : [],
            })),
    };

    setCreateFolderSaving(true);
    setCreateFolderError("");

    try {
      const response = await folderService.create(request);

      if (!response.isSuccess || !response.result?.folder_id) {
        throw new Error(response.message || "No fue posible crear la carpeta.");
      }

      const createdFolderId = response.result.folder_id;

      setCreateFolderOpen(false);
      setResponseModal({ type: "success", title: "Carpeta creada", message: response.message || `La carpeta "${name}" se creó correctamente.`, });

      try {
        const foldersResponse = await folderService.getAll();

        if (!foldersResponse.isSuccess || !Array.isArray(foldersResponse.result)) {
          throw new Error(foldersResponse.message || "No fue posible actualizar el explorador.");
        }

        const updatedFolders = foldersResponse.result;

        setFolders(updatedFolders);
        setError("");

        const createdFolder = updatedFolders.find((folder) => folder.folder_id === createdFolderId);

        if (createdFolder) {
          const updatedFoldersById = new Map<number, Folder>(updatedFolders.map((folder) => [ folder.folder_id, folder, ]));

          setSelectedFolderId(createdFolder.folder_id);

          setExpandedIds((current) => {
            const next = new Set(current);

            getFolderPath(createdFolder, updatedFoldersById).forEach((folder) => { next.add(folder.folder_id); });

            return next;
          });
        } else {
          setResponseModal({ type: "success", title: "Carpeta creada", message: `La carpeta "${name}" se creó correctamente, ` + "pero no aparece entre las carpetas visibles para tu rol.", });
        }
      } catch (refreshError) {
        setError("La carpeta se creó, pero no fue posible actualizar " + "el explorador: " + getErrorMessage(refreshError));
      }
    } catch (err) {
      setResponseModal({ type: "error", title: "No fue posible crear la carpeta", message: getErrorMessage(err), });
    } finally {
      setCreateFolderSaving(false);
    }
  };

  const updateEditingPermissionMode = (permissionId: number, mode: FolderAccessMode) => {
    setEditingPermissions((current) =>
      current.map((permission) =>
        permission.permission_id === permissionId
          ? {
              ...permission,
              access_mode: mode,
              role_ids:
                mode === "SELECTED" &&
                permission.access_mode === "SELECTED"
                  ? permission.role_ids
                  : [],
            }
          : permission
      )
    );

    setCreateFolderError("");
  };

  const updateEditingPermissionRoles = (permissionId: number, roleIds: number[]) => {
    setEditingPermissions((current) =>
      current.map((permission) =>
        permission.permission_id === permissionId
          ? {
              ...permission,
              role_ids: roleIds,
            }
          : permission
      )
    );

    setCreateFolderError("");
  };

  const handleUpdateFolder = async () => {
    if (folderDialogMode !== "edit" || editingFolderId === null || !canManageFolderPermissions || createFolderSaving || permissionOptionsLoading) {
      return;
    }

    const folderId = editingFolderId;
    const name = folderName.trim();

    if (!name) {
      setCreateFolderError("Debes ingresar el nombre de la carpeta.");
      return;
    }

    if (editingPermissions.length === 0) {
      setCreateFolderError("No se ha cargado la configuración de permisos.");
      return;
    }

    const invalidPermission = editingPermissions.find((permission) => permission.access_mode === "SELECTED" && permission.role_ids.length === 0);

    if (invalidPermission) {
      setCreateFolderError("Los permisos con acceso por roles seleccionados requieren al menos un rol.");
      return;
    }

    const request: UpdateFolderRequest = {
      folder_name: name,
      permissions: editingPermissions.map((permission) => ({
        permission_id: permission.permission_id,
        access_mode: permission.access_mode,
        role_ids:
          permission.access_mode === "SELECTED"
            ? [...permission.role_ids]
            : [],
      })),
    };

    setCreateFolderSaving(true);
    setCreateFolderError("");

    try {
      const response = await folderService.update(folderId, request);

      if (!response.isSuccess || response.result?.folder_id !== folderId) {
        throw new Error(response.message || "No fue posible actualizar la carpeta.");
      }

      setCreateFolderOpen(false);
      setResponseModal({ type: "success", title: "Carpeta actualizada", message: response.message || `La carpeta "${name}" se actualizó correctamente.`, });

      try {
        const foldersResponse = await folderService.getAll();

        if (!foldersResponse.isSuccess || !Array.isArray(foldersResponse.result)) {
          throw new Error(foldersResponse.message || "No fue posible actualizar el explorador.");
        }

        const updatedFolders = foldersResponse.result;

        setFolders(updatedFolders);
        setError("");

        const root = updatedFolders.find((folder) => folder.parent_folder_id === null) ?? null;

        setSelectedFolderId((current) => {
          if (current !== null && updatedFolders.some((folder) => folder.folder_id === current)) {
            return current;
          }

          return root?.folder_id ?? null;
        });

        setExpandedIds((current) => {
          const validIds = new Set(updatedFolders.map((folder) => folder.folder_id));
          const next = new Set([...current].filter((id) => validIds.has(id)));

          if (root) {
            next.add(root.folder_id);
          }

          return next;
        });

      } catch (refreshError) {
        setError("La carpeta se actualizó correctamente, pero no fue posible actualizar el explorador: " + getErrorMessage(refreshError));
      }

    } catch (err) {
      setResponseModal({ type: "error", title: "No fue posible actualizar la carpeta", message: getErrorMessage(err), });
    } finally {
      setCreateFolderSaving(false);
    }
  };

  const handleOpenMoveFolder = () => {
    if (!canMoveSelectedFolder) return;

    setMoveDestinationId("");
    setMoveFolderError("");
    setMoveFolderOpen(true);
  };

  const handleCloseMoveFolder = () => {
    if (moveFolderSaving) return;

    setMoveFolderOpen(false);
    setMoveDestinationId("");
    setMoveFolderError("");
  };

  const handleMoveFolder = async () => {

    if (!selectedFolder || !canMoveSelectedFolder || moveFolderSaving) {
      return;
    }

    const destination = selectedMoveDestination;

    if (!destination) {
      setMoveFolderError("Debes seleccionar una carpeta de destino válida.");
      return;
    }

    const folderId = selectedFolder.folder_id;
    const folderNameToMove = selectedFolder.folder_name;
    const destinationId = destination.folder_id;

    const request: MoveFolderRequest = {
      parent_folder_id: destinationId,
    };

    setMoveFolderSaving(true);
    setMoveFolderError("");

    try {
      const response = await folderService.move(folderId, request);

      if (!response.isSuccess || response.result?.folder_id !== folderId || response.result?.parent_folder_id !== destinationId) {
        throw new Error(response.message || "No fue posible mover la carpeta.");
      }

      setMoveFolderOpen(false);
      setMoveDestinationId("");
      setResponseModal({ type: "success", title: "Carpeta movida", message: response.message || `La carpeta "${folderNameToMove}" se movió correctamente.`, });

      try {
        const foldersResponse = await folderService.getAll();

        if (!foldersResponse.isSuccess || !Array.isArray(foldersResponse.result)) {
          throw new Error(foldersResponse.message || "No fue posible actualizar el explorador.");
        }

        const updatedFolders = foldersResponse.result;

        setFolders(updatedFolders);
        setError("");

        const updatedMap = new Map<number, Folder>(updatedFolders.map((folder) => [ folder.folder_id, folder, ]));
        const movedFolder = updatedMap.get(folderId) ?? null;
        const destinationFolder = updatedMap.get(destinationId) ?? null;
        const rootFolder = updatedFolders.find((folder) => folder.parent_folder_id === null) ?? null;
        const targetFolder = movedFolder ?? destinationFolder ?? rootFolder;

        setSelectedFolderId(targetFolder?.folder_id ?? null);
        setExpandedIds((current) => {

          const validIds = new Set(updatedFolders.map((folder) => folder.folder_id));
          const next = new Set([...current].filter((id) => validIds.has(id)));

          if (targetFolder) {
            const newPath = getFolderPath(targetFolder, updatedMap);
            newPath.forEach((folder) => { next.add(folder.folder_id); });
          }

          return next;
        });

      } catch (refreshError) {
        setError("La carpeta fue movida, pero no fue posible actualizar el explorador: " + getErrorMessage(refreshError));
      }
    } catch (err) {
      const message = getErrorMessage(err);
      setMoveFolderError(message);
      setResponseModal({ type: "error", title: "No fue posible mover la carpeta", message, });
    } finally {
      setMoveFolderSaving(false);
    }
  };

  const handleOpenUploadDocument = () => {
    if (!selectedFolder || !canManageDocuments) {
      return;
    }

    setUploadDocumentFolderId(selectedFolder.folder_id);
    setUploadDocumentFile(null);
    setUploadDocumentError("");
    setUploadDocumentOpen(true);
  };

  const handleCloseUploadDocument = () => {
    if (uploadDocumentSaving) {
      return;
    }

    setUploadDocumentOpen(false);
    setUploadDocumentFile(null);
    setUploadDocumentFolderId(null);
    setUploadDocumentError("");
  };

  const handleUploadDocument = async () => {

    if (uploadDocumentSaving || uploadDocumentFolderId === null) {
      return;
    }

    const folder = foldersById.get(uploadDocumentFolderId);

    if (!folder || !folder.effective_permissions.includes("GESTIONAR_DOCUMENTO")) {
      setUploadDocumentError("No tienes permiso para cargar documentos en esta carpeta.");
      return;
    }

    if (!uploadDocumentFile) {
      setUploadDocumentError("Debes seleccionar un archivo.");
      return;
    }

    if (uploadDocumentFile.size === 0) {
      setUploadDocumentError("El archivo seleccionado está vacío.");
      return;
    }

    const folderId = uploadDocumentFolderId;
    const file = uploadDocumentFile;

    setUploadDocumentSaving(true);
    setUploadDocumentError("");

    try {
      const response = await documentService.upload({ folder_id: folderId, file, });

      if (!response.isSuccess || !response.result || response.result.document_id <= 0 || response.result.folder_id !== folderId) {
        throw new Error(response.message || "No fue posible cargar el documento.");
      }

      setUploadDocumentOpen(false);
      setUploadDocumentFile(null);
      setUploadDocumentFolderId(null);
      setDocumentsRefreshKey((current) => current + 1);
      setResponseModal({ type: "success", title: "Documento cargado", message: response.message || `El documento "${file.name}" se cargó correctamente.`, });

    } catch (err) {
      const message = getErrorMessage(err);
      setUploadDocumentError(message);
      setResponseModal({ type: "error", title: "No fue posible cargar el documento", message, });
    } finally {
      setUploadDocumentSaving(false);
    }
  };

  const handleDownloadDocument = async (fileDocument: LibraryDocument) => {
    if (downloadingVersionId !== null) {
      return;
    }

    const versionId = fileDocument.document_version_id;

    setDownloadingVersionId(versionId);

    try {

      const fileBlob = await documentService.download(versionId);

      if (fileBlob.size === 0) {
        throw new Error("El servidor devolvió un archivo vacío.");
      }

      const fileUrl = URL.createObjectURL(fileBlob);
      const link = window.document.createElement("a");

      link.href = fileUrl;
      link.download = fileDocument.document_name;

      window.document.body.appendChild(link);
      link.click();
      link.remove();

      window.setTimeout(() => {
        URL.revokeObjectURL(fileUrl);
      }, 60000);

    } catch (err) {
      setResponseModal({ type: "error", title: "No fue posible descargar el documento", message: getErrorMessage(err), });
    } finally {
      setDownloadingVersionId(null);
    }
  };

  const handleRequestDeleteFolder = () => {
    if (!selectedFolder || !canShowDeleteFolder || deleteFolderSaving) {
      return;
    }

    setDeleteFolderTarget(selectedFolder);
    setResponseModal({
      type: "warning",
      title: "Enviar carpeta a la papelera",
      message: `¿Estás seguro de que deseas enviar la carpeta ` + `"${selectedFolder.folder_name}" a la papelera? `,
      buttonText: "Cancelar",
      confirmText: "Enviar a la papelera",
    });
  };

  const handleCloseResponseModal = () => {
    if (deleteFolderSaving) {
      return;
    }

    setResponseModal(null);
    setDeleteFolderTarget(null);
  };

  const handleConfirmDeleteFolder = async () => {
    if (!deleteFolderTarget || deleteFolderSaving) {
      return;
    }

    const folderId = deleteFolderTarget.folder_id;
    const folderNameToDelete = deleteFolderTarget.folder_name;
    const parentFolderId = deleteFolderTarget.parent_folder_id;
    const currentFolder = foldersById.get(folderId);

    if (!currentFolder || currentFolder.parent_folder_id === null || !currentFolder.effective_permissions.includes("GESTIONAR_CARPETA")) {
      setDeleteFolderTarget(null);
      setResponseModal({ type: "error", title: "No fue posible eliminar la carpeta", message: "La carpeta no está disponible o no tienes permisos para realizar esta operación.", });
      return;
    }

    setDeleteFolderSaving(true);

    try {
      const response = await folderService.delete(folderId);

      if (!response.isSuccess || !response.result || response.result.folder_id !== folderId || response.result.trash_id <= 0) {
        throw new Error(response.message || "No fue posible enviar la carpeta a la papelera.");
      }
      setDeleteFolderTarget(null);
      setResponseModal({ type: "success", title: "Carpeta enviada a la papelera", message: response.message || `La carpeta "${folderNameToDelete}" ` + "se envió correctamente a la papelera.", });

      try {
        const foldersResponse = await folderService.getAll();

        if (!foldersResponse.isSuccess || !Array.isArray(foldersResponse.result)) {
          throw new Error(foldersResponse.message || "No fue posible actualizar el explorador.");
        }

        const updatedFolders = foldersResponse.result;
        const updatedMap = new Map<number, Folder>(updatedFolders.map((folder) => [ folder.folder_id, folder, ]));
        const parentFolder = parentFolderId === null ? null : updatedMap.get(parentFolderId) ?? null;
        const rootFolder = updatedFolders.find((folder) => folder.parent_folder_id === null && folder.folder_name.toLowerCase() === "biblioteca") ?? updatedFolders.find((folder) => folder.parent_folder_id === null) ?? null;
        const targetFolder = parentFolder ?? rootFolder ?? updatedFolders[0] ?? null;

        setFolders(updatedFolders);
        setError("");
        setSelectedFolderId(targetFolder?.folder_id ?? null);
        setExpandedIds((current) => {
          const validIds = new Set(updatedFolders.map((folder) => folder.folder_id));
          const next = new Set([...current].filter((id) => validIds.has(id)));

          if (targetFolder) {
            getFolderPath(targetFolder, updatedMap).forEach((folder) => {
              next.add(folder.folder_id);
            });
          }

          return next;
        });

      } catch (refreshError) {
        setError("La carpeta fue enviada a la papelera, pero no fue posible actualizar el explorador: " + getErrorMessage(refreshError));
      }
    } catch (err) {
      setDeleteFolderTarget(null);
      setResponseModal({ type: "error", title: "No fue posible eliminar la carpeta", message: getErrorMessage(err),});
    } finally {
      setDeleteFolderSaving(false);
    }
  };

  return (
    <Container maxWidth={false} sx={{ width: "100%", maxWidth: 1320, mx: "auto", px: { xs: 2, sm: 3 }, pb: 4, }}>
      <Box sx={{ display: "flex", justifyContent: "space-between", alignItems: "center", flexWrap: "wrap", gap: 2, mb: 3, }}>
        <Box sx={{ display: "flex", alignItems: "center", gap: 1.3, }}>
          <FolderCopyOutlinedIcon sx={{ color: brown, fontSize: { xs: 29, sm: 34 }, }} />
          <Typography component="h1" sx={{ color: brown, fontWeight: 800, fontSize: { xs: 24, sm: 28 }, }}>
            Biblioteca
          </Typography>
        </Box>
      </Box>
      {error && (
        <Alert severity="error" sx={{ mb: 3 }}>
          {error}
        </Alert>
      )}
      <Box sx={{ display: "grid", gridTemplateColumns: { xs: "minmax(0, 1fr)", lg: "310px minmax(0, 1fr)", xl: "330px minmax(0, 1fr)", }, gap: 2.5, alignItems: "start", }}>
        <Paper elevation={0} sx={{ ...panelSx, minWidth: 0, overflow: "hidden", position: { xs: "static", lg: "sticky", }, top: 16, }}>
          <Box sx={{ display: "flex", alignItems: "center", gap: 1, p: 2, bgcolor: "#F7E8D8", borderBottom: `1px solid ${border}`, }}>
            <AccountTreeOutlinedIcon sx={{ color: brown, fontSize: 22, }} />
            <Typography sx={{ color: brown, fontWeight: 800, fontSize: 15, }}>
              Explorador
            </Typography>
          </Box>
          <Box sx={{ px: 1, py: 1.5, overflowX: "auto", overflowY: "auto", maxHeight: { xs: 380, lg: "calc(100dvh - 230px)", }, minHeight: 160, }}>
            {loading ? (
              <Box sx={{ display: "flex", justifyContent: "center", py: 5, }}>
                <CircularProgress size={28} sx={{ color: brown }} />
              </Box>
            ) : rootFolders.length === 0 ? (
              <Typography sx={{ color: "#8B6A55", fontSize: 13, textAlign: "center", py: 4, }}>
                No hay carpetas disponibles.
              </Typography>
            ) : (
              rootFolders.map((folder) => (
                <FolderTreeNode key={folder.folder_id} folder={folder} level={0} ancestors={[]} childrenByParent={childrenByParent} expandedIds={expandedIds} selectedFolderId={ selectedFolder?.folder_id ?? null } onToggle={toggleFolder} onSelect={selectFolder} />
              ))
            )}
          </Box>
        </Paper>
        <Box sx={{ minWidth: 0 }}>
          <Paper elevation={0} sx={{ ...panelSx, p: { xs: 2, sm: 2.5 }, mb: 2.5, }}>
            <Typography sx={{ color: "#8B6A55", fontSize: 11, fontWeight: 800, letterSpacing: 0.8, mb: 1, }}>
              UBICACIÓN ACTUAL
            </Typography>
            <Breadcrumbs separator={ <ChevronRightOutlinedIcon sx={{ fontSize: 17, color: "#A38B7A", }} /> } aria-label="Ruta actual de la biblioteca" sx={{ mb: 2, "& .MuiBreadcrumbs-ol": { rowGap: 0.5, },}}>
              {selectedPath.map((folder, index) => {
                const isCurrent = index === selectedPath.length - 1;

                return isCurrent ? (
                  <Typography key={folder.folder_id} sx={{ fontWeight: 800, color: brown, fontSize: 13, overflowWrap: "anywhere", }}>
                    {folder.folder_name}
                  </Typography>
                ) : (
                  <Button key={folder.folder_id} size="small" onClick={() => selectFolder(folder.folder_id)} sx={{ color: "#8B6A55", textTransform: "none", p: 0, minWidth: 0, fontSize: 13, }}>
                    {folder.folder_name}
                  </Button>
                );
              })}
            </Breadcrumbs>
            <Box sx={{ display: "flex", alignItems: "center", gap: 1.5, minWidth: 0, }}>
              <Box sx={{ width: 54, height: 54, borderRadius: 2, display: "grid", placeItems: "center", bgcolor: "#F7E8D8", flexShrink: 0, }}>
                <FolderOpenOutlinedIcon sx={{ fontSize: 32, color: "#A87947", }} />
              </Box>
              <Typography sx={{ color: brown, fontSize: { xs: 19, sm: 23 }, fontWeight: 800, overflowWrap: "anywhere", }}>
                {selectedFolder?.folder_name ?? "Selecciona una carpeta"}
              </Typography>
            </Box>            
            {(canManageFolders || canManageFolderPermissions || canManageDocuments) && (
              <Box sx={{ mt: 2, pt: 1.5, borderTop: "1px solid #EAD9C9", display: "flex", justifyContent: "flex-end", alignItems: "center", flexWrap: "wrap", gap: 1, }}>
                {canManageFolders && (
                  <Button
                    type="button"
                    variant="outlined"
                    size="small"
                    startIcon={<CreateNewFolderOutlinedIcon />}
                    onClick={() => void handleOpenCreateFolder()}
                    sx={{
                      borderColor: "#8B6A55",
                      color: "#4B2E1F",
                      bgcolor: "#FFFDF8",
                      borderRadius: "9px",
                      textTransform: "none",
                      fontWeight: 600,
                      fontSize: 12,
                      minHeight: 32,
                      px: 1.5,
                      py: 0.5,
                      whiteSpace: "nowrap",
                      "&:hover": {
                        bgcolor: "#F7E8D8",
                        borderColor: "#4B2E1F",
                      },
                    }}
                  >
                    Nueva carpeta
                  </Button>
                )}
                {canManageFolderPermissions && (
                  <Button
                    type="button"
                    variant="outlined"
                    size="small"
                    startIcon={<EditOutlinedIcon />}
                    onClick={() => void handleOpenEditFolder()}
                    sx={{
                      borderColor: "#8B6A55",
                      color: "#4B2E1F",
                      bgcolor: "#FFFDF8",
                      borderRadius: "9px",
                      textTransform: "none",
                      fontWeight: 600,
                      fontSize: 12,
                      minHeight: 32,
                      px: 1.5,
                      py: 0.5,
                      whiteSpace: "nowrap",
                      "&:hover": {
                        bgcolor: "#F7E8D8",
                        borderColor: "#4B2E1F",
                      },
                    }}
                  >
                    Editar carpeta
                  </Button>
                )}
                {canMoveSelectedFolder && (
                  <Button
                    type="button"
                    variant="outlined"
                    size="small"
                    startIcon={<DriveFileMoveOutlinedIcon />}
                    onClick={handleOpenMoveFolder}
                    sx={{
                      borderColor: "#8B6A55",
                      color: "#4B2E1F",
                      bgcolor: "#FFFDF8",
                      borderRadius: "9px",
                      textTransform: "none",
                      fontWeight: 600,
                      fontSize: 12,
                      minHeight: 32,
                      px: 1.5,
                      py: 0.5,
                      whiteSpace: "nowrap",
                      "&:hover": {
                        bgcolor: "#F7E8D8",
                        borderColor: "#4B2E1F",
                      },
                    }}
                  >
                    Mover carpeta
                  </Button>
                )}
                {canShowDeleteFolder && (
                  <Button
                    type="button"
                    variant="outlined"
                    size="small"
                    startIcon={<DeleteOutlinedIcon />}
                    onClick={handleRequestDeleteFolder}
                    disabled={deleteFolderSaving}
                    sx={{
                      borderColor: "#8B6A55",
                      color: "#4B2E1F",
                      bgcolor: "#FFFDF8",
                      borderRadius: "9px",
                      textTransform: "none",
                      fontWeight: 600,
                      fontSize: 12,
                      minHeight: 32,
                      px: 1.5,
                      py: 0.5,
                      whiteSpace: "nowrap",
                      "&:hover": {
                        bgcolor: "#FFF1EF",
                        borderColor: "#C62828",
                        color: "#C62828",
                      },
                    }}
                  >
                    Eliminar carpeta
                  </Button>
                )}
                {canManageDocuments && (
                  <Button
                    type="button"
                    variant="outlined"
                    size="small"
                    startIcon={<UploadFileOutlinedIcon />}
                    onClick={handleOpenUploadDocument}
                    sx={{
                      borderColor: "#8B6A55",
                      color: "#4B2E1F",
                      bgcolor: "#FFFDF8",
                      borderRadius: "9px",
                      textTransform: "none",
                      fontWeight: 600,
                      fontSize: 12,
                      minHeight: 32,
                      px: 1.5,
                      py: 0.5,
                      whiteSpace: "nowrap",
                      "&:hover": {
                        bgcolor: "#F7E8D8",
                        borderColor: "#4B2E1F",
                      },
                    }}
                  >
                    Cargar documento
                  </Button>
                )}
              </Box>
            )}
          </Paper>
          <Box sx={{ display: "grid", gridTemplateColumns: { xs: "minmax(0, 1fr)", md: "minmax(330px, 0.85fr) minmax(0, 1.5fr)", }, gap: 2.5, alignItems: "stretch", }}>
            <Paper elevation={0} sx={{ ...panelSx, minWidth: 0, minHeight: { xs: 180, md: 600 }, display: "flex", flexDirection: "column", overflow: "hidden", }}>
              <Box sx={{ display: "flex", alignItems: "center", gap: 1, px: 2, py: 2, bgcolor: "#FFFDF8", borderBottom: "1px solid #EAD9C9", }}>
                <DescriptionOutlinedIcon sx={{ color: brown, fontSize: 22, flexShrink: 0, }} />
                <Typography sx={{ color: brown, fontSize: 15, fontWeight: 800, flex: 1, }}>
                  Documentos
                </Typography>
                {documents.length > 0 && !documentsLoading && (
                  <Typography sx={{ color: "#8B6A55", fontSize: 11, fontWeight: 700, bgcolor: "#F7E8D8", borderRadius: 2, px: 1, py: 0.4, }}>
                    {documents.length}
                  </Typography>
                )}
              </Box>
              <Box sx={{ flex: 1, minWidth: 0, px: 2, py: 3, }}>
                {documentsLoading ? (
                  <Box sx={{ display: "flex", justifyContent: "center", alignItems: "center", gap: 1.5, py: 4, }}>
                    <CircularProgress size={22} sx={{ color: brown }} />
                    <Typography sx={{ color: "#8B6A55", fontSize: 12, }}>
                      Consultando documentos...
                    </Typography>
                  </Box>
                ) : documentsError ? (
                  <Alert severity="error" sx={{ borderRadius: 2, fontSize: 12, overflowWrap: "anywhere", }}>
                    {documentsError}
                  </Alert>
                ) : documents.length === 0 ? (
                  <Typography sx={{ color: "#8B6A55", fontSize: 12, lineHeight: 1.7, textAlign: "center", }}>
                    Aquí aparecerán los documentos de esta carpeta.
                  </Typography>
                ) : (
                  <Box component="ul" sx={{ display: "flex", flexDirection: "column", gap: 1.5, listStyle: "none", p: 0, m: 0, minWidth: 0, }}>
                    {documents.map((document) => (
                      <Box component="li" key={document.document_id} sx={{ minWidth: 0, bgcolor: "#FFFDF8", border: "1px solid #E0CDBB", borderRadius: 2.5, p: { xs: 1.5, sm: 2 }, transition: "background-color 0.15s ease, border-color 0.15s ease", "&:hover": { bgcolor: "#FFFBF7", borderColor: "#C9AC91", },}}>
                        <ButtonBase
                          type="button"
                          onClick={() => {
                            setSelectedPreviewDocument(document);
                            setPreviewRequestKey((current) => current + 1);
                          }}
                          aria-label={`Ver vista previa de ${document.document_name}`}
                          aria-pressed={
                            selectedPreviewDocument?.document_version_id ===
                            document.document_version_id
                          }
                          sx={{
                            display: "flex",
                            alignItems: "flex-start",
                            gap: 1.2,
                            minWidth: 0,
                            width: "100%",
                            textAlign: "left",
                            borderRadius: 1.5,
                            p: 0.5,
                            bgcolor: selectedPreviewDocument?.document_version_id === document.document_version_id
                                ? "#F7E8D8"
                                : "transparent",
                            "&:hover": {
                              bgcolor: "#F7E8D8",
                            },
                            "&:focus-visible": {
                              outline: "2px solid #A87947",
                              outlineOffset: 2,
                            },
                          }}
                        >
                          <Box sx={{ width: 36, height: 40, flexShrink: 0, borderRadius: 1.5, bgcolor: "#F7E8D8", display: "grid", placeItems: "center", }}>
                            <DescriptionOutlinedIcon sx={{ color: "#A87947", fontSize: 23, }} />
                          </Box>
                          <Box sx={{ flex: 1, minWidth: 0, }}>
                            <Typography sx={{ color: brown, fontSize: 13, fontWeight: 700, lineHeight: 1.5, overflowWrap: "anywhere", }}>
                              {document.document_name}
                            </Typography>
                            <Typography sx={{ color: "#8B6A55", fontSize: 11, mt: 0.6, lineHeight: 1.5, }}>
                              Versión {document.version_number} {" · "} {formatFileSize(document.file_size)}
                            </Typography>
                          </Box>
                        </ButtonBase>
                        <Box sx={{ display: "flex", alignItems: "center", justifyContent: "flex-end", flexWrap: "wrap", gap: 2, mt: 1.5, pt: 1.2, borderTop: "1px solid #F0E5D9", }}>
                          {canViewDocumentHistory && (
                            <Button
                              type="button"
                              size="small"
                              onClick={() => {
                                navigate(
                                  `/biblioteca/biblioteca/carpetas/${document.folder_id}` +
                                  `/documentos/${document.document_id}/historial`
                                );
                              }}
                              sx={{
                                minWidth: 0,
                                p: 0,
                                fontSize: 11,
                                fontWeight: 600,
                                textTransform: "none",
                                textDecoration: "underline",
                                textUnderlineOffset: "3px",
                                color: "#8B6A55",
                                "&:hover": {
                                  color: brown,
                                  textDecoration: "underline",
                                  bgcolor: "transparent",
                                },
                                "&:focus-visible": {
                                  outline: "2px solid #A87947",
                                  outlineOffset: 2,
                                },
                              }}
                            >
                              Ver historial
                            </Button>
                          )}                         
                          <Button
                            type="button"
                            size="small"
                            disabled={downloadingVersionId !== null}
                            onClick={() => void handleDownloadDocument(document)}
                            sx={{
                              minWidth: 0,
                              p: 0,
                              fontSize: 11,
                              fontWeight: 600,
                              textTransform: "none",
                              textDecoration: "underline",
                              textUnderlineOffset: "3px",
                              color: "#8B6A55",
                              "&:hover": {
                                color: brown,
                                textDecoration: "underline",
                                bgcolor: "transparent",
                              },
                              "&.Mui-disabled": {
                                color: "#A38B7A",
                              },
                            }}
                          >
                            {downloadingVersionId === document.document_version_id
                              ? "Descargando..." : "Descargar"}
                          </Button>
                        </Box>
                      </Box>
                    ))}
                  </Box>
                )}
              </Box>
            </Paper>
            <Paper elevation={0} sx={{ ...panelSx, minWidth: 0, minHeight: 600, display: "flex", flexDirection: "column", overflow: "hidden", }}>
              <Box sx={{ display: "flex", alignItems: "center", gap: 1, px: 2.5, py: 2, borderBottom: "1px solid #EAD9C9", }}>
                <VisibilityOutlinedIcon sx={{ color: brown, fontSize: 23, }} />
                <Typography sx={{ color: brown, fontSize: 15, fontWeight: 800, }}>
                  Vista previa
                </Typography>
              </Box>
              <Box sx={{ flex: 1, p: { xs: 1.5, sm: 2.5 }, bgcolor: "#FAF6F1", minWidth: 0, display: "flex", flexDirection: "column", }}>
                {!visiblePreviewDocument ? (
                  <Box sx={{ flex: 1, display: "flex", alignItems: "center", justifyContent: "center", }}>
                    <Box sx={{ width: "100%", maxWidth: 460, aspectRatio: "210 / 297", minHeight: 360, bgcolor: "#FFFFFF", border: `1px solid ${border}`, boxShadow: "0 5px 22px rgba(75,46,31,0.09)", display: "flex", flexDirection: "column", justifyContent: "center", alignItems: "center", gap: 2, p: 3, }}>
                      <Box sx={{ width: 76, height: 76, borderRadius: "50%", bgcolor: "#F7E8D8", display: "grid", placeItems: "center", }}>
                        <DescriptionOutlinedIcon sx={{ fontSize: 41, color: "#A87947", }} />
                      </Box>
                      <Typography sx={{ color: "#A38B7A", fontSize: 13, fontWeight: 600, textAlign: "center", }}>
                        Ningún documento seleccionado
                      </Typography>
                    </Box>
                  </Box>
                ) : (
                  <Box sx={{ width: "100%", minWidth: 0, display: "flex", flexDirection: "column", gap: 2, flex: 1, }}>
                    <Box sx={{ px: 1, minWidth: 0, }}>
                      <Typography sx={{ color: brown, fontSize: 14, fontWeight: 800, overflowWrap: "anywhere", lineHeight: 1.5, }}>
                        {visiblePreviewDocument.document_name}
                      </Typography>
                      <Typography sx={{ color: "#8B6A55", fontSize: 12, mt: 0.5, }}>
                        Versión {visiblePreviewDocument.version_number} {" · "} {formatFileSize(visiblePreviewDocument.file_size)}
                      </Typography>
                    </Box>
                    {visiblePreviewType === "unsupported" ? (
                      <Box sx={{ bgcolor: "#FFFFFF", border: `1px solid ${border}`, borderRadius: 2, minHeight: 350, display: "flex", flexDirection: "column", alignItems: "center", justifyContent: "center", gap: 2, p: 3, }}>
                        <DescriptionOutlinedIcon sx={{ fontSize: 56, color: "#A87947", }} />
                        <Typography sx={{ color: brown, fontSize: 14, fontWeight: 700, textAlign: "center", }}>
                          Vista previa no disponible
                        </Typography>
                        <Typography sx={{ color: "#8B6A55", fontSize: 12, textAlign: "center", lineHeight: 1.7, }}>
                          Este formato no tiene vista previa integrada. Puedes descargar el documento desde la lista de archivos.
                        </Typography>
                      </Box>
                    ) : previewLoading ? (
                      <Box sx={{ flex: 1, minHeight: 350, display: "flex", alignItems: "center", justifyContent: "center", flexDirection: "column", gap: 2, }}>
                        <CircularProgress size={32} sx={{ color: brown }} />
                        <Typography sx={{ color: "#8B6A55", fontSize: 13, }}>
                          Cargando vista previa...
                        </Typography>
                      </Box>
                    ) : previewError ? (
                      <Alert severity="error" sx={{ borderRadius: 2, overflowWrap: "anywhere", }}>
                        {previewError}
                      </Alert>
                    ) : visiblePreviewType === "pdf" && previewFileUrl ? (
                      <Box component="iframe" src={previewFileUrl} title={`Vista previa de ${visiblePreviewDocument.document_name}`} sx={{ display: "block", width: "100%", height: { xs: "65dvh", sm: "75dvh", md: "800px", }, minHeight: 400, border: "none", borderRadius: 1, bgcolor: "#FFFFFF", }} />
                    ) : visiblePreviewType === "image" && previewFileUrl ? (
                      <Box sx={{ width: "100%", minWidth: 0, bgcolor: "#FFFFFF", border: `1px solid ${border}`, borderRadius: 2, p: { xs: 1, sm: 2 }, display: "flex", alignItems: "center", justifyContent: "center", }}>
                        <Box component="img" src={previewFileUrl} alt={visiblePreviewDocument.document_name} sx={{ display: "block", maxWidth: "100%", width: "auto", height: "auto", maxHeight: "75dvh", objectFit: "contain", }} />
                      </Box>
                    ) : visiblePreviewType === "text" ? (
                      <Box component="pre" sx={{ bgcolor: "#FFFFFF", border: `1px solid ${border}`, borderRadius: 2, p: { xs: 2, sm: 3 }, m: 0, minHeight: 350, maxHeight: "75dvh", overflow: "auto", whiteSpace: "pre-wrap", overflowWrap: "anywhere", fontFamily: "monospace", fontSize: 12, lineHeight: 1.7, color: brown, }}>
                        {previewText || "El archivo no contiene texto."}
                      </Box>
                    ) : null}
                  </Box>
                )}
              </Box>
            </Paper>
          </Box>
        </Box>
      </Box>

      <Dialog open={createFolderOpen} onClose={ createFolderSaving || permissionOptionsLoading ? undefined : () => setCreateFolderOpen(false) } fullWidth fullScreen={isMobile} maxWidth="sm" aria-labelledby="create-folder-title" slotProps={{ paper: { sx: { bgcolor: "#FFFDF8", borderRadius: isMobile ? 0 : "18px", maxWidth: isMobile ? "100%" : 640, maxHeight: isMobile ? "100dvh" : "calc(100dvh - 32px)", boxShadow: "0 20px 55px rgba(34,20,12,0.24)", },},}}>
        <DialogTitle id="create-folder-title" sx={{ px: { xs: 2.5, sm: 3.5 }, pt: { xs: 3, sm: 3.5 }, pb: 1.2, color: "#4B2E1F", }}>
          <Box sx={{ display: "flex", alignItems: "center", gap: 1.3, }}>
            {folderDialogMode === "edit" ? (
              <EditOutlinedIcon sx={{ fontSize: 28 }} />
            ) : (
              <CreateNewFolderOutlinedIcon sx={{ fontSize: 28 }} />
            )}
            <Typography component="span" sx={{ fontSize: { xs: 22, sm: 26 }, fontWeight: 800, }}>
              {folderDialogMode === "edit" ? "Actualizar carpeta" : "Crear carpeta"}
            </Typography>
          </Box>
        </DialogTitle>
        <Box
          component="form"
          noValidate
          onSubmit={(event) => {
            event.preventDefault();
            if (folderDialogMode === "edit") {
              void handleUpdateFolder();
            } else {
              void handleCreateFolder();
            }
          }}
          sx={{
            display: "flex",
            flexDirection: "column",
            minHeight: 0,
            flex: 1,
          }}
        >
          <DialogContent sx={{ px: { xs: 2.5, sm: 3.5 }, pb: 1.5, overflowY: "auto", }}>
            <Box sx={{ display: "flex", flexDirection: "column", gap: { xs: 2.4, sm: 2.8 }, pt: 1, }}>
              <Typography sx={{ color: "#7A6252", fontSize: { xs: 14, sm: 15 }, lineHeight: 1.7, }}>
                {folderDialogMode === "edit" ? "Modifica el nombre y los permisos de la carpeta" : "Completa la información para crear una nueva carpeta dentro de"}{" "}
                <Box component="span" sx={{ fontWeight: 700, color: "#4B2E1F", }}>
                  {selectedFolder?.folder_name}
                </Box>
                .
              </Typography>
              {createFolderError && (
                <Alert severity="warning">
                  {createFolderError}
                </Alert>
              )}
              <TextField
                label="Nombre de la carpeta"
                value={folderName}
                onChange={(event) => {
                  setFolderName(event.target.value);
                  setCreateFolderError("");
                }}
                fullWidth
                required
                autoFocus
                disabled={
                  createFolderSaving || permissionOptionsLoading
                }
                slotProps={{
                  htmlInput: {
                    maxLength: 200,
                  },
                }}
                sx={{
                  "& .MuiOutlinedInput-root": {
                    borderRadius: "13px",
                    minHeight: 56,
                  },
                }}
              />
              <Box>
                <Typography sx={{ color: "#4B2E1F", fontSize: 15, fontWeight: 800, mb: 0.7, }}>
                  Permisos de la carpeta
                </Typography>
                {folderDialogMode === "create" && (
                  <>
                    <TextField
                      select
                      label="Modo de acceso"
                      value={accessMode}
                      onChange={(event) => {
                        setAccessMode(event.target.value as FolderAccessMode);
                        setSelectedPermissionIds([]);
                        setSelectedRoleIds([]);
                        setCreateFolderError("");
                      }}
                      fullWidth
                      disabled={ createFolderSaving || !canManageFolderPermissions }
                      sx={{
                        "& .MuiOutlinedInput-root": {
                          borderRadius: "13px",
                          minHeight: 56,
                        },
                      }}
                      slotProps={{
                        select: {
                          MenuProps: {
                            slotProps: {
                              paper: {
                                sx: {
                                  bgcolor: "#FFFDF8",
                                  borderRadius: 2,
                                },
                              },
                            },
                          },
                        },
                      }}
                    >
                      <MenuItem value="INHERIT">
                        Heredar permisos
                      </MenuItem>
                      <MenuItem value="ALL">
                        Todos los roles
                      </MenuItem>
                      <MenuItem value="SELECTED">
                        Roles seleccionados
                      </MenuItem>
                      <MenuItem value="NONE">
                        Ningún rol
                      </MenuItem>
                    </TextField>
                    {!canManageFolderPermissions && (
                      <Alert severity="info" sx={{ mt: 2 }}>
                        Puedes crear carpetas, pero no tienes autorización para configurar sus permisos.
                      </Alert>
                    )}
                    {accessMode === "INHERIT" && (
                      <Typography sx={{ color: "#8B6A55", fontSize: 12, mt: 1.5, lineHeight: 1.7, }}>
                        La carpeta conservará los permisos heredados de la carpeta principal.
                      </Typography>
                    )}
                    {accessMode !== "INHERIT" && (
                      <Box sx={{ mt: 2.5, display: "flex", flexDirection: "column", gap: 2.5, }}>
                        {permissionOptionsLoading ? (
                          <Box sx={{ display: "flex", alignItems: "center", gap: 1.5, py: 2, }}>
                            <CircularProgress size={20} sx={{ color: "#4B2E1F" }} />
                            <Typography sx={{ color: "#7A6252", fontSize: 12, }}>
                              Consultando permisos y roles...
                            </Typography>
                          </Box>
                        ) : (
                          <>
                            <FormControl fullWidth disabled={createFolderSaving}>
                              <InputLabel id="folder-permissions-label">
                                Permisos
                              </InputLabel>
                              <Select<number[]>
                                labelId="folder-permissions-label"
                                label="Permisos"
                                multiple
                                value={selectedPermissionIds}
                                onChange={(event) => {
                                  const value = event.target.value;

                                  setSelectedPermissionIds(typeof value === "string" ? value.split(",").map(Number) : value);
                                  setCreateFolderError("");
                                }}
                                renderValue={(selected) => (
                                  <Typography noWrap sx={{ color: "#4B2E1F", fontSize: 14, }}>
                                    {selected
                                      .map((id) => {
                                        const permission = availablePermissions.find((item) => item.permission_id === id);
                                        return permission ? getPermissionLabel(permission.permission_name) : `Permiso ${id}`;
                                      })
                                      .join(", ")}
                                  </Typography>
                                )}
                                sx={{
                                  borderRadius: "13px",
                                  minHeight: 56,
                                }}
                                MenuProps={{
                                  slotProps: {
                                    paper: {
                                      sx: {
                                        maxHeight:
                                          "min(420px, 55dvh)",
                                        bgcolor: "#FFFDF8",
                                        "& .MuiMenuItem-root.Mui-selected":
                                          {
                                            bgcolor: "#F1EBE5",
                                          },
                                        "& .MuiMenuItem-root.Mui-selected:hover":
                                          {
                                            bgcolor: "#E9DDD2",
                                          },
                                      },
                                    },
                                  },
                                }}
                              >
                                {availablePermissions.map(
                                  (permission) => (
                                    <MenuItem key={permission.permission_id} value={permission.permission_id} sx={{ py: 1, whiteSpace: "normal", }}>
                                      <Checkbox size="small" checked={selectedPermissionIds.includes(permission.permission_id)} sx={{ color: "#8B6A55", "&.Mui-checked": { color: "#4B2E1F", },}} />
                                      <ListItemText primary={getPermissionLabel(permission.permission_name)} slotProps={{ primary: { sx: { color: "#4B2E1F", fontSize: 14, },},}} />
                                    </MenuItem>
                                  )
                                )}
                              </Select>
                            </FormControl>
                            {accessMode === "SELECTED" && (
                              <FormControl fullWidth disabled={createFolderSaving}>
                                <InputLabel id="folder-roles-label">
                                  Roles
                                </InputLabel>
                                <Select<number[]>
                                  labelId="folder-roles-label"
                                  label="Roles"
                                  multiple
                                  value={selectedRoleIds}
                                  onChange={(event) => {
                                    const value = event.target.value;

                                    setSelectedRoleIds(typeof value === "string" ? value.split(",").map(Number) : value);
                                    setCreateFolderError("");
                                  }}
                                  renderValue={(selected) => (
                                    <Typography noWrap sx={{ color: "#4B2E1F", fontSize: 14, }}>
                                      {selected
                                        .map((id) => {
                                          const role = availableRoles.find((item) => item.idRole === id);
                                          return (role?.nameRole ?? `Rol ${id}`);
                                        })
                                        .join(", ")}
                                    </Typography>
                                  )}
                                  sx={{
                                    borderRadius: "13px",
                                    minHeight: 56,
                                  }}
                                  MenuProps={{
                                    slotProps: {
                                      paper: {
                                        sx: {
                                          maxHeight:
                                            "min(420px, 55dvh)",
                                          bgcolor: "#FFFDF8",
                                          "& .MuiMenuItem-root.Mui-selected":
                                            {
                                              bgcolor: "#F1EBE5",
                                            },
                                          "& .MuiMenuItem-root.Mui-selected:hover":
                                            {
                                              bgcolor: "#E9DDD2",
                                            },
                                        },
                                      },
                                    },
                                  }}
                                >
                                  {availableRoles.map((role) => (
                                    <MenuItem key={role.idRole} value={role.idRole} sx={{ py: 1 }}>
                                      <Checkbox size="small" checked={selectedRoleIds.includes(role.idRole)} sx={{ color: "#8B6A55", "&.Mui-checked": { color: "#4B2E1F", },}} />
                                      <ListItemText primary={role.nameRole} slotProps={{ primary: { sx: { color: "#4B2E1F", fontSize: 14, },},}} />
                                    </MenuItem>
                                  ))}
                                </Select>
                              </FormControl>
                            )}
                            <Typography sx={{ color: "#8B6A55", fontSize: 12, lineHeight: 1.7, }}>
                              {accessMode === "ALL"
                                ? "Los permisos seleccionados se asignarán a todos los roles."
                                : accessMode === "SELECTED"
                                  ? "Los permisos seleccionados se asignarán únicamente a los roles elegidos."
                                  : "Se retirarán las asignaciones locales de los permisos seleccionados."}
                            </Typography>
                          </>
                        )}
                      </Box>
                    )}
                  </>
                )}
                {folderDialogMode === "edit" && (
                  <Box sx={{ display: "flex", flexDirection: "column", gap: 2, mt: 2, }}>
                    {permissionOptionsLoading ? (
                      <Box sx={{ display: "flex", justifyContent: "center", alignItems: "center", gap: 1.5, py: 4, }}>
                        <CircularProgress size={24} sx={{ color: "#4B2E1F" }} />
                        <Typography sx={{ color: "#7A6252", fontSize: 13, }}>
                          Consultando configuración de la carpeta...
                        </Typography>
                      </Box>
                    ) : editingPermissions.length === 0 ? (
                      <Alert severity="warning">
                        No fue posible cargar la configuración de permisos de esta carpeta.
                      </Alert>
                    ) : (
                      <>
                        <Typography sx={{ color: "#7A6252", fontSize: 12, lineHeight: 1.7, }}>
                          Modifica el modo de acceso y los roles de cada permiso por separado. Los permisos que no modifiques conservarán su configuración.
                        </Typography>
                        {editingPermissions.map((permission) => {
                          const permissionDefinition = availablePermissions.find((item) => item.permission_id === permission.permission_id);
                          const permissionName = permissionDefinition ? getPermissionLabel(permissionDefinition.permission_name) : `Permiso ${permission.permission_id}`;

                          return (
                            <Paper key={permission.permission_id} elevation={0} sx={{ border: "1px solid #E0CDBB", borderRadius: 2.5, bgcolor: "#FFFBF7", p: { xs: 1.5, sm: 2 }, }}>
                              <Typography sx={{ color: "#4B2E1F", fontSize: 14, fontWeight: 800, mb: 2, }}>
                                {permissionName}
                              </Typography>
                              <Box sx={{ display: "grid", gridTemplateColumns: { xs: "minmax(0, 1fr)", sm: permission.access_mode === "SELECTED" ? "repeat(2, minmax(0, 1fr))" : "minmax(0, 1fr)", }, alignItems: "start", gap: 2, }}>
                                <TextField
                                  select
                                  label="Modo de acceso"
                                  size="small"
                                  fullWidth
                                  value={permission.access_mode}
                                  disabled={createFolderSaving}
                                  onChange={(event) =>
                                    updateEditingPermissionMode(permission.permission_id, event.target.value as FolderAccessMode)
                                  }
                                  sx={{
                                    "& .MuiOutlinedInput-root": {
                                      borderRadius: "13px",
                                      bgcolor: "#FFFDF8",
                                    },
                                  }}
                                  slotProps={{
                                    select: {
                                      MenuProps: {
                                        slotProps: {
                                          paper: {
                                            sx: {
                                              bgcolor: "#FFFDF8",
                                              borderRadius: 2,
                                            },
                                          },
                                        },
                                      },
                                    },
                                  }}
                                >
                                  <MenuItem value="INHERIT">
                                    Heredar permisos
                                  </MenuItem>
                                  <MenuItem value="ALL">
                                    Todos los roles
                                  </MenuItem>
                                  <MenuItem value="SELECTED">
                                    Roles seleccionados
                                  </MenuItem>
                                  <MenuItem value="NONE">
                                    Ningún rol
                                  </MenuItem>
                                </TextField>
                                {permission.access_mode ===
                                  "SELECTED" && (
                                  <FormControl fullWidth size="small" disabled={createFolderSaving} sx={{ minWidth: 0 }}>
                                    <InputLabel id={`edit-roles-label-${permission.permission_id}`}>
                                      Roles
                                    </InputLabel>
                                    <Select<number[]>
                                      labelId={`edit-roles-label-${permission.permission_id}`}
                                      label="Roles"
                                      multiple
                                      value={permission.role_ids}
                                      onChange={(event) => {
                                        const value = event.target.value;
                                        const roleIds = typeof value === "string" ? value.split(",").map(Number) : value;

                                        updateEditingPermissionRoles(permission.permission_id, roleIds);
                                      }}
                                      renderValue={(selected) => (
                                        <Typography component="span" noWrap sx={{ display: "block", color: "#4B2E1F", fontSize: 13, }}>
                                          {selected
                                            .map((roleId) => {
                                              const role = availableRoles.find((item) => item.idRole === roleId);
                                              return (role?.nameRole ?? `Rol ${roleId}`);
                                            })
                                            .join(", ")}
                                        </Typography>
                                      )}
                                      sx={{
                                        borderRadius: "13px",
                                        bgcolor: "#FFFDF8",
                                      }}
                                      MenuProps={{
                                        slotProps: {
                                          paper: {
                                            sx: {
                                              maxHeight:
                                                "min(420px, 55dvh)",
                                              bgcolor: "#FFFDF8",
                                              borderRadius: 2,
                                              "& .MuiMenuItem-root.Mui-selected":
                                                {
                                                  bgcolor: "#F1EBE5",
                                                },
                                              "& .MuiMenuItem-root.Mui-selected:hover":
                                                {
                                                  bgcolor: "#E9DDD2",
                                                },
                                            },
                                          },
                                        },
                                      }}
                                    >
                                      {availableRoles.map((role) => (
                                        <MenuItem key={role.idRole} value={role.idRole} sx={{ py: 1, whiteSpace: "normal", }}>
                                          <Checkbox checked={permission.role_ids.includes(role.idRole)} size="small" sx={{ color: "#8B6A55", "&.Mui-checked": { color: "#4B2E1F", },}} />
                                          <ListItemText primary={ role.statusRole === 1 ? role.nameRole : `${role.nameRole} (inactivo)` } slotProps={{ primary: { sx: { color: "#4B2E1F", fontSize: 13, },},}} />
                                        </MenuItem>
                                      ))}
                                    </Select>
                                  </FormControl>
                                )}
                              </Box>
                            </Paper>
                          );
                        })}
                      </>
                    )}
                  </Box>
                )}
              </Box>
            </Box>
          </DialogContent>
          <DialogActions sx={{ px: { xs: 2.5, sm: 3.5 }, pb: 3, pt: 2, gap: 1, lexWrap: "wrap", }}>
            <Button
              variant="outlined"
              type="button"
              startIcon={<CloseOutlinedIcon />}
              onClick={() => setCreateFolderOpen(false)}
              disabled={
                createFolderSaving || permissionOptionsLoading
              }
              sx={{
                border: "1px solid #8B6A55",
                color: "#4B2E1F",
                bgcolor: "#FFFDF8",
                borderRadius: "13px",
                textTransform: "none",
                fontWeight: 600,
                px: 2,
                py: 1,
                "&:hover": {
                  borderColor: "#4B2E1F",
                  bgcolor: "#F7E8D8",
                },
              }}
            >
              Cancelar
            </Button>
            <Button
              variant="contained"
              type="submit"
              startIcon={
                createFolderSaving ? (
                  <CircularProgress size={16} color="inherit" />
                ) : (
                  <SaveOutlinedIcon />
                )
              }
              disabled={
                createFolderSaving ||
                permissionOptionsLoading ||
                !folderName.trim() ||
                (
                  folderDialogMode === "create" &&
                  (
                    (accessMode !== "INHERIT" && selectedPermissionIds.length === 0) ||
                    (accessMode === "SELECTED" && selectedRoleIds.length === 0)
                  )
                ) ||
                (
                  folderDialogMode === "edit" &&
                  (
                    editingFolderId === null ||
                    editingPermissions.length === 0 ||
                    editingPermissions.some(
                      (permission) =>
                        permission.access_mode === "SELECTED" && permission.role_ids.length === 0)
                  )
                )
              }
              sx={{
                bgcolor: "#4B2E1F",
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
              {createFolderSaving ? "Guardando..." : folderDialogMode === "edit" ? "Actualizar" : "Crear"}
            </Button>
          </DialogActions>
        </Box>
      </Dialog>

      <Dialog open={moveFolderOpen} onClose={ moveFolderSaving ? undefined : handleCloseMoveFolder } fullWidth fullScreen={isMobile} maxWidth="sm" aria-labelledby="move-folder-title" slotProps={{ paper: { sx: { bgcolor: "#FFFDF8", borderRadius: isMobile ? 0 : "18px", maxWidth: isMobile ? "100%" : 640, maxHeight: isMobile ? "100dvh" : "calc(100dvh - 32px)", boxShadow: "0 20px 55px rgba(34,20,12,0.24)", },},}}>
        <DialogTitle id="move-folder-title" sx={{ px: { xs: 2.5, sm: 3.5 }, pt: { xs: 3, sm: 3.5 }, pb: 1.2, color: brown, }}>
          <Box sx={{ display: "flex", alignItems: "center", gap: 1.3, }}>
            <DriveFileMoveOutlinedIcon sx={{ fontSize: 28 }} />
            <Typography component="span" sx={{ fontSize: { xs: 22, sm: 26 }, fontWeight: 800, }}>
              Mover carpeta
            </Typography>
          </Box>
        </DialogTitle>
        <Box component="form" noValidate onSubmit={(event) => { event.preventDefault(); void handleMoveFolder(); }} sx={{ display: "flex", flexDirection: "column", minHeight: 0, flex: 1, }}>
          <DialogContent sx={{ px: { xs: 2.5, sm: 3.5 }, pb: 1.5, overflowY: "auto", }}>
            <Box sx={{ display: "flex", flexDirection: "column", gap: { xs: 2.4, sm: 2.8 }, pt: 1, }}>
              <Typography sx={{ color: "#7A6252", fontSize: { xs: 14, sm: 15 }, lineHeight: 1.7, }}>
                Selecciona la nueva ubicación para la carpeta{" "}
                <Box component="span" sx={{ color: brown, fontWeight: 700, }}>
                  {selectedFolder?.folder_name}
                </Box>
                .
              </Typography>
              <Box sx={{ border: "1px solid #E0CDBB", borderRadius: "13px", bgcolor: "#FAF6F1", p: 2, }}>
                <Typography sx={{ color: "#8B6A55", fontSize: 11, fontWeight: 800, mb: 0.7, }}>
                  UBICACIÓN ACTUAL
                </Typography>
                <Typography sx={{ color: brown, fontSize: 13, fontWeight: 600, overflowWrap: "anywhere", lineHeight: 1.7, }}>
                  {selectedFolder ? getFolderPath(selectedFolder, foldersById).map((folder) => folder.folder_name).join(" / ") : "Sin ubicación"}
                </Typography>
              </Box>
              {moveFolderError && (
                <Alert severity="warning">
                  {moveFolderError}
                </Alert>
              )}
              <TextField
                select
                required
                fullWidth
                label="Carpeta de destino"
                value={moveDestinationId}
                onChange={(event) => {
                  const value = event.target.value;

                  setMoveDestinationId( value === "" ? "" : Number(value));
                  setMoveFolderError("");
                }}
                disabled={
                  moveFolderSaving ||
                  moveDestinations.length === 0
                }
                sx={{
                  "& .MuiOutlinedInput-root": {
                    borderRadius: "13px",
                    minHeight: 56,
                  },
                }}
                slotProps={{
                  select: {
                    MenuProps: {
                      slotProps: {
                        paper: {
                          sx: {
                            maxHeight: "min(420px, 55dvh)",
                            bgcolor: "#FFFDF8",
                            "& .MuiMenuItem-root.Mui-selected": {
                              bgcolor: "#F1EBE5",
                            },
                            "& .MuiMenuItem-root.Mui-selected:hover": {
                              bgcolor: "#E9DDD2",
                            },
                          },
                        },
                      },
                    },
                  },
                }}
              >
                <MenuItem value="" disabled>
                  Selecciona una carpeta
                </MenuItem>
                {moveDestinations.map((folder) => {
                  const path = getFolderPath(folder, foldersById);

                  return (
                    <MenuItem key={folder.folder_id} value={folder.folder_id} sx={{ py: 1, whiteSpace: "normal", }}>
                      <ListItemText primary={folder.folder_name} secondary={path.map((item) => item.folder_name).join(" / ")} slotProps={{ primary: { sx: { color: brown, fontSize: 14, fontWeight: 600, },}, secondary: { sx: { color: "#7A6252", fontSize: 12, overflowWrap: "anywhere", },},}} />
                    </MenuItem>
                  );
                })}
              </TextField>
              {moveDestinations.length === 0 && (
                <Alert severity="info">
                  No hay otras carpetas de destino disponibles para las que tengas permiso de gestión.
                </Alert>
              )}
              {selectedMoveDestination && (
                <Box sx={{ border: "1px solid #E0CDBB", borderRadius: "13px", bgcolor: "#F7E8D8", p: 2, }}>
                  <Typography sx={{ color: "#8B6A55", fontSize: 11, fontWeight: 800, mb: 0.7, }}>
                    NUEVA UBICACIÓN
                  </Typography>
                  <Typography sx={{ color: brown, fontSize: 13, fontWeight: 700, overflowWrap: "anywhere", lineHeight: 1.7, }}>
                    {getFolderPath(selectedMoveDestination, foldersById).map((folder) => folder.folder_name).join(" / ")}
                  </Typography>
                </Box>
              )}
            </Box>
          </DialogContent>
          <DialogActions sx={{ px: { xs: 2.5, sm: 3.5 }, pb: 3, pt: 2, gap: 1, flexWrap: "wrap", }}>
            <Button
              variant="outlined"
              type="button"
              startIcon={<CloseOutlinedIcon />}
              onClick={handleCloseMoveFolder}
              disabled={moveFolderSaving}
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
              variant="contained"
              type="submit"
              disabled={ moveFolderSaving || !selectedMoveDestination }
              startIcon={
                moveFolderSaving ? (
                  <CircularProgress size={16} color="inherit" />
                ) : (
                  <DriveFileMoveOutlinedIcon />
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
              {moveFolderSaving ? "Moviendo..." : "Mover"}
            </Button>
          </DialogActions>
        </Box>
      </Dialog>

      <Dialog open={uploadDocumentOpen} onClose={ uploadDocumentSaving ? undefined : handleCloseUploadDocument } fullWidth fullScreen={isMobile} maxWidth="sm" aria-labelledby="upload-document-title" slotProps={{ paper: { sx: { bgcolor: "#FFFDF8", borderRadius: isMobile ? 0 : "18px", maxWidth: isMobile ? "100%" : 640, maxHeight: isMobile ? "100dvh" : "calc(100dvh - 32px)", boxShadow: "0 20px 55px rgba(34,20,12,0.24)", },},}}>
        <DialogTitle id="upload-document-title" sx={{ px: { xs: 2.5, sm: 3.5 }, pt: { xs: 3, sm: 3.5 }, pb: 1.2, color: brown, }}>
          <Box sx={{ display: "flex", alignItems: "center", gap: 1.3, }}>
            <UploadFileOutlinedIcon sx={{ fontSize: 28 }} />
            <Typography component="span" sx={{ fontSize: { xs: 22, sm: 26 }, fontWeight: 800, }}>
              Cargar documento
            </Typography>
          </Box>
        </DialogTitle>
        <Box component="form" noValidate onSubmit={(event) => { event.preventDefault(); void handleUploadDocument(); }} sx={{ display: "flex", flexDirection: "column", minHeight: 0, flex: 1, }}>
          <DialogContent sx={{ px: { xs: 2.5, sm: 3.5 }, pb: 1.5, overflowY: "auto", }}>
            <Box sx={{ display: "flex", flexDirection: "column", gap: { xs: 2.4, sm: 2.8 }, pt: 1, }}>
                <Typography sx={{ color: "#7A6252", fontSize: { xs: 14, sm: 15 }, lineHeight: 1.7, }}>
                Selecciona el documento que deseas cargar en la carpeta actual.
              </Typography>
              <Box sx={{ border: "1px solid #E0CDBB", borderRadius: "13px", bgcolor: "#FAF6F1", p: 2, }}>
                <Typography sx={{ color: "#8B6A55", fontSize: 11, fontWeight: 800, mb: 0.7, }}>
                  CARPETA DE DESTINO
                </Typography>
                <Box sx={{ display: "flex", alignItems: "flex-start", gap: 1, }}>
                  <FolderOutlinedIcon sx={{ color: "#A87947", fontSize: 22, flexShrink: 0, }} />
                  <Typography sx={{ color: brown, fontSize: 14, fontWeight: 700, overflowWrap: "anywhere", lineHeight: 1.7, }}>
                    {uploadDocumentFolderId !== null ? foldersById.get(uploadDocumentFolderId) ?.folder_name ?? "Carpeta no disponible" : "Sin carpeta seleccionada"}
                  </Typography>
                </Box>
              </Box>
              {uploadDocumentError && (
                <Alert severity="warning">
                  {uploadDocumentError}
                </Alert>
              )}
              <Box sx={{ display: "flex", flexDirection: "column", gap: 1.5, }}>
                <Typography sx={{ color: brown, fontSize: 15, fontWeight: 800, }}>
                  Archivo
                </Typography>
                <Box sx={{ display: "flex", flexDirection: { xs: "column", sm: "row", }, alignItems: { xs: "stretch", sm: "center", }, gap: 2, minWidth: 0, }}>
                  <Button
                    type="button"
                    variant="outlined"
                    startIcon={<DescriptionOutlinedIcon />}
                    disabled={uploadDocumentSaving}
                    onClick={() => {
                      uploadFileInputRef.current?.click();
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
                    ref={uploadFileInputRef}
                    type="file"
                    hidden
                    disabled={uploadDocumentSaving}
                    onClick={(event) => {
                      event.currentTarget.value = "";
                    }}
                    onChange={(event) => {
                      const file =
                        event.currentTarget.files?.[0] ?? null;

                      setUploadDocumentFile(file);
                      setUploadDocumentError("");
                    }}
                  />
                  <Box sx={{ minWidth: 0, flex: 1, }}>
                    <Typography sx={{ color: uploadDocumentFile ? brown : "#8B6A55", fontSize: 13, fontWeight: uploadDocumentFile ? 700 : 400, overflowWrap: "anywhere", lineHeight: 1.6, }}>
                      {uploadDocumentFile ? uploadDocumentFile.name : "Ningún archivo seleccionado"}
                    </Typography>
                    {uploadDocumentFile && (
                      <Typography sx={{ color: "#8B6A55", fontSize: 12, mt: 0.3, }}>
                        Tamaño:{" "} {(uploadDocumentFile.size / 1024).toFixed(1)}{" "} KB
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
              onClick={handleCloseUploadDocument}
              disabled={uploadDocumentSaving}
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
              disabled={ uploadDocumentSaving || uploadDocumentFolderId === null || !uploadDocumentFile || uploadDocumentFile.size === 0 }
              startIcon={
                uploadDocumentSaving ? (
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
              {uploadDocumentSaving ? "Cargando..." : "Cargar documento"}
            </Button>
          </DialogActions>
        </Box>
      </Dialog>

      <ResponseModal data={responseModal} onClose={handleCloseResponseModal} onConfirm={ deleteFolderTarget ? () => void handleConfirmDeleteFolder() : undefined } confirmLoading={deleteFolderSaving} />
    </Container>
  );
}