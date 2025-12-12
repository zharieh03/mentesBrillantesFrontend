// ============================================
// ADMIN DASHBOARD - LÓGICA
// ============================================

// Verificar autenticación y permisos al cargar
document.addEventListener('DOMContentLoaded', async function() {
    // Solo Admin puede acceder
    if (!requireRole([CONFIG.ROLES.ADMIN])) return;
    
    await loadAdminDashboard();
});

/**
 * Carga todos los datos del dashboard admin
 */
async function loadAdminDashboard() {
    const user = getUser();
    
    // Mostrar nombre del usuario
    document.getElementById('userName').textContent = user.full_name;
    
    // Cargar estadísticas en paralelo
    await Promise.all([
        loadStatistics(),
        loadRecentMovements()
    ]);
}

/**
 * Carga las estadísticas del dashboard
 */
async function loadStatistics() {
    try {
        // Obtener estadísticas del dashboard
        const dashboardResult = await getDashboardStats();
        
        if (dashboardResult.success && dashboardResult.data) {
            const stats = dashboardResult.data.data;
            
            // Actualizar cards de estudiantes y movimientos
            document.getElementById('totalStudents').textContent = stats.total_students || 0;
            document.getElementById('todayEntries').textContent = stats.today_movements?.entries || 0;
            document.getElementById('todayExits').textContent = stats.today_movements?.exits || 0;
        }
        
        // Obtener total de usuarios
        const usersResult = await getAllUsers();
        
        if (usersResult.success && usersResult.data) {
            const activeUsers = usersResult.data.data.filter(u => u.active).length;
            document.getElementById('totalUsers').textContent = activeUsers;
        }
        
    } catch (error) {
        console.error('Error cargando estadísticas:', error);
        showToast('Error al cargar estadísticas', 'error');
    }
}

/**
 * Carga los movimientos recientes del día
 */
async function loadRecentMovements() {
    const tbody = document.getElementById('recentMovementsTable');
    
    try {
        const result = await getTodayMovements();
        
        if (result.success && result.data) {
            const movements = result.data.data || [];
            
            // Actualizar contador
            document.getElementById('movementCount').textContent = 
                `${movements.length} movimientos hoy`;
            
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
            
            // Mostrar los últimos 10 movimientos
            const recent = movements.slice(0, 10);
            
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