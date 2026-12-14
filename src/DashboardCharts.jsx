import React, { createElement } from 'react';
import { createRoot } from 'react-dom/client';
import {
  Area,
  AreaChart,
  Bar,
  BarChart,
  CartesianGrid,
  Cell,
  Legend,
  LabelList,
  Pie,
  PieChart,
  ReferenceLine,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis
} from 'recharts';

const chartRoots = new WeakMap();
const chartTooltipStyle = {
  backgroundColor: 'var(--chart-tooltip-bg)',
  border: '1px solid var(--chart-tooltip-border)',
  borderRadius: '8px',
  color: 'var(--chart-tooltip-color)'
};

function ChartTooltip({ active, payload, label }) {
  if (!active || !payload?.length) return null;
  return (
    <div className="chart-tooltip">
      {label && <p className="chart-tooltip-label">{label}</p>}
      {payload.filter(item => item.value != null).map((item, index) => (
        <p className="chart-tooltip-item" key={`${item.name}-${index}`}>
          <span className="chart-tooltip-swatch" style={{ backgroundColor: item.color }} />
          <span>
            {item.name}: {Number(item.value).toLocaleString('es-CO')}
            {['Ingresadas', 'Retiradas', 'Entregadas', 'Unidades entregadas'].includes(item.name) ? ' unidades' : ' días'}
          </span>
          {item.name === 'Días promedio' && (
            <small>{Number(item.payload.count || 0).toLocaleString('es-CO')} recepciones</small>
          )}
        </p>
      ))}
    </div>
  );
}

function ChartGradients({ id }) {
  return (
    <defs>
      <linearGradient id={id} x1="0" y1="0" x2="0" y2="1">
        <stop offset="0%" stopColor="var(--chart-bar-start)" />
        <stop offset="100%" stopColor="var(--chart-bar-end)" />
      </linearGradient>
    </defs>
  );
}

function renderChart(element, Component, props) {
  if (!element) return;
  let root = chartRoots.get(element);
  if (!root) {
    root = createRoot(element);
    chartRoots.set(element, root);
  }
  root.render(createElement(Component, props));
}

function EmptyChart({ children }) {
  return <p className="chart-empty-label">{children}</p>;
}

const expenseCurrency = value => new Intl.NumberFormat('es-CO', {
  style: 'currency',
  currency: 'COP',
  maximumFractionDigits: 0
}).format(Number(value) || 0);

function ExpenseTooltip({ active, payload, label }) {
  if (!active || !payload?.length) return null;
  const chartRow = payload[0]?.payload || {};
  const hasTotal = Object.hasOwn(chartRow, 'total');
  return (
    <div className="chart-tooltip">
      {label && <p className="chart-tooltip-label">{label}</p>}
      {payload.filter(item => Number(item.value) > 0).map((item, index) => (
        <p className="chart-tooltip-item" key={`${item.name}-${index}`}>
          <span className="chart-tooltip-swatch" style={{ backgroundColor: item.color }} />
          <span>{item.name}: {expenseCurrency(item.value)}</span>
        </p>
      ))}
      {hasTotal && <p className="chart-tooltip-item"><strong>Total: {expenseCurrency(chartRow.total)}</strong></p>}
    </div>
  );
}

function MonthlyExpenseChart({ rows, showRepairs = true }) {
  if (!rows.length) return <EmptyChart>No hay solicitudes de accesorios con fecha para mostrar.</EmptyChart>;
  return (
    <div className="recharts-frame" role="img" aria-label={showRepairs ? 'Gastos mensuales agrupados en reparaciones y accesorios' : 'Gastos mensuales en accesorios'}>
      <ResponsiveContainer width="100%" height="100%">
        <BarChart data={rows} margin={{ top: 8, right: 12, bottom: 4, left: 8 }}>
          <CartesianGrid stroke="var(--chart-grid-color)" strokeOpacity={0.1} vertical={false} />
          <XAxis
            dataKey="mes"
            interval={rows.length <= 8 ? 0 : 'preserveEnd'}
            tick={{ fontSize: 12, fill: 'var(--chart-axis-color)' }}
            tickLine={false}
            axisLine={{ stroke: 'var(--chart-grid-color)' }}
          />
          <YAxis hide />
          <Tooltip content={<ExpenseTooltip />} contentStyle={chartTooltipStyle} />
          <Legend />
          {showRepairs && <Bar dataKey="reparaciones" name="Reparaciones" stackId="gastos" fill="#4f46e5" maxBarSize={28} />}
          <Bar dataKey="accesorios" name="Accesorios" stackId="gastos" fill="#06b6d4" maxBarSize={28} radius={[4, 4, 0, 0]} />
        </BarChart>
      </ResponsiveContainer>
    </div>
  );
}

