// ADMIN DASHBOARD - LÓGICA DE CARGA Y GESTIÓN

// Verifica la autenticación y permisos del usuario cuando se carga el documento
document.addEventListener('DOMContentLoaded', async function() {
    // Verifica que el usuario tenga rol de administrador para continuar
    if (!requireRole([CONFIG.ROLES.ADMIN])) return;
    
    await loadAdminDashboard();
});

/**
 * Carga todos los componentes del dashboard administrativo
 * Obtiene los datos del usuario y ejecuta las funciones de carga en paralelo
 * @returns {Promise<void>}
 */
async function loadAdminDashboard() {
    const user = getUser();
    
    // Actualiza el elemento con el nombre completo del usuario autenticado
    document.getElementById('userName').textContent = user.full_name;
    
    // Ejecuta las cargas de estadísticas y movimientos simultáneamente
    await Promise.all([
        loadStatistics(),
        loadRecentMovements()
    ]);
}

/**
 * Obtiene y actualiza las estadísticas principales del dashboard
 * Consulta el total de estudiantes, movimientos diarios y usuarios activos
 * @returns {Promise<void>}
 */
async function loadStatistics() {
    try {
        // Consulta las estadísticas generales del sistema
        const dashboardResult = await getDashboardStats();
        
        if (dashboardResult.success && dashboardResult.data) {
            const stats = dashboardResult.data.data;
            
            // Actualiza las tarjetas con los datos obtenidos
            document.getElementById('totalStudents').textContent = stats.total_students || 0;
            document.getElementById('todayEntries').textContent = stats.today_movements?.entries || 0;
            document.getElementById('todayExits').textContent = stats.today_movements?.exits || 0;
        }
        
        // Obtiene el listado completo de usuarios del sistema
        const usersResult = await getAllUsers();
        
        if (usersResult.success && usersResult.data) {
            // Filtra y cuenta solo los usuarios con estado activo
            const activeUsers = usersResult.data.data.filter(u => u.active).length;
            document.getElementById('totalUsers').textContent = activeUsers;
        }
        
    } catch (error) {
        console.error('Error cargando estadísticas:', error);
        showToast('Error al cargar estadísticas', 'error');
    }
}

/**
 * Carga y muestra los movimientos registrados en el día actual
 * Actualiza la tabla con los últimos 10 movimientos y el contador correspondiente
 * @returns {Promise<void>}
 */
async function loadRecentMovements() {
    const tbody = document.getElementById('recentMovementsTable');
    
    try {
        // Obtiene los movimientos registrados en la fecha actual
        const result = await getTodayMovements();
        
        if (result.success && result.data) {
            const movements = result.data.data || [];
            
            // Actualiza el indicador de cantidad de movimientos
            document.getElementById('movementCount').textContent = 
                `${movements.length} movimientos hoy`;
            
            // Muestra mensaje cuando no existen movimientos registrados
            if (movements.length === 0) {
                tbody.innerHTML = `
                    <tr>
                        <td colspan="5" class="text-center">
                            <i class="fas fa-info-circle"></i>
                            No hay movimientos registrados hoy
                        </td>
                    </tr>
                `;
                return;
            }
            
            // Selecciona los últimos 10 movimientos para mostrar
            const recent = movements.slice(0, 10);
            
            // Genera las filas de la tabla con los datos de cada movimiento
            tbody.innerHTML = recent.map(m => `
                <tr>
                    <td>
                        <strong>${m.first_name} ${m.last_name}</strong><br>
                        <small class="text-muted">${m.student_code}</small>
                    </td>
                    <td>${getGradeBadge(m.grade)}</td>
                    <td>${getMovementBadge(m.type)}</td>
                    <td>
                        <i class="fas fa-clock"></i>
                        ${formatTime(m.timestamp)}
                    </td>
                    <td>${m.guardian_name || '-'}</td>
                </tr>
            `).join('');
            
        } else {
            // Muestra error cuando falla la obtención de datos
            tbody.innerHTML = `
                <tr>
                    <td colspan="5" class="text-center text-danger">
                        <i class="fas fa-exclamation-triangle"></i>
                        Error cargando movimientos
                    </td>
                </tr>
            `;
        }
        
    } catch (error) {
        console.error('Error cargando movimientos:', error);
        // Muestra mensaje de error en la tabla
        tbody.innerHTML = `
            <tr>
                <td colspan="5" class="text-center text-danger">
                    <i class="fas fa-exclamation-triangle"></i>
                    Error cargando movimientos
                </td>
            </tr>
        `;
    }
}