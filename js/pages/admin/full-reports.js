// ============================================
// REPORTES COMPLETOS (SOLO ADMIN)
// ============================================

let allMovements = [];
let movementsChart = null;
let gradeChart = null;

// Verificar permisos y cargar datos
document.addEventListener('DOMContentLoaded', async function() {
    // Solo Admin puede acceder
    if (!requireRole([CONFIG.ROLES.ADMIN])) return;
    
    const user = getUser();
    document.getElementById('userName').textContent = user.full_name;
    
    // Establecer fecha por defecto (este mes)
    const today = new Date();
    const firstDay = new Date(today.getFullYear(), today.getMonth(), 1);
    
    document.getElementById('startDate').valueAsDate = firstDay;
    document.getElementById('endDate').valueAsDate = today;
    
    await loadReports();
});

/**
 * Volver al dashboard
 */
function goBack() {
    redirectToDashboard();
}

/**
 * Cambia el período seleccionado
 */
function changePeriod() {
    const period = document.getElementById('periodSelector').value;
    const customRange = document.getElementById('customDateRange');
    
    if (period === 'custom') {
        customRange.style.display = 'flex';
        return;
    } else {
        customRange.style.display = 'none';
    }
    
    const today = new Date();
    let startDate, endDate = today;
    
    switch(period) {
        case 'today':
            startDate = today;
            break;
        case 'week':
            startDate = new Date(today);
            startDate.setDate(today.getDate() - 7);
            break;
        case 'month':
            startDate = new Date(today.getFullYear(), today.getMonth(), 1);
            break;
    }
    
    document.getElementById('startDate').valueAsDate = startDate;
    document.getElementById('endDate').valueAsDate = endDate;
    
    loadReports();
}

/**
 * Aplica rango personalizado
 */
function applyCustomRange() {
    const startDate = document.getElementById('startDate').value;
    const endDate = document.getElementById('endDate').value;
    
    if (!startDate || !endDate) {
        showToast('Selecciona ambas fechas', 'warning');
        return;
    }
    
    if (new Date(startDate) > new Date(endDate)) {
        showToast('La fecha inicial debe ser menor a la final', 'error');
        return;
    }
    
    loadReports();
}

/**
 * Carga todos los reportes
 */