function ExpenseDetailsChart({ rows }) {
  if (!rows.length) return <EmptyChart>Selecciona un mes para ver el gasto por accesorio.</EmptyChart>;
  const data = [...rows].sort((first, second) => second.valor - first.valor).slice(0, 8);
  const height = Math.max(220, data.length * 30 + 12);
  return (
    <div className="recharts-frame" style={{ height }} role="img" aria-label="Gastos por accesorio para el mes seleccionado">
      <ResponsiveContainer width="100%" height="100%">
        <BarChart data={data} layout="vertical" margin={{ top: 4, right: 12, bottom: 4, left: 8 }}>
          <CartesianGrid stroke="var(--chart-grid-color)" strokeOpacity={0.1} horizontal={false} />
          <XAxis type="number" hide />
          <YAxis
            type="category"
            dataKey="concepto"
            width={154}
            tick={{ fontSize: 12, fill: 'var(--chart-axis-color)' }}
            tickLine={false}
            axisLine={false}
            tickFormatter={value => String(value).length > 22 ? `${String(value).slice(0, 21)}…` : value}
          />
          <Tooltip
            content={<ExpenseTooltip />}
            contentStyle={chartTooltipStyle}
            formatter={value => [expenseCurrency(value), 'Gasto']}
          />
          <Bar dataKey="valor" name="Gasto" maxBarSize={20} radius={[0, 5, 5, 0]}>
            {data.map((item, index) => (
              <Cell key={`${item.categoria}-${item.concepto}-${index}`} fill={item.categoria === 'reparacion' ? '#4f46e5' : '#06b6d4'} />
            ))}
          </Bar>
        </BarChart>
      </ResponsiveContainer>
    </div>
  );
}

const dispatchChartColors = ['#0e7490', '#2563eb', '#7c3aed', '#db2777', '#ea580c', '#059669', '#64748b'];
const dispatchNumber = value => Number(value || 0).toLocaleString('es-CO', { maximumFractionDigits: 1 });

function dispatchMonthLabel(month) {
  if (month === 'Sin fecha') return month;
  const date = new Date(`${month}-01T12:00:00`);
  return Number.isNaN(date.getTime())
    ? month
    : new Intl.DateTimeFormat('es-CO', { month: 'short', year: '2-digit' }).format(date).replace('.', '');
}

function DispatchAnalyticsTooltip({ active, payload, label }) {
  if (!active || !payload?.length) return null;
  const row = payload[0]?.payload || {};
  return (
    <div className="chart-tooltip">
      {label && <p className="chart-tooltip-label">{label}</p>}
      {payload.filter(item => item.value != null).map((item, index) => {
        const isPercentage = item.dataKey === 'porcentaje';
        const isDays = item.dataKey === 'promedioDias';
        return (
          <p className="chart-tooltip-item" key={`${item.name}-${index}`}>
            <span className="chart-tooltip-swatch" style={{ backgroundColor: item.color }} />
            <span>
              {item.name}: {dispatchNumber(item.value)}{isPercentage ? '%' : isDays ? ' días' : ''}
            </span>
            {isPercentage && <small>{dispatchNumber(row.solicitudes)} SOL</small>}
            {isDays && <small>{dispatchNumber(row.casos)} solicitudes</small>}
          </p>
        );
      })}
    </div>
  );
}

function DispatchUserTooltip({ active, payload }) {
  if (!active || !payload?.length) return null;
  const row = payload[0]?.payload || {};
  return (
    <div className="chart-tooltip">
      <p className="chart-tooltip-label">{row.usuario}</p>
      <p className="chart-tooltip-item">{dispatchNumber(row.sols)} SOL gestionadas</p>
    </div>
  );
}

