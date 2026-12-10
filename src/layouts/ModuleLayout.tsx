import { AppBar, Box, Button, Container, Dialog, DialogActions, DialogContent, DialogTitle, IconButton, Menu, MenuItem, Stack, Toolbar, Tooltip, Typography, } from "@mui/material";
import HelpOutlineOutlinedIcon from "@mui/icons-material/HelpOutlineOutlined";
import DescriptionOutlinedIcon from "@mui/icons-material/DescriptionOutlined";
import PrivacyTipOutlinedIcon from "@mui/icons-material/PrivacyTipOutlined";
import LanguageOutlinedIcon from "@mui/icons-material/LanguageOutlined";
import LogoutOutlinedIcon from "@mui/icons-material/LogoutOutlined";
import { Link, Navigate, Outlet, useLocation } from "react-router";
import HomeOutlinedIcon from "@mui/icons-material/HomeOutlined";
import CloseRoundedIcon from "@mui/icons-material/CloseRounded";
import MenuRoundedIcon from "@mui/icons-material/MenuRounded";
import { useLayoutEffect, useRef, useState, } from "react";
import type { ModuleKey } from "../config/modules.config";
import InstagramIcon from "@mui/icons-material/Instagram";
import FacebookIcon from "@mui/icons-material/Facebook";
import { getModule } from "../config/modules.config";
import { AppFooter } from "../components/AppFooter";
import { useAuth } from "../context/AuthContext";

interface ModuleLayoutProps {
  moduleKey: ModuleKey;
}

type InformationDialog = "help" | "terms" | "privacy";

const socialLinks = [
  {
    name: "Facebook",
    url: "https://www.facebook.com/CrepesandWaffles",
    icon: <FacebookIcon />,
  },
  {
    name: "Instagram",
    url: "https://www.instagram.com/crepesywaffles/",
    icon: <InstagramIcon />,
  },
  {
    name: "Intranet",
    url: "https://www.crepesywaffles.com/",
    icon: <LanguageOutlinedIcon />,
  },
];

const dialogTitles: Record<InformationDialog, string> = {
  help: "Ayuda",
  terms: "Términos y condiciones",
  privacy: "Política de privacidad",
};

const headerIconStyle = {
  color: "#F7E8D8",
  width: 38,
  height: 38,
  borderRadius: "12px",
  border: "1px solid rgba(247,232,216,0.18)",
  bgcolor: "rgba(247,232,216,0.06)",
  transition: "all 0.2s ease",

  "&:hover": {
    bgcolor: "#F7E8D8",
    color: "#4B2E1F",
    transform: "translateY(-2px)",
  },

  "@media (prefers-reduced-motion: reduce)": {
    transition: "none",
    "&:hover": {
      transform: "none",
    },
  },
};

