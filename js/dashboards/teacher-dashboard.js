// TEACHER DASHBOARD - LÓGICA DE MONITOREO DOCENTE

// Verifica la autenticación y permisos del usuario cuando se carga el documento
document.addEventListener('DOMContentLoaded', async function() {
    // Permite acceso solo a usuarios con rol de administrador o docente
    if (!requireRole([CONFIG.ROLES.ADMIN, CONFIG.ROLES.TEACHER])) return;
    
    await loadTeacherDashboard();
});

/**
 * Inicializa y carga todos los componentes del dashboard docente
 * Muestra información del usuario y ejecuta cargas simultáneas de datos
 * @returns {Promise<void>}
 */
async function loadTeacherDashboard() {
    const user = getUser();
    
    // Actualiza el elemento de la interfaz con el nombre completo del usuario
    document.getElementById('userName').textContent = user.full_name;
    
    // Ejecuta las cargas de estadísticas y estado de estudiantes en paralelo
    await Promise.all([
        loadStatistics(),
        loadStudentsStatus()
    ]);
}

/**
 * Obtiene y actualiza las estadísticas principales del dashboard docente
 * Consulta total de estudiantes, cantidad dentro de la institución y movimientos diarios
 * @returns {Promise<void>}
 */
async function loadStatistics() {
    try {
        const result = await getDashboardStats();
        
        if (result.success && result.data) {
            const stats = result.data.data;
            
            // Actualiza los contadores de la interfaz con los datos obtenidos
            document.getElementById('totalStudents').textContent = stats.total_students || 0;
            document.getElementById('studentsInside').textContent = stats.students_inside || 0;
            
            // Calcula el total de movimientos sumando entradas y salidas del día
            const totalMovements = (stats.today_movements?.entries || 0) + 
                                  (stats.today_movements?.exits || 0);
            document.getElementById('todayMovements').textContent = totalMovements;
        }
        
    } catch (error) {
        console.error('Error cargando estadísticas:', error);
        showToast('Error al cargar estadísticas', 'error');
    }
}

/**
 * Carga y muestra el estado actual de todos los estudiantes del sistema
 * Consulta la lista completa de estudiantes y sus últimos movimientos registrados
 * @returns {Promise<void>}
 */
async function loadStudentsStatus() {
    const tbody = document.getElementById('studentsStatusTable');
    
    try {
        // Obtiene el listado completo de estudiantes activos en el sistema
        const studentsResult = await getAllStudents();
        
        if (!studentsResult.success || !studentsResult.data) {
            throw new Error('Error obteniendo estudiantes');
        }
        
        const students = studentsResult.data.data || [];
        
        // Muestra mensaje cuando no hay estudiantes registrados en el sistema
        if (students.length === 0) {
            tbody.innerHTML = `
                <tr>
                    <td colspan="5" class="text-center">
                        <i class="fas fa-info-circle"></i>
                        No hay estudiantes registrados
                    </td>
                </tr>
            `;
            return;
        }
        
        // Consulta los movimientos registrados en el día actual
        const movementsResult = await getTodayMovements();
        const movements = movementsResult.success ? 
            (movementsResult.data.data || []) : [];
        
        // Crea un mapa para identificar el último movimiento de cada estudiante
        const lastMovements = {};
        movements.forEach(m => {
            // Asigna el movimiento más reciente para cada estudiante
            if (!lastMovements[m.student_id] || 
                new Date(m.timestamp) > new Date(lastMovements[m.student_id].timestamp)) {
                lastMovements[m.student_id] = m;
            }
        });
        
        // Genera las filas de la tabla con información de cada estudiante
        tbody.innerHTML = students.map(student => {
            const lastMovement = lastMovements[student.id];
            const isInside = lastMovement && lastMovement.type === 'entry';
            
            return `
                <tr>
                    <td>
                        <strong>${student.first_name} ${student.last_name}</strong><br>
                        <small class="text-muted">${student.student_code}</small>
                    </td>
                    <td>${getGradeBadge(student.grade)}</td>
                    <td>
                        ${isInside ? 
                            '<span class="badge badge-success"><i class="fas fa-check-circle"></i> Dentro</span>' :
                            '<span class="badge badge-secondary"><i class="fas fa-times-circle"></i> Fuera</span>'
                        }
                    </td>
                    <td>
                        ${lastMovement ? 
                            getMovementBadge(lastMovement.type) : 
                            '<span class="text-muted">Sin movimientos</span>'
                        }
                    </td>
                    <td>
                        ${lastMovement ? 
                            `<i class="fas fa-clock"></i> ${formatTime(lastMovement.timestamp)}` :
                            '-'
                        }
                    </td>
                </tr>
            `;
        }).join('');
        
    } catch (error) {
        console.error('Error cargando estado de estudiantes:', error);
        // Muestra mensaje de error en la tabla cuando falla la carga
        tbody.innerHTML = `
            <tr>
                <td colspan="5" class="text-center text-danger">
                    <i class="fas fa-exclamation-triangle"></i>
                    Error cargando estado de estudiantes
                </td>
            </tr>
        `;
    }
}