function dispatchResolverDetailsHtml(resolver) {
  const escapeHtml = value => String(value ?? '').replace(/[&<>"']/g, character => ({
    '&': '&amp;',
    '<': '&lt;',
    '>': '&gt;',
    '"': '&quot;',
    "'": '&#39;'
  })[character]);
  const hasDetails = Array.isArray(resolver.solicitudes) && resolver.solicitudes.length > 0;
  const solicitudes = [...(resolver.solicitudes || [])].sort((first, second) =>
    String(first).localeCompare(String(second), 'es', { numeric: true, sensitivity: 'base' })
  );
  const items = solicitudes.map(sol => `<li>${escapeHtml(sol)}</li>`).join('');
  const document = `<!doctype html>
<html lang="es">
<head>
  <meta charset="utf-8">
  <meta name="viewport" content="width=device-width, initial-scale=1">
  <title>SOL gestionadas por ${escapeHtml(resolver.usuario)}</title>
  <style>
    body{font:16px/1.5 system-ui,sans-serif;max-width:760px;margin:40px auto;padding:0 20px;color:#172033}
    h1{font-size:1.5rem;margin-bottom:.25rem}p{color:#536174;margin-top:0}
    ol{padding-left:2.5rem}li{padding:.35rem .5rem;border-bottom:1px solid #e5eaf0}
    @media(prefers-color-scheme:dark){body{background:#111827;color:#f3f4f6}p{color:#cbd5e1}li{border-color:#374151}}
  </style>
</head>
<body>
  <h1>SOL gestionadas por ${escapeHtml(resolver.usuario)}</h1>
  ${hasDetails
    ? `<p>${solicitudes.length.toLocaleString('es-CO')} SOL únicas atribuidas a esta persona.</p><ol>${items}</ol>`
    : '<p>No se recibió el desglose de SOL. Publica la versión actualizada de Apps Script y vuelve a actualizar Despachos.</p>'}
</body>
</html>`;
  return document;
}

function createDispatchResolverDetailsUrl(resolver) {
  const document = new Blob([dispatchResolverDetailsHtml(resolver)], { type: 'text/html;charset=utf-8' });
  return URL.createObjectURL(document);
}

function openDispatchResolverDetails(resolver) {
  const url = createDispatchResolverDetailsUrl(resolver);
  window.open(url, '_blank', 'noopener,noreferrer');
  window.setTimeout(() => URL.revokeObjectURL(url), 60_000);
}

