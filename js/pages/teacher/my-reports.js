// ============================================
// MIS REPORTES (ADMIN + TEACHER)
// ============================================

let allMovements = [];
let attendanceChart = null;
let movementsChartInstance = null;
let gradeChartInstance = null;
let currentGradeFilter = 'all'; // Filtro de grado actual

// Verificar permisos y cargar datos
document.addEventListener('DOMContentLoaded', async function() {
    // Admin y Teacher pueden acceder
    if (!requireRole([CONFIG.ROLES.ADMIN, CONFIG.ROLES.TEACHER])) return;
    
    const user = getUser();
    
    // Actualizar nombre de usuario
    const userNameElement = document.getElementById('userName');
    if (userNameElement) {
        userNameElement.textContent = user.full_name || 'Usuario';
    }
    
    // Actualizar badge de rol en el navbar
    const roleBadge = document.querySelector('.navbar-brand .role-badge');
    if (roleBadge) {
        if (user.role_id === CONFIG.ROLES.ADMIN) {
            roleBadge.textContent = 'Administrador';
            roleBadge.className = 'role-badge badge-danger';
        } else {
            roleBadge.textContent = 'Docente';
            roleBadge.className = 'role-badge badge-info';
        }
    }
    
    // Cargar reportes iniciales
    await loadReports();
});

/**
 * Volver al dashboard
 */
function goBack() {
    redirectToDashboard();
}

/**
 * Cambia el período
 */
function changePeriod() {
    const periodSelector = document.getElementById('periodSelector');
    if (!periodSelector) return;
    
    const period = periodSelector.value;
    const customDateRange = document.getElementById('customDateRange');
    
    if (period === 'custom' && customDateRange) {
        customDateRange.style.display = 'flex';
        customDateRange.style.gap = 'var(--spacing-sm)';
    } else {
        if (customDateRange) {
            customDateRange.style.display = 'none';
        }
        loadReports();
    }
}

/**
 * Aplicar rango personalizado
 */
function applyCustomRange() {
    const startDate = document.getElementById('startDate')?.value;
    const endDate = document.getElementById('endDate')?.value;
    
    if (!startDate || !endDate) {
        showToast('Por favor selecciona ambas fechas', 'warning');
        return;
    }
    
    if (new Date(startDate) > new Date(endDate)) {
        showToast('La fecha de inicio debe ser anterior a la fecha final', 'warning');
        return;
    }
    
    loadReports();
}

/**
 * Filtrar por grado
 */
function filterByGrade(grade) {
    currentGradeFilter = grade;
    
    // Actualizar chips activos
    document.querySelectorAll('.grade-chip').forEach(chip => {
        chip.classList.remove('active');
    });
    
    const selectedChip = document.querySelector(`[data-grade="${grade}"]`);
    if (selectedChip) {
        selectedChip.classList.add('active');
    }
    
    // Recargar reportes con el filtro
    loadReports();
}

/**
 * Carga todos los reportes
 */
async function loadReports() {
    const periodSelector = document.getElementById('periodSelector');
    if (!periodSelector) return;
    
    const period = periodSelector.value;
    
    const today = new Date();
    let startDate, endDate = formatDateISO(today);
    
    // Determinar rango de fechas según el período
    if (period === 'custom') {
        const startInput = document.getElementById('startDate');
        const endInput = document.getElementById('endDate');
        
        if (startInput?.value && endInput?.value) {
            startDate = startInput.value;
            endDate = endInput.value;
        } else {
            return; // No cargar si no hay fechas
        }
    } else {
        switch(period) {
            case 'today':
                startDate = formatDateISO(today);
                break;
            case 'week':
                const weekAgo = new Date(today);
                weekAgo.setDate(today.getDate() - 7);
                startDate = formatDateISO(weekAgo);
                break;
            case 'month':
                const monthStart = new Date(today.getFullYear(), today.getMonth(), 1);
                startDate = formatDateISO(monthStart);
                break;
        }
    }
    
    try {
        // Mostrar indicadores de carga
        showLoadingIndicators();
        
        // Cargar movimientos del rango
        const movementsResult = await getMovementsByRange(startDate, endDate);
        
        if (movementsResult.success && movementsResult.data) {
            allMovements = movementsResult.data.data || [];
            
            // Aplicar filtro de grado si es necesario
            if (currentGradeFilter !== 'all') {
                allMovements = allMovements.filter(m => m.grade === currentGradeFilter);
            }
        } else {
            allMovements = [];
        }
        
        // Cargar estadísticas en paralelo
        await Promise.all([
            loadGeneralStats(),
            loadGradeStatsTable(),
            renderActivity()
        ]);
        
        // Generar gráficas
        generateCharts();
        
    } catch (error) {
        console.error('Error cargando reportes:', error);
        showToast('Error al cargar reportes', 'error');
    }
}

