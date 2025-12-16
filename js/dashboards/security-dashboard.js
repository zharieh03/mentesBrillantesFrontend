// SECURITY DASHBOARD - LÓGICA DE CONTROL DE ACCESO

let selectedStudent = null;
let searchTimeout = null;


// Ejecuta la inicialización del dashboard cuando el documento se carga completamente
document.addEventListener('DOMContentLoaded', async function() {
    console.log('Inicializando dashboard de portería...');
    
    // Verifica que el usuario tenga permisos de administrador, docente o seguridad
    if (!requireRole([CONFIG.ROLES.ADMIN, CONFIG.ROLES.TEACHER, CONFIG.ROLES.SECURITY])) {
        console.error('Sin permisos para acceder');
        return;
    }
    
    // Ejecuta las funciones de inicialización del dashboard
    await initializeDashboard();
    
    // Configura el sistema de búsqueda de estudiantes
    setupSearch();
    
    console.log('Dashboard inicializado correctamente');
});


/**
 * Inicializa todos los componentes del dashboard de seguridad
 * Carga datos del usuario y ejecuta funciones de carga en paralelo
 * @returns {Promise<void>}
 */
async function initializeDashboard() {
    const user = getUser();
    
    // Muestra el nombre del usuario autenticado en la interfaz
    document.getElementById('userName').textContent = user.full_name;
    
    // Ejecuta las cargas de estadísticas y movimientos simultáneamente
    await Promise.all([
        loadStatistics(),
        loadTodayMovements()
    ]);
}

/**
 * Configura el sistema de búsqueda con manejo de eventos y debounce
 * Establece listeners para input y tecla Enter con timeout para optimización
 * @returns {void}
 */
function setupSearch() {
    const searchInput = document.getElementById('studentSearch');
    
    // Configura el evento input con debounce de 300ms para optimizar búsquedas
    searchInput.addEventListener('input', function(e) {
        const query = e.target.value.trim();
        
        // Cancela el timeout anterior si existe
        if (searchTimeout) {
            clearTimeout(searchTimeout);
        }
        
        // Oculta resultados si el campo de búsqueda está vacío
        if (query.length === 0) {
            hideSearchResults();
            return;
        }
        
        // Programa la búsqueda después de 300ms de inactividad
        searchTimeout = setTimeout(() => {
            performSearch(query);
        }, 300);
    });
    
    // Configura la búsqueda inmediata al presionar Enter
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
    
    console.log('Buscador configurado');
}


/**
 * Obtiene y actualiza las estadísticas de control de acceso
 * Consulta estudiantes dentro/fuera y movimientos del día actual
 * @returns {Promise<void>}
 */
async function loadStatistics() {
    try {
        console.log('Cargando estadísticas...');
        
        const result = await getDashboardStats();
        
        if (result.success && result.data) {
            const stats = result.data.data;
            
            // Actualiza los contadores principales de la interfaz
            document.getElementById('studentsInside').textContent = stats.students_inside || 0;
            document.getElementById('studentsOutside').textContent = stats.students_outside || 0;
            
            // Calcula y muestra el total de movimientos del día
            const totalMovements = (stats.today_movements?.entries || 0) + 
                                  (stats.today_movements?.exits || 0);
            document.getElementById('todayMovements').textContent = totalMovements;
            
            console.log('Estadísticas cargadas:', stats);
        } else {
            console.error('Error en respuesta de estadísticas:', result);
            showToast('Error al cargar estadísticas', 'error');
        }
        
    } catch (error) {
        console.error('Error cargando estadísticas:', error);
        showToast('Error al cargar estadísticas', 'error');
    }
}


/**
 * Ejecuta la búsqueda de estudiantes según el criterio proporcionado
 * Muestra indicador de carga y maneja los resultados obtenidos
 * @param {string} query - Término de búsqueda ingresado por el usuario
 * @returns {Promise<void>}
 */
