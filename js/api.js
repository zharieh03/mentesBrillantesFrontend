// ============================================
// CLIENTE API - Funciones para llamar al backend
// ============================================

/**
 * Realiza una petición HTTP al backend
 * @param {string} endpoint - Endpoint de la API
 * @param {object} options - Opciones de fetch
 * @returns {Promise<object>} Respuesta del servidor
 */
async function apiRequest(endpoint, options = {}) {
    const token = getToken();
    
    const defaultOptions = {
        headers: {
            'Content-Type': 'application/json',
            ...(token && { 'Authorization': `Bearer ${token}` })
        }
    };

    const finalOptions = {
        ...defaultOptions,
        ...options,
        headers: {
            ...defaultOptions.headers,
            ...options.headers
        }
    };

    try {
        const response = await fetch(`${CONFIG.API_URL}${endpoint}`, finalOptions);
        const data = await response.json();

        // Si el token expiró o es inválido
        if (response.status === 401) {
            showToast(CONFIG.MESSAGES.UNAUTHORIZED, 'error');
            setTimeout(() => {
                logout();
            }, 2000);
            throw new Error(CONFIG.MESSAGES.UNAUTHORIZED);
        }

        if (!response.ok) {
            throw new Error(data.error || CONFIG.MESSAGES.GENERIC_ERROR);
        }

        return { success: true, data };

    } catch (error) {
        return {
            success: false,
            error: error.message || CONFIG.MESSAGES.NETWORK_ERROR
        };
    }
}

// ============================================
// ESTUDIANTES
// ============================================

/**
 * Obtiene todos los estudiantes
 * @param {boolean} includeInactive - Incluir estudiantes inactivos
 * @returns {Promise<object>} Lista de estudiantes
 */
async function getAllStudents(includeInactive = false) {
    const endpoint = includeInactive 
        ? `${CONFIG.ENDPOINTS.STUDENTS}?include_inactive=true`
        : CONFIG.ENDPOINTS.STUDENTS;
    
    console.log(`🔍 Solicitando estudiantes (incluir inactivos: ${includeInactive})`);
    console.log(`   Endpoint: ${CONFIG.API_URL}${endpoint}`);
    
    const result = await apiRequest(endpoint);
    
    // Debug: Verificar qué devuelve el backend
    if (result.success && result.data) {
        console.log('📊 Respuesta del backend:', result.data);
        const students = result.data.data || [];
        
        // Contar usando comparación flexible
        const activos = students.filter(s => s.active === true || s.active === 1).length;
        const inactivos = students.filter(s => s.active === false || s.active === 0).length;
        
        console.log(`   Total estudiantes recibidos: ${students.length} (Activos: ${activos}, Inactivos: ${inactivos})`);
        
        // Debug: Mostrar tipo de datos
        if (students.length > 0) {
            console.log(`   🔍 Tipo de 'active' del primer estudiante: ${typeof students[0].active} = ${students[0].active}`);
        }
    }
    
    return result;
}

/**
 * Obtiene un estudiante por ID
 * @param {number} id - ID del estudiante
 * @returns {Promise<object>} Datos del estudiante
 */
async function getStudentById(id) {
    return await apiRequest(CONFIG.ENDPOINTS.STUDENT_BY_ID(id));
}

/**
 * Obtiene un estudiante por código
 * @param {string} code - Código del estudiante
 * @returns {Promise<object>} Datos del estudiante
 */
async function getStudentByCode(code) {
    return await apiRequest(CONFIG.ENDPOINTS.STUDENT_BY_CODE(code));
}

/**
 * Busca estudiantes
 * @param {string} query - Término de búsqueda
 * @returns {Promise<object>} Estudiantes encontrados
 */
async function searchStudents(query) {
    return await apiRequest(`${CONFIG.ENDPOINTS.STUDENT_SEARCH}?q=${encodeURIComponent(query)}`);
}

/**
 * Crea un nuevo estudiante
 * @param {object} studentData - Datos del estudiante
 * @returns {Promise<object>} Estudiante creado
 */
async function createStudent(studentData) {
    return await apiRequest(CONFIG.ENDPOINTS.STUDENTS, {
        method: 'POST',
        body: JSON.stringify(studentData)
    });
}

/**
 * Actualiza un estudiante
 * @param {number} id - ID del estudiante
 * @param {object} studentData - Datos actualizados
 * @returns {Promise<object>} Estudiante actualizado
 */
async function updateStudent(id, studentData) {
    return await apiRequest(CONFIG.ENDPOINTS.STUDENT_BY_ID(id), {
        method: 'PUT',
        body: JSON.stringify(studentData)
    });
}

/**
 * Activa o desactiva un estudiante
 * @param {number} id - ID del estudiante
 * @returns {Promise<object>} Estado actualizado
 */