/**
 * Mostrar indicadores de carga
 */
function showLoadingIndicators() {
    const gradeStatsTable = document.getElementById('gradeStatsTable');
    const activityTable = document.getElementById('activityTable');
    
    if (gradeStatsTable) {
        gradeStatsTable.innerHTML = `
            <tr>
                <td colspan="6" class="text-center">
                    <i class="fas fa-spinner fa-spin"></i> Cargando datos...
                </td>
            </tr>
        `;
    }
    
    if (activityTable) {
        activityTable.innerHTML = `
            <tr>
                <td colspan="5" class="text-center">
                    <i class="fas fa-spinner fa-spin"></i> Cargando actividad...
                </td>
            </tr>
        `;
    }
}

/**
 * Formatea fecha a ISO (YYYY-MM-DD)
 */
function formatDateISO(date) {
    const year = date.getFullYear();
    const month = String(date.getMonth() + 1).padStart(2, '0');
    const day = String(date.getDate()).padStart(2, '0');
    return `${year}-${month}-${day}`;
}

/**
 * Carga estadísticas generales
 */
async function loadGeneralStats() {
    try {
        const result = await getDashboardStats();
        
        if (result.success && result.data) {
            const stats = result.data.data;
            
            // Total de estudiantes
            const totalStudentsEl = document.getElementById('totalStudents');
            if (totalStudentsEl) {
                totalStudentsEl.textContent = stats.total_students || 0;
            }
            
            // Contar entradas y salidas
            const entries = allMovements.filter(m => m.type === 'entry').length;
            const exits = allMovements.filter(m => m.type === 'exit').length;
            
            const totalEntriesEl = document.getElementById('totalEntries');
            const totalExitsEl = document.getElementById('totalExits');
            
            if (totalEntriesEl) totalEntriesEl.textContent = entries;
            if (totalExitsEl) totalExitsEl.textContent = exits;
            
            // Calcular días del período
            const periodSelector = document.getElementById('periodSelector');
            const period = periodSelector ? periodSelector.value : 'month';
            
            const days = period === 'today' ? 1 : 
                        period === 'week' ? 7 : 
                        new Date().getDate();
            
            const expectedAttendance = stats.total_students * days;
            const rate = expectedAttendance > 0 ? 
                Math.round((entries / expectedAttendance) * 100) : 0;
            
            const attendanceRateEl = document.getElementById('attendanceRate');
            if (attendanceRateEl) {
                attendanceRateEl.textContent = rate + '%';
            }
        }
        
    } catch (error) {
        console.error('Error cargando estadísticas generales:', error);
    }
}

/**
 * Carga tabla de estadísticas por grado
 */
