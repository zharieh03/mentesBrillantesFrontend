// ============================================
// UTILIDADES Y FUNCIONES GLOBALES
// ============================================

/**
 * Muestra una notificación toast
 * @param {string} message - Mensaje a mostrar
 * @param {string} type - Tipo: 'success', 'error', 'warning', 'info'
 * @param {number} duration - Duración en ms (default: 3000)
 */
function showToast(message, type = 'info', duration = 3000) {
    const container = document.getElementById('toastContainer');
    if (!container) return;

    const toast = document.createElement('div');
    toast.className = `alert alert-${type}`;
    toast.style.cssText = `
        margin-bottom: 10px;
        animation: slideInRight 0.3s ease-out;
        min-width: 300px;
    `;

    const icons = {
        success: 'fa-check-circle',
        error: 'fa-exclamation-circle',
        warning: 'fa-exclamation-triangle',
        info: 'fa-info-circle'
    };

    toast.innerHTML = `
        <i class="fas ${icons[type]}"></i>
        <span>${message}</span>
    `;

    container.appendChild(toast);

    // Auto-remover después de la duración especificada
    setTimeout(() => {
        toast.style.animation = 'slideOutRight 0.3s ease-out';
        setTimeout(() => toast.remove(), 300);
    }, duration);
}

/**
 * Muestra una alerta en un contenedor específico
 * @param {string} containerId - ID del contenedor
 * @param {string} message - Mensaje
 * @param {string} type - Tipo de alerta
 */
function showAlert(containerId, message, type = 'info') {
    const container = document.getElementById(containerId);
    if (!container) return;

    const icons = {
        success: 'fa-check-circle',
        error: 'fa-exclamation-circle',
        warning: 'fa-exclamation-triangle',
        info: 'fa-info-circle'
    };

    container.innerHTML = `
        <div class="alert alert-${type}">
            <i class="fas ${icons[type]}"></i>
            <span>${message}</span>
        </div>
    `;

    // Auto-limpiar después de 5 segundos
    setTimeout(() => {
        container.innerHTML = '';
    }, 5000);
}

/**
 * Limpia las alertas de un contenedor
 * @param {string} containerId - ID del contenedor
 */
function clearAlert(containerId) {
    const container = document.getElementById(containerId);
    if (container) {
        container.innerHTML = '';
    }
}

/**
 * Formatea una fecha a formato legible
 * @param {string|Date} date - Fecha a formatear
 * @returns {string} Fecha formateada
 */
function formatDate(date) {
    const d = new Date(date);
    const options = { 
        year: 'numeric', 
        month: 'long', 
        day: 'numeric' 
    };
    return d.toLocaleDateString('es-ES', options);
}

/**
 * Formatea una fecha y hora
 * @param {string|Date} datetime - Fecha y hora
 * @returns {string} Fecha y hora formateada
 */
function formatDateTime(datetime) {
    const d = new Date(datetime);
    const dateOptions = { 
        year: 'numeric', 
        month: 'short', 
        day: 'numeric' 
    };
    const timeOptions = { 
        hour: '2-digit', 
        minute: '2-digit' 
    };
    
    const date = d.toLocaleDateString('es-ES', dateOptions);
    const time = d.toLocaleTimeString('es-ES', timeOptions);
    
    return `${date} - ${time}`;
}

/**
 * Formatea solo la hora
 * @param {string|Date} datetime - Fecha y hora
 * @returns {string} Hora formateada
 */
function formatTime(datetime) {
    const d = new Date(datetime);
    return d.toLocaleTimeString('es-ES', { 
        hour: '2-digit', 
        minute: '2-digit' 
    });
}

/**
 * Obtiene la fecha actual en formato YYYY-MM-DD
 * @returns {string} Fecha actual
 */
function getCurrentDate() {
    const today = new Date();
    return today.toISOString().split('T')[0];
}

/**
 * Capitaliza la primera letra de un string
 * @param {string} str - String a capitalizar
 * @returns {string} String capitalizado
 */
function capitalize(str) {
    if (!str) return '';
    return str.charAt(0).toUpperCase() + str.slice(1).toLowerCase();
}

/**
 * Genera un badge HTML según el grado
 * @param {string} grade - Grado del estudiante
 * @returns {string} HTML del badge
 */
function getGradeBadge(grade) {
    const className = CONFIG.GRADE_COLORS[grade] || 'badge-info';
    const name = CONFIG.GRADE_NAMES[grade] || grade;
    return `<span class="badge ${className}">${name}</span>`;
}

/**
 * Genera un badge de estado
 * @param {boolean} active - Estado activo/inactivo
 * @returns {string} HTML del badge
 */