async function toggleStudentStatus(id) {
    return await apiRequest(CONFIG.ENDPOINTS.STUDENT_TOGGLE(id), {
        method: 'PATCH'
    });
}

/**
 * Elimina un estudiante permanentemente
 * @param {number} id - ID del estudiante
 * @returns {Promise<object>} Resultado de la eliminación
 */
async function deleteStudent(id) {
    return await apiRequest(CONFIG.ENDPOINTS.STUDENT_BY_ID(id), {
        method: 'DELETE'
    });
}

// ============================================
// MOVIMIENTOS
// ============================================

/**
 * Registra una entrada o salida
 * @param {object} movementData - {student_id, type, guardian_name?, notes?}
 * @returns {Promise<object>} Movimiento registrado
 */
async function registerMovement(movementData) {
    return await apiRequest(CONFIG.ENDPOINTS.MOVEMENTS_REGISTER, {
        method: 'POST',
        body: JSON.stringify(movementData)
    });
}

/**
 * Obtiene los movimientos de hoy
 * @returns {Promise<object>} Movimientos del día
 */
async function getTodayMovements() {
    return await apiRequest(CONFIG.ENDPOINTS.MOVEMENTS_TODAY);
}

/**
 * Obtiene movimientos por fecha
 * @param {string} date - Fecha en formato YYYY-MM-DD
 * @returns {Promise<object>} Movimientos de la fecha
 */
async function getMovementsByDate(date) {
    return await apiRequest(CONFIG.ENDPOINTS.MOVEMENTS_BY_DATE(date));
}

/**
 * Obtiene movimientos de un estudiante
 * @param {number} studentId - ID del estudiante
 * @param {number} limit - Límite de registros
 * @returns {Promise<object>} Movimientos del estudiante
 */
async function getStudentMovements(studentId, limit = 50) {
    return await apiRequest(`${CONFIG.ENDPOINTS.MOVEMENTS_BY_STUDENT(studentId)}?limit=${limit}`);
}

/**
 * Obtiene movimientos por rango de fechas
 * @param {string} startDate - Fecha inicio YYYY-MM-DD
 * @param {string} endDate - Fecha fin YYYY-MM-DD
 * @returns {Promise<object>} Movimientos del rango
 */
async function getMovementsByRange(startDate, endDate) {
    return await apiRequest(
        `${CONFIG.ENDPOINTS.MOVEMENTS_RANGE}?start_date=${startDate}&end_date=${endDate}`
    );
}

/**
 * Obtiene el estado actual de un estudiante
 * @param {number} studentId - ID del estudiante
 * @returns {Promise<object>} Estado (inside/outside)
 */
async function getStudentStatus(studentId) {
    return await apiRequest(CONFIG.ENDPOINTS.STUDENT_STATUS(studentId));
}

// ============================================
// USUARIOS
// ============================================

/**
 * Obtiene todos los usuarios
 * @param {boolean} includeInactive - Incluir usuarios inactivos (default: false)
 * @returns {Promise<object>} Lista de usuarios
 */
async function getAllUsers(includeInactive = false) {
    // SOLUCIÓN TEMPORAL: Si el backend no soporta include_inactive,
    // podemos intentar diferentes enfoques
    
    let endpoint = CONFIG.ENDPOINTS.USERS;
    
    if (includeInactive) {
        // Intentar primero con el parámetro estándar
        endpoint = `${CONFIG.ENDPOINTS.USERS}?include_inactive=true`;
    }
    
    console.log(`🔍 Solicitando usuarios (incluir inactivos: ${includeInactive})`);
    console.log(`   Endpoint: ${CONFIG.API_URL}${endpoint}`);
    
    const result = await apiRequest(endpoint);
    
    // Debug: Verificar qué devuelve el backend
    if (result.success && result.data) {
        console.log('📊 Respuesta del backend:', result.data);
        const users = result.data.data || [];
        
        // Contar usando comparación flexible para manejar tanto 0/1 como true/false
        const activos = users.filter(u => u.active === true || u.active === 1).length;
        const inactivos = users.filter(u => u.active === false || u.active === 0).length;
        
        console.log(`   Total usuarios recibidos: ${users.length} (Activos: ${activos}, Inactivos: ${inactivos})`);
        
        // Debug: Mostrar tipos de datos del primer usuario
        if (users.length > 0) {
            console.log(`   🔍 Tipo de 'active' del primer usuario: ${typeof users[0].active} = ${users[0].active}`);
        }
        
        // Si pedimos incluir inactivos pero no hay ninguno, mostrar advertencia
        if (includeInactive && inactivos === 0 && users.length > 0) {
            console.warn('⚠️ ADVERTENCIA: Se solicitaron usuarios inactivos pero el backend no devolvió ninguno.');
            console.warn('⚠️ Posibles causas:');
            console.warn('   1. El backend no soporta el parámetro include_inactive=true');
            console.warn('   2. El backend está filtrando solo usuarios activos');
            console.warn('   3. No existen usuarios inactivos en la base de datos');
        }
    }
    
    return result;
}

