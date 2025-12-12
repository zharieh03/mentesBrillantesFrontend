// ============================================
// MANEJO DE AUTENTICACIÓN
// ============================================

/**
 * Guarda el token y datos del usuario en localStorage
 * @param {string} token - Token JWT
 * @param {object} user - Datos del usuario
 * @param {boolean} remember - Si debe recordar la sesión
 */
function saveAuth(token, user, remember = false) {
    if (remember) {
        localStorage.setItem(CONFIG.SESSION.TOKEN_KEY, token);
        localStorage.setItem(CONFIG.SESSION.USER_KEY, JSON.stringify(user));
        localStorage.setItem(CONFIG.SESSION.REMEMBER_KEY, 'true');
    } else {
        sessionStorage.setItem(CONFIG.SESSION.TOKEN_KEY, token);
        sessionStorage.setItem(CONFIG.SESSION.USER_KEY, JSON.stringify(user));
        localStorage.removeItem(CONFIG.SESSION.REMEMBER_KEY);
    }
}

/**
 * Obtiene el token de autenticación
 * @returns {string|null} - Token JWT o null
 */
function getToken() {
    return localStorage.getItem(CONFIG.SESSION.TOKEN_KEY) || 
           sessionStorage.getItem(CONFIG.SESSION.TOKEN_KEY);
}

/**
 * Obtiene los datos del usuario actual
 * @returns {object|null} - Objeto con datos del usuario o null
 */
function getUser() {
    const userStr = localStorage.getItem(CONFIG.SESSION.USER_KEY) || 
                    sessionStorage.getItem(CONFIG.SESSION.USER_KEY);
    
    if (!userStr) return null;
    
    try {
        return JSON.parse(userStr);
    } catch (error) {
        console.error('Error parseando usuario:', error);
        return null;
    }
}

/**
 * Verifica si el usuario está autenticado
 * @returns {boolean} - true si tiene token válido
 */
function isAuthenticated() {
    return !!getToken();
}

/**
 * Verifica si el usuario tiene un rol específico
 * @param {number|Array} roles - Role ID o array de role IDs
 * @returns {boolean} - true si tiene el rol
 */
function hasRole(roles) {
    const user = getUser();
    if (!user) return false;
    
    if (Array.isArray(roles)) {
        return roles.includes(user.role_id);
    }
    
    return user.role_id === roles;
}

/**
 * Cierra la sesión del usuario
 */
function logout() {
    // Limpiar storage
    localStorage.removeItem(CONFIG.SESSION.TOKEN_KEY);
    localStorage.removeItem(CONFIG.SESSION.USER_KEY);
    localStorage.removeItem(CONFIG.SESSION.REMEMBER_KEY);
    sessionStorage.removeItem(CONFIG.SESSION.TOKEN_KEY);
    sessionStorage.removeItem(CONFIG.SESSION.USER_KEY);
    
    showToast(CONFIG.MESSAGES.LOGOUT_SUCCESS, 'success');
    
    // Redirigir al login
    setTimeout(() => {
        window.location.href = CONFIG.PAGES.LOGIN;
    }, 500);
}

/**
 * Verifica si el usuario está autenticado y redirige si no lo está
 * @returns {boolean} - true si está autenticado
 */
function requireAuth() {
    if (!isAuthenticated()) {
        showToast(CONFIG.MESSAGES.UNAUTHORIZED, 'error');
        window.location.href = CONFIG.PAGES.LOGIN;
        return false;
    }
    return true;
}

/**
 * Redirige al dashboard correcto según el rol del usuario
 */
function redirectToDashboard() {
    const user = getUser();
    
    if (!user) {
        window.location.href = CONFIG.PAGES.LOGIN;
        return;
    }
    
    // Redirigir según rol
    switch(user.role_id) {
        case CONFIG.ROLES.ADMIN:
            window.location.href = CONFIG.PAGES.ADMIN_DASHBOARD;
            break;
        case CONFIG.ROLES.TEACHER:
            window.location.href = CONFIG.PAGES.TEACHER_DASHBOARD;
            break;
        case CONFIG.ROLES.SECURITY:
            window.location.href = CONFIG.PAGES.SECURITY_DASHBOARD;
            break;
        default:
            window.location.href = CONFIG.PAGES.LOGIN;
    }
}

/**
 * Protege páginas según roles permitidos
 * @param {Array} allowedRoles - Array de role_ids permitidos [1, 2, 3]
 * @returns {boolean} - true si tiene permiso, false y redirige si no
 */
function requireRole(allowedRoles) {
    if (!requireAuth()) return false;
    
    const user = getUser();
    
    if (!allowedRoles.includes(user.role_id)) {
        showToast('No tienes permisos para acceder a esta página', 'error');
        redirectToDashboard();
        return false;
    }
    
    return true;
}

/**
 * Maneja el proceso de login
 * @param {string} username - Nombre de usuario
 * @param {string} password - Contraseña
 * @param {boolean} remember - Si debe recordar la sesión
 */
async function login(username, password, remember = false) {
    try {
        // Validar campos
        if (!username || !password) {
            showToast(CONFIG.MESSAGES.REQUIRED_FIELDS, 'error');
            return;
        }
        
        // Llamar a la API
        const result = await loginAPI(username, password);
        
        if (result.success && result.data) {
            const { token, user } = result.data;
            
            // Guardar sesión
            saveAuth(token, user, remember);
            
            showToast(CONFIG.MESSAGES.LOGIN_SUCCESS, 'success');
            
            // Redirigir al dashboard según rol
            setTimeout(() => {
                redirectToDashboard();
            }, 500);
            
        } else {
            showToast(result.message || CONFIG.MESSAGES.LOGIN_ERROR, 'error');
        }
        
    } catch (error) {
        console.error('Error en login:', error);
        showToast(CONFIG.MESSAGES.NETWORK_ERROR, 'error');
    }
}

/**
 * Verifica el token en el backend
 * @returns {Promise<boolean>} - true si el token es válido
 */
async function verifyToken() {
    try {
        const result = await verifyTokenAPI();
        return result.success;
    } catch (error) {
        console.error('Error verificando token:', error);
        return false;
    }
}