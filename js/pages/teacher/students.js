// ============================================
// GESTIÓN DE ESTUDIANTES (ADMIN + TEACHER)
// ============================================

let allStudents = [];
let editingStudentId = null;

// Verificar permisos y cargar datos
document.addEventListener('DOMContentLoaded', async function() {
    console.log('🚀 Inicializando gestión de estudiantes...');
    
    // Admin y Teacher pueden acceder
    if (!requireRole([CONFIG.ROLES.ADMIN, CONFIG.ROLES.TEACHER])) return;
    
    const user = getUser();
    document.getElementById('userName').textContent = user.full_name;
    
    // Actualizar badge de rol
    const roleBadge = document.getElementById('roleBadge');
    if (user.role_id === CONFIG.ROLES.ADMIN) {
        roleBadge.textContent = 'Administrador';
        roleBadge.className = 'role-badge badge-danger';
    } else {
        roleBadge.textContent = 'Docente';
        roleBadge.className = 'role-badge badge-success';
    }
    
    await loadStudents();
    setupFilters();
    
    console.log('✅ Gestión de estudiantes inicializada');
});

/**
 * Volver al dashboard
 */
function goBack() {
    redirectToDashboard();
}

/**
 * Carga todos los estudiantes (INCLUYENDO INACTIVOS)
 */
async function loadStudents() {
    const tbody = document.getElementById('studentsTable');
    
    console.log('📋 Cargando estudiantes...');
    
    // Mostrar indicador de carga
    tbody.innerHTML = `
        <tr>
            <td colspan="7" class="text-center">
                <i class="fas fa-spinner fa-spin"></i>
                Cargando estudiantes...
            </td>
        </tr>
    `;
    
    try {
        const result = await getAllStudents(true);
        
        console.log('📊 Respuesta de estudiantes:', result);
        
        if (result.success && result.data) {
            allStudents = result.data.data || [];
            
            console.log(`✅ ${allStudents.length} estudiantes cargados (Total)`);
            
            const activos = allStudents.filter(s => s.active === true || s.active === 1).length;
            const inactivos = allStudents.filter(s => s.active === false || s.active === 0).length;
            console.log(`   📊 Activos: ${activos} | Inactivos: ${inactivos}`);
            
            applyFilters();
            updateStats();
        } else {
            console.error('❌ Error en respuesta:', result);
            tbody.innerHTML = `
                <tr>
                    <td colspan="7" class="text-center text-danger">
                        <i class="fas fa-exclamation-triangle"></i>
                        Error cargando estudiantes
                    </td>
                </tr>
            `;
            showToast('❌ Error al cargar estudiantes', 'error');
        }
        
    } catch (error) {
        console.error('❌ Error cargando estudiantes:', error);
        tbody.innerHTML = `
            <tr>
                <td colspan="7" class="text-center text-danger">
                    <i class="fas fa-exclamation-triangle"></i>
                    Error cargando estudiantes
                </td>
            </tr>
        `;
        showToast('❌ Error de conexión al cargar estudiantes', 'error');
    }
}

/**
 * Renderiza la tabla de estudiantes
 */