async function performSearch(query) {
    const resultsDiv = document.getElementById('searchResults');
    
    // Valida que la búsqueda tenga al menos 2 caracteres
    if (query.length < 2) {
        hideSearchResults();
        return;
    }
    
    console.log('Buscando:', query);
    
    // Muestra indicador de carga durante la búsqueda
    resultsDiv.innerHTML = '<div class="search-result-item text-center"><i class="fas fa-spinner fa-spin"></i> Buscando...</div>';
    resultsDiv.style.display = 'block';
    
    try {
        const result = await searchStudents(query);
        
        console.log('Resultados de búsqueda:', result);
        
        if (result.success && result.data) {
            // Filtra solo estudiantes activos para mostrar
            const students = result.data.data || [];
            displaySearchResults(students.filter(s => s.active));
        } else {
            console.error('Error en búsqueda:', result);
            resultsDiv.innerHTML = '<div class="search-result-item text-center text-danger">Error en la búsqueda</div>';
        }
        
    } catch (error) {
        console.error('Error buscando estudiantes:', error);
        resultsDiv.innerHTML = '<div class="search-result-item text-center text-danger">Error en la búsqueda</div>';
    }
}

/**
 * Renderiza los resultados de búsqueda en la interfaz
 * Muestra lista de estudiantes encontrados con información básica
 * @param {Array} students - Lista de estudiantes encontrados en la búsqueda
 * @returns {void}
 */
function displaySearchResults(students) {
    const resultsDiv = document.getElementById('searchResults');
    
    // Muestra mensaje cuando no se encuentran resultados
    if (students.length === 0) {
        resultsDiv.innerHTML = '<div class="search-result-item text-center text-muted">No se encontraron estudiantes</div>';
        return;
    }
    
    // Genera elementos HTML para cada estudiante encontrado
    resultsDiv.innerHTML = students.map(s => `
        <div class="search-result-item" onclick="selectStudent(${s.id})" style="cursor: pointer;">
            <div class="result-info">
                <strong>${s.first_name} ${s.last_name}</strong>
                <span class="badge ${CONFIG.GRADE_COLORS[s.grade]}">${CONFIG.GRADE_NAMES[s.grade]}</span>
            </div>
            <small class="text-muted">${s.student_code}</small>
        </div>
    `).join('');
    
    console.log(`Mostrando ${students.length} resultados`);
}

/**
 * Oculta el contenedor de resultados de búsqueda y limpia su contenido
 * @returns {void}
 */
function hideSearchResults() {
    const resultsDiv = document.getElementById('searchResults');
    resultsDiv.innerHTML = '';
    resultsDiv.style.display = 'none';
}

/**
 * Limpia el campo de búsqueda y oculta los resultados mostrados
 * @returns {void}
 */
function clearSearch() {
    document.getElementById('studentSearch').value = '';
    hideSearchResults();
    console.log('🧹 Búsqueda limpiada');
}


/**
 * Selecciona un estudiante por ID y carga su información completa
 * Actualiza la variable selectedStudent y muestra los datos en la interfaz
 * @param {number} studentId - Identificador único del estudiante
 * @returns {Promise<void>}
 */
async function selectStudent(studentId) {
    console.log('👤 Seleccionando estudiante ID:', studentId);
    
    try {
        const result = await getStudentById(studentId);
        
        if (result.success && result.data) {
            // Almacena el estudiante seleccionado para operaciones posteriores
            selectedStudent = result.data.data;
            console.log('Estudiante seleccionado:', selectedStudent);
            
            await displayStudentInfo();
            
            // Limpia el campo de búsqueda después de la selección
            clearSearch();
        } else {
            console.error('Error obteniendo estudiante:', result);
            showToast('Error al obtener datos del estudiante', 'error');
        }
        
    } catch (error) {
        console.error('Error seleccionando estudiante:', error);
        showToast('Error al seleccionar estudiante', 'error');
    }
}

/**
 * Muestra la información completa del estudiante seleccionado
 * Consulta el estado actual y actualiza todos los elementos de la interfaz
 * @returns {Promise<void>}
 */