export function ModuleLayout({moduleKey,}: ModuleLayoutProps) {
  const module = getModule(moduleKey);
  const { user, logout, getModuleOptions } = useAuth();
  const location = useLocation();
  const [menuAnchor, setMenuAnchor] = useState<HTMLElement | null>(null);
  const [activeDialog, setActiveDialog] = useState<InformationDialog | null>(null);
  const footerRef = useRef<HTMLDivElement>(null);
  const [footerHeight, setFooterHeight] = useState(0);
  const children = getModuleOptions(module.path);

  const menuItems = [
    ...(moduleKey === "configuration" || moduleKey === "meetings" || moduleKey === "library"
      ? []
      : [
          {
            id: 0,
            title: "Inicio",
            path: module.path,
          },
        ]),

    ...children
      .filter(
        (option) =>
          option.statusMenuOption === 1 &&
          option.pathMenuOption !== null
      )
      .map((option) => ({
        id: option.idMenuOption,
        title: option.nameMenuOption,
        path: option.pathMenuOption!,
      })),
  ];

  useLayoutEffect(() => {
    const element = footerRef.current;

    if (!element) return;

    const updateHeight = () => {
      const height = Math.ceil(element.getBoundingClientRect().height );

      setFooterHeight((previous) =>
        previous === height ? previous : height
      );
    };

    updateHeight();

    const observer = new ResizeObserver(updateHeight);
    observer.observe(element);

    return () => observer.disconnect();
  }, []);

  const handleLogout = async () => {
    setMenuAnchor(null);

    try {
      await logout();
    } catch (error) {
      console.error("Error al cerrar sesión:", error);
    }
  };

  const openInformation = (dialog: InformationDialog) => {
    setMenuAnchor(null);
    setActiveDialog(dialog);
  };

  if ((moduleKey === "configuration" || moduleKey === "meetings") && location.pathname.replace(/\/+$/, "") === module.path) {
    const firstOption = menuItems.find((item) => item.path.startsWith(`${module.path}/`));

    return (<Navigate to={firstOption?.path ?? "/inicio"} replace />);
  }

  return (
    <Box sx={{ minHeight: "100dvh", display: "flex", flexDirection: "column", bgcolor: "background.default", }}>
      <AppBar position="static" elevation={0} sx={{ bgcolor: "primary.main", }}>
        <Toolbar sx={{ minHeight: { xs: 68, md: 76 }, gap: { xs: 1.5, lg: 2 }, px: { xs: 2, md: 3 }, }}>
          <Box component="img" src="/images/MonedaCrepes.png" alt="Crepes & Waffles" sx={{ width: { xs: 42, md: 48 }, height: { xs: 42, md: 48 }, objectFit: "contain", flexShrink: 0, }} />
          <Box sx={{ flexShrink: 0 }}>
            <Typography sx={{ fontWeight: 800, color: "#FFFFFF", fontSize: { xs: 16, sm: 19, md: 21, }, whiteSpace: "nowrap", }}>
              Sigo Calco SA
            </Typography>
          </Box>
          <Box sx={{ display: { xs: "none", lg: "flex", }, flexDirection: "column", justifyContent: "center", ml: { lg: 2, xl: 4 }, pl: 2.5, borderLeft: "1px solid rgba(247,232,216,0.28)", flex: 1, minWidth: 0, }}>
            <Typography title={user?.userName ?? ""} sx={{ fontSize: 12, fontWeight: 700, color: "#FFFFFF", maxWidth: 330, overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap", }}>
              {user?.userName}
            </Typography>
            <Typography sx={{ mt: 0.3, fontSize: 11, fontWeight: 500, color: "#EAD9C9", }}>
              {user?.nameRole}
            </Typography>
          </Box>
          <Box sx={{ flex: 1, display: { xs: "block", lg: "none", },}} />
          <Stack direction="row" spacing={0.8} sx={{ alignItems: "center", display: { xs: "none", md: "flex", }, flexShrink: 0, }}>
             <Tooltip title="Portal principal" arrow>
              <IconButton component={Link} to="/inicio" aria-label="Portal principal" sx={headerIconStyle}>
                <HomeOutlinedIcon />
              </IconButton>
            </Tooltip>
            <Box sx={{ width: "1px", height: 25, bgcolor: "rgba(247,232,216,0.25)", mx: 0.5, }} />
            {socialLinks.map((social) => (
              <Tooltip key={social.name} title={social.name} arrow>
                <IconButton component="a" href={social.url} target="_blank" rel="noopener noreferrer" aria-label={social.name} sx={headerIconStyle}>
                  {social.icon}
                </IconButton>
              </Tooltip>
            ))}
            <Box sx={{ width: "1px", height: 25, bgcolor: "rgba(247,232,216,0.25)", mx: 0.5, }} />
            <Tooltip title="Ayuda" arrow>
              <IconButton aria-label="Ayuda" onClick={() => openInformation("help")} sx={headerIconStyle}>
                <HelpOutlineOutlinedIcon />
              </IconButton>
            </Tooltip>
            <Tooltip title="Términos y condiciones" arrow>
              <IconButton aria-label="Términos y condiciones" onClick={() => openInformation("terms")} sx={headerIconStyle}>
                <DescriptionOutlinedIcon />
              </IconButton>
            </Tooltip>
            <Tooltip title="Política de privacidad" arrow>
              <IconButton aria-label="Política de privacidad" onClick={() => openInformation("privacy")} sx={headerIconStyle}>
                <PrivacyTipOutlinedIcon />
              </IconButton>
            </Tooltip>
            <Box sx={{ width: "1px", height: 25, bgcolor: "rgba(247,232,216,0.25)", mx: 0.5, }} />
            <Tooltip title="Cerrar sesión" arrow>
              <IconButton aria-label="Cerrar sesión" onClick={() => void handleLogout()} sx={{ ...headerIconStyle, "&:hover": { bgcolor: "#F7E8D8", color: "#4B2E1F", },}}>
                <LogoutOutlinedIcon />
              </IconButton>
            </Tooltip>
          </Stack>
          <Tooltip title="Abrir menú" arrow>
            <IconButton aria-label="Abrir menú" onClick={(event) => setMenuAnchor(event.currentTarget)} sx={{ ...headerIconStyle, display: { xs: "inline-flex", md: "none", },}}>
              <MenuRoundedIcon />
            </IconButton>
          </Tooltip>
        </Toolbar>
      </AppBar>
      <Box component="nav" aria-label={`Menú de ${module.title}`} sx={{ bgcolor: "background.paper", borderBottom: "1px solid #E0CDBB", display: { xs: "none", md: "block", },}}>
        <Container maxWidth="xl">
          <Stack direction="row" spacing={1} useFlexGap sx={{ py: 1, flexWrap: "wrap", }}>
            {menuItems.map((item) => (
              <Button key={item.id} component={Link} to={item.path} variant={ location.pathname === item.path ? "contained" : "text" } sx={{ px: 2, borderRadius: 2, }}>
                {item.title}
              </Button>
            ))}
          </Stack>
        </Container>
      </Box>
      <Menu anchorEl={menuAnchor} open={Boolean(menuAnchor)} onClose={() => setMenuAnchor(null)} slotProps={{ paper: { sx: { width: "min(330px, calc(100vw - 24px))", maxHeight: "80dvh", bgcolor: "#FFFDF8", borderRadius: 3, },},}}>
        <Box sx={{ px: 2, py: 1.5, mb: 1, borderBottom: "1px solid #E0CDBB", }}>
          <Typography sx={{ fontSize: 13, fontWeight: 700, color: "primary.main", overflowWrap: "anywhere", }}>
            {user?.userName}
          </Typography>
          <Typography sx={{ fontSize: 11, color: "text.secondary", }}>
            {user?.nameRole}
          </Typography>
        </Box>
        <MenuItem component={Link} to="/inicio" onClick={() => setMenuAnchor(null)}>
          <HomeOutlinedIcon sx={{ mr: 1.5 }} />
          Portal principal
        </MenuItem>
        {menuItems.map((item) => (
          <MenuItem key={item.id} component={Link} to={item.path} selected={location.pathname === item.path} onClick={() => setMenuAnchor(null)}>
            {item.title}
          </MenuItem>
        ))}
        <Box sx={{ borderTop: "1px solid #E0CDBB", mt: 1, pt: 1, }}>
          {socialLinks.map((social) => (
            <MenuItem key={social.name} component="a" href={social.url} target="_blank" rel="noopener noreferrer" onClick={() => setMenuAnchor(null)}>
              <Box sx={{ display: "flex", mr: 1.5, color: "primary.main", }}>
                {social.icon}
              </Box>
              {social.name}
            </MenuItem>
          ))}
        </Box>
        <MenuItem onClick={() => openInformation("help")}>
          <HelpOutlineOutlinedIcon sx={{ mr: 1.5 }} />
          Ayuda
        </MenuItem>
        <MenuItem onClick={() => openInformation("terms")}>
          <DescriptionOutlinedIcon sx={{ mr: 1.5 }} />
          Términos y condiciones
        </MenuItem>
        <MenuItem onClick={() => openInformation("privacy")}>
          <PrivacyTipOutlinedIcon sx={{ mr: 1.5 }} />
          Política de privacidad
        </MenuItem>
        <MenuItem onClick={() => void handleLogout()} sx={{color: "primary.main", fontWeight: 700, borderTop: "1px solid #E0CDBB", mt: 1, pt: 1.5, }}>
          <LogoutOutlinedIcon sx={{ mr: 1.5 }} />
          Cerrar sesión
        </MenuItem>
      </Menu>
      <Box component="main" sx={{ flex: 1, py: 4, minWidth: 0, }}>
        <Outlet />
      </Box>
      <Box aria-hidden="true" sx={{ height: `${footerHeight}px`, flexShrink: 0, }} />
      <Box ref={footerRef} sx={{ position: "fixed", bottom: 0, left: 0, right: 0, width: "100%", zIndex: 1000, bgcolor: "background.default", }}>
        <AppFooter />
      </Box>
      <Dialog open={activeDialog !== null} onClose={() => setActiveDialog(null)} fullWidth maxWidth="sm" aria-labelledby="module-info-title" slotProps={{ paper: { sx: { borderRadius: 3, bgcolor: "#FFFDF8", overflow: "hidden", },},}}>
        <DialogTitle id="module-info-title" sx={{ bgcolor: "#4B2E1F", color: "#FFFFFF", display: "flex", alignItems: "center", justifyContent: "space-between", gap: 2, }}>
          <Typography component="span" sx={{ fontSize: 18, fontWeight: 700, }}>
            {activeDialog ? dialogTitles[activeDialog] : ""}
          </Typography>
          <IconButton aria-label="Cerrar ventana" onClick={() => setActiveDialog(null)} sx={{ color: "#FFFFFF" }}>
            <CloseRoundedIcon />
          </IconButton>
        </DialogTitle>
        <DialogContent sx={{ py: 3 }}>
          {activeDialog === "help" && (
            <Typography sx={{ color: "text.secondary", mt: 1 }}>
              Aquí se incorporará la guía de uso de SigoCalco y la información del canal de soporte autorizado.
            </Typography>
          )}
          {activeDialog === "terms" && (
            <Typography sx={{ color: "text.secondary", mt: 1 }}>
              Los términos y condiciones específicos de SigoCalco están pendientes de definición y validación por parte de la Compañía.
            </Typography>
          )}
          {activeDialog === "privacy" && (
            <Typography sx={{ color: "text.secondary", mt: 1 }}>
              Aquí se publicará o vinculará la política de privacidad oficial aplicable a SigoCalco, una vez que sea confirmada por la Compañía.
            </Typography>
          )}
        </DialogContent>
        <DialogActions sx={{ px: 3, pb: 2 }}>
          <Button variant="contained" onClick={() => setActiveDialog(null)}>
            Entendido
          </Button>
        </DialogActions>
      </Dialog>
    </Box>
  );
}