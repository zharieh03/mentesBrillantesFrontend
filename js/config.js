// ============================================
// CONFIGURACIÓN GLOBAL DEL FRONTEND
// ============================================

const CONFIG = {
    // URL de la API Backend
    //API_URL: 'http://127.0.0.1:5000/api',
    API_URL: "https://mentesbrillantesbackend.onrender.com/api",
    
    // Endpoints principales
    ENDPOINTS: {
        // Autenticación
        LOGIN: '/auth/login',
        VERIFY: '/auth/verify',
        
        // Estudiantes
        STUDENTS: '/students/',
        STUDENT_BY_ID: (id) => `/students/${id}`,
        STUDENT_BY_CODE: (code) => `/students/code/${code}`,
        STUDENT_SEARCH: '/students/search',
        STUDENT_TOGGLE: (id) => `/students/${id}/toggle`,
        
        // Movimientos
        MOVEMENTS_REGISTER: '/movements/register',
        MOVEMENTS_TODAY: '/movements/today',
        MOVEMENTS_BY_DATE: (date) => `/movements/date/${date}`,
        MOVEMENTS_BY_STUDENT: (id) => `/movements/student/${id}`,
        MOVEMENTS_RANGE: '/movements/range',
        STUDENT_STATUS: (id) => `/movements/student/${id}/status`,
        
        // Usuarios
        USERS: '/users/',
        USER_BY_ID: (id) => `/users/${id}`,
        USER_TOGGLE: (id) => `/users/${id}/toggle`,
        USER_ROLES: '/users/roles',
        USER_ME: '/users/me',
        CHANGE_PASSWORD: '/users/change-password',
        
        // Reportes
        DASHBOARD: '/reports/dashboard',
        ATTENDANCE_TODAY: '/reports/attendance/today',
        ATTENDANCE_BY_GRADE: '/reports/attendance/by-grade',
        MOVEMENTS_SUMMARY: '/reports/movements/summary',
        STUDENT_HISTORY: (id) => `/reports/student/${id}/history`
    },
    
    // Configuración de sesión
    SESSION: {
        TOKEN_KEY: 'mentes_brillantes_token',
        USER_KEY: 'mentes_brillantes_user',
        REMEMBER_KEY: 'mentes_brillantes_remember'
    },
    
    // Roles del sistema
    ROLES: {
        ADMIN: 1,
        TEACHER: 2,
        SECURITY: 3
    },
    
    // Nombres de roles
    ROLE_NAMES: {
        1: 'Administrador',
        2: 'Docente',
        3: 'Portería'
    },
    
    // Grados disponibles
    GRADES: {
        PARVULOS: 'parvulos',
        JARDIN: 'jardin',
        PRE_JARDIN: 'pre-jardin',
        TRANSICION: 'transicion'
    },
    
    // Nombres de grados
    GRADE_NAMES: {
        'parvulos': 'Párvulos',
        'jardin': 'Jardín',
        'pre-jardin': 'Pre-Jardín',
        'transicion': 'Transición'
    },
    
    // Colores de grados (para badges)
    GRADE_COLORS: {
        'parvulos': 'badge-parvulos',
        'jardin': 'badge-jardin',
        'pre-jardin': 'badge-pre-jardin',
        'transicion': 'badge-transicion'
    },
    
    // Tipos de movimiento
    MOVEMENT_TYPES: {
        ENTRY: 'entry',
        EXIT: 'exit'
    },
    
    // Mensajes del sistema
    MESSAGES: {
        LOGIN_SUCCESS: 'Inicio de sesión exitoso',
        LOGIN_ERROR: 'Error al iniciar sesión',
        LOGOUT_SUCCESS: 'Sesión cerrada correctamente',
        UNAUTHORIZED: 'No autorizado. Inicia sesión nuevamente',
        NETWORK_ERROR: 'Error de conexión con el servidor',
        REQUIRED_FIELDS: 'Por favor completa todos los campos requeridos',
        GENERIC_ERROR: 'Ocurrió un error inesperado'
    },
    
    // Páginas del sistema (RUTAS ABSOLUTAS DESDE LA RAÍZ DEL PROYECTO)
    PAGES: {
        // Login (raíz del proyecto)
        LOGIN: '/frontend/index.html',
        
        // Dashboards por rol
        ADMIN_DASHBOARD: '/frontend/dashboards/admin-dashboard.html',
        TEACHER_DASHBOARD: '/frontend/dashboards/teacher-dashboard.html',
        SECURITY_DASHBOARD: '/frontend/dashboards/security-dashboard.html',
        
        // Páginas Admin
        ADMIN_USERS: '/frontend/pages/admin/users.html',
        ADMIN_REPORTS: '/frontend/pages/admin/full-reports.html',
        
        // Páginas Teacher (también accesibles por Admin)
        TEACHER_STUDENTS: '/frontend/pages/teacher/students.html',
        TEACHER_MOVEMENTS: '/frontend/pages/teacher/movements.html',
        TEACHER_REPORTS: '/frontend/pages/teacher/my-reports.html',
        
        // Páginas Security (accesibles por todos)
        SECURITY_REGISTER: '/frontend/pages/security/register.html',
        SECURITY_STUDENTS: '/frontend/pages/security/student-list.html'
    },
    
    // Configuración de tablas
    TABLE: {
        ITEMS_PER_PAGE: 10,
        DEFAULT_SORT: 'asc'
    },
    
    // Configuración de notificaciones
    TOAST: {
        DURATION: 3000,
        POSITION: 'top-right'
    }
};

// Hacer CONFIG global
window.CONFIG = CONFIG;