function DispatchAnalyticsCharts({ analytics }) {
  const percentages = (analytics?.porcentajesMensuales || []).map(row => ({
    ...row,
    label: dispatchMonthLabel(row.mes),
    porcentaje: Number(row.porcentaje) || 0
  }));
  const regional = analytics?.solPorRegional || [];
  const monthlyAverage = (analytics?.promedioMensual || []).map(row => ({
    ...row,
    label: dispatchMonthLabel(row.mes),
    promedioDias: Number(row.promedioDias) || 0
  }));
  const resolvers = analytics?.solPorUsuario || [];
  const historicalAverage = analytics?.promedioHistoricoDias == null
    ? null
    : Number(analytics.promedioHistoricoDias);

  return (
    <div className="samm-dispatch-chart-grid">
      <section className="samm-dispatch-chart-panel" aria-labelledby="samm-monthly-percent-title">
        <h3 id="samm-monthly-percent-title">Participación mensual de SOL gestionadas</h3>
        <p>Porcentaje del total de SOL despachadas que corresponde a cada mes.</p>
        {!percentages.length ? <EmptyChart>No hay SOL gestionadas para mostrar.</EmptyChart> : (
          <div className="samm-dispatch-chart" role="img" aria-label="Porcentaje mensual de SOL gestionadas">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={percentages} margin={{ top: 8, right: 12, bottom: 4, left: 8 }}>
                <CartesianGrid stroke="var(--chart-grid-color)" strokeOpacity={0.1} vertical={false} />
                <XAxis dataKey="label" interval={percentages.length <= 8 ? 0 : 'preserveEnd'}
                  tick={{ fontSize: 12, fill: 'var(--chart-axis-color)' }} tickLine={false}
                  axisLine={{ stroke: 'var(--chart-grid-color)' }} />
                <YAxis tickFormatter={value => `${dispatchNumber(value)}%`} width={48}
                  tick={{ fontSize: 11, fill: 'var(--chart-axis-color)' }} tickLine={false}
                  axisLine={false} />
                <Tooltip content={<DispatchAnalyticsTooltip />} contentStyle={chartTooltipStyle} />
                <Bar dataKey="porcentaje" name="Participación" fill="#0e7490" maxBarSize={32}
                  radius={[4, 4, 0, 0]} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        )}
      </section>

      <section className="samm-dispatch-chart-panel" aria-labelledby="samm-regional-sol-title">
        <h3 id="samm-regional-sol-title">SOL por regional</h3>
        <p>Solicitudes únicas aprobadas y despachadas, según el estado de SAMM.</p>
        {!regional.length ? <EmptyChart>No hay SOL aprobadas o despachadas para mostrar.</EmptyChart> : (
          <div className="samm-dispatch-chart" style={{ height: Math.max(250, regional.length * 38 + 24) }}
            role="img" aria-label="SOL aprobadas y despachadas por regional">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={regional} layout="vertical" margin={{ top: 4, right: 16, bottom: 4, left: 8 }}>
                <CartesianGrid stroke="var(--chart-grid-color)" strokeOpacity={0.1} horizontal={false} />
                <XAxis type="number" allowDecimals={false} tick={{ fontSize: 11, fill: 'var(--chart-axis-color)' }}
                  tickLine={false} axisLine={{ stroke: 'var(--chart-grid-color)' }} />
                <YAxis type="category" dataKey="regional" width={112}
                  tick={{ fontSize: 11, fill: 'var(--chart-axis-color)' }} tickLine={false} axisLine={false}
                  tickFormatter={value => String(value).length > 18 ? `${String(value).slice(0, 17)}…` : value} />
                <Tooltip content={<DispatchAnalyticsTooltip />} contentStyle={chartTooltipStyle} />
                <Legend />
                <Bar dataKey="solAbiertas" name="Aprobadas" stackId="sol" fill="#2563eb" maxBarSize={22} />
                <Bar dataKey="solDespachadas" name="Despachadas" stackId="sol" fill="#0e7490"
                  maxBarSize={22} radius={[0, 4, 4, 0]} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        )}
      </section>

      <section className="samm-dispatch-chart-panel" aria-labelledby="samm-management-average-title">
        <h3 id="samm-management-average-title">Promedio de gestión (días)</h3>
        <p>Antigüedad de solicitudes abiertas por mes de registro; la línea muestra el promedio general.</p>
        {!monthlyAverage.length ? <EmptyChart>No hay tiempos de gestión para mostrar.</EmptyChart> : (
          <div className="samm-dispatch-chart" role="img" aria-label="Promedio mensual e histórico de días de gestión">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={monthlyAverage} margin={{ top: 20, right: 16, bottom: 4, left: 8 }}>
                <CartesianGrid stroke="var(--chart-grid-color)" strokeOpacity={0.1} vertical={false} />
                <XAxis dataKey="label" interval={monthlyAverage.length <= 8 ? 0 : 'preserveEnd'}
                  tick={{ fontSize: 12, fill: 'var(--chart-axis-color)' }} tickLine={false}
                  axisLine={{ stroke: 'var(--chart-grid-color)' }} />
                <YAxis tickFormatter={dispatchNumber} width={44} tick={{ fontSize: 11, fill: 'var(--chart-axis-color)' }}
                  tickLine={false} axisLine={false} />
                <Tooltip content={<DispatchAnalyticsTooltip />} contentStyle={chartTooltipStyle} />
                {Number.isFinite(historicalAverage) && (
                  <ReferenceLine y={historicalAverage} stroke="#db2777" strokeDasharray="5 4"
                    label={{ value: `Abiertas ${dispatchNumber(historicalAverage)} d`, position: 'insideTopRight', fill: '#db2777', fontSize: 11 }} />
                )}
                <Bar dataKey="promedioDias" name="Promedio mensual" fill="#7c3aed" maxBarSize={32}
                  radius={[4, 4, 0, 0]} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        )}
      </section>

      <section className="samm-dispatch-chart-panel" aria-labelledby="samm-dispatch-user-title">
        <h3 id="samm-dispatch-user-title">SOL gestionadas por usuario</h3>
        <p>Haz clic en una porción o abre el desglose para consultar las SOL atribuidas a cada persona.</p>
        {!resolvers.length ? <EmptyChart>Aún no hay SOL atribuibles a usuarios de la app.</EmptyChart> : (
          <div>
            <div className="samm-dispatch-chart" role="img" aria-label="SOL gestionadas por usuario. Haz clic en una porción para abrir el desglose en una pestaña nueva.">
              <ResponsiveContainer width="100%" height="100%">
                <PieChart>
                  <Pie data={resolvers} dataKey="sols" nameKey="usuario" cx="50%" cy="48%"
                    outerRadius="72%" paddingAngle={2}
                    onClick={(entry, index) => {
                      const resolver = entry?.payload || resolvers[index];
                      if (resolver) openDispatchResolverDetails(resolver);
                    }}>
                    {resolvers.map((row, index) => (
                      <Cell key={`${row.usuario}-${index}`} fill={dispatchChartColors[index % dispatchChartColors.length]}
                        cursor="pointer" />
                    ))}
                  </Pie>
                  <Tooltip content={<DispatchUserTooltip />} contentStyle={chartTooltipStyle} />
                  <Legend />
                </PieChart>
              </ResponsiveContainer>
            </div>
            <div className="samm-dispatch-resolver-links" aria-label="Desgloses de SOL por usuario">
              {resolvers.map(row => (
                <a key={row.usuario} href="#" target="_blank" rel="noopener noreferrer"
                  onClick={event => {
                    const url = createDispatchResolverDetailsUrl(row);
                    event.currentTarget.href = url;
                    window.setTimeout(() => URL.revokeObjectURL(url), 60_000);
                  }}>
                  Ver SOL de {row.usuario} ({dispatchNumber(row.sols)})
                </a>
              ))}
            </div>
          </div>
        )}
      </section>
    </div>
  );
}