function renderStudents(students) {
    const tbody = document.getElementById('studentsTable');
    
    if (students.length === 0) {
        tbody.innerHTML = `
            <tr>
                <td colspan="7" class="text-center">
                    <i class="fas fa-info-circle"></i>
                    No se encontraron estudiantes con los filtros aplicados
                </td>
            </tr>
        `;
        return;
    }
    
    console.log(`🎨 Renderizando ${students.length} estudiantes en la tabla`);
    
    tbody.innerHTML = students.map(s => `
        <tr>
            <td><span class="badge badge-info">${s.student_code}</span></td>
            <td>
                <strong>${s.first_name} ${s.last_name}</strong>
            </td>
            <td>${getGradeBadge(s.grade)}</td>
            <td>${s.guardian_name || '-'}</td>
            <td>${s.guardian_phone ? formatPhone(s.guardian_phone) : '-'}</td>
            <td>
                ${(s.active === true || s.active === 1) ? 
                    '<span class="badge badge-success">Activo</span>' :
                    '<span class="badge badge-secondary">Inactivo</span>'
                }
            </td>
            <td class="actions">
                <button 
                    onclick="viewStudent(${s.id})" 
                    class="btn btn-sm btn-info"
                    title="Ver detalles"
                >
                    <i class="fas fa-eye"></i>
                </button>
                <button 
                    onclick="editStudent(${s.id})" 
                    class="btn btn-sm btn-primary"
                    title="Editar"
                >
                    <i class="fas fa-edit"></i>
                </button>
                <button 
                    onclick="handleToggleStudent(${s.id}, ${s.active ? 'true' : 'false'})" 
                    class="btn btn-sm ${(s.active === true || s.active === 1) ? 'btn-warning' : 'btn-success'}"
                    title="${(s.active === true || s.active === 1) ? 'Desactivar' : 'Activar'}"
                >
                    <i class="fas fa-${(s.active === true || s.active === 1) ? 'ban' : 'check'}"></i>
                </button>
                <button 
                    onclick="handleDeleteStudent(${s.id}, '${s.student_code}', '${s.first_name} ${s.last_name}')" 
                    class="btn btn-sm btn-danger"
                    title="Eliminar permanentemente"
                >
                    <i class="fas fa-trash"></i>
                </button>
            </td>
        </tr>
    `).join('');
}

/**
 * Actualiza las estadísticas
 */
function updateStats() {
    const active = allStudents.filter(s => s.active === true || s.active === 1).length;
    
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
    
    gradeFilter.addEventListener('change', function() {
        console.log('🔄 Filtro de grado cambiado a:', this.value);
        applyFilters();
    });
    
    statusFilter.addEventListener('change', function() {
        console.log('🔄 Filtro de estado cambiado a:', this.value);
        applyFilters();
    });
}

/**
 * Aplica los filtros
 */
function applyFilters() {
    const searchTerm = document.getElementById('searchInput').value.toLowerCase();
    const gradeFilter = document.getElementById('gradeFilter').value;
    const statusFilter = document.getElementById('statusFilter').value;
    
    console.log('🔍 Aplicando filtros:', {
        busqueda: searchTerm || '(ninguna)',
        grado: gradeFilter || '(todos)',
        estado: statusFilter || '(todos)'
    });
    
    let filtered = [...allStudents];
    
    console.log(`📊 Estudiantes antes de filtrar: ${filtered.length}`);
    
    // Filtro de búsqueda
    if (searchTerm) {
        filtered = filtered.filter(s => 
            s.first_name.toLowerCase().includes(searchTerm) ||
            s.last_name.toLowerCase().includes(searchTerm) ||
            s.student_code.toLowerCase().includes(searchTerm) ||
            (s.guardian_name && s.guardian_name.toLowerCase().includes(searchTerm))
        );
        console.log(`   ✅ Después de filtro de búsqueda: ${filtered.length}`);
    }
    
    // Filtro de grado
    if (gradeFilter) {
        filtered = filtered.filter(s => s.grade === gradeFilter);
        console.log(`   ✅ Después de filtro de grado: ${filtered.length}`);
    }
    
    // Filtro de estado
    if (statusFilter === 'active') {
        filtered = filtered.filter(s => s.active == true || s.active === 1);
        console.log(`   ✅ Después de filtro activos: ${filtered.length}`);
    } else if (statusFilter === 'inactive') {
        filtered = filtered.filter(s => s.active == false || s.active === 0);
        console.log(`   ✅ Después de filtro inactivos: ${filtered.length}`);
    }
    
    console.log(`📊 Estudiantes después de todos los filtros: ${filtered.length}`);
    
    renderStudents(filtered);
}

/**
 * Abre el modal para crear estudiante
 */
