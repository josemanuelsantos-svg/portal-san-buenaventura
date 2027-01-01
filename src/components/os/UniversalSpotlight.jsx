import React, { useState, useEffect, useMemo, useRef } from 'react';
import {
  Search,
  FolderOpen,
  FileText,
  SlidersHorizontal,
  Zap,
  ShieldCheck,
  HelpCircle,
  Clock,
  TrendingUp,
  CornerDownLeft,
  ExternalLink,
} from 'lucide-react';
import OsAppIcon from './OsAppIcon';

function normalizeStr(s = '') {
  return s
    .toLowerCase()
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .trim();
}

// Búsqueda tolerante a errores tipográficos (prefijo, subcadena, subsecuencia y distancia de edición <= 2)
function fuzzyScore(queryNorm, candidateRaw) {
  if (!queryNorm) return 1;
  const cand = normalizeStr(candidateRaw);
  if (!cand) return 0;
  if (cand === queryNorm) return 120;
  if (cand.startsWith(queryNorm)) return 100;
  if (cand.includes(queryNorm)) return 85;

  // Subsecuencia ordenada
  let qi = 0;
  for (let ci = 0; ci < cand.length && qi < queryNorm.length; ci++) {
    if (cand[ci] === queryNorm[qi]) qi++;
  }
  if (qi === queryNorm.length) return 62;

  // Tolerancia Levenshtein por palabra para erratas de 1-2 letras
  if (queryNorm.length >= 4) {
    const words = cand.split(/\s+/);
    for (const w of words) {
      if (Math.abs(w.length - queryNorm.length) > 2) continue;
      const dist = levenshteinBounded(queryNorm, w, 2);
      if (dist <= 1) return 70;
      if (dist === 2 && queryNorm.length >= 6) return 54;
    }
  }
  return 0;
}

function levenshteinBounded(a, b, maxDist) {
  const m = a.length;
  const n = b.length;
  const dp = Array.from({ length: m + 1 }, (_, i) => i);
  for (let j = 1; j <= n; j++) {
    let prev = dp[0];
    dp[0] = j;
    let rowMin = dp[0];
    for (let i = 1; i <= m; i++) {
      const temp = dp[i];
      const cost = a[i - 1] === b[j - 1] ? 0 : 1;
      dp[i] = Math.min(dp[i] + 1, dp[i - 1] + 1, prev + cost);
      prev = temp;
      if (dp[i] < rowMin) rowMin = dp[i];
    }
    if (rowMin > maxDist) return maxDist + 1;
  }
  return dp[m];
}

