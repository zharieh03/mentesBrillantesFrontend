// ============================================
// TEACHER DASHBOARD - LÓGICA
// ============================================

// Verificar autenticación y permisos al cargar
document.addEventListener('DOMContentLoaded', async function() {
    // Admin y Teacher pueden acceder
    if (!requireRole([CONFIG.ROLES.ADMIN, CONFIG.ROLES.TEACHER])) return;
    
    await loadTeacherDashboard();
});

/**
 * Carga todos los datos del dashboard docente
 */
async function loadTeacherDashboard() {
    const user = getUser();
    
    // Mostrar nombre del usuario
    document.getElementById('userName').textContent = user.full_name;
    
    // Cargar estadísticas y estado de estudiantes
    await Promise.all([
        loadStatistics(),
        loadStudentsStatus()
    ]);
}

/**
 * Carga las estadísticas del dashboard
 */
async function loadStatistics() {
    try {
        const result = await getDashboardStats();
        
        if (result.success && result.data) {
            const stats = result.data.data;
            
            // Actualizar cards
            document.getElementById('totalStudents').textContent = stats.total_students || 0;
            document.getElementById('studentsInside').textContent = stats.students_inside || 0;
            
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
 * Carga el estado actual de todos los estudiantes
 */
async function loadStudentsStatus() {
    const tbody = document.getElementById('studentsStatusTable');
    
    try {
        // Obtener todos los estudiantes
        const studentsResult = await getAllStudents();
        
        if (!studentsResult.success || !studentsResult.data) {
            throw new Error('Error obteniendo estudiantes');
        }
        
        const students = studentsResult.data.data || [];
        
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
        
        // Obtener movimientos de hoy
        const movementsResult = await getTodayMovements();
        const movements = movementsResult.success ? 
            (movementsResult.data.data || []) : [];
        
        // Crear un mapa de último movimiento por estudiante
        const lastMovements = {};
        movements.forEach(m => {
            if (!lastMovements[m.student_id] || 
                new Date(m.timestamp) > new Date(lastMovements[m.student_id].timestamp)) {
                lastMovements[m.student_id] = m;
            }
        });
        
        // Generar filas de la tabla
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