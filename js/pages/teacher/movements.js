// ============================================
// REGISTRO DE MOVIMIENTOS (ADMIN + TEACHER)
// ============================================

let selectedStudent = null;
let searchTimeout = null;

// ============================================
// INICIALIZACIÓN
// ============================================

document.addEventListener('DOMContentLoaded', async function() {
    console.log('🚀 Inicializando registro de movimientos...');
    
    // Admin y Teacher pueden acceder
    if (!requireRole([CONFIG.ROLES.ADMIN, CONFIG.ROLES.TEACHER])) {
        console.error('❌ Sin permisos para acceder');
        return;
    }
    
    const user = getUser();
    
    // Actualizar nombre de usuario
    const userNameElement = document.getElementById('userName');
    if (userNameElement) {
        userNameElement.textContent = user.full_name;
    }
    
    // Actualizar badge de rol
    const roleBadge = document.getElementById('roleBadge');
    if (roleBadge) {
        if (user.role_id === CONFIG.ROLES.ADMIN) {
            roleBadge.textContent = 'Administrador';
            roleBadge.className = 'role-badge badge-danger';
        } else {
            roleBadge.textContent = 'Docente';
            roleBadge.className = 'role-badge badge-success';
        }
    }
    
    // Establecer fecha de hoy en formato correcto
    const dateFilter = document.getElementById('dateFilter');
    if (dateFilter) {
        const today = new Date();
        const year = today.getFullYear();
        const month = String(today.getMonth() + 1).padStart(2, '0');
        const day = String(today.getDate()).padStart(2, '0');
        dateFilter.value = `${year}-${month}-${day}`;
        
        console.log('📅 Fecha establecida:', dateFilter.value);
    }
    
    await loadMovements();
    setupSearch();
    
    console.log('✅ Registro de movimientos inicializado');
});

// ============================================
// NAVEGACIÓN
// ============================================

/**
 * Volver al dashboard
 */
function goBack() {
    redirectToDashboard();
}

// ============================================
// CONFIGURACIÓN DE BÚSQUEDA
// ============================================

/**
 * Configura el buscador
 */
function setupSearch() {
    const searchInput = document.getElementById('studentSearch');
    if (!searchInput) return;
    
    searchInput.addEventListener('input', function(e) {
        const query = e.target.value.trim();
        
        if (searchTimeout) {
            clearTimeout(searchTimeout);
        }
        
        if (query.length === 0) {
            hideSearchResults();
            return;
        }
        
        searchTimeout = setTimeout(() => {
            performSearch(query);
        }, 300);
    });
    
    searchInput.addEventListener('keypress', function(e) {
        if (e.key === 'Enter') {
            e.preventDefault();
            if (searchTimeout) clearTimeout(searchTimeout);
            const query = e.target.value.trim();
            if (query.length > 0) {
                performSearch(query);
            }
        }
    });
    
    console.log('✅ Buscador configurado');
}

// ============================================
// FUNCIONES DE BÚSQUEDA
// ============================================

/**
 * Realiza la búsqueda de estudiantes
 */
async function performSearch(query) {
    const resultsDiv = document.getElementById('searchResults');
    if (!resultsDiv) return;
    
    if (query.length < 2) {
        hideSearchResults();
        return;
    }
    
    console.log('🔍 Buscando:', query);
    
    resultsDiv.innerHTML = '<div class="text-center"><i class="fas fa-spinner fa-spin"></i> Buscando...</div>';
    resultsDiv.style.display = 'block';
    
    try {
        // Usar searchStudents de api.js
        const result = await searchStudents(query);
        
        console.log('📋 Resultados:', result);
        
        if (result.success && result.data) {
            const students = result.data.data || [];
            // Filtrar solo estudiantes activos
            const activeStudents = students.filter(s => s.active === true || s.active === 1);
            displaySearchResults(activeStudents);
        } else {
            console.error('❌ Error en búsqueda:', result);
            resultsDiv.innerHTML = '<div class="text-center text-danger">Error en la búsqueda</div>';
        }
        
    } catch (error) {
        console.error('❌ Error buscando estudiantes:', error);
        resultsDiv.innerHTML = '<div class="text-center text-danger">Error en la búsqueda</div>';
    }
}