/**
 * Obtiene un usuario por ID
 * @param {number} id - ID del usuario
 * @returns {Promise<object>} Datos del usuario
 */
async function getUserById(id) {
    return await apiRequest(CONFIG.ENDPOINTS.USER_BY_ID(id));
}

/**
 * Crea un nuevo usuario
 * @param {object} userData - Datos del usuario
 * @returns {Promise<object>} Usuario creado
 */
async function createUser(userData) {
    return await apiRequest(CONFIG.ENDPOINTS.USERS, {
        method: 'POST',
        body: JSON.stringify(userData)
    });
}

/**
 * Actualiza un usuario
 * @param {number} id - ID del usuario
 * @param {object} userData - Datos actualizados
 * @returns {Promise<object>} Usuario actualizado
 */
async function updateUser(id, userData) {
    return await apiRequest(CONFIG.ENDPOINTS.USER_BY_ID(id), {
        method: 'PUT',
        body: JSON.stringify(userData)
    });
}

/**
 * Activa o desactiva un usuario
 * @param {number} id - ID del usuario
 * @returns {Promise<object>} Estado actualizado
 */
async function toggleUserStatus(id) {
    return await apiRequest(CONFIG.ENDPOINTS.USER_TOGGLE(id), {
        method: 'PATCH'
    });
}

/**
 * Elimina un usuario permanentemente
 * @param {number} id - ID del usuario
 * @returns {Promise<object>} Resultado de la eliminación
 */
async function deleteUser(id) {
    return await apiRequest(CONFIG.ENDPOINTS.USER_BY_ID(id), {
        method: 'DELETE'
    });
}

/**
 * Obtiene los roles disponibles
 * @returns {Promise<object>} Lista de roles
 */
async function getRoles() {
    return await apiRequest(CONFIG.ENDPOINTS.USER_ROLES);
}

/**
 * Obtiene el perfil del usuario actual
 * @returns {Promise<object>} Datos del usuario
 */
async function getCurrentUserProfile() {
    return await apiRequest(CONFIG.ENDPOINTS.USER_ME);
}

/**
 * Cambia la contraseña del usuario actual
 * @param {string} currentPassword - Contraseña actual
 * @param {string} newPassword - Nueva contraseña
 * @returns {Promise<object>} Resultado
 */
async function changePassword(currentPassword, newPassword) {
    return await apiRequest(CONFIG.ENDPOINTS.CHANGE_PASSWORD, {
        method: 'POST',
        body: JSON.stringify({
            current_password: currentPassword,
            new_password: newPassword
        })
    });
}

// ============================================
// REPORTES
// ============================================

/**
 * Obtiene estadísticas del dashboard
 * @returns {Promise<object>} Estadísticas generales
 */
async function getDashboardStats() {
    return await apiRequest(CONFIG.ENDPOINTS.DASHBOARD);
}

/**
 * Obtiene asistencia de hoy
 * @returns {Promise<object>} Asistencia del día
 */
async function getTodayAttendance() {
    return await apiRequest(CONFIG.ENDPOINTS.ATTENDANCE_TODAY);
}

/**
 * Obtiene asistencia por grado
 * @param {string} date - Fecha YYYY-MM-DD (opcional)
 * @returns {Promise<object>} Asistencia por grado
 */
async function getAttendanceByGrade(date = null) {
    const url = date 
        ? `${CONFIG.ENDPOINTS.ATTENDANCE_BY_GRADE}?date=${date}`
        : CONFIG.ENDPOINTS.ATTENDANCE_BY_GRADE;
    return await apiRequest(url);
}

/**
 * Obtiene resumen de movimientos
 * @param {string} startDate - Fecha inicio
 * @param {string} endDate - Fecha fin
 * @returns {Promise<object>} Resumen de movimientos
 */
async function getMovementsSummary(startDate, endDate) {
    return await apiRequest(
        `${CONFIG.ENDPOINTS.MOVEMENTS_SUMMARY}?start_date=${startDate}&end_date=${endDate}`
    );
}

/**
 * Obtiene historial de un estudiante
 * @param {number} studentId - ID del estudiante
 * @param {number} limit - Días a mostrar
 * @returns {Promise<object>} Historial del estudiante
 */
async function getStudentHistory(studentId, limit = 30) {
    return await apiRequest(`${CONFIG.ENDPOINTS.STUDENT_HISTORY(studentId)}?limit=${limit}`);
}

async function loginAPI(username, password) {
    return await apiRequest(CONFIG.ENDPOINTS.LOGIN, {
        method: "POST",
        body: JSON.stringify({ username, password })
    });
}

async function verifyTokenAPI() {
    return await apiRequest(CONFIG.ENDPOINTS.VERIFY_TOKEN);
}