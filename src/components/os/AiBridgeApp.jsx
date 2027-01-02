import React, { useState } from 'react';
import {
  ExternalLink,
  Copy,
  Check,
  Plus,
  Trash2,
  BookOpen,
  Sparkles,
  FolderOpen,
  ShieldCheck,
  Send,
} from 'lucide-react';
import { DUA_PROMPTS } from '../../data/duaPrompts';
import { GeminiDockIcon, NotebookLmDockIcon } from '../OsWorkspaceIcons';

const QUICK_GEMINI_PRESETS = [
  {
    id: 'preset-sa',
    label: 'Situación de Aprendizaje LOMLOE',
    prompt:
      'Actúa como docente de Educación Infantil y Primaria del Colegio San Buenaventura (Madrid). Diseña una Situación de Aprendizaje LOMLOE completa (producto final, competencias específicas, saberes básicos, secuencia de 5 sesiones con pautas DUA e instrumentos de evaluación) para el curso y tema que te indico a continuación:\n\nCurso y área: ',
  },
  {
    id: 'preset-rubrica',
    label: 'Rúbrica de Evaluación 4 Niveles',
    prompt:
      'Elabora una rúbrica clara en tabla de 4 niveles de desempeño (En inicio, En proceso, Adquirido, Avanzado) adaptada a Educación Primaria para evaluar la siguiente actividad o criterio:\n\nActividad/Criterio: ',
  },
  {
    id: 'preset-familias',
    label: 'Comunicado Cálido a Familias',
    prompt:
      'Redacta un correo cercano, profesional y constructivo dirigido a las familias de mi tutoría en el Colegio San Buenaventura sobre el siguiente asunto, cuidando un tono acogedor y claro:\n\nAsunto: ',
  },
  {
    id: 'preset-notebook-guia',
    label: 'Guía de Estudio / Preguntas Clave',
    prompt:
      'A partir del siguiente contenido curricular, genera un resumen estructurado, 8 preguntas de comprensión oral para el aula y 3 actividades multinivel (acceso, ordinario y reto):\n\nContenido: ',
  },
];