function openCreateStudentModal() {
    editingStudentId = null;
    
    document.getElementById('modalTitle').innerHTML = '<i class="fas fa-user-plus"></i> Agregar Estudiante';
    document.getElementById('studentForm').reset();
    
    document.getElementById('studentModal').classList.add('active');
    
    // Toast informativo
    showToast('📝 Completa el formulario para crear un nuevo estudiante', 'info');
}

/**
 * Ver detalles del estudiante
 */
function viewStudent(studentId) {
    const student = allStudents.find(s => s.id === studentId);
    
    if (!student) {
        showToast('❌ Estudiante no encontrado', 'error');
        return;
    }
    
    const details = `
Código: ${student.student_code}
Nombre: ${student.first_name} ${student.last_name}
Grado: ${CONFIG.GRADE_NAMES[student.grade]}

Acudiente: ${student.guardian_name || '-'}
Teléfono: ${student.guardian_phone ? formatPhone(student.guardian_phone) : '-'}
${student.guardian_address ? 'Dirección: ' + student.guardian_address : ''}

Estado: ${(student.active === true || student.active === 1) ? 'Activo' : 'Inactivo'}
Registrado: ${formatDate(student.created_at)}
    `;
    
    alert(details);
    showToast(`👁️ Viendo detalles de ${student.first_name} ${student.last_name}`, 'info');
}

/**
 * Edita un estudiante
 */
function editStudent(studentId) {
    const student = allStudents.find(s => s.id === studentId);
    
    if (!student) {
        showToast('❌ Estudiante no encontrado', 'error');
        return;
    }
    
    editingStudentId = studentId;
    
    document.getElementById('modalTitle').innerHTML = '<i class="fas fa-edit"></i> Editar Estudiante';
    document.getElementById('studentCode').value = student.student_code;
    document.getElementById('firstName').value = student.first_name;
    document.getElementById('lastName').value = student.last_name;
    document.getElementById('grade').value = student.grade;
    document.getElementById('guardianName').value = student.guardian_name || '';
    document.getElementById('guardianPhone').value = student.guardian_phone || '';
    document.getElementById('guardianAddress').value = student.guardian_address || '';
    
    document.getElementById('studentModal').classList.add('active');
    
    showToast(`✏️ Editando: ${student.first_name} ${student.last_name}`, 'info');
}

/**
 * Cierra el modal
 */
function closeStudentModal() {
    document.getElementById('studentModal').classList.remove('active');
    document.getElementById('studentForm').reset();
    editingStudentId = null;
}

/**
 * Guarda el estudiante (crear o editar)
 */
async function saveStudent(event) {
    event.preventDefault();
    
    const data = {
        student_code: document.getElementById('studentCode').value.trim().toUpperCase(),
        first_name: document.getElementById('firstName').value.trim(),
        last_name: document.getElementById('lastName').value.trim(),
        grade: document.getElementById('grade').value,
        guardian_name: document.getElementById('guardianName').value.trim() || null,
        guardian_phone: document.getElementById('guardianPhone').value.trim() || null,
        guardian_address: document.getElementById('guardianAddress').value.trim() || null
    };
    
    console.log('💾 Guardando estudiante:', data);
    
    // Mostrar toast de procesamiento
    showToast('⏳ Guardando estudiante...', 'info');
    
    try {
        let result;
        
        if (editingStudentId) {
            result = await updateStudent(editingStudentId, data);
        } else {
            result = await createStudent(data);
        }
        
        console.log('📊 Respuesta:', result);
        
        if (result.success) {
            const studentName = `${data.first_name} ${data.last_name}`;
            
            if (editingStudentId) {
                showToast(`✅ ${studentName} actualizado exitosamente`, 'success');
                console.log(`✅ Estudiante ${studentName} actualizado`);
            } else {
                showToast(`✅ ${studentName} (${data.student_code}) creado exitosamente`, 'success');
                console.log(`✅ Estudiante ${studentName} creado`);
            }
            
            closeStudentModal();
            await loadStudents();
        } else {
            console.error('❌ Error:', result);
            showToast(`❌ Error: ${result.error || 'No se pudo guardar el estudiante'}`, 'error');
        }
        
    } catch (error) {
        console.error('❌ Error guardando estudiante:', error);
        showToast('❌ Error de conexión al guardar estudiante', 'error');
    }
}

