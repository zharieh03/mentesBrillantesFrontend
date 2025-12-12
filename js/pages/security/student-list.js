// ============================================
// LISTA DE ESTUDIANTES - SOLO LECTURA (SECURITY)
// ============================================

let allStudents = [];

// Verificar permisos y cargar datos
document.addEventListener('DOMContentLoaded', async function() {
    // Todos pueden acceder
    if (!requireRole([CONFIG.ROLES.ADMIN, CONFIG.ROLES.TEACHER, CONFIG.ROLES.SECURITY])) return;
    
    const user = getUser();
    document.getElementById('userName').textContent = user.full_name;
    
    // Actualizar badge de rol
    const roleBadge = document.getElementById('roleBadge');
    if (user.role_id === CONFIG.ROLES.ADMIN) {
        roleBadge.textContent = 'Administrador';
        roleBadge.className = 'role-badge badge-danger';
    } else if (user.role_id === CONFIG.ROLES.TEACHER) {
        roleBadge.textContent = 'Docente';
        roleBadge.className = 'role-badge badge-success';
    } else {
        roleBadge.textContent = 'Portería';
        roleBadge.className = 'role-badge badge-warning';
    }
    
    // Por defecto mostrar solo activos
    document.getElementById('statusFilter').value = 'active';
    
    await loadStudents();
    setupFilters();
});

/**
 * Volver al dashboard
 */
function goBack() {
    redirectToDashboard();
}

/**
 * Carga todos los estudiantes
 */
async function loadStudents() {
    const tbody = document.getElementById('studentsTable');
    
    try {
        const result = await getAllStudents();
        
        if (result.success && result.data) {
            allStudents = result.data.data || [];
            applyFilters(); // Aplicar filtros por defecto
            updateStats();
        } else {
            tbody.innerHTML = `
                <tr>
                    <td colspan="6" class="text-center text-danger">
                        <i class="fas fa-exclamation-triangle"></i>
                        Error cargando estudiantes
                    </td>
                </tr>
            `;
        }
        
    } catch (error) {
        console.error('Error cargando estudiantes:', error);
        tbody.innerHTML = `
            <tr>
                <td colspan="6" class="text-center text-danger">
                    <i class="fas fa-exclamation-triangle"></i>
                    Error cargando estudiantes
                </td>
            </tr>
        `;
    }
}

/**
 * Renderiza la tabla de estudiantes (solo lectura)
 */
function renderStudents(students) {
    const tbody = document.getElementById('studentsTable');
    
    if (students.length === 0) {
        tbody.innerHTML = `
            <tr>
                <td colspan="6" class="text-center">
                    <i class="fas fa-info-circle"></i>
                    No se encontraron estudiantes
                </td>
            </tr>
        `;
        return;
    }
    
    tbody.innerHTML = students.map(s => `
        <tr>
            <td><span class="badge badge-info">${s.student_code}</span></td>
            <td>
                <strong>${s.first_name} ${s.last_name}</strong>
            </td>
            <td>${getGradeBadge(s.grade)}</td>
            <td>${s.guardian_name}</td>
            <td>${formatPhone(s.guardian_phone)}</td>
            <td>
                ${s.active ? 
                    '<span class="badge badge-success"><i class="fas fa-check-circle"></i> Activo</span>' :
                    '<span class="badge badge-secondary"><i class="fas fa-times-circle"></i> Inactivo</span>'
                }
            </td>
        </tr>
    `).join('');
}

/**
 * Actualiza las estadísticas
 */
function updateStats() {
    const active = allStudents.filter(s => s.active).length;
    
    document.getElementById('totalCount').textContent = allStudents.length;
    document.getElementById('activeCount').textContent = active;
}

/**
 * Configura los filtros
 */
function setupFilters() {
    const searchInput = document.getElementById('searchInput');
    const gradeFilter = document.getElementById('gradeFilter');
    const statusFilter = document.getElementById('statusFilter');
    
    let searchTimeout;
    
    searchInput.addEventListener('input', function() {
        clearTimeout(searchTimeout);
        searchTimeout = setTimeout(applyFilters, 300);
    });
    
    gradeFilter.addEventListener('change', applyFilters);
    statusFilter.addEventListener('change', applyFilters);
}

/**
 * Aplica los filtros
 */
function applyFilters() {
    const searchTerm = document.getElementById('searchInput').value.toLowerCase();
    const gradeFilter = document.getElementById('gradeFilter').value;
    const statusFilter = document.getElementById('statusFilter').value;
    
    let filtered = allStudents;
    
    // Filtro de búsqueda
    if (searchTerm) {
        filtered = filtered.filter(s => 
            s.first_name.toLowerCase().includes(searchTerm) ||
            s.last_name.toLowerCase().includes(searchTerm) ||
            s.student_code.toLowerCase().includes(searchTerm) ||
            s.guardian_name.toLowerCase().includes(searchTerm)
        );
    }
    
    // Filtro de grado
    if (gradeFilter) {
        filtered = filtered.filter(s => s.grade === gradeFilter);
    }
    
    // Filtro de estado
    if (statusFilter === 'active') {
        filtered = filtered.filter(s => s.active);
    } else if (statusFilter === 'inactive') {
        filtered = filtered.filter(s => !s.active);
    }
    
    renderStudents(filtered);
}