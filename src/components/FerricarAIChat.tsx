import React, { useState, useRef, useEffect, useMemo } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import {
  Sparkles,
  X,
  Send,
  RotateCcw,
  Maximize2,
  Minimize2,
  Copy,
  Check,
  AlertTriangle,
  Clock,
  Truck,
  Users,
  Moon,
  ArrowUpRight,
  Snowflake,
} from 'lucide-react';
import { AuxiliarStats, PeriodoFiltro, Registro } from '../types';
import { formatoNombreCapital } from '../utils';
import { buildFerricarAIContext, FaltasAuxiliarItem } from '../utils/aiContext';
import { FerricarRobotMascot } from './FerricarRobotMascot';

const FERRICAR_LOGO_DARKBG_URL = '/assets/ferricar-logo-darkbg.png';
const FERRICAR_LOGO_LIGHTBG_URL = '/assets/ferricar-logo-transparent.png';

interface ChatMessage {
  id: string;
  role: 'user' | 'model';
  text: string;
  isError?: boolean;
}

interface FerricarAIChatProps {
  userRole: 'admin' | 'auxiliar';
  loggedAuxiliarName: string;
  registros: Registro[];
  registrosFiltrados: Registro[];
  statsAuxiliares: AuxiliarStats[];
  reporteFaltas: FaltasAuxiliarItem[];
  auxiliarCargos: Record<string, string>;
  listaAuxiliares: string[];
  appConfig: Record<string, string>;
  filtroPeriodo: PeriodoFiltro;
  filtroAuxiliar: string;
  rangoFechasActivo: { inicio: Date; fin: Date };
  diasHabilesEsperados: number;
  holidayMode?: boolean;
}