export default function AiBridgeApp({
  osUser,
  activeTeacher,
  prefs,
  workspaceDay,
  driveDocsApps = [],
  updatePreferences,
  onOpenGoogleWorkspace,
  onShowToast,
}) {
  const [activeTab, setActiveTab] = useState('bridge'); // 'bridge' | 'notebooks'
  const stageContext = activeTeacher?.stage || osUser?.stage || 'Infantil y Primaria';
  const deptContext = activeTeacher?.dept ? ` (${activeTeacher.dept})` : '';

  const [promptText, setPromptText] = useState(
    () =>
      `Contexto docente: Colegio San Buenaventura · Etapa ${stageContext}${deptContext}.\n\n` +
      QUICK_GEMINI_PRESETS[0].prompt
  );
  const [copiedState, setCopiedState] = useState('');

  // Estado para guardar cuadernos propios de NotebookLM
  const [nbTitle, setNbTitle] = useState('');
  const [nbUrl, setNbUrl] = useState('');
  const [nbTag, setNbTag] = useState('Aula');

  const savedNotebooks = prefs.aiBridge?.notebooks || [];

  const buildAuthUrl = (rawUrl) => {
    try {
      const u = new URL(rawUrl);
      const email = osUser?.email || activeTeacher?.email || '';
      if (email && u.hostname.endsWith('google.com')) {
        u.searchParams.set('authuser', email);
      }
      return u.toString();
    } catch {
      return rawUrl;
    }
  };

  const handleLaunchGeminiWithPrompt = async () => {
    if (promptText.trim()) {
      try {
        await navigator.clipboard.writeText(promptText.trim());
        setCopiedState('gemini');
        setTimeout(() => setCopiedState(''), 2400);
        onShowToast?.('Prompt copiado · Pulsa Ctrl+V / ⌘V al abrirse Gemini');
      } catch {
        // ignore clipboard denial
      }
    }
    onOpenGoogleWorkspace('https://gemini.google.com/app');
  };

  const handleCopySourceAndOpenNotebook = async (url, name) => {
    try {
      await navigator.clipboard.writeText(url);
      onShowToast?.(`Enlace de «${name}» copiado para pegar como fuente en NotebookLM`);
    } catch {
      // ignore
    }
    onOpenGoogleWorkspace('https://notebooklm.google.com/');
  };

  const handleAddNotebook = (e) => {
    e.preventDefault();
    const cleanTitle = nbTitle.trim();
    const cleanUrl = nbUrl.trim() || 'https://notebooklm.google.com/';
    if (!cleanTitle) return;

    const next = [
      {
        id: `nb-${Date.now()}`,
        title: cleanTitle,
        url: cleanUrl.startsWith('http') ? cleanUrl : `https://${cleanUrl}`,
        tag: nbTag,
      },
      ...savedNotebooks,
    ];
    updatePreferences({
      aiBridge: {
        ...prefs.aiBridge,
        notebooks: next,
      },
    });
    setNbTitle('');
    setNbUrl('');
    onShowToast?.('Cuaderno de NotebookLM guardado en tu cuenta');
  };

  const handleRemoveNotebook = (id) => {
    updatePreferences({
      aiBridge: {
        ...prefs.aiBridge,
        notebooks: savedNotebooks.filter((n) => n.id !== id),
      },
    });
  };

  return (
    <div className="flex-1 min-h-0 flex flex-col bg-slate-50/90 dark:bg-slate-950 text-slate-800 dark:text-slate-100 overflow-hidden">
      {/* Cabecera con acceso directo a Gemini y NotebookLM (@sanbuenaventura.org) */}
      <div className="px-5 py-4 bg-white dark:bg-slate-900 border-b border-slate-200/80 dark:border-white/10 flex flex-wrap items-center justify-between gap-4">
        <div className="flex items-center gap-3">
          <div className="flex items-center -space-x-2">
            <GeminiDockIcon sizeClass="w-10 h-10 rounded-[12px]" />
            <NotebookLmDockIcon sizeClass="w-10 h-10 rounded-[12px]" />
          </div>
          <div>
            <h2 className="text-sm sm:text-base font-bold tracking-tight">
              Puente IA Docente · Gemini & NotebookLM
            </h2>
            <p className="text-[11px] text-slate-500 dark:text-slate-400 flex items-center gap-1.5 mt-0.5">
              <ShieldCheck className="w-3.5 h-3.5 text-emerald-500 shrink-0" />
              <span>
                {osUser?.email
                  ? `Conectado a Workspace (${osUser.email}) · Protección de datos educativos activa`
                  : 'Conexión directa con Google Workspace for Education'}
              </span>
            </p>
          </div>
        </div>

        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={() => onOpenGoogleWorkspace('https://gemini.google.com/app')}
            className="px-3.5 py-2 rounded-xl os-btn-accent text-xs font-semibold inline-flex items-center gap-1.5 shadow-2xs cursor-pointer"
          >
            <Sparkles className="w-3.5 h-3.5" />
            <span>Abrir Gemini</span>
            <ExternalLink className="w-3 h-3 opacity-80" />
          </button>
          <button
            type="button"
            onClick={() => onOpenGoogleWorkspace('https://notebooklm.google.com/')}
            className="px-3.5 py-2 rounded-xl bg-slate-900 hover:bg-slate-800 dark:bg-slate-800 dark:hover:bg-slate-700 text-white text-xs font-semibold inline-flex items-center gap-1.5 shadow-2xs cursor-pointer"
          >
            <BookOpen className="w-3.5 h-3.5 text-emerald-400" />
            <span>Abrir NotebookLM</span>
            <ExternalLink className="w-3 h-3 opacity-80" />
          </button>
        </div>
      </div>

      {/* Selector de pestaña: Puente Gemini vs Cuadernos NotebookLM */}
      <div className="px-5 pt-3 bg-white/60 dark:bg-slate-900/60 border-b border-slate-200/70 dark:border-white/10 flex items-center gap-2">
        <button
          type="button"
          onClick={() => setActiveTab('bridge')}
          className={`px-3.5 py-2 text-xs font-bold border-b-2 transition cursor-pointer ${
            activeTab === 'bridge'
              ? 'border-[var(--os-accent)] os-text-accent'
              : 'border-transparent opacity-65 hover:opacity-100'
          }`}
        >
          ✨ Preparador para Gemini
        </button>
        <button
          type="button"
          onClick={() => setActiveTab('notebooks')}
          className={`px-3.5 py-2 text-xs font-bold border-b-2 transition cursor-pointer ${
            activeTab === 'notebooks'
              ? 'border-[var(--os-accent)] os-text-accent'
              : 'border-transparent opacity-65 hover:opacity-100'
          }`}
        >
          📓 Mis Cuadernos NotebookLM ({savedNotebooks.length}) y Fuentes Drive
        </button>
      </div>

      <div className="flex-1 overflow-y-auto p-5 sm:p-6">
        {activeTab === 'bridge' ? (
          <div className="max-w-3xl mx-auto space-y-5">
            {/* Plantillas rápidas contextualizadas */}
            <div className="space-y-2">
              <div className="text-xs font-bold">
                1. Elige una estructura rápida o una plantilla DUA del colegio
              </div>
              <div className="flex flex-wrap gap-2">
                {QUICK_GEMINI_PRESETS.map((preset) => (
                  <button
                    key={preset.id}
                    type="button"
                    onClick={() =>
                      setPromptText(
                        `Contexto docente: Colegio San Buenaventura · Etapa ${stageContext}${deptContext}.\n\n${preset.prompt}`
                      )
                    }
                    className="px-3 py-1.5 rounded-xl bg-white dark:bg-slate-900 border border-slate-200/80 dark:border-white/10 hover:border-[var(--os-accent)] text-xs font-medium transition cursor-pointer"
                  >
                    {preset.label}
                  </button>
                ))}
              </div>
              <div className="flex flex-wrap gap-1.5 pt-1">
                {DUA_PROMPTS.slice(0, 5).map((dua) => (
                  <button
                    key={dua.id}
                    type="button"
                    onClick={() =>
                      setPromptText(
                        `Contexto docente: Colegio San Buenaventura · Etapa ${stageContext}${deptContext}.\n\n${dua.template}`
                      )
                    }
                    className="px-2.5 py-1 rounded-lg bg-[var(--os-accent-soft)] os-text-accent text-[11px] font-semibold cursor-pointer hover:opacity-85"
                  >
                    DUA · {dua.title}
                  </button>
                ))}
              </div>
            </div>

            {/* Editor del prompt antes de saltar a Gemini */}
            <div className="p-4 rounded-2xl bg-white dark:bg-slate-900 border border-slate-200/80 dark:border-white/10 space-y-3">
              <div className="flex items-center justify-between">
                <span className="text-xs font-bold">
                  2. Ajusta tu indicación y lánzala directamente a tu Gemini institucional
                </span>
                <button
                  type="button"
                  onClick={() => {
                    navigator.clipboard?.writeText(promptText);
                    setCopiedState('onlycopy');
                    setTimeout(() => setCopiedState(''), 1800);
                  }}
                  className="text-[11px] font-semibold opacity-70 hover:opacity-100 inline-flex items-center gap-1 cursor-pointer"
                >
                  {copiedState === 'onlycopy' ? (
                    <>
                      <Check className="w-3.5 h-3.5 text-emerald-500" />
                      <span>Copiado</span>
                    </>
                  ) : (
                    <>
                      <Copy className="w-3.5 h-3.5" />
                      <span>Solo copiar</span>
                    </>
                  )}
                </button>
              </div>

              <textarea
                rows={8}
                value={promptText}
                onChange={(e) => setPromptText(e.target.value)}
                className="w-full p-3 rounded-xl bg-slate-50 dark:bg-slate-950 border border-slate-200/80 dark:border-white/10 text-xs leading-relaxed outline-none focus:border-[var(--os-accent)]"
              />

              <div className="flex flex-wrap items-center justify-between gap-3 pt-1">
                <span className="text-[11px] opacity-60">
                  Se copia automáticamente al portapapeles y abre Gemini en tu cuenta @sanbuenaventura.org listo para pegar (⌘V / Ctrl+V).
                </span>
                <button
                  type="button"
                  onClick={handleLaunchGeminiWithPrompt}
                  className="px-4 py-2 rounded-xl os-btn-accent text-xs font-bold inline-flex items-center gap-2 cursor-pointer shadow-xs"
                >
                  <Send className="w-3.5 h-3.5" />
                  <span>Copiar y Abrir en Gemini ↗</span>
                </button>
              </div>
            </div>
          </div>
        ) : (
          <div className="max-w-3xl mx-auto space-y-6">
            {/* Sección 1: Mis Cuadernos guardados de NotebookLM */}
            <div className="p-4 rounded-2xl bg-white dark:bg-slate-900 border border-slate-200/80 dark:border-white/10 space-y-4">
              <div>
                <h3 className="text-xs font-bold">
                  Mis Cuadernos de NotebookLM (sincronizados en tu cuenta)
                </h3>
                <p className="text-[11px] opacity-65 mt-0.5">
                  Guarda aquí los enlaces directos a tus cuadernos de asignatura, normativa o etapa (`https://notebooklm.google.com/notebook/...`) para abrirlos en un clic desde el escritorio o cualquier aula.
                </p>
              </div>

              <form onSubmit={handleAddNotebook} className="grid grid-cols-1 sm:grid-cols-12 gap-2 text-xs">
                <input
                  type="text"
                  required
                  value={nbTitle}
                  onChange={(e) => setNbTitle(e.target.value)}
                  placeholder="Título (ej. Cuaderno LOMLOE 5.º EP o PGA)"
                  className="sm:col-span-4 px-3 py-2 rounded-xl bg-slate-50 dark:bg-slate-950 border border-slate-200/80 dark:border-white/10 outline-none"
                />
                <input
                  type="url"
                  required
                  value={nbUrl}
                  onChange={(e) => setNbUrl(e.target.value)}
                  placeholder="https://notebooklm.google.com/notebook/..."
                  className="sm:col-span-5 px-3 py-2 rounded-xl bg-slate-50 dark:bg-slate-950 border border-slate-200/80 dark:border-white/10 outline-none"
                />
                <select
                  value={nbTag}
                  onChange={(e) => setNbTag(e.target.value)}
                  className="sm:col-span-2 px-2.5 py-2 rounded-xl bg-slate-50 dark:bg-slate-950 border border-slate-200/80 dark:border-white/10 outline-none font-medium"
                >
                  <option value="Aula">Aula</option>
                  <option value="Tutoría">Tutoría</option>
                  <option value="Dirección">Dirección</option>
                  <option value="Normativa">Normativa</option>
                </select>
                <button
                  type="submit"
                  className="sm:col-span-1 py-2 px-3 rounded-xl os-btn-accent font-bold flex items-center justify-center cursor-pointer"
                  title="Guardar cuaderno"
                >
                  <Plus className="w-4 h-4" />
                </button>
              </form>

              {savedNotebooks.length === 0 ? (
                <div className="p-4 rounded-xl bg-slate-50 dark:bg-slate-950/60 text-center text-xs opacity-70">
                  Aún no has fijado ningún cuaderno. Abre NotebookLM, copia la URL de tu cuaderno y pégala arriba para tenerlo siempre a mano en tu escritorio y widget.
                </div>
              ) : (
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                  {savedNotebooks.map((nb) => (
                    <div
                      key={nb.id}
                      className="p-3 rounded-xl border border-slate-200/80 dark:border-white/10 bg-slate-50/70 dark:bg-slate-950/50 flex items-center justify-between gap-2"
                    >
                      <a
                        href={buildAuthUrl(nb.url)}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="min-w-0 flex-1 group"
                      >
                        <div className="flex items-center gap-1.5">
                          <span className="px-1.5 py-0.5 rounded text-[9.5px] font-bold os-bg-accent-soft">
                            {nb.tag || 'Cuaderno'}
                          </span>
                          <span className="text-xs font-bold truncate group-hover:underline">
                            {nb.title}
                          </span>
                        </div>
                        <div className="text-[10.5px] opacity-55 truncate mt-0.5">{nb.url}</div>
                      </a>
                      <div className="flex items-center gap-1 shrink-0">
                        <a
                          href={buildAuthUrl(nb.url)}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="p-1.5 rounded-lg hover:bg-black/5 dark:hover:bg-white/10"
                          title="Abrir cuaderno en NotebookLM"
                        >
                          <ExternalLink className="w-3.5 h-3.5 os-text-accent" />
                        </a>
                        <button
                          type="button"
                          onClick={() => handleRemoveNotebook(nb.id)}
                          className="p-1.5 rounded-lg hover:bg-rose-500/10 text-rose-500 cursor-pointer"
                          title="Quitar acceso"
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                        </button>
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>

            {/* Sección 2: Fuentes de Google Drive listas para enviar a NotebookLM */}
            <div className="p-4 rounded-2xl bg-white dark:bg-slate-900 border border-slate-200/80 dark:border-white/10 space-y-3">
              <div>
                <h3 className="text-xs font-bold">
                  Fuentes de tu Google Drive listas para conectar en NotebookLM
                </h3>
                <p className="text-[11px] opacity-65 mt-0.5">
                  Copia el enlace del documento o carpeta institucional y abre NotebookLM en un solo paso para añadirlo como fuente verificada.
                </p>
              </div>

              {workspaceDay?.files?.length > 0 && (
                <div className="space-y-1.5">
                  <div className="text-[10.5px] font-bold uppercase tracking-wider opacity-55">
                    Tus documentos recientes en Drive
                  </div>
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                    {workspaceDay.files.slice(0, 6).map((f) => (
                      <button
                        key={f.id}
                        type="button"
                        onClick={() => handleCopySourceAndOpenNotebook(f.url, f.name)}
                        className="p-2.5 rounded-xl border border-slate-200/80 dark:border-white/10 hover:border-[var(--os-accent)] text-left flex items-center justify-between gap-2 transition cursor-pointer"
                      >
                        <div className="min-w-0">
                          <div className="text-xs font-semibold truncate">{f.name}</div>
                          <div className="text-[10px] opacity-60">Copiar enlace + Abrir NotebookLM</div>
                        </div>
                        <ExternalLink className="w-3.5 h-3.5 opacity-60 shrink-0" />
                      </button>
                    ))}
                  </div>
                </div>
              )}

              {osUser && driveDocsApps.length > 0 && (
                <div className="space-y-1.5 pt-1">
                  <div className="text-[10.5px] font-bold uppercase tracking-wider opacity-55">
                    Documentación oficial del colegio
                  </div>
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                    {driveDocsApps.slice(0, 6).map((doc) => (
                      <button
                        key={doc.id}
                        type="button"
                        onClick={() => handleCopySourceAndOpenNotebook(doc.url, doc.name)}
                        className="p-2.5 rounded-xl border border-slate-200/80 dark:border-white/10 hover:border-[var(--os-accent)] text-left flex items-center justify-between gap-2 transition cursor-pointer"
                      >
                        <div className="flex items-center gap-2 min-w-0">
                          <FolderOpen className="w-4 h-4 text-sky-500 shrink-0" />
                          <div className="min-w-0">
                            <div className="text-xs font-semibold truncate">{doc.name}</div>
                            <div className="text-[10px] opacity-60 truncate">{doc.description}</div>
                          </div>
                        </div>
                        <ExternalLink className="w-3.5 h-3.5 opacity-60 shrink-0" />
                      </button>
                    ))}
                  </div>
                </div>
              )}
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
