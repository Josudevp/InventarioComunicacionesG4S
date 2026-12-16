export function snapshotSamDispatchSelections(selections) {
    return [...selections.values()].map(({ record, idEquipo, linea }) => ({
        ott: record.ott,
        sol: record.sol,
        idEquipo: idEquipo || '',
        linea: linea || ''
    }));
}

export function restoreSamDispatchSelections(savedSelections, approvedRecords, availableEquipment) {
    if (!Array.isArray(savedSelections)) {
        throw new Error('El respaldo de asignaciones no tiene un formato válido.');
    }

    const approvedByKey = new Map(approvedRecords.map(record => [
        `${record.ott}\u0000${record.sol}`,
        record
    ]));
    const availableById = new Map(availableEquipment.map(item => [item.id, item]));
    const restored = new Map();
    const claimedEquipment = new Set();

    savedSelections.forEach(item => {
        if (!item || typeof item.ott !== 'string' || typeof item.sol !== 'string') return;
        const key = `${item.ott}\u0000${item.sol}`;
        const record = approvedByKey.get(key);
        if (!record || restored.has(key)) return;

        const savedEquipmentId = typeof item.idEquipo === 'string' ? item.idEquipo : '';
        const equipmentIsAvailable = savedEquipmentId &&
            availableById.has(savedEquipmentId) &&
            !claimedEquipment.has(savedEquipmentId);
        const idEquipo = equipmentIsAvailable ? savedEquipmentId : '';
        if (idEquipo) claimedEquipment.add(idEquipo);

        restored.set(key, {
            record,
            idEquipo,
            linea: typeof item.linea === 'string' ? item.linea : '',
            query: '',
            error: savedEquipmentId && !idEquipo
                ? 'El equipo guardado ya no está disponible; selecciona otro.'
                : ''
        });
    });

    return restored;
}

export function groupSamDispatchReports(dispatches) {
    const reports = new Map();
    dispatches.forEach(dispatch => {
        if (!dispatch.idLote) return;
        const idLote = String(dispatch.idLote);
        const fechaLote = dispatch.fechaLote || '';
        const registradoPor = dispatch.registradoPor || '';
        const reportKey = fechaLote && registradoPor
            ? `daily:${fechaLote}:${registradoPor.toLocaleLowerCase()}`
            : `batch:${idLote}`;
        let report = reports.get(reportKey);
        if (!report) {
            report = {
                idLote,
                reportKey,
                fechaLote,
                records: [],
                regionales: new Set(),
                usuarios: new Set()
            };
            reports.set(reportKey, report);
        }
        report.records.push(dispatch);
        if (dispatch.regional) report.regionales.add(dispatch.regional);
        if (dispatch.registradoPor) report.usuarios.add(dispatch.registradoPor);
    });

    return [...reports.values()]
        .map(report => ({
            ...report,
            regionales: [...report.regionales].sort((first, second) =>
                first.localeCompare(second, 'es', { sensitivity: 'base' })),
            usuarios: [...report.usuarios].sort((first, second) =>
                first.localeCompare(second, 'es', { sensitivity: 'base' }))
        }))
        .sort((first, second) =>
            second.fechaLote.localeCompare(first.fechaLote) ||
            second.idLote.localeCompare(first.idLote));
}

export function createSamDispatchWorkbookRows(assignments, dispatchDate, registeredBy) {
    return [
        [
            'ID de despacho', 'Fecha de despacho', 'OTT', 'SOL', 'Cliente', 'Regional',
            'Ciudad', 'Puesto', 'Línea asignada', 'Tipo de servicio', 'Modelo', 'IMEI', 'Registrado por'
        ],
        ...assignments.map(assignment => {
            const record = assignment.record || assignment;
            const equipment = assignment.equipment || assignment;
            const dispatch = assignment.dispatch || assignment;
            return [
                dispatch.id || '',
                dispatchDate,
                record.ott || '',
                record.sol || '',
                record.cliente || '',
                record.regional || '',
                record.ciudad || '',
                record.puesto || record.motivoServicio || '',
                assignment.linea || record.linea || dispatch.linea || '',
                record.tipoServicio || '',
                dispatch.modelo || equipment?.modelo || '',
                dispatch.imei || equipment?.imei || '',
                registeredBy || ''
            ];
        })
    ];
}

const escapeHtml = value => String(value ?? '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');

const emailDate = value => {
    const match = String(value || '').match(/^(\d{4})-(\d{2})-(\d{2})$/);
    return match ? `${match[3]}/${match[2]}/${match[1]}` : String(value || '');
};

const emailCells = record => [
    record.sol || '',
    record.cliente || '',
    record.puesto || '',
    record.regional || '',
    record.linea || '',
    record.modelo || '',
    record.imei || ''
];

export function createSamDispatchEmail(report) {
    const regions = report.regionales.length
        ? report.regionales
        : [...new Set(report.records.map(record => record.regional).filter(Boolean))];
    const regionText = regions.length ? regions.join(', ') : 'sin regional especificada';
    const destination = regions.length > 1
        ? `las regionales ${regionText}`
        : `la regional ${regionText}`;
    const date = emailDate(report.fechaLote);
    const count = report.records.length;
    const headers = ['SOL', 'Cliente', 'Puesto', 'Regional', 'Línea', 'Modelo', 'IMEI'];
    const rows = report.records.map(emailCells);
    const intro = `Se confirma el despacho de ${count} dispositivo${count === 1 ? '' : 's'} con destino a ${destination}, el día ${date}.`;
    const signature = [
        'Por favor su colaboración con el VoBo',
        'Psi',
        'Por favor su colaboración con la línea para la actualización en SAMM y la base de datos y su confirmación una vez recibido el equipo',
        'Quedo atento a sus comentarios,',
        'Muchas gracias.'
    ];
    const textTable = [headers, ...rows].map(row => row.join('\t')).join('\n');
    const text = [
        'Buenos días,',
        '',
        'Cordial Saludo,',
        '',
        intro,
        '',
        textTable,
        '',
        ...signature
    ].join('\n');
    const tableStyle = 'width:100%;border-collapse:collapse;font-family:Arial,sans-serif;font-size:13px;border:1px solid #d1d5db;';
    const headerStyle = 'background-color:#dbeafe;color:#1e3a8a;text-align:left;padding:9px 10px;border:1px solid #93c5fd;font-weight:700;';
    const htmlTable = `<table style="${tableStyle}" cellspacing="0" cellpadding="0"><thead><tr>${headers
        .map(header => `<th style="${headerStyle}">${escapeHtml(header)}</th>`).join('')}</tr></thead><tbody>${rows
        .map((row, rowIndex) => {
            const background = rowIndex % 2 ? '#f3f6fa' : '#ffffff';
            const cellStyle = `background-color:${background};color:#1f2937;padding:8px 10px;border:1px solid #d1d5db;vertical-align:top;`;
            return `<tr>${row.map(cell => `<td style="${cellStyle}">${escapeHtml(cell)}</td>`).join('')}</tr>`;
        }).join('')}</tbody></table>`;
    const html = `<div style="font-family:Arial,sans-serif;color:#1f2937;font-size:14px;line-height:1.5;"><p>Buenos días,</p><p>Cordial Saludo,</p><p>${escapeHtml(intro)}</p>${htmlTable}<p>${signature
        .map(escapeHtml).join('<br>')}</p></div>`;

    return { text, html };
}