/**
 * Muestra los resultados de búsqueda
 */
function displaySearchResults(students) {
    const resultsDiv = document.getElementById('searchResults');
    if (!resultsDiv) return;
    
    if (students.length === 0) {
        resultsDiv.innerHTML = '<div class="text-center text-muted">No se encontraron estudiantes</div>';
        return;
    }
    
    resultsDiv.innerHTML = students.map(s => `
        <div class="search-result-item" onclick="selectStudent(${s.id})" style="cursor: pointer;">
            <div class="result-info">
                <strong>${s.first_name} ${s.last_name}</strong>
                <span class="badge ${CONFIG.GRADE_COLORS[s.grade]}">${CONFIG.GRADE_NAMES[s.grade]}</span>
            </div>
            <small class="text-muted">${s.student_code}</small>
        </div>
    `).join('');
    
    console.log(`✅ Mostrando ${students.length} resultados`);
}

/**
 * Oculta los resultados de búsqueda
 */
function hideSearchResults() {
    const resultsDiv = document.getElementById('searchResults');
    if (!resultsDiv) return;
    
    resultsDiv.innerHTML = '';
    resultsDiv.style.display = 'none';
}

/**
 * Limpia la búsqueda
 */
function clearSearch() {
    const searchInput = document.getElementById('studentSearch');
    if (searchInput) {
        searchInput.value = '';
    }
    hideSearchResults();
    console.log('🧹 Búsqueda limpiada');
}

// ============================================
// FUNCIONES DE SELECCIÓN
// ============================================

/**
 * Selecciona un estudiante
 */
async function selectStudent(studentId) {
    console.log('👤 Seleccionando estudiante ID:', studentId);
    
    try {
        const result = await getStudentById(studentId);
        
        if (result.success && result.data) {
            selectedStudent = result.data.data;
            console.log('✅ Estudiante seleccionado:', selectedStudent);
            
            await displayStudentInfo();
            
            // Limpiar búsqueda
            clearSearch();
        } else {
            console.error('❌ Error obteniendo estudiante:', result);
            showToast('Error al obtener datos del estudiante', 'error');
        }
        
    } catch (error) {
        console.error('❌ Error seleccionando estudiante:', error);
        showToast('Error al seleccionar estudiante', 'error');
    }
}

/**
 * Muestra la información del estudiante seleccionado
 */
async function displayStudentInfo() {
    if (!selectedStudent) return;
    
    console.log('📊 Obteniendo estado actual del estudiante...');
    
    // Obtener estado actual del estudiante
    const statusResult = await getStudentStatus(selectedStudent.id);
    let status = 'Fuera';
    let statusClass = 'badge-secondary';
    let suggestedType = 'entry';
    
    console.log('🔍 Respuesta de estado:', statusResult);
    
    if (statusResult.success && statusResult.data) {
        const statusData = statusResult.data.data;
        console.log('📋 Estado del estudiante:', statusData);
        
        if (statusData && statusData.status === 'inside') {
            status = 'Dentro';
            statusClass = 'badge-success';
            suggestedType = 'exit';
        } else if (statusData && statusData.status === 'outside') {
            status = 'Fuera';
            statusClass = 'badge-secondary';
            suggestedType = 'entry';
        }
    }
    
    console.log(`✅ Estado determinado: ${status} - Sugerido: ${suggestedType}`);
    
    // Actualizar UI
    const selectedStudentName = document.getElementById('selectedStudentName');
    const selectedStudentCode = document.getElementById('selectedStudentCode');
    const selectedStudentGrade = document.getElementById('selectedStudentGrade');
    const selectedStudentStatus = document.getElementById('selectedStudentStatus');
    const movementType = document.getElementById('movementType');
    const selectedStudentSection = document.getElementById('selectedStudentSection');
    
    if (selectedStudentName) {
        selectedStudentName.textContent = `${selectedStudent.first_name} ${selectedStudent.last_name}`;
    }
    
    if (selectedStudentCode) {
        selectedStudentCode.textContent = selectedStudent.student_code;
    }
    
    if (selectedStudentGrade) {
        selectedStudentGrade.innerHTML = getGradeBadge(selectedStudent.grade);
    }
    
    if (selectedStudentStatus) {
        selectedStudentStatus.innerHTML = `<span class="badge ${statusClass}">${status}</span>`;
    }
    
    // Pre-seleccionar tipo sugerido
    if (movementType) {
        movementType.value = suggestedType;
    }
    
    // Mostrar formulario
    if (selectedStudentSection) {
        selectedStudentSection.style.display = 'block';
        
        // Scroll suave
        selectedStudentSection.scrollIntoView({ 
            behavior: 'smooth', 
            block: 'nearest' 
        });
    }
    
    // Focus en tipo de movimiento
    if (movementType) {
        setTimeout(() => movementType.focus(), 300);
    }
    
    console.log(`✅ UI actualizada - ${selectedStudent.first_name} ${selectedStudent.last_name} está ${status}`);
}