function MovementChart({ rows, months, visibleSeries }) {
  const data = rows.slice(-months).map(row => {
    const date = new Date(`${row.mes}-01T12:00:00`);
    return {
      ...row,
      label: Number.isNaN(date.getTime())
        ? row.mes
        : new Intl.DateTimeFormat('es-CO', { month: 'short' }).format(date).replace('.', ''),
      entradas: Number(row.entradas) || 0,
      salidas: Number(row.salidas) || 0
    };
  });

  if (!data.some(row =>
    (visibleSeries.entradas && row.entradas > 0) ||
    (visibleSeries.salidas && row.salidas > 0)
  )) {
    return <EmptyChart>Sin movimientos en este periodo</EmptyChart>;
  }

  return (
    <div className="recharts-frame" role="img" aria-label={`Unidades ingresadas y retiradas en los últimos ${months} meses`}>
      <ResponsiveContainer width="100%" height="100%">
        <BarChart data={data} margin={{ top: 8, right: 8, bottom: 4, left: 8 }} barGap={5}>
          <ChartGradients id="movement-bars-gradient" />
          <CartesianGrid stroke="var(--chart-grid-color)" strokeOpacity={0.1} vertical={false} />
          <XAxis
            dataKey="label"
            interval={data.length <= 6 ? 0 : 'preserveEnd'}
            tick={{ fontSize: 12, fill: 'var(--chart-axis-color)' }}
            tickLine={false}
            axisLine={{ stroke: 'var(--chart-grid-color)' }}
            height={28}
          />
          <YAxis hide />
          <Tooltip
            content={<ChartTooltip />}
            contentStyle={chartTooltipStyle}
            formatter={(value, name) => [
              `${Number(value).toLocaleString('es-CO')} unidades`,
              name
            ]}
          />
          {visibleSeries.entradas && (
            <Bar dataKey="entradas" name="Ingresadas" fill="url(#movement-bars-gradient)" maxBarSize={18} radius={[4, 4, 0, 0]} />
          )}
          {visibleSeries.salidas && (
            <Bar dataKey="salidas" name="Retiradas" fill="var(--chart-bar-end)" maxBarSize={18} radius={[4, 4, 0, 0]} />
          )}
        </BarChart>
      </ResponsiveContainer>
    </div>
  );
}

