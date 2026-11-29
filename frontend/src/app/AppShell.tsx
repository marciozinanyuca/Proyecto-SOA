
import { useEffect, useRef, useState, type ReactNode } from 'react';
import ecoInvestLogo from '../assets/ecoinvest-logo.png';
import senaceLogo from '../assets/senace-logo.webp';
import bcrpLogo from '../assets/bcrp-logo.png';
import { NavigationIcon } from '../components/NavigationIcon';
import { navigation } from './navigation';
import type { NavigationItem } from './navigation';
import { sourcePresentation } from '../api/source';
import type { SourceConfig } from '../api/source';
import type { UsuarioSesion } from '../api/auth';
import './SidebarCornerControls.css';
import './AppShellHeader.css';

function savedTheme(): 'light' | 'dark' {
  try { return window.localStorage.getItem('ecoinvest-theme') === 'dark' ? 'dark' : 'light'; }
  catch { return 'light'; }
}

interface AppShellProps {
  readonly source: SourceConfig;
  readonly page: NavigationItem | undefined;
  readonly menuOpen: boolean;
  readonly onToggleMenu: () => void;
  readonly usuario: UsuarioSesion | null;
  readonly onLogout: () => Promise<void>;
  readonly cerrandoSesion: boolean;
  readonly children: ReactNode;
}