/**
 * Activa o desactiva un estudiante
 */
async function handleToggleStudent(studentId, currentStatus) {
    const student = allStudents.find(s => s.id === studentId);
    if (!student) {
        showToast('❌ Estudiante no encontrado', 'error');
        return;
    }
    
    const action = currentStatus === 'true' ? 'desactivar' : 'activar';
    const studentName = `${student.first_name} ${student.last_name}`;
    
    if (!confirm(`¿Estás seguro de ${action} a ${studentName}?`)) {
        showToast('❌ Acción cancelada', 'warning');
        return;
    }
    
    console.log(`🔄 ${action} estudiante:`, studentName);
    
    // Mostrar toast de procesamiento
    showToast(`⏳ ${action === 'desactivar' ? 'Desactivando' : 'Activando'} a ${studentName}...`, 'info');
    
    try {
        const result = await toggleStudentStatus(studentId);
        
        console.log('📊 Respuesta:', result);
        
        if (result.success) {
            const emoji = action === 'activar' ? '✅' : '⚠️';
            showToast(`${emoji} ${studentName} ${action}do exitosamente`, 'success');
            console.log(`✅ Estudiante ${studentName} ${action}do`);
            await loadStudents();
        } else {
            console.error('❌ Error:', result);
            showToast(`❌ Error al ${action}: ${result.error || 'Operación fallida'}`, 'error');
        }
        
    } catch (error) {
        console.error('❌ Error cambiando estado:', error);
        showToast(`❌ Error de conexión al ${action} estudiante`, 'error');
    }
}

/**
 * Elimina un estudiante permanentemente
 */
async function handleDeleteStudent(studentId, studentCode, studentName) {
    // Primera confirmación
    const confirmFirst = confirm(
        `⚠️ ADVERTENCIA: Estás a punto de ELIMINAR PERMANENTEMENTE al estudiante:\n\n` +
        `Código: ${studentCode}\n` +
        `Nombre: ${studentName}\n\n` +
        `Esta acción NO se puede deshacer.\n\n` +
        `Si solo quieres desactivar el estudiante temporalmente, usa el botón de desactivar en su lugar.\n\n` +
        `¿Estás seguro de que quieres ELIMINAR este estudiante?`
    );
    
    if (!confirmFirst) {
        console.log('❌ Eliminación cancelada por el usuario');
        showToast('❌ Eliminación cancelada', 'warning');
        return;
    }
    
    // Segunda confirmación
    const confirmSecond = confirm(
        `🔴 ÚLTIMA CONFIRMACIÓN 🔴\n\n` +
        `Vas a eliminar permanentemente a "${studentName}" (${studentCode}).\n\n` +
        `Presiona OK para confirmar la eliminación definitiva.`
    );
    
    if (!confirmSecond) {
        console.log('❌ Eliminación cancelada en segunda confirmación');
        showToast('❌ Eliminación cancelada', 'warning');
        return;
    }
    
    console.log(`🗑️ Eliminando estudiante: ${studentName} (${studentCode})`);
    
    // Mostrar toast de procesamiento
    showToast(`⏳ Eliminando a ${studentName}...`, 'info');
    
    try {
        const result = await deleteStudent(studentId);
        
        console.log('📊 Respuesta:', result);
        
        if (result.success) {
            showToast(`🗑️ ${studentName} (${studentCode}) eliminado permanentemente`, 'success');
            console.log(`✅ Estudiante ${studentName} eliminado permanentemente`);
            await loadStudents();
        } else {
            console.error('❌ Error:', result);
            showToast(`❌ Error al eliminar: ${result.error || 'Operación fallida'}`, 'error');
        }
        
    } catch (error) {
        console.error('❌ Error eliminando estudiante:', error);
        showToast('❌ Error de conexión al eliminar estudiante', 'error');
    }
}