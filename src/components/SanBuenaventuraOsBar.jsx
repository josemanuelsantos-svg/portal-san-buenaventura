import React, { useState, useEffect, useMemo } from 'react';
import {
  ShieldCheck,
  LogIn,
  LogOut,
  Sparkles,
  Calendar,
  BookOpen,
  FolderOpen,
  ExternalLink,
  KeyRound,
  Bell,
  Plus,
  X,
  RefreshCw,
  Layers,
  CheckCircle2,
  AlertCircle,
} from 'lucide-react';
import { supabase } from '../services/supabaseClient';
import {
  signInWithSchoolGoogle,
  signOutSchool,
  resolveOsUser,
  launchSsoApp,
  fetchWorkspaceDay,
  fetchOsNotices,
  publishOsNotice,
} from '../services/osAuth';
import { OS_DOMAINS, filterAppsForUser } from '../data/osAppsCatalog';

export default function SanBuenaventuraOsBar({
  onUserResolved,
  darkMode = false,
}) {
  const [osUser, setOsUser] = useState(null);
  const [authLoading, setAuthLoading] = useState(true);
  const [authError, setAuthError] = useState('');
  const [hubOpen, setHubOpen] = useState(false);
  const [activeHubTab, setActiveHubTab] = useState('ecosistema');
  const [selectedDomain, setSelectedDomain] = useState('all');
  const [launchingAppId, setLaunchingAppId] = useState(null);
  const [ssoToast, setSsoToast] = useState('');

  // Workspace live data
  const [workspaceData, setWorkspaceData] = useState(null);
  const [workspaceLoading, setWorkspaceLoading] = useState(false);

  // Authenticated OS Notices (Supabase)
  const [osNotices, setOsNotices] = useState([]);
  const [noticeFormOpen, setNoticeFormOpen] = useState(false);
  const [noticeTitle, setNoticeTitle] = useState('');
  const [noticeBody, setNoticeBody] = useState('');
  const [noticeStage, setNoticeStage] = useState('all');
  const [savingNotice, setSavingNotice] = useState(false);

  useEffect(() => {
    let mounted = true;

    async function hydrateSession(session) {
      if (!session) {
        if (mounted) {
          setOsUser(null);
          setAuthLoading(false);
          onUserResolved?.(null);
        }
        return;
      }
      try {
        setAuthError('');
        const resolved = await resolveOsUser(session);
        if (mounted) {
          setOsUser(resolved);
          setAuthLoading(false);
          onUserResolved?.(resolved);
        }
      } catch (err) {
        if (mounted) {
          setAuthError(err.message || 'No se pudo validar tu cuenta institucional.');
          setOsUser(null);
          setAuthLoading(false);
          onUserResolved?.(null);
        }
      }
    }

    supabase.auth.getSession().then(({ data }) => {
      hydrateSession(data?.session || null);
    });

    const { data: listener } = supabase.auth.onAuthStateChange((_event, session) => {
      hydrateSession(session);
    });

    return () => {
      mounted = false;
      listener?.subscription?.unsubscribe();
    };
  }, []);

  useEffect(() => {
    if (!osUser) {
      setWorkspaceData(null);
      setOsNotices([]);
      return;
    }
    fetchOsNotices().then(setOsNotices);
    if (osUser.providerToken) {
      setWorkspaceLoading(true);
      fetchWorkspaceDay(osUser)
        .then((data) => setWorkspaceData(data))
        .finally(() => setWorkspaceLoading(false));
    }
  }, [osUser?.id, osUser?.providerToken]);

  const visibleApps = useMemo(() => {
    const base = filterAppsForUser(osUser);
    if (selectedDomain === 'all') return base;
    return base.filter((a) => a.domain === selectedDomain);
  }, [osUser, selectedDomain]);

  const ssoApps = useMemo(
    () => filterAppsForUser(osUser).filter((a) => a.ssoReady),
    [osUser]
  );

  const handleGoogleLogin = async () => {
    try {
      setAuthError('');
      await signInWithSchoolGoogle();
    } catch (err) {
      setAuthError(err.message || 'Error al iniciar sesión con Google Workspace.');
    }
  };

  const handleLogout = async () => {
    await signOutSchool();
    setHubOpen(false);
  };

  const handleOpenApp = async (app) => {
    setLaunchingAppId(app.id);
    try {
      const result = await launchSsoApp(app, osUser);
      if (result.mode === 'sso') {
        setSsoToast(`Pase SSO enviado a ${app.name} (sin contraseña)`);
        setTimeout(() => setSsoToast(''), 4000);
      }
    } finally {
      setLaunchingAppId(null);
    }
  };

  const handleRefreshWorkspace = async () => {
    if (!osUser?.providerToken) return;
    setWorkspaceLoading(true);
    try {
      const data = await fetchWorkspaceDay(osUser);
      setWorkspaceData(data);
    } finally {
      setWorkspaceLoading(false);
    }
  };

  const handlePublishNotice = async (e) => {
    e.preventDefault();
    if (!noticeTitle.trim() || !noticeBody.trim() || !osUser) return;
    setSavingNotice(true);
    try {
      const created = await publishOsNotice(
        { title: noticeTitle, body: noticeBody, stage: noticeStage },
        osUser
      );
      setOsNotices((prev) => [created, ...prev]);
      setNoticeTitle('');
      setNoticeBody('');
      setNoticeFormOpen(false);
    } catch (err) {
      setAuthError(err.message || 'No se pudo publicar el aviso.');
    } finally {
      setSavingNotice(false);
    }
  };

  const cardBg = darkMode
    ? 'bg-slate-900/95 border-slate-700 text-slate-100'
    : 'bg-white/95 border-slate-200 text-slate-900';
  const subtleBg = darkMode ? 'bg-slate-800/80 border-slate-700' : 'bg-slate-50 border-slate-200';

  return (
    <div className="mb-4">
      {/* Barra superior San Buenaventura OS */}
      <div
        className={`rounded-2xl border shadow-sm px-4 py-3 transition-all ${
          osUser
            ? darkMode
              ? 'bg-gradient-to-r from-indigo-950/90 via-slate-900 to-slate-900 border-indigo-700/60 text-white'
              : 'bg-gradient-to-r from-indigo-50 via-white to-sky-50 border-indigo-200 text-slate-900'
            : cardBg
        }`}
      >
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-3 min-w-0">
            <div className="w-10 h-10 rounded-xl bg-indigo-600 text-white flex items-center justify-center shadow-sm shrink-0">
              {osUser?.avatarUrl ? (
                <img
                  src={osUser.avatarUrl}
                  alt={osUser.name}
                  className="w-10 h-10 rounded-xl object-cover"
                />
              ) : (
                <Sparkles className="w-5 h-5" />
              )}
            </div>
            <div className="min-w-0">
              <div className="flex flex-wrap items-center gap-2">
                <span className="font-bold text-sm tracking-tight">
                  San Buenaventura OS
                </span>
                <span className="text-[11px] font-semibold px-2 py-0.5 rounded-full bg-indigo-600/10 text-indigo-700 dark:text-indigo-300 border border-indigo-500/20">
                  Infantil y Primaria · Workspace
                </span>
                {osUser && (
                  <span className="inline-flex items-center gap-1 text-[11px] font-semibold px-2 py-0.5 rounded-full bg-emerald-500/15 text-emerald-700 dark:text-emerald-300">
                    <ShieldCheck className="w-3.5 h-3.5" />
                    {osUser.roleLabel}
                  </span>
                )}
              </div>
              <p className="text-xs opacity-75 truncate mt-0.5">
                {authLoading
                  ? 'Comprobando sesión institucional @sanbuenaventura.org...'
                  : osUser
                    ? `${osUser.name} · ${osUser.email}${osUser.dept ? ` · ${osUser.dept}` : ''}`
                    : 'Inicia sesión con tu cuenta @sanbuenaventura.org para cargar tu horario, Workspace y acceso SSO sin contraseñas.'}
              </p>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            {/* Accesos SSO 1-clic siempre a mano cuando está logado */}
            {osUser &&
              ssoApps.map((app) => (
                <button
                  key={app.id}
                  onClick={() => handleOpenApp(app)}
                  disabled={launchingAppId === app.id}
                  className="inline-flex items-center gap-1.5 text-xs font-semibold px-3 py-1.5 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white shadow-sm transition cursor-pointer disabled:opacity-60"
                  title={`Abrir ${app.name} con acceso directo SSO sin contraseña`}
                >
                  <KeyRound className="w-3.5 h-3.5" />
                  <span>{launchingAppId === app.id ? 'Abriendo...' : app.name}</span>
                </button>
              ))}

            <button
              onClick={() => setHubOpen((v) => !v)}
              className={`inline-flex items-center gap-1.5 text-xs font-semibold px-3 py-1.5 rounded-xl border transition cursor-pointer ${
                hubOpen
                  ? 'bg-indigo-600 text-white border-indigo-600'
                  : darkMode
                    ? 'bg-slate-800 hover:bg-slate-700 border-slate-600 text-slate-100'
                    : 'bg-white hover:bg-slate-50 border-slate-300 text-slate-800'
              }`}
            >
              <Layers className="w-3.5 h-3.5" />
              <span>{hubOpen ? 'Cerrar Hub OS' : 'Ecosistema & Mi Día'}</span>
            </button>

            {osUser ? (
              <button
                onClick={handleLogout}
                className="inline-flex items-center gap-1.5 text-xs font-medium px-2.5 py-1.5 rounded-xl border border-rose-300/60 text-rose-600 hover:bg-rose-50 dark:hover:bg-rose-950/40 transition cursor-pointer"
                title="Cerrar sesión institucional"
              >
                <LogOut className="w-3.5 h-3.5" />
                <span className="hidden sm:inline">Salir</span>
              </button>
            ) : (
              <button
                onClick={handleGoogleLogin}
                disabled={authLoading}
                className="inline-flex items-center gap-2 text-xs font-semibold px-3.5 py-2 rounded-xl bg-indigo-600 hover:bg-indigo-700 text-white shadow-sm transition cursor-pointer disabled:opacity-60"
              >
                <LogIn className="w-3.5 h-3.5" />
                <span>Entrar con Google (@sanbuenaventura.org)</span>
              </button>
            )}
          </div>
        </div>

        {authError && (
          <div className="mt-2.5 flex items-center gap-2 text-xs px-3 py-2 rounded-xl bg-rose-500/10 border border-rose-500/30 text-rose-700 dark:text-rose-300">
            <AlertCircle className="w-4 h-4 shrink-0" />
            <span>{authError}</span>
          </div>
        )}

        {ssoToast && (
          <div className="mt-2.5 flex items-center gap-2 text-xs px-3 py-2 rounded-xl bg-emerald-500/15 border border-emerald-500/30 text-emerald-800 dark:text-emerald-200">
            <CheckCircle2 className="w-4 h-4 shrink-0" />
            <span>{ssoToast}</span>
          </div>
        )}
      </div>

      {/* Panel desplegable: Ecosistema completo + Mi Día Workspace + Avisos Autenticados */}
      {hubOpen && (
        <div className={`mt-3 rounded-2xl border shadow-md p-4 ${cardBg}`}>
          <div className="flex flex-wrap items-center justify-between gap-2 pb-3 border-b border-slate-200 dark:border-slate-700">
            <div className="flex flex-wrap gap-1.5">
              {[
                { id: 'ecosistema', label: 'Ecosistema Completo (24 apps)', icon: Layers },
                { id: 'workspace', label: 'Mi Día en Google Workspace', icon: Calendar },
                { id: 'avisos', label: `Avisos OS (${osNotices.length})`, icon: Bell },
              ].map((tab) => {
                const Icon = tab.icon;
                const active = activeHubTab === tab.id;
                return (
                  <button
                    key={tab.id}
                    onClick={() => setActiveHubTab(tab.id)}
                    className={`inline-flex items-center gap-1.5 text-xs font-semibold px-3 py-1.5 rounded-xl transition cursor-pointer ${
                      active
                        ? 'bg-indigo-600 text-white shadow-sm'
                        : 'hover:bg-slate-100 dark:hover:bg-slate-800 opacity-80'
                    }`}
                  >
                    <Icon className="w-3.5 h-3.5" />
                    <span>{tab.label}</span>
                  </button>
                );
              })}
            </div>
            <button
              onClick={() => setHubOpen(false)}
              className="p-1.5 rounded-lg hover:bg-slate-100 dark:hover:bg-slate-800 cursor-pointer"
              aria-label="Cerrar panel"
            >
              <X className="w-4 h-4" />
            </button>
          </div>

          {/* TAB 1: ECOSISTEMA COMPLETO */}
          {activeHubTab === 'ecosistema' && (
            <div className="mt-4">
              <div className="flex flex-wrap gap-1.5 mb-3">
                <button
                  onClick={() => setSelectedDomain('all')}
                  className={`text-xs font-semibold px-2.5 py-1 rounded-lg border cursor-pointer ${
                    selectedDomain === 'all'
                      ? 'bg-slate-900 text-white border-slate-900 dark:bg-white dark:text-slate-900'
                      : 'border-slate-300 dark:border-slate-600 opacity-80'
                  }`}
                >
                  Todas
                </button>
                {OS_DOMAINS.map((dom) => (
                  <button
                    key={dom.id}
                    onClick={() => setSelectedDomain(dom.id)}
                    className={`text-xs font-semibold px-2.5 py-1 rounded-lg border cursor-pointer ${
                      selectedDomain === dom.id
                        ? 'bg-indigo-600 text-white border-indigo-600'
                        : 'border-slate-300 dark:border-slate-600 opacity-80'
                    }`}
                  >
                    {dom.title}
                  </button>
                ))}
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-2.5">
                {visibleApps.map((app) => (
                  <button
                    key={app.id}
                    onClick={() => handleOpenApp(app)}
                    className={`text-left p-3 rounded-xl border transition hover:border-indigo-400 hover:shadow-sm cursor-pointer ${subtleBg}`}
                  >
                    <div className="flex items-start justify-between gap-2">
                      <span className="font-semibold text-sm leading-tight">
                        {app.name}
                      </span>
                      <div className="flex items-center gap-1 shrink-0">
                        {app.badge && (
                          <span
                            className={`text-[10px] font-bold px-2 py-0.5 rounded-full ${
                              app.ssoReady
                                ? 'bg-emerald-500/15 text-emerald-700 dark:text-emerald-300'
                                : 'bg-indigo-500/10 text-indigo-700 dark:text-indigo-300'
                            }`}
                          >
                            {app.badge}
                          </span>
                        )}
                        <ExternalLink className="w-3.5 h-3.5 opacity-50" />
                      </div>
                    </div>
                    <p className="text-xs opacity-70 mt-1 line-clamp-2">
                      {app.description}
                    </p>
                  </button>
                ))}
              </div>
            </div>
          )}

          {/* TAB 2: MI DÍA EN WORKSPACE */}
          {activeHubTab === 'workspace' && (
            <div className="mt-4">
              {!osUser ? (
                <div className={`p-5 rounded-xl border text-center ${subtleBg}`}>
                  <p className="text-sm font-semibold">
                    Conecta tu cuenta @sanbuenaventura.org para ver tu Calendar, Classroom y Drive aquí
                  </p>
                  <button
                    onClick={handleGoogleLogin}
                    className="mt-3 inline-flex items-center gap-2 text-xs font-semibold px-4 py-2 rounded-xl bg-indigo-600 hover:bg-indigo-700 text-white cursor-pointer"
                  >
                    <LogIn className="w-4 h-4" />
                    <span>Conectar Google Workspace</span>
                  </button>
                </div>
              ) : (
                <div>
                  <div className="flex items-center justify-between mb-3">
                    <p className="text-xs opacity-75">
                      Sincronizado con tu cuenta <strong>{osUser.email}</strong> (Etapa: {osUser.stage})
                    </p>
                    <button
                      onClick={handleRefreshWorkspace}
                      disabled={workspaceLoading || !osUser.providerToken}
                      className="inline-flex items-center gap-1 text-xs font-semibold px-2.5 py-1 rounded-lg border border-slate-300 dark:border-slate-600 cursor-pointer disabled:opacity-50"
                    >
                      <RefreshCw className={`w-3.5 h-3.5 ${workspaceLoading ? 'animate-spin' : ''}`} />
                      <span>Actualizar</span>
                    </button>
                  </div>

                  {!osUser.providerToken ? (
                    <div className={`p-4 rounded-xl border text-xs ${subtleBg}`}>
                      Tu sesión está activa, pero el token de Google Workspace caducó. Pulsa{' '}
                      <button
                        onClick={handleGoogleLogin}
                        className="underline font-semibold text-indigo-600 cursor-pointer"
                      >
                        reconectar con Google
                      </button>{' '}
                      para refrescar Calendar, Classroom y Drive en directo.
                    </div>
                  ) : (
                    <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
                      {/* Calendar */}
                      <div className={`p-3 rounded-xl border ${subtleBg}`}>
                        <div className="flex items-center gap-2 font-semibold text-xs mb-2">
                          <Calendar className="w-4 h-4 text-indigo-500" />
                          <span>Próximos eventos (Calendar)</span>
                        </div>
                        {workspaceData?.calendarEvents?.length ? (
                          <ul className="space-y-1.5">
                            {workspaceData.calendarEvents.map((ev) => (
                              <li key={ev.id} className="text-xs">
                                <a
                                  href={ev.link}
                                  target="_blank"
                                  rel="noreferrer"
                                  className="hover:underline font-medium block truncate"
                                >
                                  {ev.title}
                                </a>
                                <span className="text-[11px] opacity-65">
                                  {ev.start ? new Date(ev.start).toLocaleString('es-ES', { weekday: 'short', day: 'numeric', hour: '2-digit', minute: '2-digit' }) : ''}
                                </span>
                              </li>
                            ))}
                          </ul>
                        ) : (
                          <p className="text-xs opacity-60">Sin eventos próximos o permiso pendiente.</p>
                        )}
                      </div>

                      {/* Classroom */}
                      <div className={`p-3 rounded-xl border ${subtleBg}`}>
                        <div className="flex items-center gap-2 font-semibold text-xs mb-2">
                          <BookOpen className="w-4 h-4 text-emerald-500" />
                          <span>Mis clases (Classroom)</span>
                        </div>
                        {workspaceData?.classroomCourses?.length ? (
                          <ul className="space-y-1.5">
                            {workspaceData.classroomCourses.map((c) => (
                              <li key={c.id} className="text-xs">
                                <a
                                  href={c.link}
                                  target="_blank"
                                  rel="noreferrer"
                                  className="hover:underline font-medium block truncate"
                                >
                                  {c.name}
                                </a>
                                {c.section && (
                                  <span className="text-[11px] opacity-65">{c.section}</span>
                                )}
                              </li>
                            ))}
                          </ul>
                        ) : (
                          <p className="text-xs opacity-60">No hay clases activas o permiso pendiente.</p>
                        )}
                      </div>

                      {/* Drive + 10' con Dios */}
                      <div className={`p-3 rounded-xl border ${subtleBg}`}>
                        <div className="flex items-center gap-2 font-semibold text-xs mb-2">
                          <FolderOpen className="w-4 h-4 text-amber-500" />
                          <span>10&apos; con Dios &amp; Drive reciente</span>
                        </div>
                        {workspaceData?.pastoralFiles?.length || workspaceData?.recentDriveFiles?.length ? (
                          <ul className="space-y-1.5">
                            {[...(workspaceData.pastoralFiles || []).slice(0, 3), ...(workspaceData.recentDriveFiles || []).slice(0, 3)].map((f) => (
                              <li key={f.id} className="text-xs">
                                <a
                                  href={f.link}
                                  target="_blank"
                                  rel="noreferrer"
                                  className="hover:underline font-medium block truncate"
                                >
                                  {f.name}
                                </a>
                              </li>
                            ))}
                          </ul>
                        ) : (
                          <p className="text-xs opacity-60">Sin archivos recientes o permiso pendiente.</p>
                        )}
                      </div>
                    </div>
                  )}
                </div>
              )}
            </div>
          )}

          {/* TAB 3: AVISOS OS AUTENTICADOS (SUPABASE) */}
          {activeHubTab === 'avisos' && (
            <div className="mt-4">
              {!osUser ? (
                <p className="text-xs opacity-70">
                  Inicia sesión con tu cuenta @sanbuenaventura.org para ver y publicar avisos internos del claustro.
                </p>
              ) : (
                <div>
                  <div className="flex items-center justify-between mb-3">
                    <span className="text-xs font-semibold opacity-75">
                      Tablón privado autenticado (Supabase · solo @sanbuenaventura.org)
                    </span>
                    <button
                      onClick={() => setNoticeFormOpen((v) => !v)}
                      className="inline-flex items-center gap-1 text-xs font-semibold px-3 py-1.5 rounded-xl bg-indigo-600 text-white cursor-pointer"
                    >
                      <Plus className="w-3.5 h-3.5" />
                      <span>Nuevo aviso</span>
                    </button>
                  </div>

                  {noticeFormOpen && (
                    <form onSubmit={handlePublishNotice} className={`p-3 rounded-xl border mb-3 space-y-2 ${subtleBg}`}>
                      <div className="flex flex-wrap gap-2">
                        <input
                          type="text"
                          required
                          placeholder="Título del aviso..."
                          value={noticeTitle}
                          onChange={(e) => setNoticeTitle(e.target.value)}
                          className="flex-1 min-w-[200px] text-xs px-3 py-2 rounded-lg border border-slate-300 dark:border-slate-600 bg-white dark:bg-slate-900"
                        />
                        <select
                          value={noticeStage}
                          onChange={(e) => setNoticeStage(e.target.value)}
                          className="text-xs px-3 py-2 rounded-lg border border-slate-300 dark:border-slate-600 bg-white dark:bg-slate-900"
                        >
                          <option value="all">Infantil y Primaria</option>
                          <option value="Infantil">Solo Infantil</option>
                          <option value="Primaria">Solo Primaria</option>
                        </select>
                      </div>
                      <textarea
                        required
                        rows={2}
                        placeholder="Detalle del aviso para el claustro..."
                        value={noticeBody}
                        onChange={(e) => setNoticeBody(e.target.value)}
                        className="w-full text-xs px-3 py-2 rounded-lg border border-slate-300 dark:border-slate-600 bg-white dark:bg-slate-900"
                      />
                      <div className="flex justify-end gap-2">
                        <button
                          type="button"
                          onClick={() => setNoticeFormOpen(false)}
                          className="text-xs px-3 py-1.5 rounded-lg border border-slate-300 dark:border-slate-600 cursor-pointer"
                        >
                          Cancelar
                        </button>
                        <button
                          type="submit"
                          disabled={savingNotice}
                          className="text-xs font-semibold px-3 py-1.5 rounded-lg bg-indigo-600 text-white cursor-pointer disabled:opacity-60"
                        >
                          {savingNotice ? 'Publicando...' : 'Publicar aviso'}
                        </button>
                      </div>
                    </form>
                  )}

                  {osNotices.length === 0 ? (
                    <p className="text-xs opacity-65">No hay avisos internos publicados todavía.</p>
                  ) : (
                    <div className="space-y-2">
                      {osNotices.map((n) => (
                        <div key={n.id} className={`p-3 rounded-xl border ${subtleBg}`}>
                          <div className="flex items-center justify-between gap-2">
                            <span className="font-semibold text-xs">{n.title}</span>
                            <span className="text-[10px] opacity-65">
                              {n.author_name} · {new Date(n.created_at).toLocaleDateString('es-ES')}
                            </span>
                          </div>
                          <p className="text-xs opacity-80 mt-1">{n.body}</p>
                        </div>
                      ))}
                    </div>
                  )}
                </div>
              )}
            </div>
          )}
        </div>
      )}
    </div>
  );
}
