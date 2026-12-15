import { ConfigurationLayout, LibraryLayout, MeetingsLayout, ReservationsLayout, } from "./layouts/ModuleLayouts";
import { LibraryPermissionsPage } from "./pages/configuration/LibraryPermissionsPage";
import { SelectActaTemplatePage } from "./pages/meetings/SelectActaTemplatePage.tsx";
import { ActaPermissionsPage } from "./pages/configuration/ActaPermissionsPage";
import { DocumentHistoryPage } from "./pages/library/DocumentHistoryPage";
import { CreateTemplatePage } from "./pages/meetings/CreateTemplatePage";
import { CreateActaPage } from "./pages/meetings/CreateActaPage.tsx";
import { ModuleAccessRoute } from "./components/ModuleAccessRoute";
import { LogsAuthPage } from "./pages/configuration/LogsAuthPage";
import { LogsLibraryPage } from "./pages/library/LogsLibraryPage";
import { TemplatePage } from "./pages/meetings/TemplatePage";
import { ProtectedRoute } from "./components/ProtectedRoute";
import { LoginPage } from "./pages/configuration/LoginPage";
import { ModuleOptionPage } from "./pages/ModuleOptionPage";
import { RolesPage } from "./pages/configuration/RolesPage";
import { UsersPage } from "./pages/configuration/UsersPage";
import { LibraryPage } from "./pages/library/LibraryPage";
import { SsoPage } from "./pages/configuration/SsoPage";
import { Navigate, Route, Routes, } from "react-router";
import { PublicRoute } from "./components/PublicRoute";
import { PortalLayout } from "./layouts/PortalLayout";
import { TrashPage } from "./pages/library/TrashPage";
import { ActaPage } from "./pages/meetings/ActaPage";
import { HomePage } from "./pages/HomePage";

export default function App() {
  return (
    <Routes>
      <Route path="/sso" element={<SsoPage />} />
      <Route element={<PublicRoute />}>
        <Route path="/" element={<LoginPage />} />
      </Route>
      <Route element={<ProtectedRoute />}>
        <Route element={<PortalLayout />}>
          <Route path="/inicio" element={<HomePage />} />
        </Route>
        <Route element={ <ModuleAccessRoute path="/configuracion" /> }>
          <Route path="/configuracion" element={<ConfigurationLayout />}>
            <Route element={ <ModuleAccessRoute path="/configuracion/roles" /> }>
              <Route path="roles" element={<RolesPage />} />
            </Route>
            <Route element={ <ModuleAccessRoute path="/configuracion/usuarios" /> }>
              <Route path="usuarios" element={<UsersPage />} />
            </Route>
            <Route element={ <ModuleAccessRoute path="/configuracion/permisos-biblioteca" /> }>
              <Route path="permisos-biblioteca" element={<LibraryPermissionsPage />} />
            </Route>
            <Route element={ <ModuleAccessRoute path="/configuracion/permisos-actas" /> }>
              <Route path="permisos-actas" element={<ActaPermissionsPage />} />
            </Route>
            <Route element={ <ModuleAccessRoute path="/configuracion/logs" /> }>
              <Route path="logs" element={<LogsAuthPage />} />
            </Route>
            <Route path="*" element={ <ModuleOptionPage modulePath="/configuracion" /> } />
          </Route>
        </Route>
        <Route element={<ModuleAccessRoute path="/biblioteca" />}>
          <Route path="/biblioteca" element={<LibraryLayout />}>
            <Route index element={<Navigate to="biblioteca" replace />} />
            <Route element={ <ModuleAccessRoute path="/biblioteca/biblioteca" /> }>
              <Route path="biblioteca" element={<LibraryPage />} />
              <Route path="biblioteca/carpetas/:folderId/documentos/:documentId/historial" element={<DocumentHistoryPage />} />
            </Route>
            <Route element={ <ModuleAccessRoute path="/biblioteca/papelera" /> }>
              <Route path="papelera" element={<TrashPage />} />
            </Route>
            <Route element={ <ModuleAccessRoute path="/biblioteca/logs" /> } >
              <Route path="logs" element={<LogsLibraryPage />} />
            </Route>
            <Route path="*" element={ <ModuleOptionPage modulePath="/biblioteca" /> } />
          </Route>
        </Route>
        <Route element={ <ModuleAccessRoute path="/actas" /> }>
          <Route path="/actas" element={<MeetingsLayout />}>
            <Route element={ <ModuleAccessRoute path="/actas/actas" /> }>
              <Route path="actas" element={<ActaPage />} />
              <Route path="actas/nueva" element={<SelectActaTemplatePage />} />
              <Route path="actas/nueva/:templateVersionId" element={<CreateActaPage />} />
            </Route>
            <Route element={ <ModuleAccessRoute path="/actas/compartidas" /> }>
              <Route path="compartidas" element={ <ModuleOptionPage modulePath="/actas" /> } />
            </Route>
            <Route element={ <ModuleAccessRoute path="/actas/plantillas" /> }>
              <Route path="plantillas" element={<TemplatePage />} />
              <Route path="plantillas/nueva" element={<CreateTemplatePage />} />
              <Route path="plantillas/:templateId/versiones/nueva" element={<CreateTemplatePage />} />
            </Route>
            <Route path="*" element={ <ModuleOptionPage modulePath="/actas" /> } />
          </Route>
        </Route>
        <Route element={ <ModuleAccessRoute path="/reservas" /> }>
          <Route path="/reservas" element={<ReservationsLayout />}>
            <Route path="*" element={ <ModuleOptionPage modulePath="/reservas" /> } />
          </Route>
        </Route>
      </Route>
      <Route path="*" element={<Navigate to="/" replace />} />
    </Routes>
  );
}