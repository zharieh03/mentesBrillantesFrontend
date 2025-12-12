// ============================================
// SECURITY DASHBOARD - LÓGICA MEJORADA
// ============================================

let selectedStudent = null;
let searchTimeout = null;

// ============================================
// INICIALIZACIÓN
// ============================================

document.addEventListener('DOMContentLoaded', async function() {
    console.log('🚀 Inicializando dashboard de portería...');
    
    // Verificar permisos
    if (!requireRole([CONFIG.ROLES.ADMIN, CONFIG.ROLES.TEACHER, CONFIG.ROLES.SECURITY])) {
        console.error('❌ Sin permisos para acceder');
        return;
    }
    
    // Cargar dashboard
    await initializeDashboard();
    
    // Configurar buscador
    setupSearch();
    
    console.log('✅ Dashboard inicializado correctamente');
});

// ============================================
// FUNCIONES DE INICIALIZACIÓN
// ============================================

/**
 * Inicializa el dashboard
 */
async function initializeDashboard() {
    const user = getUser();
    
    // Mostrar nombre del usuario
    document.getElementById('userName').textContent = user.full_name;
    
    // Cargar datos iniciales
    await Promise.all([
        loadStatistics(),
        loadTodayMovements()
    ]);
}

/**
 * Configura el buscador
 */