async function loadGradeStatsTable() {
    const tbody = document.getElementById('gradeStatsTable');
    if (!tbody) return;
    
    try {
        const studentsResult = await getAllStudents();
        
        if (!studentsResult.success || !studentsResult.data) {
            throw new Error('Error obteniendo estudiantes');
        }
        
        const students = studentsResult.data.data || [];
        const grades = [
            { id: 'parvulos', name: 'Párvulos' },
            { id: 'pre-jardin', name: 'Pre-Jardín' },
            { id: 'jardin', name: 'Jardín' },
            { id: 'transicion', name: 'Transición' }
        ];
        
        const periodSelector = document.getElementById('periodSelector');
        const period = periodSelector ? periodSelector.value : 'month';
        
        const days = period === 'today' ? 1 : 
                    period === 'week' ? 7 : 
                    new Date().getDate();
        
        let tableHTML = '';
        
        grades.forEach(grade => {
            // Filtrar estudiantes activos del grado
            const gradeStudents = students.filter(s => 
                s.grade === grade.id && (s.active === true || s.active === 1)
            );
            
            // Filtrar movimientos del grado
            const gradeMovements = allMovements.filter(m => m.grade === grade.id);
            const entries = gradeMovements.filter(m => m.type === 'entry').length;
            const exits = gradeMovements.filter(m => m.type === 'exit').length;
            
            // Calcular promedio diario
            const avgDaily = days > 0 ? (entries / days).toFixed(1) : '0.0';
            
            // Calcular tasa de asistencia
            const expectedAttendance = gradeStudents.length * days;
            const rate = expectedAttendance > 0 ? 
                Math.round((entries / expectedAttendance) * 100) : 0;
            
            tableHTML += `
                <tr>
                    <td><span class="badge badge-${grade.id}">${grade.name}</span></td>
                    <td>${gradeStudents.length}</td>
                    <td>${entries}</td>
                    <td>${exits}</td>
                    <td>${avgDaily}/día</td>
                    <td>${rate}%</td>
                </tr>
            `;
        });
        
        tbody.innerHTML = tableHTML || `
            <tr>
                <td colspan="6" class="text-center">
                    <i class="fas fa-info-circle"></i> No hay datos disponibles
                </td>
            </tr>
        `;
        
    } catch (error) {
        console.error('Error cargando estadísticas por grado:', error);
        tbody.innerHTML = `
            <tr>
                <td colspan="6" class="text-center">
                    <i class="fas fa-exclamation-triangle"></i> Error al cargar datos
                </td>
            </tr>
        `;
    }
}

/**
 * Genera las gráficas
 */
function generateCharts() {
    generateMovementsChart();
    generateGradeChart();
}

/**
 * Gráfica de movimientos por día
 */
function generateMovementsChart() {
    const canvas = document.getElementById('movementsChart');
    if (!canvas) return;
    
    const ctx = canvas.getContext('2d');
    
    // Destruir gráfica existente
    if (movementsChartInstance) {
        movementsChartInstance.destroy();
    }
    
    // Agrupar entradas y salidas por día
    const entriesByDay = {};
    const exitsByDay = {};
    
    allMovements.forEach(m => {
        const date = m.timestamp.split(' ')[0];
        
        if (m.type === 'entry') {
            entriesByDay[date] = (entriesByDay[date] || 0) + 1;
        } else if (m.type === 'exit') {
            exitsByDay[date] = (exitsByDay[date] || 0) + 1;
        }
    });
    
    const allDates = [...new Set([
        ...Object.keys(entriesByDay),
        ...Object.keys(exitsByDay)
    ])].sort();
    
    const entriesData = allDates.map(d => entriesByDay[d] || 0);
    const exitsData = allDates.map(d => exitsByDay[d] || 0);
    const labels = allDates.map(d => formatDate(d));
    
    movementsChartInstance = new Chart(ctx, {
        type: 'line',
        data: {
            labels: labels,
            datasets: [
                {
                    label: 'Entradas',
                    data: entriesData,
                    borderColor: 'rgb(80, 200, 120)',
                    backgroundColor: 'rgba(80, 200, 120, 0.1)',
                    tension: 0.4
                },
                {
                    label: 'Salidas',
                    data: exitsData,
                    borderColor: 'rgb(231, 76, 60)',
                    backgroundColor: 'rgba(231, 76, 60, 0.1)',
                    tension: 0.4
                }
            ]
        },
        options: {
            responsive: true,
            maintainAspectRatio: false,
            plugins: {
                legend: {
                    position: 'top',
                }
            },
            scales: {
                y: {
                    beginAtZero: true,
                    ticks: {
                        stepSize: 1
                    }
                }
            }
        }
    });
}

/**
 * Gráfica de distribución por grado
 */