export function AppShell({
  source,
  page,
  menuOpen,
  onToggleMenu,
  usuario,
  onLogout,
  cerrandoSesion,
  children,
}: AppShellProps) {
  const presentation = sourcePresentation(source);
  const [theme, setTheme] = useState<'light' | 'dark'>(savedTheme);
  const [profileMenuOpen, setProfileMenuOpen] = useState(false);
  const profileTriggerRef = useRef<HTMLButtonElement>(null);
  const profileWrapRef = useRef<HTMLDivElement>(null);
  const menuVisible = navigation
    .filter((item) => item.id !== 'usuarios' || Boolean(usuario?.roles.includes('ROLE_ADMINISTRADOR')))
    .filter((item) => item.id !== 'monitor' || Boolean(usuario));

  const rol = usuario?.roles.includes('ROLE_ADMINISTRADOR')
    ? 'Administrador'
    : 'Analista';

  useEffect(() => {
    document.documentElement.dataset.theme = theme;
    try { window.localStorage.setItem('ecoinvest-theme', theme); } catch { /* La preferencia sigue activa durante esta sesión. */ }
  }, [theme]);

  useEffect(() => {
    if (!profileMenuOpen) return;
    function closeOnEscape(event: KeyboardEvent) {
      if (event.key === 'Escape') {
        setProfileMenuOpen(false);
        profileTriggerRef.current?.focus();
      }
    }
    window.addEventListener('keydown', closeOnEscape);
    return () => window.removeEventListener('keydown', closeOnEscape);
  }, [profileMenuOpen]);

  useEffect(() => {
    if (!profileMenuOpen) return;
    function closeOutside(event: PointerEvent) {
      if (!profileWrapRef.current?.contains(event.target as Node)) setProfileMenuOpen(false);
    }
    window.addEventListener('pointerdown', closeOutside);
    return () => window.removeEventListener('pointerdown', closeOutside);
  }, [profileMenuOpen]);

  return (
    <div className="app-shell">
      <a
        className="skip-link"
        href="#contenido"
        onClick={(event) => {
          event.preventDefault();
          document.getElementById('contenido')?.focus();
        }}
      >
        Saltar al contenido
      </a>

      <aside className="sidebar" aria-label="EcoInvest">
        <div className="brand-row">
          <a
            className="brand"
            href="#/dashboard"
            aria-label="EcoInvest, Dashboard Analítico"
          >
            <img className="brand-logo" src={ecoInvestLogo} alt="" />
            <span>EcoInvest</span>
          </a>

          <button
            className="menu-toggle"
            type="button"
            aria-controls="primary-navigation"
            aria-expanded={menuOpen}
            onClick={onToggleMenu}
          >
            <NavigationIcon kind={menuOpen ? 'close' : 'menu'} />
            <span>{menuOpen ? 'Cerrar' : 'Menú'}</span>
          </button>
        </div>

        <div className={`sidebar-content${menuOpen ? ' is-open' : ''}`}>
          <p className="sidebar-caption">INTELIGENCIA GUBERNAMENTAL</p>

          <nav id="primary-navigation" aria-label="Navegación principal">
            <ul className="navigation-list">
            {menuVisible.map((item) => (
                <li key={item.id}>
                  <a
                    className="navigation-link"
                    href={`#/${item.id}`}
                    aria-current={page?.id === item.id ? 'page' : undefined}
                  >
                    <NavigationIcon kind={item.id} />
                    <span>
                    {item.id === 'usuarios' && !usuario
                    ? 'Iniciar sesión'
                    : item.label}
                       </span>
                  </a>
                </li>
              ))}
            </ul>
          </nav>

        </div>
        <div className="sidebar-footer">
          {usuario ? (
            <div ref={profileWrapRef} className="profile-menu-wrap sidebar-profile-wrap" onBlur={event => { const next = event.relatedTarget; if (!(next instanceof Node) || !event.currentTarget.contains(next)) setProfileMenuOpen(false); }}>
              <button ref={profileTriggerRef} className="profile-trigger" type="button" aria-haspopup="true" aria-expanded={profileMenuOpen} aria-label={`Perfil de ${usuario.username}, ${rol}`} onClick={() => setProfileMenuOpen((open) => !open)}>
                <span className="profile-avatar" aria-hidden="true">{usuario.username.slice(0, 1).toLocaleUpperCase('es')}</span>
              </button>
              {profileMenuOpen && <nav className="profile-menu" aria-label="Opciones del perfil">
                <button type="button" onClick={() => { setProfileMenuOpen(false); void onLogout(); }} disabled={cerrandoSesion}><NavigationIcon kind="close" /> {cerrandoSesion ? 'Cerrando sesión...' : 'Cerrar sesión'}</button>
              </nav>}
            </div>
          ) : (
            <div ref={profileWrapRef} className="profile-menu-wrap sidebar-profile-wrap" onBlur={event => { const next = event.relatedTarget; if (!(next instanceof Node) || !event.currentTarget.contains(next)) setProfileMenuOpen(false); }}>
              <button ref={profileTriggerRef} className="profile-trigger" type="button" aria-haspopup="true" aria-expanded={profileMenuOpen} aria-label="Abrir opciones de acceso" onClick={() => setProfileMenuOpen((open) => !open)}>
                <span className="profile-avatar profile-avatar--guest"><NavigationIcon kind="usuarios" /></span>
              </button>
              {profileMenuOpen && <nav className="profile-menu" aria-label="Opciones de acceso">
                <a href="#/usuarios" onClick={() => setProfileMenuOpen(false)}><NavigationIcon kind="usuarios" /> Iniciar sesión</a>
              </nav>}
            </div>
          )}
          <button className="theme-toggle" type="button" aria-pressed={theme === 'dark'} aria-label={`Cambiar a modo ${theme === 'dark' ? 'claro' : 'oscuro'}`} onClick={() => setTheme((current) => current === 'light' ? 'dark' : 'light')}>
            <NavigationIcon kind="sun" />
            <span>Modo <strong>{theme === 'dark' ? 'Oscuro' : 'Claro'}</strong></span>
          </button>
        </div>
      </aside>

      <div className="app-body">
        <header className="topbar">
          <p className="page-title">{page?.label ?? 'EcoInvest'}</p>

          <div className="source-group" aria-label={presentation.entitiesLabel}>
            <a className="source-label source-label--link" href="https://www.bcrp.gob.pe/" target="_blank" rel="noopener noreferrer" aria-label="Abrir el sitio oficial del Banco Central de Reserva del Perú en una pestaña nueva">
              <img
                className="source-logo source-logo--bcrp"
                src={bcrpLogo}
                alt=""
              />
              <div>
                <strong>BCRP</strong>
                <span>DATOS<br />MACROECONÓMICOS</span>
              </div>
            </a>

            <span className="source-divider" aria-hidden="true" />

            <a className="source-label source-label--senace source-label--link" href="https://www.gob.pe/senace" target="_blank" rel="noopener noreferrer" aria-label="Abrir el sitio oficial del SENACE en una pestaña nueva">
              <img
                className="source-logo source-logo--senace"
                src={senaceLogo}
                alt=""
              />
              <div>
                <strong>SENACE</strong>
                <span>INFORMACIÓN<br />AMBIENTAL</span>
              </div>
            </a>
          </div>

        </header>

        {children}
      </div>
    </div>
  );
} 
