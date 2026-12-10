import { AuxiliarStats, JustificacionDia, PeriodoFiltro, Registro } from '../types';
import { normalizarNombre, obtenerJustificacionesStorage } from '../utils';

export interface FaltasAuxiliarItem {
  auxiliar: string;
  diasFaltantes: { fecha: string; diaSemana: string; d: number }[];
  diasRegistrados: { fecha: string; d: number }[];
  totalFaltantes: number;
  totalRegistrados: number;
}

export interface BuildAIContextParams {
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
}

export interface AIChatSnapshotMetrics {
  turnosPeriodo: number;
  turnosHistoricos: number;
  horasExtrasPeriodo: number;
  horasTotalesPeriodo: number;
  vehiculosUnicos: number;
  auxiliaresActivos: number;
  turnosNocturnos: number;
}

const formatFechaDDMMYYYY = (d: Date): string => {
  const day = String(d.getDate()).padStart(2, '0');
  const month = String(d.getMonth() + 1).padStart(2, '0');
  const year = d.getFullYear();
  return `${day}/${month}/${year}`;
};

const round1 = (val: number): number => Math.round(val * 10) / 10;

const cargoLabel = (raw?: string): string => {
  if (raw === 'escolta') return 'Escolta';
  if (raw === 'auxiliar_operaciones') return 'Auxiliar de Operaciones';
  return 'Auxiliar de Carga';
};

const PERIODO_LABELS: Record<PeriodoFiltro, string> = {
  este_mes: 'Este mes',
  esta_semana: 'Esta semana',
  ultimos_15_dias: 'Últimos 15 días',
  todo: 'Todo el historial',
  custom: 'Rango personalizado',
  quincena_1: 'Primera quincena (1–15)',
  quincena_2: 'Segunda quincena (16–fin de mes)',
};

const aggregateByAuxiliar = (
  regs: Registro[],
  auxiliarCargos: Record<string, string>,
  threshold: number
) => {
  const map = new Map<
    string,
    {
      nombre: string;
      cargo: string;
      turnos: number;
      jornada: number;
      extras: number;
      nocturnos: number;
      alertasFatiga: number;
      vehiculos: Set<string>;
      rutas: Set<string>;
    }
  >();

  for (const r of regs) {
    const key = normalizarNombre(r.auxiliar);
    if (!key) continue;
    let entry = map.get(key);
    if (!entry) {
      entry = {
        nombre: key,
        cargo: cargoLabel(auxiliarCargos[key]),
        turnos: 0,
        jornada: 0,
        extras: 0,
        nocturnos: 0,
        alertasFatiga: 0,
        vehiculos: new Set(),
        rutas: new Set(),
      };
      map.set(key, entry);
    }
    entry.turnos += 1;
    entry.jornada += Number(r.jornada) || 0;
    entry.extras += Number(r.horasExtras) || 0;
    if (r.esNocturno) entry.nocturnos += 1;
    if ((Number(r.jornada) || 0) >= threshold) entry.alertasFatiga += 1;
    if (r.vehiculo) entry.vehiculos.add(r.vehiculo.trim().toUpperCase());
    if (r.ruta) entry.rutas.add(r.ruta.trim().toUpperCase());
  }

  return Array.from(map.values()).sort((a, b) => b.extras - a.extras);
};

const aggregateByVehiculo = (regs: Registro[]) => {
  const map = new Map<
    string,
    {
      placa: string;
      turnos: number;
      jornada: number;
      extras: number;
      nocturnos: number;
      auxiliares: Set<string>;
      rutas: Set<string>;
    }
  >();

  for (const r of regs) {
    const placa = (r.vehiculo || 'SIN PLACA').trim().toUpperCase();
    let entry = map.get(placa);
    if (!entry) {
      entry = {
        placa,
        turnos: 0,
        jornada: 0,
        extras: 0,
        nocturnos: 0,
        auxiliares: new Set(),
        rutas: new Set(),
      };
      map.set(placa, entry);
    }
    entry.turnos += 1;
    entry.jornada += Number(r.jornada) || 0;
    entry.extras += Number(r.horasExtras) || 0;
    if (r.esNocturno) entry.nocturnos += 1;
    if (r.auxiliar) entry.auxiliares.add(normalizarNombre(r.auxiliar));
    if (r.ruta) entry.rutas.add(r.ruta.trim().toUpperCase());
  }

  return Array.from(map.values()).sort((a, b) => b.turnos - a.turnos || b.extras - a.extras);
};