function setupSearch() {
    const searchInput = document.getElementById('studentSearch');
    
    // Evento input (mientras escribe)
    searchInput.addEventListener('input', function(e) {
        const query = e.target.value.trim();
        
        // Limpiar timeout anterior
        if (searchTimeout) {
            clearTimeout(searchTimeout);
        }
        
        // Si está vacío, limpiar resultados
        if (query.length === 0) {
            hideSearchResults();
            return;
        }
        
        // Buscar después de 300ms sin escribir (debounce)
        searchTimeout = setTimeout(() => {
            performSearch(query);
        }, 300);
    });
    
    // Evento keypress (Enter)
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
// FUNCIONES DE ESTADÍSTICAS
// ============================================

/**
 * Carga las estadísticas del dashboard
 */
async function loadStatistics() {
    try {
        console.log('📊 Cargando estadísticas...');
        
        const result = await getDashboardStats();
        
        if (result.success && result.data) {
            const stats = result.data.data;
            
            document.getElementById('studentsInside').textContent = stats.students_inside || 0;
            document.getElementById('studentsOutside').textContent = stats.students_outside || 0;
            
            const totalMovements = (stats.today_movements?.entries || 0) + 
                                  (stats.today_movements?.exits || 0);
            document.getElementById('todayMovements').textContent = totalMovements;
            
            console.log('✅ Estadísticas cargadas:', stats);
        } else {
            console.error('❌ Error en respuesta de estadísticas:', result);
            showToast('Error al cargar estadísticas', 'error');
        }
        
    } catch (error) {
        console.error('❌ Error cargando estadísticas:', error);
        showToast('Error al cargar estadísticas', 'error');
    }
}

// ============================================
// FUNCIONES DE BÚSQUEDA
// ============================================

/**
 * Realiza la búsqueda de estudiantes
 */
async function performSearch(query) {
    const resultsDiv = document.getElementById('searchResults');
    
    if (query.length < 2) {
        hideSearchResults();
        return;
    }
    
    console.log('🔍 Buscando:', query);
    
    // Mostrar loading
    resultsDiv.innerHTML = '<div class="search-result-item text-center"><i class="fas fa-spinner fa-spin"></i> Buscando...</div>';
    resultsDiv.style.display = 'block';
    
    try {
        const result = await searchStudents(query);
        
        console.log('📋 Resultados de búsqueda:', result);
        
        if (result.success && result.data) {
            const students = result.data.data || [];
            displaySearchResults(students.filter(s => s.active));
        } else {
            console.error('❌ Error en búsqueda:', result);
            resultsDiv.innerHTML = '<div class="search-result-item text-center text-danger">Error en la búsqueda</div>';
        }
        
    } catch (error) {
        console.error('❌ Error buscando estudiantes:', error);
        resultsDiv.innerHTML = '<div class="search-result-item text-center text-danger">Error en la búsqueda</div>';
    }
}

/**
 * Muestra los resultados de búsqueda
 */
function displaySearchResults(students) {
    const resultsDiv = document.getElementById('searchResults');
    
    if (students.length === 0) {
        resultsDiv.innerHTML = '<div class="search-result-item text-center text-muted">No se encontraron estudiantes</div>';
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
    resultsDiv.innerHTML = '';
    resultsDiv.style.display = 'none';
}

/**
 * Limpia la búsqueda
 */
function clearSearch() {
    document.getElementById('studentSearch').value = '';
    hideSearchResults();
    console.log('🧹 Búsqueda limpiada');
}

// ============================================
// FUNCIONES DE SELECCIÓN DE ESTUDIANTE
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
    // Obtener estado actual
    const statusResult = await getStudentStatus(selectedStudent.id);
    let status = 'Fuera';
    let statusClass = 'badge-secondary';
    
    if (statusResult.success && statusResult.data) {
        const lastMovement = statusResult.data.data.last_movement;
        if (lastMovement && lastMovement.type === 'entry') {
            status = 'Dentro';
            statusClass = 'badge-success';
        }
    }
    
    // Actualizar UI
    document.getElementById('selectedStudentName').textContent = 
        `${selectedStudent.first_name} ${selectedStudent.last_name}`;
    document.getElementById('selectedStudentCode').textContent = selectedStudent.student_code;
    document.getElementById('selectedStudentGrade').innerHTML = getGradeBadge(selectedStudent.grade);
    document.getElementById('selectedStudentStatus').innerHTML = 
        `<span class="badge ${statusClass}">${status}</span>`;
    
    // Limpiar input de acudiente
    document.getElementById('guardianNameInput').value = '';
    
    // Mostrar sección
    document.getElementById('selectedStudentSection').style.display = 'block';
    
    // Scroll suave hacia el estudiante seleccionado
    document.getElementById('selectedStudentSection').scrollIntoView({ 
        behavior: 'smooth', 
        block: 'nearest' 
    });
    
    console.log(`✅ Mostrando info: ${selectedStudent.first_name} ${selectedStudent.last_name} - Estado: ${status}`);
}

// ============================================
// FUNCIONES DE REGISTRO
// ============================================

/**
 * Registra entrada rápida
 */
async function quickRegisterEntry() {
    if (!selectedStudent) {
        showToast('⚠️ Selecciona un estudiante primero', 'warning');
        return;
    }
    
    const guardianName = document.getElementById('guardianNameInput').value.trim() || null;
    
    console.log('📥 Registrando ENTRADA:', {
        student: selectedStudent.first_name + ' ' + selectedStudent.last_name,
        guardian: guardianName
    });
    
    try {
        const result = await registerMovement({
            student_id: selectedStudent.id,
            type: 'entry',
            guardian_name: guardianName
        });
        
        if (result.success) {
            console.log('✅ Entrada registrada exitosamente');
            showToast(`✅ Entrada registrada: ${selectedStudent.first_name} ${selectedStudent.last_name}`, 'success');
            
            // Actualizar datos
            await Promise.all([
                loadStatistics(),
                loadTodayMovements()
            ]);
            
            // Limpiar selección
            clearSelection();
        } else {
            console.error('❌ Error registrando entrada:', result);
            showToast(result.error || 'Error al registrar entrada', 'error');
        }
        
    } catch (error) {
        console.error('❌ Error registrando entrada:', error);
        showToast('Error al registrar entrada', 'error');
    }
}

/**
 * Registra salida rápida
 */
async function quickRegisterExit() {
    if (!selectedStudent) {
        showToast('⚠️ Selecciona un estudiante primero', 'warning');
        return;
    }
    
    const guardianName = document.getElementById('guardianNameInput').value.trim() || null;
    
    console.log('📤 Registrando SALIDA:', {
        student: selectedStudent.first_name + ' ' + selectedStudent.last_name,
        guardian: guardianName
    });
    
    try {
        const result = await registerMovement({
            student_id: selectedStudent.id,
            type: 'exit',
            guardian_name: guardianName
        });
        
        if (result.success) {
            console.log('✅ Salida registrada exitosamente');
            showToast(`✅ Salida registrada: ${selectedStudent.first_name} ${selectedStudent.last_name}`, 'success');
            
            // Actualizar datos
            await Promise.all([
                loadStatistics(),
                loadTodayMovements()
            ]);
            
            // Limpiar selección
            clearSelection();
        } else {
            console.error('❌ Error registrando salida:', result);
            showToast(result.error || 'Error al registrar salida', 'error');
        }
        
    } catch (error) {
        console.error('❌ Error registrando salida:', error);
        showToast('Error al registrar salida', 'error');
    }
}

/**
 * Limpia la selección
 */
function clearSelection() {
    selectedStudent = null;
    document.getElementById('selectedStudentSection').style.display = 'none';
    document.getElementById('guardianNameInput').value = '';
    console.log('🧹 Selección limpiada');
}

// ============================================
// FUNCIONES DE MOVIMIENTOS
// ============================================

/**
 * Carga los movimientos de hoy
 */
async function loadTodayMovements() {
    const tbody = document.getElementById('todayMovementsTable');
    
    try {
        console.log('📋 Cargando movimientos de hoy...');
        
        const result = await getTodayMovements();
        
        if (result.success && result.data) {
            const movements = result.data.data || [];
            
            console.log(`✅ ${movements.length} movimientos cargados`);
            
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
            
            // Mostrar los últimos 15
            const recent = movements.slice(0, 15);
            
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
            console.error('❌ Error cargando movimientos:', result);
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
        console.error('❌ Error cargando movimientos:', error);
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