function getStatusBadge(active) {
    return active 
        ? '<span class="badge badge-success"><i class="fas fa-check"></i> Activo</span>'
        : '<span class="badge badge-danger"><i class="fas fa-times"></i> Inactivo</span>';
}

/**
 * Genera un badge de rol
 * @param {number} roleId - ID del rol
 * @returns {string} HTML del badge
 */
function getRoleBadge(roleId) {
    const roleName = CONFIG.ROLE_NAMES[roleId] || 'Desconocido';
    const colors = {
        1: 'badge-danger',   // Admin
        2: 'badge-info',     // Teacher
        3: 'badge-warning'   // Security
    };
    const icons = {
        1: 'fa-crown',
        2: 'fa-chalkboard-teacher',
        3: 'fa-door-open'
    };
    
    return `<span class="badge ${colors[roleId]}">
        <i class="fas ${icons[roleId]}"></i> ${roleName}
    </span>`;
}

/**
 * Genera un badge de tipo de movimiento
 * @param {string} type - 'entry' o 'exit'
 * @returns {string} HTML del badge
 */
function getMovementBadge(type) {
    return type === 'entry'
        ? '<span class="badge badge-success"><i class="fas fa-arrow-right"></i> Entrada</span>'
        : '<span class="badge badge-warning"><i class="fas fa-arrow-left"></i> Salida</span>';
}

/**
 * Valida un email
 * @param {string} email - Email a validar
 * @returns {boolean} true si es válido
 */
function isValidEmail(email) {
    const re = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
    return re.test(email);
}

/**
 * Valida que un string no esté vacío
 * @param {string} str - String a validar
 * @returns {boolean} true si no está vacío
 */
function isNotEmpty(str) {
    return str && str.trim().length > 0;
}

/**
 * Limpia un formulario
 * @param {string} formId - ID del formulario
 */
function clearForm(formId) {
    const form = document.getElementById(formId);
    if (form) {
        form.reset();
    }
}

/**
 * Deshabilita un botón y muestra spinner
 * @param {string} buttonId - ID del botón
 * @param {string} text - Texto del botón
 */
function disableButton(buttonId, text = 'Procesando...') {
    const button = document.getElementById(buttonId);
    if (!button) return;
    
    button.disabled = true;
    button.innerHTML = `
        <span class="spinner"></span>
        ${text}
    `;
}

/**
 * Habilita un botón
 * @param {string} buttonId - ID del botón
 * @param {string} text - Texto del botón
 * @param {string} icon - Clase del icono
 */
function enableButton(buttonId, text, icon = '') {
    const button = document.getElementById(buttonId);
    if (!button) return;
    
    button.disabled = false;
    button.innerHTML = icon 
        ? `<i class="${icon}"></i> ${text}`
        : text;
}

/**
 * Muestra un modal de confirmación
 * @param {string} message - Mensaje a mostrar
 * @param {Function} onConfirm - Callback al confirmar
 */
function confirmAction(message, onConfirm) {
    if (confirm(message)) {
        onConfirm();
    }
}

/**
 * Debounce - Retrasa la ejecución de una función
 * @param {Function} func - Función a ejecutar
 * @param {number} wait - Tiempo de espera en ms
 * @returns {Function} Función con debounce
 */
function debounce(func, wait = 300) {
    let timeout;
    return function executedFunction(...args) {
        const later = () => {
            clearTimeout(timeout);
            func(...args);
        };
        clearTimeout(timeout);
        timeout = setTimeout(later, wait);
    };
}

/**
 * Escapa HTML para prevenir XSS
 * @param {string} text - Texto a escapar
 * @returns {string} Texto escapado
 */
function escapeHtml(text) {
    const map = {
        '&': '&amp;',
        '<': '&lt;',
        '>': '&gt;',
        '"': '&quot;',
        "'": '&#039;'
    };
    return text.replace(/[&<>"']/g, m => map[m]);
}

/**
 * Copia texto al portapapeles
 * @param {string} text - Texto a copiar
 */
async function copyToClipboard(text) {
    try {
        await navigator.clipboard.writeText(text);
        showToast('Copiado al portapapeles', 'success', 2000);
    } catch (err) {
        showToast('Error al copiar', 'error');
    }
}

/**
 * Formatea un número de teléfono
 * @param {string} phone - Número de teléfono
 * @returns {string} Teléfono formateado
 */
function formatPhone(phone) {
    if (!phone) return '';
    const cleaned = phone.replace(/\D/g, '');
    const match = cleaned.match(/^(\d{3})(\d{3})(\d{4})$/);
    if (match) {
        return `${match[1]} ${match[2]} ${match[3]}`;
    }
    return phone;
}