const requestCategories = [
  ['Registrada', 'Registradas', '#3b82f6'],
  ['Revisión de disponibilidad', 'Revisión de disponibilidad', '#22d3ee'],
  ['Parcialmente entregada', 'Parcialmente entregadas', '#f97316'],
  ['Solicitada', 'Solicitadas', '#0ea5e9'],
  ['Recibida', 'Recibidas', '#06b6d4'],
  ['Entregada', 'Entregadas', '#6366f1'],
  ['Cerrada', 'Cerradas', '#1d4ed8'],
  ['Anulada', 'Anuladas', '#64748b']
];

function RequestDonut({ states, selectedState, onSelect }) {
  const total = requestCategories.reduce((sum, [key]) => sum + (Number(states[key]) || 0), 0);
  const radius = 43;
  const circumference = 2 * Math.PI * radius;
  let consumed = 0;
  const segments = requestCategories.map(([key, label, color]) => {
    const count = Number(states[key]) || 0;
    const length = total ? count / total * circumference : 0;
    const offset = -consumed;
    consumed += length;
    if (!count) return null;
    return (
      <circle
        key={key}
        className={`request-donut-segment${selectedState === key ? ' is-selected' : ''}`}
        data-request-state-segment={key}
        cx="60"
        cy="60"
        r={radius}
        fill="none"
        stroke={color}
        strokeWidth="17"
        strokeDasharray={`${length} ${circumference - length}`}
        strokeDashoffset={offset}
        transform="rotate(-90 60 60)"
        onClick={() => onSelect(key)}
      >
        <title>{label}: {count} solicitudes</title>
      </circle>
    );
  });

  return (
    <svg viewBox="0 0 120 120" className="request-donut-svg" aria-hidden="true">
      <circle className="request-donut-track" cx="60" cy="60" r={radius} fill="none" strokeWidth="17" />
      {segments}
      <text className="request-donut-total" x="60" y="57" textAnchor="middle">{total.toLocaleString('es-CO')}</text>
      <text className="request-donut-caption" x="60" y="71" textAnchor="middle">solicitudes</text>
    </svg>
  );
}

function RequestLegend({ states, selectedState, onSelect }) {
  return requestCategories.map(([key, label, color]) => {
    const count = Number(states[key]) || 0;
    return (
      <button
        key={key}
        type="button"
        className={`request-state-legend${selectedState === key ? ' is-selected' : ''}`}
        data-request-state={key}
        aria-pressed={selectedState === key}
        onClick={() => onSelect(key)}
      >
        <span className="chart-legend-dot" style={{ '--legend-color': color }} />
        <span>{label}</span>
        <strong>{count.toLocaleString('es-CO')}</strong>
      </button>
    );
  });
}