/**
 * Limpia la selección
 */
function clearSelection() {
    selectedStudent = null;
    
    const selectedStudentSection = document.getElementById('selectedStudentSection');
    if (selectedStudentSection) {
        selectedStudentSection.style.display = 'none';
    }
    
    const movementForm = document.getElementById('movementForm');
    if (movementForm) {
        movementForm.reset();
    }
    
    console.log('🧹 Selección limpiada');
}

// ============================================
// FUNCIONES DE REGISTRO
// ============================================

/**
 * Maneja el submit del formulario de movimiento
 * NOTA: Esta función se llama desde el HTML como handleMovementSubmit(event)
 */
async function handleMovementSubmit(event) {
    event.preventDefault();
    
    if (!selectedStudent) {
        showToast('⚠️ Selecciona un estudiante primero', 'warning');
        return;
    }
    
    const movementType = document.getElementById('movementType');
    const guardianName = document.getElementById('guardianName');
    const notes = document.getElementById('notes');
    
    if (!movementType) {
        showToast('⚠️ Error en el formulario', 'error');
        return;
    }
    
    const type = movementType.value;
    const guardian = guardianName ? guardianName.value.trim() : null;
    const movementNotes = notes ? notes.value.trim() : null;
    
    if (!type) {
        showToast('⚠️ Selecciona el tipo de movimiento', 'warning');
        movementType.focus();
        return;
    }
    
    console.log(`📝 Registrando ${type === 'entry' ? 'ENTRADA' : 'SALIDA'}:`, {
        student: `${selectedStudent.first_name} ${selectedStudent.last_name}`,
        guardian: guardian,
        notes: movementNotes
    });
    
    // Deshabilitar botón de submit
    const submitBtn = event.target.querySelector('button[type="submit"]');
    const originalBtnHTML = '<i class="fas fa-check"></i> Registrar';
    
    if (submitBtn) {
        submitBtn.disabled = true;
        submitBtn.innerHTML = '<i class="fas fa-spinner fa-spin"></i> Registrando...';
    }
    
    try {
        // Preparar datos según el backend espera
        const movementData = {
            student_id: selectedStudent.id,
            type: type
        };
        
        // Solo agregar campos opcionales si tienen valor
        if (guardian) {
            movementData.guardian_name = guardian;
        }
        
        if (movementNotes) {
            movementData.notes = movementNotes;
        }
        
        console.log('📤 Enviando datos al backend:', movementData);
        
        // Usar registerMovement de api.js
        const result = await registerMovement(movementData);
        
        console.log('📥 Respuesta del backend:', result);
        
        if (result.success) {
            const message = type === 'entry' ? 
                `✅ Entrada registrada: ${selectedStudent.first_name} ${selectedStudent.last_name}` :
                `✅ Salida registrada: ${selectedStudent.first_name} ${selectedStudent.last_name}`;
            
            console.log(message);
            showToast(message, 'success');
            
            // Recargar movimientos primero
            await loadMovements();
            
            // Luego limpiar selección (esto oculta el formulario)
            clearSelection();
            
        } else {
            console.error('❌ Error del backend:', result);
            
            // Mostrar mensaje de error específico
            const errorMsg = result.error || 'Error al registrar movimiento';
            showToast(errorMsg, 'error');
            
            // Rehabilitar botón solo si hay error
            if (submitBtn) {
                submitBtn.disabled = false;
                submitBtn.innerHTML = originalBtnHTML;
            }
        }
        
    } catch (error) {
        console.error('❌ Excepción en el registro:', error);
        showToast('Error al registrar movimiento', 'error');
        
        // Rehabilitar botón solo si hay error
        if (submitBtn) {
            submitBtn.disabled = false;
            submitBtn.innerHTML = originalBtnHTML;
        }
    }
}