// Renderizado inline seguro sin dangerouslySetInnerHTML
function renderInlineFormatting(text: string): React.ReactNode[] {
  const parts: React.ReactNode[] = [];
  const regex = /(\*\*[^*]+\*\*|`[^`]+`)/g;
  let lastIndex = 0;
  let match: RegExpExecArray | null;
  let keyIdx = 0;

  while ((match = regex.exec(text)) !== null) {
    if (match.index > lastIndex) {
      parts.push(text.slice(lastIndex, match.index));
    }
    const token = match[0];
    if (token.startsWith('**') && token.endsWith('**')) {
      parts.push(
        <strong key={`b-${keyIdx++}`} className="font-bold text-slate-900">
          {token.slice(2, -2)}
        </strong>
      );
    } else if (token.startsWith('`') && token.endsWith('`')) {
      parts.push(
        <code
          key={`c-${keyIdx++}`}
          className="px-1.5 py-0.5 rounded-md bg-indigo-50 text-indigo-700 font-mono text-[11px] font-semibold border border-indigo-100"
        >
          {token.slice(1, -1)}
        </code>
      );
    }
    lastIndex = regex.lastIndex;
  }

  if (lastIndex < text.length) {
    parts.push(text.slice(lastIndex));
  }

  return parts;
}

function FormattedMarkdown({ content }: { content: string }) {
  const lines = content.split('\n');
  const blocks: React.ReactNode[] = [];
  let i = 0;
  let blockKey = 0;

  const isTableSeparator = (line: string) =>
    /^\s*\|?(\s*:?-{2,}:?\s*\|)+\s*:?-{2,}:?\s*\|?\s*$/.test(line);

  const parseRow = (line: string) =>
    line
      .trim()
      .replace(/^\|/, '')
      .replace(/\|$/, '')
      .split('|')
      .map((cell) => cell.trim());

  while (i < lines.length) {
    const line = lines[i];
    const trimmed = line.trim();

    if (!trimmed) {
      i += 1;
      continue;
    }

    // Tablas Markdown
    if (
      trimmed.includes('|') &&
      i + 1 < lines.length &&
      isTableSeparator(lines[i + 1].trim())
    ) {
      const headers = parseRow(trimmed);
      i += 2;
      const rows: string[][] = [];
      while (i < lines.length && lines[i].trim().includes('|') && lines[i].trim() !== '') {
        rows.push(parseRow(lines[i]));
        i += 1;
      }

      blocks.push(
        <div
          key={`tbl-${blockKey++}`}
          className="my-2.5 overflow-x-auto rounded-xl border border-slate-200 bg-white shadow-2xs"
        >
          <table className="w-full text-left border-collapse text-[11.5px]">
            <thead>
              <tr className="bg-slate-50 border-b border-slate-200 text-slate-600">
                {headers.map((h, hIdx) => (
                  <th
                    key={hIdx}
                    className="px-2.5 py-2 font-bold uppercase tracking-wider text-[10px] whitespace-nowrap"
                  >
                    {renderInlineFormatting(h)}
                  </th>
                ))}
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {rows.map((row, rIdx) => (
                <tr key={rIdx} className="hover:bg-indigo-50/40 transition-colors">
                  {headers.map((_, cIdx) => (
                    <td
                      key={cIdx}
                      className="px-2.5 py-1.5 text-slate-700 tabular-nums whitespace-nowrap"
                    >
                      {renderInlineFormatting(row[cIdx] ?? '')}
                    </td>
                  ))}
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      );
      continue;
    }

    // Encabezados
    if (/^#{1,3}\s+/.test(trimmed)) {
      const headingText = trimmed.replace(/^#{1,3}\s+/, '');
      blocks.push(
        <h4
          key={`h-${blockKey++}`}
          className="text-[12.5px] font-bold text-slate-900 mt-2.5 mb-1 tracking-tight"
        >
          {renderInlineFormatting(headingText)}
        </h4>
      );
      i += 1;
      continue;
    }

    // Listas con viñetas
    if (/^[-*•]\s+/.test(trimmed)) {
      const items: string[] = [];
      while (i < lines.length && /^[-*•]\s+/.test(lines[i].trim())) {
        items.push(lines[i].trim().replace(/^[-*•]\s+/, ''));
        i += 1;
      }
      blocks.push(
        <ul key={`ul-${blockKey++}`} className="my-1.5 space-y-1 pl-1">
          {items.map((item, idx) => (
            <li key={idx} className="flex items-start gap-2 text-[12.5px] leading-relaxed text-slate-700">
              <span className="w-1.5 h-1.5 rounded-full bg-indigo-500 mt-2 shrink-0" />
              <span className="min-w-0 flex-1">{renderInlineFormatting(item)}</span>
            </li>
          ))}
        </ul>
      );
      continue;
    }

    // Listas numeradas
    if (/^\d+\.\s+/.test(trimmed)) {
      const items: string[] = [];
      while (i < lines.length && /^\d+\.\s+/.test(lines[i].trim())) {
        items.push(lines[i].trim().replace(/^\d+\.\s+/, ''));
        i += 1;
      }
      blocks.push(
        <ol key={`ol-${blockKey++}`} className="my-1.5 space-y-1 pl-1">
          {items.map((item, idx) => (
            <li key={idx} className="flex items-start gap-2 text-[12.5px] leading-relaxed text-slate-700">
              <span className="font-mono text-[10px] font-bold text-indigo-600 bg-indigo-50 border border-indigo-100 rounded px-1.5 py-0.5 mt-0.5 shrink-0">
                {idx + 1}
              </span>
              <span className="min-w-0 flex-1">{renderInlineFormatting(item)}</span>
            </li>
          ))}
        </ol>
      );
      continue;
    }

    // Párrafo normal
    blocks.push(
      <p key={`p-${blockKey++}`} className="text-[12.5px] leading-relaxed text-slate-700 my-1">
        {renderInlineFormatting(trimmed)}
      </p>
    );
    i += 1;
  }

  return <div className="space-y-0.5">{blocks}</div>;
}

export const FerricarAIChat: React.FC<FerricarAIChatProps> = ({
  userRole,
  loggedAuxiliarName,
  registros,
  registrosFiltrados,
  statsAuxiliares,
  reporteFaltas,
  auxiliarCargos,
  listaAuxiliares,
  appConfig,
  filtroPeriodo,
  filtroAuxiliar,
  rangoFechasActivo,
  diasHabilesEsperados,
  holidayMode = false,
}) => {
  const [isOpen, setIsOpen] = useState(false);
  const [isExpanded, setIsExpanded] = useState(false);
  const [isLauncherHovered, setIsLauncherHovered] = useState(false);
  const [messages, setMessages] = useState<ChatMessage[]>([]);
  const [inputValue, setInputValue] = useState('');
  const [isStreaming, setIsStreaming] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [copiedId, setCopiedId] = useState<string | null>(null);

  const scrollEndRef = useRef<HTMLDivElement | null>(null);
  const textareaRef = useRef<HTMLTextAreaElement | null>(null);
  const abortControllerRef = useRef<AbortController | null>(null);

  const { contextText, metrics } = useMemo(
    () =>
      buildFerricarAIContext({
        userRole,
        loggedAuxiliarName,
        registros,
        registrosFiltrados,
        statsAuxiliares,
        reporteFaltas,
        auxiliarCargos,
        listaAuxiliares,
        appConfig,
        filtroPeriodo,
        filtroAuxiliar,
        rangoFechasActivo,
        diasHabilesEsperados,
      }),
    [
      userRole,
      loggedAuxiliarName,
      registros,
      registrosFiltrados,
      statsAuxiliares,
      reporteFaltas,
      auxiliarCargos,
      listaAuxiliares,
      appConfig,
      filtroPeriodo,
      filtroAuxiliar,
      rangoFechasActivo,
      diasHabilesEsperados,
    ]
  );

  const quickPrompts = useMemo(() => {
    if (userRole === 'auxiliar') {
      return [
        {
          icon: Clock,
          label: 'Mis horas extras',
          prompt: '¿Cuántas horas extras y turnos llevo acumulados en el período activo y en mi histórico?',
        },
        {
          icon: Truck,
          label: 'Mis vehículos y rutas',
          prompt: '¿En qué vehículos y rutas he trabajado recientemente? Muéstrame un resumen.',
        },
        {
          icon: Moon,
          label: 'Cruces de medianoche',
          prompt: '¿Cuáles de mis turnos cruzan medianoche y cuáles han sido mis jornadas más largas?',
        },
        {
          icon: Users,
          label: 'Días pendientes',
          prompt: '¿Tengo días sin registro o justificaciones guardadas en el período?',
        },
      ];
    }

    return [
      {
        icon: Clock,
        label: 'Top horas extras',
        prompt: 'Dame el ranking de auxiliares con más horas extras en el período activo y su promedio por turno.',
      },
      {
        icon: Truck,
        label: 'Resumen por vehículo',
        prompt: 'Muéstrame una tabla por vehículo (placa) con turnos, horas totales, extras y auxiliares asignados.',
      },
      {
        icon: Users,
        label: 'Faltas y novedades',
        prompt: '¿Qué auxiliares tienen días sin registro o justificaciones en este período?',
      },
      {
        icon: Moon,
        label: 'Alertas y nocturnos',
        prompt: 'Analiza los turnos que cruzan medianoche y las alertas de jornada larga en la operación.',
      },
    ];
  }, [userRole]);

  useEffect(() => {
    if (isOpen) {
      scrollEndRef.current?.scrollIntoView({ behavior: 'smooth' });
    }
  }, [messages, isOpen, isStreaming]);

  useEffect(() => {
    return () => {
      abortControllerRef.current?.abort();
    };
  }, []);

  const handleCopy = async (id: string, text: string) => {
    try {
      await navigator.clipboard.writeText(text);
      setCopiedId(id);
      setTimeout(() => setCopiedId((curr) => (curr === id ? null : curr)), 1800);
    } catch {
      // Ignorar si el portapapeles no está disponible
    }
  };

  const handleResetChat = () => {
    abortControllerRef.current?.abort();
    setIsStreaming(false);
    setMessages([]);
    setErrorMsg(null);
  };

  const sendMessage = async (rawText?: string) => {
    const cleanText = (rawText ?? inputValue).trim();
    if (!cleanText || isStreaming) return;

    setErrorMsg(null);
    if (!rawText) {
      setInputValue('');
      if (textareaRef.current) {
        textareaRef.current.style.height = 'auto';
      }
    }

    const userMsg: ChatMessage = {
      id: `u-${Date.now()}`,
      role: 'user',
      text: cleanText,
    };
    const modelMsgId = `m-${Date.now() + 1}`;
    const placeholderModelMsg: ChatMessage = {
      id: modelMsgId,
      role: 'model',
      text: '',
    };

    const historyForApi = [...messages.filter((m) => !m.isError && m.text.trim().length > 0), userMsg]
      .slice(-20)
      .map((m) => ({
        role: m.role,
        text: m.text,
      }));

    setMessages((prev) => [...prev, userMsg, placeholderModelMsg]);
    setIsStreaming(true);

    const controller = new AbortController();
    abortControllerRef.current = controller;

    try {
      const response = await fetch('/api/ai/chat', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        signal: controller.signal,
        body: JSON.stringify({
          messages: historyForApi,
          operationalContext: contextText,
          userRole,
          auxiliarName: loggedAuxiliarName,
        }),
      });

      if (!response.ok) {
        let serverError = `Error ${response.status} al consultar el asistente IA.`;
        try {
          const errJson = await response.json();
          if (errJson?.error) serverError = errJson.error;
        } catch {
          // Mantener mensaje genérico de estado HTTP
        }
        throw new Error(serverError);
      }

      if (!response.body) {
        throw new Error('La respuesta del servidor no incluyó flujo de texto.');
      }

      const reader = response.body.getReader();
      const decoder = new TextDecoder('utf-8');
      let buffer = '';
      let accumulated = '';
      let streamError: string | null = null;

      while (true) {
        const { value, done } = await reader.read();
        if (done) break;

        buffer += decoder.decode(value, { stream: true });
        const events = buffer.split('\n\n');
        buffer = events.pop() || '';

        for (const evt of events) {
          const line = evt
            .split('\n')
            .find((l) => l.startsWith('data:'));
          if (!line) continue;
          const jsonStr = line.slice(5).trim();
          if (!jsonStr) continue;

          try {
            const parsed = JSON.parse(jsonStr) as {
              delta?: string;
              done?: boolean;
              error?: string;
            };

            if (parsed.error) {
              streamError = parsed.error;
              break;
            }
            if (parsed.delta) {
              accumulated += parsed.delta;
              setMessages((prev) =>
                prev.map((m) => (m.id === modelMsgId ? { ...m, text: accumulated } : m))
              );
            }
          } catch {
            // Ignorar fragmentos JSON incompletos
          }
        }

        if (streamError) break;
      }

      if (streamError) {
        throw new Error(streamError);
      }

      if (!accumulated.trim()) {
        throw new Error('No se recibió respuesta del modelo. Intenta nuevamente.');
      }
    } catch (err: unknown) {
      if ((err as { name?: string })?.name === 'AbortError') {
        return;
      }
      const message =
        err instanceof Error ? err.message : 'No fue posible conectar con el asistente IA.';
      setErrorMsg(message);
      setMessages((prev) => prev.filter((m) => m.id !== modelMsgId));
    } finally {
      setIsStreaming(false);
      abortControllerRef.current = null;
    }
  };

  const handleKeyDown = (e: React.KeyboardEvent<HTMLTextAreaElement>) => {
    if (e.key === 'Enter' && !e.shiftKey) {
      e.preventDefault();
      sendMessage();
    }
  };

  const handleTextareaChange = (e: React.ChangeEvent<HTMLTextAreaElement>) => {
    setInputValue(e.target.value);
    const el = e.target;
    el.style.height = 'auto';
    el.style.height = `${Math.min(el.scrollHeight, 120)}px`;
  };

  const lastUserPrompt = useMemo(() => {
    for (let i = messages.length - 1; i >= 0; i--) {
      if (messages[i].role === 'user') return messages[i].text;
    }
    return null;
  }, [messages]);

  return (
    <>
      {/* BOTÓN FLOTANTE DE LANZAMIENTO CON ROBOT ANIMADO */}
      <AnimatePresence>
        {!isOpen && (
          <motion.button
            type="button"
            initial={{ opacity: 0, scale: 0.85, y: 20 }}
            animate={{ opacity: 1, scale: 1, y: 0 }}
            exit={{ opacity: 0, scale: 0.85, y: 20 }}
            whileHover={{ y: -3, scale: 1.02 }}
            whileTap={{ scale: 0.97 }}
            transition={{ type: 'spring', stiffness: 360, damping: 24 }}
            onClick={() => setIsOpen(true)}
            onMouseEnter={() => setIsLauncherHovered(true)}
            onMouseLeave={() => setIsLauncherHovered(false)}
            aria-label="Abrir asistente inteligente Ferricar IA"
            className="fixed bottom-5 right-4 sm:right-6 z-[46] group cursor-pointer focus:outline-none pt-7 pl-4"
          >
            {/* Globo de diálogo flotante arriba del botón */}
            <motion.div
              animate={{ y: isLauncherHovered ? -4 : [0, -3, 0] }}
              transition={
                isLauncherHovered
                  ? { duration: 0.2 }
                  : { duration: 3, repeat: Infinity, ease: 'easeInOut' }
              }
              className="absolute -top-0.5 right-3 z-20 pointer-events-none"
            >
              <div className="relative bg-white text-slate-800 text-[11px] font-semibold px-3 py-1.5 rounded-xl shadow-[0_10px_26px_-6px_rgba(15,23,42,0.28)] border border-slate-200/90 whitespace-nowrap">
                ¿En qué te ayudo hoy?
                <span
                  aria-hidden="true"
                  className="absolute -bottom-1.5 left-6 w-3 h-3 bg-white border-r border-b border-slate-200/90 rotate-45"
                />
              </div>
            </motion.div>

            {/* Contenedor con borde degradado rojo/índigo luminoso */}
            <div className="relative">
              {/* Halo exterior rojo-índigo */}
              <span
                aria-hidden="true"
                className="absolute -inset-1 rounded-2xl bg-gradient-to-r from-rose-500/45 via-indigo-500/30 to-rose-500/45 opacity-70 blur-md group-hover:opacity-100 transition-opacity duration-300"
              />

              {/* Borde luminoso degradado 1.5px */}
              <div className="relative p-[1.5px] rounded-2xl bg-gradient-to-r from-[#EF4444]/85 via-[#A855F7]/50 to-[#EF4444]/85 shadow-[0_18px_42px_-12px_rgba(11,16,32,0.85)]">
                <div className="relative flex items-center rounded-[14.5px] bg-gradient-to-br from-[#141A32] via-[#0F1426] to-[#1A1633] text-white pl-[84px] pr-4 py-2.5 backdrop-blur-xl min-w-[244px]">
                  {/* Destellos sutiles dentro de la tarjeta */}
                  <span
                    aria-hidden="true"
                    className="pointer-events-none absolute top-2 right-3 w-1 h-1 rounded-full bg-amber-200/70 animate-pulse"
                  />
                  <span
                    aria-hidden="true"
                    className="pointer-events-none absolute bottom-2 left-[74px] w-1 h-1 rounded-full bg-cyan-300/70 animate-ping"
                  />

                  <div className="flex flex-col items-start text-left">
                    <div className="flex items-baseline gap-1.5 leading-none">
                      <span className="font-display font-extrabold text-[19px] tracking-tight text-white">
                        Ferricar
                      </span>
                      <span className="font-display font-extrabold text-[19px] tracking-tight text-[#EF4444] drop-shadow-[0_0_10px_rgba(239,68,68,0.45)]">
                        IA
                      </span>
                    </div>

                    <div className="mt-1.5 inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg bg-white/8 border border-white/12 group-hover:border-white/20 transition-colors">
                      <span className="relative flex h-2 w-2 shrink-0">
                        <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-emerald-400 opacity-75" />
                        <span className="relative inline-flex rounded-full h-2 w-2 bg-emerald-400 shadow-[0_0_8px_rgba(52,211,153,0.9)]" />
                      </span>
                      <span className="font-mono text-[9.5px] font-semibold uppercase tracking-[0.12em] text-slate-200">
                        Consultar datos
                      </span>
                    </div>
                  </div>
                </div>
              </div>

              {/* Mascota Robot 3D Animada sobresaliendo a la izquierda */}
              <div className="pointer-events-none absolute -left-5 -top-7 w-[88px] h-[102px] z-10">
                <FerricarRobotMascot isHovered={isLauncherHovered} holidayMode={holidayMode} />
              </div>
            </div>
          </motion.button>
        )}
      </AnimatePresence>

      {/* PANEL DE CHAT FLOTANTE */}
      <AnimatePresence>
        {isOpen && (
          <motion.section
            role="dialog"
            aria-label="Asistente inteligente Ferricar IA"
            initial={{ opacity: 0, y: 24, scale: 0.94 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: 24, scale: 0.94 }}
            transition={{ type: 'spring', stiffness: 320, damping: 28 }}
            className={`fixed bottom-4 right-4 sm:bottom-5 sm:right-5 z-[60] flex flex-col rounded-3xl bg-white border border-slate-200/90 shadow-[0_32px_90px_-20px_rgba(11,16,32,0.5)] overflow-hidden transition-[width,height] duration-300 ${
              isExpanded
                ? 'w-[min(640px,calc(100vw-1.5rem))] h-[min(760px,calc(100vh-2rem))]'
                : 'w-[min(440px,calc(100vw-1.5rem))] h-[min(650px,calc(100vh-2.5rem))]'
            }`}
          >
            {/* CABECERA EJECUTIVA */}
            <header className="relative bg-gradient-to-br from-[#0B1020] via-[#131936] to-[#1a1554] text-white px-4 pt-4 pb-3.5 shrink-0 border-b border-indigo-400/20 overflow-hidden">
              <div
                aria-hidden="true"
                className="pointer-events-none absolute -top-12 -right-10 w-44 h-44 rounded-full bg-indigo-500/25 blur-3xl"
              />
              <div className="relative flex items-center justify-between gap-2">
                <div className="flex items-center gap-3 min-w-0">
                  <img
                    src={FERRICAR_LOGO_DARKBG_URL}
                    alt="Ferricar"
                    className="h-8 w-auto object-contain shrink-0 drop-shadow-[0_2px_10px_rgba(225,29,46,0.25)]"
                  />
                  <div className="min-w-0 border-l border-white/15 pl-2.5">
                    <div className="flex items-center gap-1.5">
                      <h2 className="font-display font-bold text-sm tracking-tight text-white truncate">
                        Ferricar Intelligence
                      </h2>
                      <span className="inline-flex items-center gap-1 px-1.5 py-0.5 rounded-full bg-emerald-400/15 border border-emerald-400/30 text-[9px] font-mono uppercase tracking-wider text-emerald-300 shrink-0">
                        <span className="w-1.5 h-1.5 rounded-full bg-emerald-400" />
                        En vivo
                      </span>
                      {holidayMode && (
                        <Snowflake className="w-3.5 h-3.5 text-sky-300 shrink-0" aria-hidden="true" />
                      )}
                    </div>
                    <p className="text-[11px] text-slate-300 truncate mt-0.5">
                      {userRole === 'admin'
                        ? 'Análisis total: horas extras, auxiliares, vehículos y rutas'
                        : `Portal personal · ${formatoNombreCapital(loggedAuxiliarName)}`}
                    </p>
                  </div>
                </div>

                <div className="flex items-center gap-1 shrink-0">
                  {messages.length > 0 && (
                    <button
                      type="button"
                      onClick={handleResetChat}
                      title="Nueva conversación"
                      className="p-1.5 rounded-xl text-slate-300 hover:text-white hover:bg-white/10 transition-colors cursor-pointer"
                    >
                      <RotateCcw className="w-4 h-4" />
                    </button>
                  )}
                  <button
                    type="button"
                    onClick={() => setIsExpanded((v) => !v)}
                    title={isExpanded ? 'Vista compacta' : 'Ampliar ventana'}
                    className="hidden sm:inline-flex p-1.5 rounded-xl text-slate-300 hover:text-white hover:bg-white/10 transition-colors cursor-pointer"
                  >
                    {isExpanded ? (
                      <Minimize2 className="w-4 h-4" />
                    ) : (
                      <Maximize2 className="w-4 h-4" />
                    )}
                  </button>
                  <button
                    type="button"
                    onClick={() => setIsOpen(false)}
                    title="Cerrar asistente"
                    className="p-1.5 rounded-xl text-slate-300 hover:text-white hover:bg-white/10 transition-colors cursor-pointer"
                  >
                    <X className="w-4 h-4" />
                  </button>
                </div>
              </div>

              {/* BARRA DE MÉTRICAS EN VIVO */}
              <div className="relative mt-3 grid grid-cols-3 gap-2">
                <div className="rounded-xl bg-white/8 border border-white/10 px-2.5 py-1.5 backdrop-blur-xs">
                  <div className="text-[9px] font-mono uppercase tracking-wider text-slate-300">
                    Turnos período
                  </div>
                  <div className="text-xs font-bold text-white tabular-nums mt-0.5">
                    {metrics.turnosPeriodo}{' '}
                    <span className="text-[10px] font-normal text-slate-400">
                      / {metrics.turnosHistoricos} hist.
                    </span>
                  </div>
                </div>
                <div className="rounded-xl bg-white/8 border border-white/10 px-2.5 py-1.5 backdrop-blur-xs">
                  <div className="text-[9px] font-mono uppercase tracking-wider text-slate-300">
                    Horas extras
                  </div>
                  <div className="text-xs font-bold text-indigo-300 tabular-nums mt-0.5">
                    {metrics.horasExtrasPeriodo} h
                  </div>
                </div>
                <div className="rounded-xl bg-white/8 border border-white/10 px-2.5 py-1.5 backdrop-blur-xs">
                  <div className="text-[9px] font-mono uppercase tracking-wider text-slate-300">
                    {userRole === 'admin' ? 'Flota activa' : 'Vehículos'}
                  </div>
                  <div className="text-xs font-bold text-emerald-300 tabular-nums mt-0.5">
                    {metrics.vehiculosUnicos} placas
                  </div>
                </div>
              </div>
            </header>

            {/* ÁREA DE MENSAJES */}
            <div className="flex-1 overflow-y-auto px-4 py-4 bg-slate-50/70 space-y-4">
              {messages.length === 0 ? (
                <div className="h-full flex flex-col justify-between gap-4 py-1">
                  <div className="rounded-2xl bg-white border border-slate-200/80 p-4 shadow-2xs text-left">
                    <div className="flex items-center justify-between gap-3 mb-2.5">
                      <div className="flex items-center gap-2.5 min-w-0">
                        <div className="w-8 h-8 rounded-xl bg-indigo-50 border border-indigo-100 flex items-center justify-center shrink-0">
                          <Sparkles className="w-4 h-4 text-indigo-600" />
                        </div>
                        <div className="min-w-0">
                          <h3 className="text-xs font-bold text-slate-900 truncate">
                            {userRole === 'admin'
                              ? 'Hola, Coordinación Ferricar'
                              : `Hola, ${formatoNombreCapital(loggedAuxiliarName.split(' ')[0] || 'Auxiliar')}`}
                          </h3>
                          <p className="text-[11px] text-slate-500">
                            Pregúntame cualquier cifra o detalle de la operación.
                          </p>
                        </div>
                      </div>
                      <img
                        src={FERRICAR_LOGO_LIGHTBG_URL}
                        alt="Ferricar"
                        className="h-7 w-auto object-contain shrink-0 opacity-95"
                      />
                    </div>
                    <p className="text-[12px] leading-relaxed text-slate-600">
                      {userRole === 'admin'
                        ? 'Tengo acceso en tiempo real a tus registros de Supabase, horas extras, auxiliares, vehículos, rutas, turnos que cruzan medianoche y justificaciones.'
                        : 'Tengo acceso en tiempo real a tus turnos registrados, horas extras acumuladas, vehículos asignados, rutas y novedades.'}
                    </p>
                  </div>

                  <div>
                    <div className="text-[10px] font-mono font-bold uppercase tracking-wider text-slate-400 mb-2 px-1">
                      Consultas rápidas sugeridas
                    </div>
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                      {quickPrompts.map((item) => {
                        const Icon = item.icon;
                        return (
                          <button
                            key={item.label}
                            type="button"
                            onClick={() => sendMessage(item.prompt)}
                            className="group text-left p-3 rounded-2xl bg-white hover:bg-indigo-50/70 border border-slate-200/90 hover:border-indigo-300 shadow-2xs transition-all cursor-pointer flex flex-col justify-between gap-2"
                          >
                            <div className="flex items-center justify-between">
                              <div className="w-7 h-7 rounded-lg bg-slate-100 group-hover:bg-indigo-100 text-slate-600 group-hover:text-indigo-600 flex items-center justify-center transition-colors">
                                <Icon className="w-3.5 h-3.5" />
                              </div>
                              <ArrowUpRight className="w-3.5 h-3.5 text-slate-300 group-hover:text-indigo-500 transition-colors" />
                            </div>
                            <div>
                              <div className="text-xs font-bold text-slate-800 group-hover:text-indigo-900">
                                {item.label}
                              </div>
                              <div className="text-[11px] text-slate-500 line-clamp-2 mt-0.5 leading-snug">
                                {item.prompt}
                              </div>
                            </div>
                          </button>
                        );
                      })}
                    </div>
                  </div>
                </div>
              ) : (
                <>
                  {messages.map((msg) => {
                    const isUser = msg.role === 'user';
                    const isPendingStream = !isUser && !msg.text && isStreaming;

                    return (
                      <div
                        key={msg.id}
                        className={`flex ${isUser ? 'justify-end' : 'justify-start'}`}
                      >
                        {isUser ? (
                          <div className="max-w-[85%] rounded-2xl rounded-br-md bg-gradient-to-br from-indigo-600 to-indigo-700 text-white px-3.5 py-2.5 shadow-sm text-[12.5px] leading-relaxed">
                            {msg.text}
                          </div>
                        ) : (
                          <div className="max-w-[94%] w-full group">
                            <div className="rounded-2xl rounded-bl-md bg-white border border-slate-200/90 px-3.5 py-3 shadow-2xs">
                              <div className="flex items-center justify-between gap-2 mb-1.5">
                                <div className="flex items-center gap-1.5">
                                  <span className="w-5 h-5 rounded-md bg-indigo-50 border border-indigo-100 flex items-center justify-center">
                                    <Sparkles className="w-3 h-3 text-indigo-600" />
                                  </span>
                                  <span className="text-[10px] font-mono font-bold uppercase tracking-wider text-slate-500">
                                    Ferricar IA
                                  </span>
                                </div>
                                {msg.text && (
                                  <button
                                    type="button"
                                    onClick={() => handleCopy(msg.id, msg.text)}
                                    title="Copiar respuesta"
                                    className="opacity-70 hover:opacity-100 p-1 rounded-lg hover:bg-slate-100 text-slate-400 hover:text-slate-700 transition-all cursor-pointer"
                                  >
                                    {copiedId === msg.id ? (
                                      <Check className="w-3.5 h-3.5 text-emerald-600" />
                                    ) : (
                                      <Copy className="w-3.5 h-3.5" />
                                    )}
                                  </button>
                                )}
                              </div>

                              {isPendingStream ? (
                                <div className="flex items-center gap-2 py-1 text-xs text-slate-500">
                                  <span className="flex gap-1">
                                    <span className="w-1.5 h-1.5 rounded-full bg-indigo-500 animate-bounce [animation-delay:-0.3s]" />
                                    <span className="w-1.5 h-1.5 rounded-full bg-indigo-500 animate-bounce [animation-delay:-0.15s]" />
                                    <span className="w-1.5 h-1.5 rounded-full bg-indigo-500 animate-bounce" />
                                  </span>
                                  <span>Analizando datos de operación...</span>
                                </div>
                              ) : (
                                <FormattedMarkdown content={msg.text} />
                              )}
                            </div>
                          </div>
                        )}
                      </div>
                    );
                  })}
                </>
              )}

              {errorMsg && (
                <div
                  role="alert"
                  className="rounded-2xl bg-rose-50 border border-rose-200 px-3.5 py-2.5 text-xs text-rose-800 flex items-start justify-between gap-2.5"
                >
                  <div className="flex items-start gap-2 min-w-0">
                    <AlertTriangle className="w-4 h-4 text-rose-600 shrink-0 mt-0.5" />
                    <span className="leading-snug">{errorMsg}</span>
                  </div>
                  {lastUserPrompt && !isStreaming && (
                    <button
                      type="button"
                      onClick={() => sendMessage(lastUserPrompt)}
                      className="px-2.5 py-1 rounded-lg bg-rose-600 hover:bg-rose-700 text-white text-[11px] font-semibold shrink-0 cursor-pointer transition-colors"
                    >
                      Reintentar
                    </button>
                  )}
                </div>
              )}

              <div ref={scrollEndRef} />
            </div>

            {/* COMPOSITOR DE MENSAJES */}
            <footer className="p-3 bg-white border-t border-slate-200/90 shrink-0">
              <form
                onSubmit={(e) => {
                  e.preventDefault();
                  sendMessage();
                }}
                className="flex items-end gap-2 rounded-2xl bg-slate-50 border border-slate-200 focus-within:border-indigo-400 focus-within:bg-white focus-within:ring-3 focus-within:ring-indigo-500/15 px-3 py-2 transition-all"
              >
                <textarea
                  ref={textareaRef}
                  rows={1}
                  value={inputValue}
                  onChange={handleTextareaChange}
                  onKeyDown={handleKeyDown}
                  placeholder="Pregunta sobre horas extras, auxiliares o vehículos..."
                  disabled={isStreaming}
                  className="flex-1 resize-none bg-transparent text-xs sm:text-[13px] text-slate-800 placeholder-slate-400 focus:outline-none max-h-[120px] py-1 leading-relaxed"
                />
                <button
                  type="submit"
                  disabled={isStreaming || !inputValue.trim()}
                  title="Enviar consulta"
                  className="w-8 h-8 rounded-xl bg-gradient-to-br from-[#4F46E5] to-[#6D5BF6] hover:brightness-110 disabled:opacity-40 disabled:cursor-not-allowed text-white flex items-center justify-center shadow-xs transition-all cursor-pointer shrink-0"
                >
                  <Send className="w-3.5 h-3.5" />
                </button>
              </form>
              <div className="mt-1.5 flex items-center justify-between px-1 text-[10px] text-slate-400">
                <span>Datos en vivo · Enter para enviar</span>
                <span className="font-mono">Ferricar IA</span>
              </div>
            </footer>
          </motion.section>
        )}
      </AnimatePresence>
    </>
  );
};