function generateGradeChart() {
    const canvas = document.getElementById('gradeChart');
    if (!canvas) return;
    
    const ctx = canvas.getContext('2d');
    
    // Destruir gráfica existente
    if (gradeChartInstance) {
        gradeChartInstance.destroy();
    }
    
    // Contar entradas por grado
    const gradeData = {
        'parvulos': 0,
        'pre-jardin': 0,
        'jardin': 0,
        'transicion': 0
    };
    
    allMovements
        .filter(m => m.type === 'entry')
        .forEach(m => {
            if (gradeData.hasOwnProperty(m.grade)) {
                gradeData[m.grade]++;
            }
        });
    
    gradeChartInstance = new Chart(ctx, {
        type: 'pie',
        data: {
            labels: ['Párvulos', 'Pre-Jardín', 'Jardín', 'Transición'],
            datasets: [{
                data: [
                    gradeData['parvulos'],
                    gradeData['pre-jardin'],
                    gradeData['jardin'],
                    gradeData['transicion']
                ],
                backgroundColor: [
                    'rgba(255, 158, 205, 0.8)',
                    'rgba(155, 126, 222, 0.8)',
                    'rgba(255, 179, 102, 0.8)',
                    'rgba(93, 173, 226, 0.8)'
                ],
                borderColor: [
                    'rgb(255, 158, 205)',
                    'rgb(155, 126, 222)',
                    'rgb(255, 179, 102)',
                    'rgb(93, 173, 226)'
                ],
                borderWidth: 2
            }]
        },
        options: {
            responsive: true,
            maintainAspectRatio: false,
            plugins: {
                legend: {
                    position: 'bottom',
                }
            }
        }
    });
}

/**
 * Renderiza la tabla de actividad
 */
function renderActivity() {
    const tbody = document.getElementById('activityTable');
    if (!tbody) return;
    
    if (allMovements.length === 0) {
        tbody.innerHTML = `
            <tr>
                <td colspan="5" class="text-center">
                    <i class="fas fa-info-circle"></i>
                    No hay movimientos registrados
                </td>
            </tr>
        `;
        return;
    }
    
    // Ordenar por fecha descendente
    const sorted = [...allMovements].sort((a, b) => 
        new Date(b.timestamp) - new Date(a.timestamp)
    );
    
    // Mostrar primeros 50
    const limited = sorted.slice(0, 50);
    
    tbody.innerHTML = limited.map(m => `
        <tr>
            <td>
                <i class="fas fa-calendar"></i> ${formatDate(m.timestamp)}<br>
                <small><i class="fas fa-clock"></i> ${formatTime(m.timestamp)}</small>
            </td>
            <td>
                <strong>${m.first_name} ${m.last_name}</strong><br>
                <small class="text-muted">${m.student_code}</small>
            </td>
            <td>${getGradeBadge(m.grade)}</td>
            <td>${getMovementBadge(m.type)}</td>
            <td>${m.guardian_name || '-'}</td>
        </tr>
    `).join('');
}

/**
 * Filtrar actividad por tipo
 */
function filterActivity() {
    const typeFilter = document.getElementById('typeFilter');
    if (!typeFilter) return;
    
    const type = typeFilter.value;
    
    const tbody = document.getElementById('activityTable');
    if (!tbody) return;
    
    let filtered = [...allMovements];
    
    if (type) {
        filtered = filtered.filter(m => m.type === type);
    }
    
    if (filtered.length === 0) {
        tbody.innerHTML = `
            <tr>
                <td colspan="5" class="text-center">
                    <i class="fas fa-info-circle"></i>
                    No hay movimientos de este tipo
                </td>
            </tr>
        `;
        return;
    }
    
    // Ordenar por fecha descendente
    const sorted = filtered.sort((a, b) => 
        new Date(b.timestamp) - new Date(a.timestamp)
    );
    
    // Mostrar primeros 50
    const limited = sorted.slice(0, 50);
    
    tbody.innerHTML = limited.map(m => `
        <tr>
            <td>
                <i class="fas fa-calendar"></i> ${formatDate(m.timestamp)}<br>
                <small><i class="fas fa-clock"></i> ${formatTime(m.timestamp)}</small>
            </td>
            <td>
                <strong>${m.first_name} ${m.last_name}</strong><br>
                <small class="text-muted">${m.student_code}</small>
            </td>
            <td>${getGradeBadge(m.grade)}</td>
            <td>${getMovementBadge(m.type)}</td>
            <td>${m.guardian_name || '-'}</td>
        </tr>
    `).join('');
}

/**
 * Exportar reporte
 */
function exportReport() {
    showToast('Función de exportación en desarrollo', 'info');
}

/**
 * Imprimir reporte
 */
function printReport() {
    window.print();
}