export default function UniversalSpotlight({
  open,
  osUser,
  allApps = [],
  usageCounts = {},
  recentAppIds = [],
  workspaces = [],
  onClose,
  onOpenApp,
  onOpenSettingsSection,
  onExecuteAction,
}) {
  const [query, setQuery] = useState('');
  const [activeIndex, setActiveIndex] = useState(0);
  const [driveFiles, setDriveFiles] = useState([]);
  const [driveSearching, setDriveSearching] = useState(false);
  const inputRef = useRef(null);

  useEffect(() => {
    if (open) {
      setQuery('');
      setActiveIndex(0);
      setDriveFiles([]);
      setTimeout(() => inputRef.current?.focus(), 30);
    }
  }, [open]);

  // Búsqueda autorizada en Google Drive respetando permisos de Google Workspace
  useEffect(() => {
    if (!open || !osUser?.providerToken || query.trim().length < 2) {
      setDriveFiles([]);
      setDriveSearching(false);
      return;
    }

    let cancelled = false;
    setDriveSearching(true);
    const timer = setTimeout(() => {
      fetch('/api/workspace/search', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${osUser.accessToken}`,
          'X-Google-Access-Token': osUser.providerToken,
        },
        body: JSON.stringify({ query: query.trim() }),
      })
        .then((r) => (r.ok ? r.json() : null))
        .then((data) => {
          if (!cancelled) {
            setDriveFiles(Array.isArray(data?.files) ? data.files : []);
            setDriveSearching(false);
          }
        })
        .catch(() => {
          if (!cancelled) setDriveSearching(false);
        });
    }, 280);

    return () => {
      cancelled = true;
      clearTimeout(timer);
    };
  }, [open, query, osUser?.providerToken, osUser?.accessToken]);

  const staticCatalog = useMemo(() => {
    const entries = [];

    // 1. Aplicaciones y Carpetas institucionales
    for (const app of allApps) {
      if (!osUser && app.domain === 'docs') continue;
      entries.push({
        uid: `app-${app.id}`,
        group: app.domain === 'docs' ? 'Carpetas Institucionales' : 'Aplicaciones',
        title: app.name,
        subtitle: app.description,
        keywords: `${app.name} ${app.desktopLabel || ''} ${app.description || ''} ${app.domain}`,
        app,
        onSelect: () => onOpenApp(app),
      });
    }

    // 2. Protocolos oficiales
    const protocols = [
      {
        uid: 'prot-rain',
        title: 'Protocolo Oficial en Días de Lluvia',
        subtitle: 'Distribución de patios cubiertos y recogidas por pabellones',
        keywords: 'protocolo lluvia patio cubierto recogida familias pabellon',
        action: 'open-rain-protocol',
      },
      {
        uid: 'prot-patio-ei',
        title: 'Cuadrante Turnos de Patio · Ed. Infantil',
        subtitle: 'Turnos mensuales Letras A, B y C (3, 4 y 5 años)',
        keywords: 'protocolo cuadrante turnos patio infantil letras',
        action: 'open-patios-ei',
      },
      {
        uid: 'prot-patio-ep',
        title: 'Cuadrante Filas y Patio · Ed. Primaria',
        subtitle: 'Vigilancia de recreos (10:30–11:00) y subida de filas',
        keywords: 'protocolo cuadrante filas patio primaria recreo vigilancia',
        action: 'open-patios-ep',
      },
    ];
    for (const p of protocols) {
      entries.push({
        uid: p.uid,
        group: 'Protocolos',
        title: p.title,
        subtitle: p.subtitle,
        keywords: p.keywords,
        icon: ShieldCheck,
        onSelect: () => onExecuteAction(p.action),
      });
    }

    // 3. Tutoriales y Ayuda
    const tutorials = [
      {
        uid: 'tut-aiudateca',
        title: 'Guía DUA y Prompts Docentes (La AIudateca)',
        subtitle: 'Plantillas de adaptación curricular y situaciones de aprendizaje',
        keywords: 'tutorial guia ia dua prompts adaptacion aiudateca',
        action: 'open-aiudateca',
      },
      {
        uid: 'tut-about',
        title: 'Ayuda y Novedades de San Buenaventura OS',
        subtitle: 'Atajos de teclado, multitarea, modos de trabajo y soporte',
        keywords: 'tutorial ayuda manual acerca version novedades atajos',
        action: 'open-about',
      },
    ];
    if (osUser) {
      tutorials.unshift({
        uid: 'tut-tic',
        title: 'Vídeos y Tutoriales TIC del Colegio',
        subtitle: 'Portal formativo oficial de herramientas digitales',
        keywords: 'tutoriales videos guias tic formacion',
        action: 'open-site-tutoriales',
      });
    }
    for (const t of tutorials) {
      entries.push({
        uid: t.uid,
        group: 'Tutoriales',
        title: t.title,
        subtitle: t.subtitle,
        keywords: t.keywords,
        icon: HelpCircle,
        onSelect: () => onExecuteAction(t.action),
      });
    }

    // 4. Acciones rápidas y Modos de Trabajo
    const quickActions = [
      {
        uid: 'act-rain-toggle',
        title: 'Activar / Desactivar Modo Lluvia hoy',
        subtitle: 'Cambia el indicador operativo en la barra superior',
        keywords: 'accion activar desactivar modo lluvia',
        action: 'toggle-rain',
      },
      {
        uid: 'act-theme-toggle',
        title: 'Alternar apariencia Claro / Oscuro',
        subtitle: 'Cambia el tema visual del sistema inmediatamente',
        keywords: 'accion modo oscuro claro tema noche luz',
        action: 'toggle-dark',
      },
      {
        uid: 'act-overview',
        title: 'Mostrar Vista General de Ventanas',
        subtitle: 'Visualiza y organiza todas las aplicaciones abiertas',
        keywords: 'accion ventanas abiertas multitarea expose dividir',
        action: 'open-overview',
      },
      {
        uid: 'act-widgets',
        title: 'Personalizar Widgets en Widget Studio',
        subtitle: 'Añade horario, radar, notas o tareas a tu escritorio',
        keywords: 'accion añadir editar widgets studio',
        action: 'open-widgets',
      },
    ];
    for (const ws of workspaces) {
      quickActions.push({
        uid: `ws-${ws.id}`,
        title: `Cambiar a ${ws.name}`,
        subtitle: ws.description,
        keywords: `modo espacio trabajo ${ws.name} ${ws.shortName}`,
        action: `workspace:${ws.id}`,
      });
    }
    for (const qa of quickActions) {
      entries.push({
        uid: qa.uid,
        group: 'Acciones Rápidas',
        title: qa.title,
        subtitle: qa.subtitle,
        keywords: qa.keywords,
        icon: Zap,
        onSelect: () => onExecuteAction(qa.action),
      });
    }

    // 5. Configuraciones del sistema
    const settingsItems = [
      { id: 'appearance', title: 'Ajustes · Fondo, Apariencia y Color de acento', kw: 'configuracion fondo color apariencia oscuro' },
      { id: 'desktop', title: 'Ajustes · Escritorio, Tamaño de iconos y Carpetas', kw: 'configuracion iconos escritorio ordenar etiquetas' },
      { id: 'dock', title: 'Ajustes · Posición, Tamaño y Ocultación del Dock', kw: 'configuracion dock posicion ocultar' },
      { id: 'accessibility', title: 'Ajustes · Accesibilidad, Contraste y Movimiento', kw: 'configuracion accesibilidad contraste letra grande animaciones' },
      { id: 'account', title: 'Ajustes · Cuenta y Sincronización Cloud Supabase', kw: 'configuracion cuenta sincronizacion nube supabase' },
    ];
    for (const s of settingsItems) {
      entries.push({
        uid: `set-${s.id}`,
        group: 'Configuración del Sistema',
        title: s.title,
        subtitle: 'Abrir panel en Configuración del Sistema',
        keywords: s.kw,
        icon: SlidersHorizontal,
        onSelect: () => onOpenSettingsSection(s.id),
      });
    }

    return entries;
  }, [allApps, osUser, workspaces, onOpenApp, onOpenSettingsSection, onExecuteAction]);

  const results = useMemo(() => {
    const qNorm = normalizeStr(query);

    // Sin texto: mostrar Recientes + Frecuentes + Acciones destacadas
    if (!qNorm) {
      const recents = recentAppIds
        .map((id) => allApps.find((a) => a.id === id))
        .filter((a) => a && (osUser || a.domain !== 'docs'))
        .slice(0, 4)
        .map((app) => ({
          uid: `rec-${app.id}`,
          group: 'Recientes',
          title: app.name,
          subtitle: app.description,
          app,
          badgeIcon: Clock,
          onSelect: () => onOpenApp(app),
        }));

      const frequent = [...allApps]
        .filter(
          (a) =>
            (usageCounts[a.id] || 0) > 0 &&
            !recentAppIds.slice(0, 4).includes(a.id) &&
            (osUser || a.domain !== 'docs')
        )
        .sort((a, b) => (usageCounts[b.id] || 0) - (usageCounts[a.id] || 0))
        .slice(0, 3)
        .map((app) => ({
          uid: `freq-${app.id}`,
          group: 'Frecuentes',
          title: app.name,
          subtitle: app.description,
          app,
          badgeIcon: TrendingUp,
          onSelect: () => onOpenApp(app),
        }));

      const defaults =
        recents.length + frequent.length > 0
          ? [...recents, ...frequent]
          : staticCatalog.filter((x) => x.group === 'Aplicaciones').slice(0, 6);

      const quick = staticCatalog.filter((x) => x.group === 'Acciones Rápidas').slice(0, 3);
      return [...defaults, ...quick];
    }

    // Con búsqueda: puntuar con tolerancia a errores + documentos autorizados de Drive
    const scored = staticCatalog
      .map((item) => {
        const titleScore = fuzzyScore(qNorm, item.title);
        const kwScore = fuzzyScore(qNorm, item.keywords) * 0.85;
        const usageBoost = item.app ? Math.min(12, (usageCounts[item.app.id] || 0) * 2) : 0;
        const score = Math.max(titleScore, kwScore) + (Math.max(titleScore, kwScore) > 0 ? usageBoost : 0);
        return { item, score };
      })
      .filter((x) => x.score >= 50)
      .sort((a, b) => b.score - a.score)
      .slice(0, 12)
      .map((x) => x.item);

    const authorizedDocs = driveFiles.map((file) => ({
      uid: `drive-${file.id}`,
      group: 'Documentos Autorizados (Drive)',
      title: file.name,
      subtitle: 'Abrir documento en Google Workspace',
      icon: FileText,
      external: true,
      onSelect: () => {
        if (file.url) window.open(file.url, '_blank', 'noopener,noreferrer');
      },
    }));

    return [...scored, ...authorizedDocs];
  }, [query, staticCatalog, recentAppIds, allApps, usageCounts, osUser, driveFiles, onOpenApp]);

  useEffect(() => {
    setActiveIndex(0);
  }, [query, results.length]);

  if (!open) return null;

  const handleKeyDown = (e) => {
    if (e.key === 'ArrowDown') {
      e.preventDefault();
      setActiveIndex((prev) => (results.length ? (prev + 1) % results.length : 0));
    } else if (e.key === 'ArrowUp') {
      e.preventDefault();
      setActiveIndex((prev) =>
        results.length ? (prev - 1 + results.length) % results.length : 0
      );
    } else if (e.key === 'Enter') {
      e.preventDefault();
      const target = results[activeIndex];
      if (target) {
        target.onSelect();
        onClose();
      }
    } else if (e.key === 'Escape') {
      e.preventDefault();
      onClose();
    }
  };

  return (
    <div
      className="fixed inset-0 z-[90] bg-black/28 backdrop-blur-[3px] flex items-start justify-center pt-[13vh] px-4"
      onClick={onClose}
      role="dialog"
      aria-modal="true"
      aria-label="Buscador universal de San Buenaventura OS"
    >
      <div
        className="w-full max-w-xl os-surface-popover overflow-hidden os-window-animate"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-center gap-3 px-4 py-3.5 border-b border-black/[0.07] dark:border-white/10">
          <Search className="w-4 h-4 os-text-accent shrink-0" />
          <input
            ref={inputRef}
            type="text"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            onKeyDown={handleKeyDown}
            placeholder="Buscar apps, carpetas, Drive, protocolos, acciones o ajustes..."
            className="flex-1 bg-transparent outline-none text-sm font-medium placeholder:opacity-50"
          />
          {driveSearching && (
            <span className="text-[10.5px] opacity-55">Drive...</span>
          )}
          <kbd className="hidden sm:inline-block px-1.5 py-0.5 rounded bg-black/5 dark:bg-white/10 font-mono text-[10px] opacity-65">
            ESC
          </kbd>
        </div>

        <div className="max-h-[56vh] overflow-y-auto p-2 space-y-0.5">
          {results.length === 0 ? (
            <div className="py-10 text-center text-xs opacity-60">
              No se encontraron resultados para «{query}».
            </div>
          ) : (
            results.map((item, idx) => {
              const isSelected = idx === activeIndex;
              const prevGroup = idx > 0 ? results[idx - 1].group : null;
              const showGroupHeader = item.group !== prevGroup;
              const ItemIcon = item.icon || FolderOpen;

              return (
                <React.Fragment key={item.uid}>
                  {showGroupHeader && (
                    <div className="px-3 pt-2 pb-1 text-[10px] font-bold uppercase tracking-wider opacity-50">
                      {item.group}
                    </div>
                  )}
                  <button
                    type="button"
                    onMouseEnter={() => setActiveIndex(idx)}
                    onClick={() => {
                      item.onSelect();
                      onClose();
                    }}
                    className={`w-full flex items-center gap-3 px-3 py-2 rounded-xl text-left transition cursor-pointer ${
                      isSelected
                        ? 'bg-[var(--os-accent)] text-white'
                        : 'hover:bg-black/5 dark:hover:bg-white/10'
                    }`}
                  >
                    {item.app ? (
                      <OsAppIcon app={item.app} variant="small" />
                    ) : (
                      <div
                        className={`w-8 h-8 rounded-[10px] flex items-center justify-center shrink-0 ${
                          isSelected
                            ? 'bg-white/20 text-white'
                            : 'bg-black/[0.05] dark:bg-white/10 os-text-accent'
                        }`}
                      >
                        <ItemIcon className="w-4 h-4" />
                      </div>
                    )}

                    <div className="min-w-0 flex-1">
                      <div className="text-xs font-semibold truncate">{item.title}</div>
                      <div
                        className={`text-[11px] truncate ${
                          isSelected ? 'text-white/85' : 'opacity-65'
                        }`}
                      >
                        {item.subtitle}
                      </div>
                    </div>

                    {item.external ? (
                      <ExternalLink className="w-3.5 h-3.5 opacity-70 shrink-0" />
                    ) : isSelected ? (
                      <CornerDownLeft className="w-3.5 h-3.5 opacity-80 shrink-0" />
                    ) : null}
                  </button>
                </React.Fragment>
              );
            })
          )}
        </div>

        <div className="px-4 py-2 border-t border-black/[0.06] dark:border-white/10 flex items-center justify-between text-[10.5px] opacity-60">
          <span>↑↓ Navegar · Intro Abrir</span>
          <span>
            {osUser?.providerToken
              ? 'Búsqueda en Google Drive activa'
              : 'Apps, protocolos, tutoriales y ajustes'}
          </span>
        </div>
      </div>
    </div>
  );
}