function RegionalChart({ rows, selectedRegional, onSelect }) {
  if (!rows.length) return <EmptyChart>Sin entregas registradas</EmptyChart>;
  const height = Math.max(150, rows.length * 34 + 12);
  const data = rows.map(item => ({ ...item, unidades: Number(item.unidades) || 0 }));
  const selectWithKeyboard = event => {
    if (!['Enter', ' ', 'ArrowDown', 'ArrowRight', 'ArrowUp', 'ArrowLeft'].includes(event.key)) return;
    event.preventDefault();
    const currentIndex = rows.findIndex(item => item.regional === selectedRegional);
    const nextIndex = event.key === 'ArrowDown' || event.key === 'ArrowRight'
      ? Math.min(currentIndex + 1, rows.length - 1)
      : event.key === 'ArrowUp' || event.key === 'ArrowLeft'
        ? Math.max(currentIndex < 0 ? 0 : currentIndex - 1, 0)
        : currentIndex < 0 ? 0 : currentIndex;
    onSelect(nextIndex);
  };

  return (
    <div className="recharts-frame" style={{ height }} role="group" tabIndex={0} aria-label="Unidades entregadas por regional. Usa las flechas para seleccionar una regional." onKeyDown={selectWithKeyboard}>
      <ResponsiveContainer width="100%" height="100%">
        <BarChart data={data} layout="vertical" margin={{ top: 4, right: 44, bottom: 4, left: 8 }}>
          <ChartGradients id="regional-bars-gradient" />
          <CartesianGrid stroke="var(--chart-grid-color)" strokeOpacity={0.1} vertical={false} />
          <XAxis type="number" hide />
          <YAxis
            type="category"
            dataKey="regional"
            width={112}
            tick={{ fontSize: 12, fill: 'var(--chart-region-label)' }}
            tickLine={false}
            axisLine={false}
          />
          <Tooltip
            content={<ChartTooltip />}
            contentStyle={chartTooltipStyle}
            formatter={value => [`${Number(value).toLocaleString('es-CO')} unidades`, 'Entregadas']}
            labelFormatter={label => label}
          />
          <Bar
            dataKey="unidades"
            name="Unidades entregadas"
            maxBarSize={18}
            radius={[0, 5, 5, 0]}
            onClick={(_data, index) => onSelect(index)}
          >
            {data.map(item => (
              <Cell
                key={item.regional}
                fill={selectedRegional === item.regional ? '#22d3ee' : 'url(#regional-bars-gradient)'}
                cursor="pointer"
              />
            ))}
            <LabelList dataKey="unidades" position="right" fill="var(--chart-value-label)" formatter={value => Number(value).toLocaleString('es-CO')} />
          </Bar>
        </BarChart>
      </ResponsiveContainer>
    </div>
  );
}

function AccessoriesChart({ rows, selectedAccessory, onSelect }) {
  if (!rows.length) return <EmptyChart>Sin entregas registradas en este periodo</EmptyChart>;
  const data = rows.map(item => ({ ...item, unidades: Number(item.unidades) || 0 }));
  const selectWithKeyboard = event => {
    if (!['Enter', ' ', 'ArrowDown', 'ArrowRight', 'ArrowUp', 'ArrowLeft'].includes(event.key)) return;
    event.preventDefault();
    const currentIndex = rows.findIndex(item => item.idArticulo === selectedAccessory);
    const nextIndex = event.key === 'ArrowDown' || event.key === 'ArrowRight'
      ? Math.min(currentIndex + 1, rows.length - 1)
      : event.key === 'ArrowUp' || event.key === 'ArrowLeft'
        ? Math.max(currentIndex < 0 ? 0 : currentIndex - 1, 0)
        : currentIndex < 0 ? 0 : currentIndex;
    onSelect(nextIndex);
  };

  return (
    <div className="recharts-frame accessories-recharts-frame" role="group" tabIndex={0} aria-label="Accesorios ordenados por unidades entregadas. Usa las flechas para seleccionar un accesorio." onKeyDown={selectWithKeyboard}>
      <ResponsiveContainer width="100%" height="100%">
        <BarChart data={data} margin={{ top: 18, right: 12, bottom: 76, left: 12 }}>
          <ChartGradients id="accessory-bars-gradient" />
          <CartesianGrid stroke="var(--chart-grid-color)" strokeOpacity={0.1} vertical={false} />
          <XAxis
            dataKey="accesorio"
            interval={data.length <= 6 ? 0 : 'preserveEnd'}
            angle={-45}
            textAnchor="end"
            height={76}
            tick={{ fontSize: 12, fill: 'var(--chart-axis-color)' }}
            tickLine={false}
            axisLine={{ stroke: 'var(--chart-grid-color)' }}
            tickFormatter={value => String(value).length > 18 ? `${String(value).slice(0, 17)}…` : value}
          />
          <YAxis hide />
          <Tooltip
            content={<ChartTooltip />}
            contentStyle={chartTooltipStyle}
            formatter={value => [`${Number(value).toLocaleString('es-CO')} unidades`, 'Entregadas']}
            labelFormatter={label => label}
          />
          <Bar
            dataKey="unidades"
            name="Unidades entregadas"
            maxBarSize={20}
            radius={[5, 5, 0, 0]}
            onClick={(_data, index) => onSelect(index)}
          >
            {data.map(item => (
              <Cell
                key={item.idArticulo}
                fill={selectedAccessory === item.idArticulo ? '#22d3ee' : 'url(#accessory-bars-gradient)'}
                cursor="pointer"
              />
            ))}
            <LabelList dataKey="unidades" position="top" fill="var(--chart-value-label)" formatter={value => Number(value).toLocaleString('es-CO')} />
          </Bar>
        </BarChart>
      </ResponsiveContainer>
    </div>
  );
}