async function loadReports() {
    const startDate = document.getElementById('startDate').value;
    const endDate = document.getElementById('endDate').value;
    
    try {
        // Cargar movimientos del rango
        const movementsResult = await getMovementsByRange(startDate, endDate);
        
        if (movementsResult.success && movementsResult.data) {
            allMovements = movementsResult.data.data || [];
        } else {
            allMovements = [];
        }
        
        // Cargar estadísticas generales
        await Promise.all([
            loadGeneralStats(),
            loadGradeStats(),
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
 * Carga estadísticas generales
 */
async function loadGeneralStats() {
    try {
        const result = await getDashboardStats();
        
        if (result.success && result.data) {
            const stats = result.data.data;
            
            document.getElementById('totalStudents').textContent = stats.total_students || 0;
            
            const entries = allMovements.filter(m => m.type === 'entry').length;
            const exits = allMovements.filter(m => m.type === 'exit').length;
            
            document.getElementById('totalEntries').textContent = entries;
            document.getElementById('totalExits').textContent = exits;
            
            // Calcular tasa de asistencia (entradas / total estudiantes * días)
            const days = Math.ceil((new Date(document.getElementById('endDate').value) - 
                                   new Date(document.getElementById('startDate').value)) / 
                                   (1000 * 60 * 60 * 24)) + 1;
            
            const expectedAttendance = stats.total_students * days;
            const actualAttendance = entries;
            const rate = expectedAttendance > 0 ? 
                Math.round((actualAttendance / expectedAttendance) * 100) : 0;
            
            document.getElementById('attendanceRate').textContent = rate + '%';
        }
        
    } catch (error) {
        console.error('Error cargando estadísticas generales:', error);
    }
}

/**
 * Carga estadísticas por grado
 */
async function loadGradeStats() {
    const tbody = document.getElementById('gradeStatsTable');
    
    try {
        const studentsResult = await getAllStudents();
        
        if (!studentsResult.success || !studentsResult.data) {
            throw new Error('Error obteniendo estudiantes');
        }
        
        const students = studentsResult.data.data || [];
        const grades = ['parvulos', 'jardin', 'pre-jardin', 'transicion'];
        
        const days = Math.ceil((new Date(document.getElementById('endDate').value) - 
                               new Date(document.getElementById('startDate').value)) / 
                               (1000 * 60 * 60 * 24)) + 1;
        
        tbody.innerHTML = grades.map(grade => {
            const gradeStudents = students.filter(s => s.grade === grade && s.active);
            const gradeMovements = allMovements.filter(m => m.grade === grade);
            
            const entries = gradeMovements.filter(m => m.type === 'entry').length;
            const exits = gradeMovements.filter(m => m.type === 'exit').length;
            const avgDaily = gradeStudents.length > 0 ? 
                Math.round(entries / days * 10) / 10 : 0;
            
            const expectedAttendance = gradeStudents.length * days;
            const rate = expectedAttendance > 0 ? 
                Math.round((entries / expectedAttendance) * 100) : 0;
            
            return `
                <tr>
                    <td>${getGradeBadge(grade)}</td>
                    <td><strong>${gradeStudents.length}</strong></td>
                    <td><span class="badge badge-success">${entries}</span></td>
                    <td><span class="badge badge-danger">${exits}</span></td>
                    <td>${avgDaily}</td>
                    <td>
                        <div class="progress-bar">
                            <div class="progress-fill" style="width: ${rate}%"></div>
                            <span>${rate}%</span>
                        </div>
                    </td>
                </tr>
            `;
        }).join('');
        
    } catch (error) {
        console.error('Error cargando estadísticas por grado:', error);
        tbody.innerHTML = `
            <tr>
                <td colspan="6" class="text-center text-danger">
                    Error cargando estadísticas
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
    const ctx = document.getElementById('movementsChart');
    
    if (movementsChart) {
        movementsChart.destroy();
    }
    
    // Agrupar movimientos por día
    const movementsByDay = {};
    
    allMovements.forEach(m => {
        const date = m.timestamp.split(' ')[0];
        if (!movementsByDay[date]) {
            movementsByDay[date] = { entries: 0, exits: 0 };
        }
        if (m.type === 'entry') {
            movementsByDay[date].entries++;
        } else {
            movementsByDay[date].exits++;
        }
    });
    
    const dates = Object.keys(movementsByDay).sort();
    const entries = dates.map(d => movementsByDay[d].entries);
    const exits = dates.map(d => movementsByDay[d].exits);
    
    movementsChart = new Chart(ctx, {
        type: 'line',
        data: {
            labels: dates.map(d => formatDate(d)),
            datasets: [
                {
                    label: 'Entradas',
                    data: entries,
                    borderColor: '#10b981',
                    backgroundColor: 'rgba(16, 185, 129, 0.1)',
                    tension: 0.4
                },
                {
                    label: 'Salidas',
                    data: exits,
                    borderColor: '#ef4444',
                    backgroundColor: 'rgba(239, 68, 68, 0.1)',
                    tension: 0.4
                }
            ]
        },
        options: {
            responsive: true,
            maintainAspectRatio: true,
            plugins: {
                legend: {
                    position: 'top',
                }
            }
        }
    });
}

/**
 * Gráfica de distribución por grado
 */
async function generateGradeChart() {
    const ctx = document.getElementById('gradeChart');
    
    if (gradeChart) {
        gradeChart.destroy();
    }
    
    const grades = ['parvulos', 'jardin', 'pre-jardin', 'transicion'];
    const data = grades.map(grade => {
        return allMovements.filter(m => m.grade === grade && m.type === 'entry').length;
    });
    
    gradeChart = new Chart(ctx, {
        type: 'doughnut',
        data: {
            labels: grades.map(g => CONFIG.GRADE_NAMES[g]),
            datasets: [{
                data: data,
                backgroundColor: [
                    '#FFB6C1',
                    '#87CEEB',
                    '#98D8C8',
                    '#F7DC6F'
                ]
            }]
        },
        options: {
            responsive: true,
            maintainAspectRatio: true,
            plugins: {
                legend: {
                    position: 'right'
                }
            }
        }
    });
}

/**
 * Renderiza la tabla de actividad
 */
function renderActivity() {
    filterActivity();
}

/**
 * Filtra la actividad
 */
function filterActivity() {
    const tbody = document.getElementById('activityTable');
    const typeFilter = document.getElementById('typeFilter').value;
    const gradeFilter = document.getElementById('activityGradeFilter').value;
    
    let filtered = [...allMovements];
    
    if (typeFilter) {
        filtered = filtered.filter(m => m.type === typeFilter);
    }
    
    if (gradeFilter) {
        filtered = filtered.filter(m => m.grade === gradeFilter);
    }
    
    if (filtered.length === 0) {
        tbody.innerHTML = `
            <tr>
                <td colspan="6" class="text-center">
                    <i class="fas fa-info-circle"></i>
                    No hay movimientos para mostrar
                </td>
            </tr>
        `;
        return;
    }
    
    // Ordenar por fecha descendente
    filtered.sort((a, b) => new Date(b.timestamp) - new Date(a.timestamp));
    
    // Mostrar primeros 50
    const limited = filtered.slice(0, 50);
    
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
            <td>
                <small class="text-muted">${m.registered_by_name}</small>
            </td>
        </tr>
    `).join('');
}

/**
 * Exporta el reporte (placeholder)
 */
function exportReport() {
    showToast('Funcionalidad de exportación en desarrollo', 'info');
}

/**
 * Imprime el reporte
 */
function printReport() {
    window.print();
}