async function displayStudentInfo() {
    // Consulta el último movimiento para determinar el estado actual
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
    
    // Actualiza todos los elementos de información del estudiante
    document.getElementById('selectedStudentName').textContent = 
        `${selectedStudent.first_name} ${selectedStudent.last_name}`;
    document.getElementById('selectedStudentCode').textContent = selectedStudent.student_code;
    document.getElementById('selectedStudentGrade').innerHTML = getGradeBadge(selectedStudent.grade);
    document.getElementById('selectedStudentStatus').innerHTML = 
        `<span class="badge ${statusClass}">${status}</span>`;
    
    // Limpia el campo de nombre del acudiente para nueva entrada
    document.getElementById('guardianNameInput').value = '';
    
    // Muestra la sección de información del estudiante
    document.getElementById('selectedStudentSection').style.display = 'block';
    
    // Realiza scroll suave hacia la sección del estudiante seleccionado
    document.getElementById('selectedStudentSection').scrollIntoView({ 
        behavior: 'smooth', 
        block: 'nearest' 
    });
    
    console.log(`Mostrando info: ${selectedStudent.first_name} ${selectedStudent.last_name} - Estado: ${status}`);
}


/**
 * Registra una entrada para el estudiante seleccionado
 * Valida la selección, captura datos del acudiente y envía al servidor
 * @returns {Promise<void>}
 */
async function quickRegisterEntry() {
    // Verifica que exista un estudiante seleccionado
    if (!selectedStudent) {
        showToast('Selecciona un estudiante primero', 'warning');
        return;
    }
    
    // Obtiene el nombre del acudiente (opcional)
    const guardianName = document.getElementById('guardianNameInput').value.trim() || null;
    
    console.log('Registrando ENTRADA:', {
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
            console.log('Entrada registrada exitosamente');
            showToast(`Entrada registrada: ${selectedStudent.first_name} ${selectedStudent.last_name}`, 'success');
            
            // Actualiza estadísticas y lista de movimientos
            await Promise.all([
                loadStatistics(),
                loadTodayMovements()
            ]);
            
            // Limpia la selección actual del estudiante
            clearSelection();
        } else {
            console.error('Error registrando entrada:', result);
            showToast(result.error || 'Error al registrar entrada', 'error');
        }
        
    } catch (error) {
        console.error('Error registrando entrada:', error);
        showToast('Error al registrar entrada', 'error');
    }
}

/**
 * Registra una salida para el estudiante seleccionado
 * Valida la selección, captura datos del acudiente y envía al servidor
 * @returns {Promise<void>}
 */
async function quickRegisterExit() {
    // Verifica que exista un estudiante seleccionado
    if (!selectedStudent) {
        showToast('Selecciona un estudiante primero', 'warning');
        return;
    }
    
    // Obtiene el nombre del acudiente (opcional)
    const guardianName = document.getElementById('guardianNameInput').value.trim() || null;
    
    console.log('Registrando SALIDA:', {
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
            console.log('Salida registrada exitosamente');
            showToast(`Salida registrada: ${selectedStudent.first_name} ${selectedStudent.last_name}`, 'success');
            
            // Actualiza estadísticas y lista de movimientos
            await Promise.all([
                loadStatistics(),
                loadTodayMovements()
            ]);
            
            // Limpia la selección actual del estudiante
            clearSelection();
        } else {
            console.error('Error registrando salida:', result);
            showToast(result.error || 'Error al registrar salida', 'error');
        }
        
    } catch (error) {
        console.error('Error registrando salida:', error);
        showToast('Error al registrar salida', 'error');
    }
}

/**
 * Limpia la selección actual del estudiante y oculta la sección de información
 * @returns {void}
 */
function clearSelection() {
    selectedStudent = null;
    document.getElementById('selectedStudentSection').style.display = 'none';
    document.getElementById('guardianNameInput').value = '';
    console.log('Selección limpiada');
}

/**
 * Carga y muestra los movimientos registrados en el día actual
 * Actualiza la tabla con los últimos 15 movimientos del sistema
 * @returns {Promise<void>}
 */
async function loadTodayMovements() {
    const tbody = document.getElementById('todayMovementsTable');
    
    try {
        console.log('Cargando movimientos de hoy...');
        
        const result = await getTodayMovements();
        
        if (result.success && result.data) {
            const movements = result.data.data || [];
            
            console.log(`${movements.length} movimientos cargados`);
            
            // Muestra mensaje cuando no hay movimientos registrados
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
            
            // Selecciona los últimos 15 movimientos para mostrar en la tabla
            const recent = movements.slice(0, 15);
            
            // Genera las filas de la tabla con información detallada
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
            console.error('Error cargando movimientos:', result);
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