const aggregateByRuta = (regs: Registro[]) => {
  const map = new Map<
    string,
    {
      ruta: string;
      turnos: number;
      jornada: number;
      extras: number;
      vehiculos: Set<string>;
      auxiliares: Set<string>;
    }
  >();

  for (const r of regs) {
    const ruta = (r.ruta || 'SIN RUTA').trim().toUpperCase();
    let entry = map.get(ruta);
    if (!entry) {
      entry = {
        ruta,
        turnos: 0,
        jornada: 0,
        extras: 0,
        vehiculos: new Set(),
        auxiliares: new Set(),
      };
      map.set(ruta, entry);
    }
    entry.turnos += 1;
    entry.jornada += Number(r.jornada) || 0;
    entry.extras += Number(r.horasExtras) || 0;
    if (r.vehiculo) entry.vehiculos.add(r.vehiculo.trim().toUpperCase());
    if (r.auxiliar) entry.auxiliares.add(normalizarNombre(r.auxiliar));
  }

  return Array.from(map.values()).sort((a, b) => b.turnos - a.turnos);
};

export function buildFerricarAIContext(params: BuildAIContextParams): {
  contextText: string;
  metrics: AIChatSnapshotMetrics;
} {
  const {
    userRole,
    loggedAuxiliarName,
    registros,
    registrosFiltrados,
    reporteFaltas,
    auxiliarCargos,
    listaAuxiliares,
    appConfig,
    filtroPeriodo,
    filtroAuxiliar,
    rangoFechasActivo,
    diasHabilesEsperados,
  } = params;

  const isAuxiliar = userRole === 'auxiliar' && Boolean(loggedAuxiliarName);
  const normLoggedAux = normalizarNombre(loggedAuxiliarName || '');

  // Aplicar aislamiento estricto por rol cuando el usuario es auxiliar
  const scopedRegistros = isAuxiliar
    ? registros.filter((r) => normalizarNombre(r.auxiliar) === normLoggedAux)
    : registros;

  const scopedFiltrados = isAuxiliar
    ? registrosFiltrados.filter((r) => normalizarNombre(r.auxiliar) === normLoggedAux)
    : registrosFiltrados;

  const scopedFaltas = isAuxiliar
    ? reporteFaltas.filter((f) => normalizarNombre(f.auxiliar) === normLoggedAux)
    : reporteFaltas;

  const scopedAuxList = isAuxiliar
    ? [normLoggedAux].filter(Boolean)
    : listaAuxiliares;

  const jornadaBase = Number(appConfig.jornada_base) || 7;
  const threshold = Number(appConfig.overtime_threshold) || 10;

  const totalHorasPeriodo = round1(
    scopedFiltrados.reduce((acc, r) => acc + (Number(r.jornada) || 0), 0)
  );
  const totalExtrasPeriodo = round1(
    scopedFiltrados.reduce((acc, r) => acc + (Number(r.horasExtras) || 0), 0)
  );
  const totalHorasHist = round1(
    scopedRegistros.reduce((acc, r) => acc + (Number(r.jornada) || 0), 0)
  );
  const totalExtrasHist = round1(
    scopedRegistros.reduce((acc, r) => acc + (Number(r.horasExtras) || 0), 0)
  );

  const auxPeriodo = aggregateByAuxiliar(scopedFiltrados, auxiliarCargos, threshold);
  const auxHist = aggregateByAuxiliar(scopedRegistros, auxiliarCargos, threshold);
  const vehiculosPeriodo = aggregateByVehiculo(scopedFiltrados);
  const vehiculosHist = aggregateByVehiculo(scopedRegistros);
  const rutasPeriodo = aggregateByRuta(scopedFiltrados);

  const justificacionesAll: Record<string, Record<string, JustificacionDia>> =
    obtenerJustificacionesStorage();

  const metrics: AIChatSnapshotMetrics = {
    turnosPeriodo: scopedFiltrados.length,
    turnosHistoricos: scopedRegistros.length,
    horasExtrasPeriodo: totalExtrasPeriodo,
    horasTotalesPeriodo: totalHorasPeriodo,
    vehiculosUnicos: vehiculosPeriodo.length,
    auxiliaresActivos: auxPeriodo.length,
    turnosNocturnos: scopedFiltrados.filter((r) => r.esNocturno).length,
  };

  const lines: string[] = [];
  const todayStr = formatFechaDDMMYYYY(new Date());

  lines.push(`=== METADATA Y PARÁMETROS ===`);
  lines.push(`Fecha actual del sistema: ${todayStr}`);
  lines.push(
    `Filtro activo en pantalla: ${PERIODO_LABELS[filtroPeriodo] || filtroPeriodo} (${formatFechaDDMMYYYY(
      rangoFechasActivo.inicio
    )} a ${formatFechaDDMMYYYY(rangoFechasActivo.fin)})`
  );
  if (filtroAuxiliar && !isAuxiliar) {
    lines.push(`Auxiliar filtrado en pantalla: ${normalizarNombre(filtroAuxiliar)}`);
  }
  lines.push(`Jornada base ordinaria: ${jornadaBase} h/día`);
  lines.push(`Umbral de alerta por fatiga / jornada extensa: ${threshold} h/turno`);
  lines.push(`Días hábiles esperados en el rango activo: ${diasHabilesEsperados}`);
  lines.push(`Total personal en directorio visible: ${scopedAuxList.length}`);

  lines.push('');
  lines.push(`=== TOTALES CONSOLIDADOS ===`);
  lines.push(
    `Período activo: ${scopedFiltrados.length} turnos | ${totalHorasPeriodo} h trabajadas | ${totalExtrasPeriodo} h extras | ${metrics.turnosNocturnos} turnos cruzan medianoche | ${vehiculosPeriodo.length} vehículos`
  );
  lines.push(
    `Histórico completo cargado: ${scopedRegistros.length} turnos | ${totalHorasHist} h trabajadas | ${totalExtrasHist} h extras | ${vehiculosHist.length} vehículos`
  );

  lines.push('');
  lines.push(`=== RESUMEN POR AUXILIAR (PERÍODO ACTIVO) ===`);
  if (auxPeriodo.length === 0) {
    lines.push('Sin turnos registrados en el período activo.');
  } else {
    auxPeriodo.forEach((a) => {
      const promExtras = a.turnos > 0 ? round1(a.extras / a.turnos) : 0;
      lines.push(
        `- ${a.nombre} (${a.cargo}): ${a.turnos} turnos | ${round1(a.jornada)} h totales | ${round1(
          a.extras
        )} h extras (prom ${promExtras} h/turno) | ${a.nocturnos} cruzan medianoche | ${
          a.alertasFatiga
        } alertas >=${threshold}h | Vehículos: [${Array.from(a.vehiculos).join(', ') || 'N/A'}] | Rutas: [${
          Array.from(a.rutas).join(', ') || 'N/A'
        }]`
      );
    });
  }

  lines.push('');
  lines.push(`=== RESUMEN POR AUXILIAR (HISTÓRICO COMPLETO) ===`);
  if (auxHist.length === 0) {
    lines.push('Sin turnos históricos.');
  } else {
    auxHist.forEach((a) => {
      lines.push(
        `- ${a.nombre} (${a.cargo}): ${a.turnos} turnos | ${round1(a.jornada)} h totales | ${round1(
          a.extras
        )} h extras | Vehículos: [${Array.from(a.vehiculos).join(', ') || 'N/A'}]`
      );
    });
  }

  // Personal sin turnos en el período activo
  const auxConTurnosPeriodo = new Set(auxPeriodo.map((a) => a.nombre));
  const auxSinTurnosPeriodo = scopedAuxList.filter((name) => !auxConTurnosPeriodo.has(normalizarNombre(name)));
  if (auxSinTurnosPeriodo.length > 0) {
    lines.push('');
    lines.push(
      `=== AUXILIARES EN DIRECTORIO SIN TURNOS EN PERÍODO ACTIVO ===\n${auxSinTurnosPeriodo
        .map((n) => `${n} (${cargoLabel(auxiliarCargos[n])})`)
        .join(', ')}`
    );
  }

  lines.push('');
  lines.push(`=== RESUMEN POR VEHÍCULO / PLACA (PERÍODO ACTIVO) ===`);
  if (vehiculosPeriodo.length === 0) {
    lines.push('Sin vehículos en el período activo.');
  } else {
    vehiculosPeriodo.forEach((v) => {
      lines.push(
        `- ${v.placa}: ${v.turnos} turnos | ${round1(v.jornada)} h totales | ${round1(
          v.extras
        )} h extras | ${v.nocturnos} cruzan medianoche | Auxiliares: [${Array.from(v.auxiliares).join(
          ', '
        )}] | Rutas: [${Array.from(v.rutas).join(', ')}]`
      );
    });
  }

  lines.push('');
  lines.push(`=== RESUMEN POR VEHÍCULO / PLACA (HISTÓRICO COMPLETO) ===`);
  vehiculosHist.forEach((v) => {
    lines.push(
      `- ${v.placa}: ${v.turnos} turnos | ${round1(v.jornada)} h totales | ${round1(
        v.extras
      )} h extras | Auxiliares: [${Array.from(v.auxiliares).join(', ')}]`
    );
  });

  lines.push('');
  lines.push(`=== RESUMEN POR RUTA (PERÍODO ACTIVO) ===`);
  if (rutasPeriodo.length === 0) {
    lines.push('Sin rutas en el período activo.');
  } else {
    rutasPeriodo.slice(0, 40).forEach((rt) => {
      lines.push(
        `- ${rt.ruta}: ${rt.turnos} turnos | ${round1(rt.jornada)} h | ${round1(
          rt.extras
        )} h extras | Vehículos: [${Array.from(rt.vehiculos).join(', ')}]`
      );
    });
  }

  lines.push('');
  lines.push(`=== DÍAS SIN REGISTRO Y JUSTIFICACIONES ===`);
  scopedFaltas.forEach((f) => {
    const auxJustifs = justificacionesAll[normalizarNombre(f.auxiliar)] || {};
    const justifEntries = Object.entries(auxJustifs);
    const faltasPreview = f.diasFaltantes
      .slice(0, 12)
      .map((d) => `${d.fecha} (${d.diaSemana})`)
      .join(', ');
    const justifText =
      justifEntries.length > 0
        ? justifEntries
            .map(([fecha, j]) => `${fecha}: ${j.tipo}${j.nota ? ` (${j.nota})` : ''}`)
            .join('; ')
        : 'Ninguna';
    lines.push(
      `- ${f.auxiliar}: ${f.totalRegistrados} días con turno, ${f.totalFaltantes} días sin registro${
        faltasPreview ? ` [Ej: ${faltasPreview}]` : ''
      } | Justificaciones guardadas: ${justifText}`
    );
  });

  lines.push('');
  lines.push(`=== DETALLE DE TURNOS (FECHA|AUXILIAR|PLACA|HORARIO|JORNADA|EXTRAS|NOCTURNO|RUTA) ===`);
  // Priorizar período activo y complementar con históricos hasta un presupuesto seguro de caracteres
  const seenIds = new Set<string>();
  const orderedRecords: Registro[] = [];
  for (const r of scopedFiltrados) {
    const key = r.id || `${r.auxiliar}|${r.fecha}|${r.horaIngreso}|${r.vehiculo}`;
    if (!seenIds.has(key)) {
      seenIds.add(key);
      orderedRecords.push(r);
    }
  }
  for (const r of scopedRegistros) {
    const key = r.id || `${r.auxiliar}|${r.fecha}|${r.horaIngreso}|${r.vehiculo}`;
    if (!seenIds.has(key)) {
      seenIds.add(key);
      orderedRecords.push(r);
    }
  }

  const MAX_CHAR_BUDGET = 95000;
  let currentLength = lines.join('\n').length;
  let includedCount = 0;

  for (const r of orderedRecords) {
    const row = `${r.fecha}|${normalizarNombre(r.auxiliar)}|${(r.vehiculo || 'N/A').toUpperCase()}|${
      r.horaIngreso
    }-${r.horaSalida}|${round1(r.jornada)}h|${round1(r.horasExtras)}h|${
      r.esNocturno ? 'SI' : 'NO'
    }|${(r.ruta || 'N/A').toUpperCase()}`;
    if (currentLength + row.length + 1 > MAX_CHAR_BUDGET) {
      lines.push(`... (${orderedRecords.length - includedCount} turnos históricos adicionales omitidos por límite de tamaño)`);
      break;
    }
    lines.push(row);
    currentLength += row.length + 1;
    includedCount += 1;
  }

  return {
    contextText: lines.join('\n'),
    metrics,
  };
}