function SupplierLeadChart({ series, onFormatNumber }) {
  const data = series.map(item => {
    const date = new Date(`${item.month}-01T12:00:00`);
    const average = Number(item.average);
    return {
      ...item,
      average: item.average == null || !Number.isFinite(average) ? null : average,
      count: Number(item.count) || 0,
      label: Number.isNaN(date.getTime())
        ? item.month
        : date.toLocaleDateString('es-CO', { month: 'short', year: '2-digit' })
    };
  });

  if (!data.some(item => item.average != null)) {
    return <EmptyChart>Sin recepciones válidas en los últimos 12 meses para este filtro.</EmptyChart>;
  }

  return (
    <div className="recharts-frame" role="img" aria-label="Promedio mensual de días de entrega">
      <ResponsiveContainer width="100%" height="100%">
        <AreaChart data={data} margin={{ top: 12, right: 12, bottom: 8, left: 4 }}>
          <defs>
            <linearGradient id="supplier-lead-gradient" x1="0" y1="0" x2="0" y2="1">
              <stop offset="0%" stopColor="#22d3ee" stopOpacity={0.42} />
              <stop offset="100%" stopColor="#22d3ee" stopOpacity={0} />
            </linearGradient>
          </defs>
          <CartesianGrid stroke="var(--chart-grid-color)" strokeOpacity={0.1} vertical={false} />
          <XAxis
            dataKey="label"
            tick={{ fontSize: 12, fill: 'var(--chart-axis-color)' }}
            tickLine={false}
            axisLine={{ stroke: 'var(--chart-grid-color)' }}
            tickMargin={8}
            minTickGap={18}
            angle={-35}
            textAnchor="end"
            height={48}
          />
          <YAxis hide />
          <Tooltip
            content={<ChartTooltip />}
            contentStyle={chartTooltipStyle}
            labelFormatter={(_label, items) => {
              const month = items[0]?.payload?.month;
              const date = new Date(`${month}-01T12:00:00`);
              return Number.isNaN(date.getTime())
                ? month || ''
                : date.toLocaleDateString('es-CO', { month: 'long', year: 'numeric' });
            }}
            formatter={(value, _name, item) => value == null
              ? ['Sin recepciones', 'Promedio']
              : [`${onFormatNumber(value)} días · ${onFormatNumber(item.payload.count)} recepciones`, 'Promedio']}
          />
          <Area
            type="monotone"
            dataKey="average"
            name="Días promedio"
            stroke="#22d3ee"
            strokeWidth={3}
            fill="url(#supplier-lead-gradient)"
            connectNulls={false}
            activeDot={{ r: 6, fill: '#f8fafc', stroke: '#22d3ee', strokeWidth: 3 }}
            dot={{ r: 3, fill: '#e0fbff', stroke: '#22d3ee', strokeWidth: 2 }}
          />
        </AreaChart>
      </ResponsiveContainer>
    </div>
  );
}

export function renderMovementChart(element, props) {
  renderChart(element, MovementChart, props);
}

export function renderRequestDonut(element, props) {
  renderChart(element, RequestDonut, props);
}

export function renderRequestLegend(element, props) {
  renderChart(element, RequestLegend, props);
}

export function renderRegionalChart(element, props) {
  renderChart(element, RegionalChart, props);
}

export function renderAccessoriesChart(element, props) {
  renderChart(element, AccessoriesChart, props);
}

export function renderSupplierLeadChart(element, props) {
  renderChart(element, SupplierLeadChart, props);
}

export function renderMonthlyExpenseChart(element, props) {
  renderChart(element, MonthlyExpenseChart, props);
}

export function renderExpenseDetailsChart(element, props) {
  renderChart(element, ExpenseDetailsChart, props);
}

export function renderSamDispatchAnalytics(element, props) {
  renderChart(element, DispatchAnalyticsCharts, props);
}