// ============================================
// FUNCIONES DE CARGA DE MOVIMIENTOS
// ============================================

/**
 * Carga los movimientos según fecha
 */
async function loadMovements() {
    const tbody = document.getElementById('movementsTable');
    const dateFilter = document.getElementById('dateFilter');
    
    if (!tbody) return;
    
    // Si no hay fecha en el filtro, usar la fecha de hoy
    let dateValue = dateFilter ? dateFilter.value : null;
    
    if (!dateValue) {
        const today = new Date();
        const year = today.getFullYear();
        const month = String(today.getMonth() + 1).padStart(2, '0');
        const day = String(today.getDate()).padStart(2, '0');
        dateValue = `${year}-${month}-${day}`;
        
        if (dateFilter) {
            dateFilter.value = dateValue;
        }
    }
    
    console.log('📋 Cargando movimientos para fecha:', dateValue);
    
    // Mostrar indicador de carga
    tbody.innerHTML = `
        <tr>
            <td colspan="6" class="text-center">
                <i class="fas fa-spinner fa-spin"></i> Cargando movimientos...
            </td>
        </tr>
    `;
    
    try {
        // Siempre usar getMovementsByDate con la fecha específica
        const result = await getMovementsByDate(dateValue);
        
        console.log('📥 Respuesta de movimientos:', result);
        
        if (result.success && result.data) {
            const movements = result.data.data || [];
            
            console.log(`✅ ${movements.length} movimientos cargados para ${dateValue}`);
            
            // Actualizar estadísticas
            const entries = movements.filter(m => m.type === 'entry').length;
            const exits = movements.filter(m => m.type === 'exit').length;
            
            const todayEntries = document.getElementById('todayEntries');
            const todayExits = document.getElementById('todayExits');
            const totalMovements = document.getElementById('totalMovements');
            
            if (todayEntries) todayEntries.textContent = entries;
            if (todayExits) todayExits.textContent = exits;
            if (totalMovements) totalMovements.textContent = movements.length;
            
            if (movements.length === 0) {
                tbody.innerHTML = `
                    <tr>
                        <td colspan="6" class="text-center">
                            <i class="fas fa-info-circle"></i>
                            No hay movimientos registrados para esta fecha
                        </td>
                    </tr>
                `;
                return;
            }
            
            // Ordenar por hora descendente (más recientes primero)
            movements.sort((a, b) => {
                return new Date(b.timestamp) - new Date(a.timestamp);
            });
            
            tbody.innerHTML = movements.map(m => `
                <tr>
                    <td>
                        <i class="fas fa-clock"></i>
                        ${formatTime(m.timestamp)}
                    </td>
                    <td>
                        <strong>${m.first_name} ${m.last_name}</strong><br>
                        <small class="text-muted">${m.student_code}</small>
                    </td>
                    <td>${getGradeBadge(m.grade)}</td>
                    <td>${getMovementBadge(m.type)}</td>
                    <td>${m.guardian_name || '-'}</td>
                    <td>
                        <small class="text-muted">${m.registered_by_name || '-'}</small>
                    </td>
                </tr>
            `).join('');
            
        } else {
            console.error('❌ Error cargando movimientos:', result);
            tbody.innerHTML = `
                <tr>
                    <td colspan="6" class="text-center text-danger">
                        <i class="fas fa-exclamation-triangle"></i>
                        Error cargando movimientos: ${result.error || 'Error desconocido'}
                    </td>
                </tr>
            `;
        }
        
    } catch (error) {
        console.error('❌ Excepción cargando movimientos:', error);
        tbody.innerHTML = `
            <tr>
                <td colspan="6" class="text-center text-danger">
                    <i class="fas fa-exclamation-triangle"></i>
                    Error cargando movimientos
                </td>
            </tr>
        `;
    }
}