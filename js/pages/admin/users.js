// ============================================
// GESTIÓN DE USUARIOS (SOLO ADMIN)
// ============================================

let allUsers = [];
let editingUserId = null;
let reactivateUserData = null; // Para guardar datos durante reactivación

// Verificar permisos y cargar datos
document.addEventListener('DOMContentLoaded', async function() {
    console.log('🚀 Inicializando gestión de usuarios...');
    
    // Solo Admin puede acceder
    if (!requireRole([CONFIG.ROLES.ADMIN])) return;
    
    const user = getUser();
    document.getElementById('userName').textContent = user.full_name;
    
    await loadUsers();
    setupFilters();
    
    console.log('✅ Gestión de usuarios inicializada');
});

/**
 * Carga todos los usuarios (INCLUYENDO INACTIVOS)
 */
async function loadUsers() {
    const tbody = document.getElementById('usersTable');
    
    console.log('📋 Cargando usuarios...');
    
    try {
        // Usar getAllUsers de api.js con parámetro para incluir inactivos
        const result = await getAllUsers(true); // true = incluir inactivos
        
        console.log('📊 Respuesta de usuarios:', result);
        
        if (result.success && result.data) {
            // Guardar TODOS los usuarios (activos e inactivos)
            allUsers = result.data.data || [];
            
            console.log(`✅ ${allUsers.length} usuarios cargados (Total)`);
            
            // Contar activos e inactivos para debug (maneja tanto booleanos como números)
            const activos = allUsers.filter(u => u.active === true || u.active === 1).length;
            const inactivos = allUsers.filter(u => u.active === false || u.active === 0).length;
            console.log(`   📊 Activos: ${activos} | Inactivos: ${inactivos}`);
            
            // Aplicar filtros actuales (por si había alguno seleccionado)
            applyFilters();
        } else {
            console.error('❌ Error en respuesta:', result);
            tbody.innerHTML = `
                <tr>
                    <td colspan="6" class="text-center text-danger">
                        <i class="fas fa-exclamation-triangle"></i>
                        Error cargando usuarios
                    </td>
                </tr>
            `;
        }
        
    } catch (error) {
        console.error('❌ Error cargando usuarios:', error);
        tbody.innerHTML = `
            <tr>
                <td colspan="6" class="text-center text-danger">
                    <i class="fas fa-exclamation-triangle"></i>
                    Error cargando usuarios
                </td>
            </tr>
        `;
    }
}

/**
 * Renderiza la tabla de usuarios
 */
function renderUsers(users) {
    const tbody = document.getElementById('usersTable');
    
    if (users.length === 0) {
        tbody.innerHTML = `
            <tr>
                <td colspan="6" class="text-center">
                    <i class="fas fa-info-circle"></i>
                    No se encontraron usuarios con los filtros aplicados
                </td>
            </tr>
        `;
        return;
    }
    
    console.log(`🎨 Renderizando ${users.length} usuarios en la tabla`);
    
    tbody.innerHTML = users.map(user => `
        <tr>
            <td><strong>${user.username}</strong></td>
            <td>${user.full_name}</td>
            <td>${user.email || '-'}</td>
            <td>${getRoleBadge(user.role_id)}</td>
            <td>
                ${(user.active === true || user.active === 1) ? 
                    '<span class="badge badge-success">Activo</span>' :
                    '<span class="badge badge-secondary">Inactivo</span>'
                }
            </td>
            <td class="actions">
                <button 
                    onclick="editUser(${user.id})" 
                    class="btn btn-sm btn-primary"
                    title="Editar"
                >
                    <i class="fas fa-edit"></i>
                </button>
                <button 
                    onclick="handleToggleUser(${user.id}, ${user.active ? 'true' : 'false'})" 
                    class="btn btn-sm ${(user.active === true || user.active === 1) ? 'btn-warning' : 'btn-success'}"
                    title="${(user.active === true || user.active === 1) ? 'Desactivar' : 'Activar'}"
                >
                    <i class="fas fa-${(user.active === true || user.active === 1) ? 'ban' : 'check'}"></i>
                </button>
                <button 
                    onclick="handleDeleteUser(${user.id}, '${user.username}')" 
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
 * Configura los filtros
 */
function setupFilters() {
    const searchInput = document.getElementById('searchInput');
    const roleFilter = document.getElementById('roleFilter');
    const statusFilter = document.getElementById('statusFilter');
    
    let searchTimeout;
    
    searchInput.addEventListener('input', function() {
        clearTimeout(searchTimeout);
        searchTimeout = setTimeout(applyFilters, 300);
    });
    
    roleFilter.addEventListener('change', function() {
        console.log('🔄 Filtro de rol cambiado a:', this.value);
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
    const roleFilter = document.getElementById('roleFilter').value;
    const statusFilter = document.getElementById('statusFilter').value;
    
    console.log('🔍 Aplicando filtros:', {
        busqueda: searchTerm || '(ninguna)',
        rol: roleFilter || '(todos)',
        estado: statusFilter || '(todos)'
    });
    
    let filtered = [...allUsers]; // Crear copia del array
    
    console.log(`📊 Usuarios antes de filtrar: ${filtered.length}`);
    
    // Filtro de búsqueda
    if (searchTerm) {
        filtered = filtered.filter(u => 
            u.username.toLowerCase().includes(searchTerm) ||
            u.full_name.toLowerCase().includes(searchTerm) ||
            (u.email && u.email.toLowerCase().includes(searchTerm))
        );
        console.log(`   ✅ Después de filtro de búsqueda: ${filtered.length}`);
    }
    
    // Filtro de rol
    if (roleFilter) {
        filtered = filtered.filter(u => u.role_id === parseInt(roleFilter));
        console.log(`   ✅ Después de filtro de rol: ${filtered.length}`);
    }
    
    // Filtro de estado
    if (statusFilter === 'active') {
        // Comparar con == para aceptar tanto true como 1
        filtered = filtered.filter(u => u.active == true || u.active === 1);
        console.log(`   ✅ Después de filtro activos: ${filtered.length}`);
    } else if (statusFilter === 'inactive') {
        // Comparar con == para aceptar tanto false como 0
        filtered = filtered.filter(u => u.active == false || u.active === 0);
        console.log(`   ✅ Después de filtro inactivos: ${filtered.length}`);
    }
    
    console.log(`📊 Usuarios después de todos los filtros: ${filtered.length}`);
    
    renderUsers(filtered);
}

/**
 * Abre el modal para crear usuario
 */
function openCreateUserModal() {
    editingUserId = null;
    
    document.getElementById('modalTitle').innerHTML = '<i class="fas fa-user-plus"></i> Crear Usuario';
    document.getElementById('userForm').reset();
    document.getElementById('passwordGroup').style.display = 'block';
    document.getElementById('password').required = true;
    
    document.getElementById('userModal').classList.add('active');
}

/**
 * Edita un usuario
 */
async function editUser(userId) {
    const user = allUsers.find(u => u.id === userId);
    
    if (!user) return;
    
    editingUserId = userId;
    
    document.getElementById('modalTitle').innerHTML = '<i class="fas fa-edit"></i> Editar Usuario';
    document.getElementById('username').value = user.username;
    document.getElementById('fullName').value = user.full_name;
    document.getElementById('email').value = user.email || '';
    document.getElementById('roleId').value = user.role_id;
    
    // Ocultar campo de contraseña al editar
    document.getElementById('passwordGroup').style.display = 'none';
    document.getElementById('password').required = false;
    document.getElementById('password').value = '';
    
    document.getElementById('userModal').classList.add('active');
}

/**
 * Cierra el modal
 */
function closeUserModal() {
    document.getElementById('userModal').classList.remove('active');
    document.getElementById('userForm').reset();
    editingUserId = null;
}

/**
 * Guarda el usuario (crear o editar)
 */
async function saveUser(event) {
    event.preventDefault();
    
    const data = {
        username: document.getElementById('username').value.trim(),
        full_name: document.getElementById('fullName').value.trim(),
        email: document.getElementById('email').value.trim() || null,
        role_id: parseInt(document.getElementById('roleId').value)
    };
    
    // Agregar contraseña solo si es creación
    if (!editingUserId) {
        const password = document.getElementById('password').value;
        if (password.length < 6) {
            showToast('⚠️ La contraseña debe tener al menos 6 caracteres', 'error');
            return;
        }
        data.password = password;
    }
    
    console.log('💾 Guardando usuario:', data);
    
    try {
        let result;
        
        if (editingUserId) {
            // Editar usuario existente
            result = await updateUser(editingUserId, data);
        } else {
            // Verificar si existe un usuario inactivo con ese username
            const existingUser = allUsers.find(
                u => u.username.toLowerCase() === data.username.toLowerCase() && 
                     (u.active === false || u.active === 0)
            );
            
            if (existingUser) {
                console.log('⚠️ Usuario inactivo encontrado:', existingUser);
                
                // Guardar datos para reactivación
                reactivateUserData = {
                    existingUser: existingUser,
                    newData: data
                };
                
                // Mostrar modal de confirmación
                openReactivateModal(existingUser);
                return; // Salir aquí, el modal manejará la reactivación
            }
            
            // Si no existe inactivo, crear nuevo usuario
            result = await createUser(data);
        }
        
        console.log('📊 Respuesta:', result);
        
        if (result.success) {
            const message = editingUserId ? 
                '✅ Usuario actualizado exitosamente' : 
                '✅ Usuario creado exitosamente';
            
            console.log(message);
            showToast(message, 'success');
            closeUserModal();
            await loadUsers();
        } else {
            console.error('❌ Error:', result);
            
            // Mensaje más específico para username duplicado
            if (result.error && result.error.includes('ya existe')) {
                showToast('❌ ' + result.error + '. Verifica que no exista como usuario activo.', 'error');
            } else {
                showToast(result.error || 'Error al guardar usuario', 'error');
            }
        }
        
    } catch (error) {
        console.error('❌ Error guardando usuario:', error);
        showToast('Error al guardar usuario', 'error');
    }
}

/**
 * Abre el modal de reactivación
 */
function openReactivateModal(existingUser) {
    document.getElementById('reactivateUsername').textContent = existingUser.username;
    document.getElementById('reactivateName').textContent = `Nombre: ${existingUser.full_name}`;
    document.getElementById('reactivateRole').textContent = `Rol: ${getRoleNameById(existingUser.role_id)}`;
    
    document.getElementById('reactivateModal').classList.add('active');
}

/**
 * Cierra el modal de reactivación
 */
function closeReactivateModal() {
    document.getElementById('reactivateModal').classList.remove('active');
    reactivateUserData = null;
}

/**
 * Confirma la reactivación del usuario
 */
async function confirmReactivate() {
    if (!reactivateUserData) return;
    
    const { existingUser, newData } = reactivateUserData;
    
    console.log('🔄 Reactivando usuario ID:', existingUser.id);
    
    try {
        // Primero actualizar los datos
        const updateResult = await updateUser(existingUser.id, newData);
        
        if (updateResult.success) {
            // Luego activarlo
            const toggleResult = await toggleUserStatus(existingUser.id);
            
            if (toggleResult.success) {
                console.log('✅ Usuario reactivado exitosamente');
                showToast('✅ Usuario reactivado y actualizado exitosamente', 'success');
                closeReactivateModal();
                closeUserModal();
                await loadUsers();
            } else {
                showToast(toggleResult.error || 'Error al reactivar usuario', 'error');
            }
        } else {
            showToast(updateResult.error || 'Error al actualizar usuario', 'error');
        }
    } catch (error) {
        console.error('❌ Error en reactivación:', error);
        showToast('Error al reactivar usuario', 'error');
    }
}

/**
 * Activa o desactiva un usuario
 */
async function handleToggleUser(userId, currentStatus) {
    const action = currentStatus ? 'desactivar' : 'activar';
    
    if (!confirm(`¿Estás seguro de ${action} este usuario?`)) {
        return;
    }
    
    console.log(`🔄 ${action} usuario ID:`, userId);
    
    try {
        // Usar toggleUserStatus de api.js
        const result = await toggleUserStatus(userId);
        
        console.log('📊 Respuesta:', result);
        
        if (result.success) {
            console.log(`✅ Usuario ${action}do`);
            showToast(`✅ Usuario ${action}do exitosamente`, 'success');
            await loadUsers();
        } else {
            console.error('❌ Error:', result);
            showToast(result.error || `Error al ${action} usuario`, 'error');
        }
        
    } catch (error) {
        console.error('❌ Error cambiando estado:', error);
        showToast(`Error al ${action} usuario`, 'error');
    }
}

/**
 * Elimina un usuario permanentemente
 */
async function handleDeleteUser(userId, username) {
    // Doble confirmación para eliminar
    const confirmFirst = confirm(
        `⚠️ ADVERTENCIA: Estás a punto de ELIMINAR PERMANENTEMENTE al usuario "${username}".\n\n` +
        `Esta acción NO se puede deshacer.\n\n` +
        `Si solo quieres desactivar el usuario temporalmente, usa el botón de desactivar en su lugar.\n\n` +
        `¿Estás seguro de que quieres ELIMINAR este usuario?`
    );
    
    if (!confirmFirst) {
        console.log('❌ Eliminación cancelada por el usuario');
        return;
    }
    
    // Segunda confirmación
    const confirmSecond = confirm(
        `🔴 ÚLTIMA CONFIRMACIÓN 🔴\n\n` +
        `Vas a eliminar permanentemente a "${username}".\n\n` +
        `Escribe mentalmente "CONFIRMAR" y presiona OK para continuar.`
    );
    
    if (!confirmSecond) {
        console.log('❌ Eliminación cancelada en segunda confirmación');
        return;
    }
    
    console.log(`🗑️ Eliminando usuario ID: ${userId}, Username: ${username}`);
    
    try {
        const result = await deleteUser(userId);
        
        console.log('📊 Respuesta:', result);
        
        if (result.success) {
            console.log(`✅ Usuario eliminado permanentemente`);
            showToast('✅ Usuario eliminado permanentemente', 'success');
            await loadUsers();
        } else {
            console.error('❌ Error:', result);
            showToast(result.error || 'Error al eliminar usuario', 'error');
        }
        
    } catch (error) {
        console.error('❌ Error eliminando usuario:', error);
        showToast('Error al eliminar usuario', 'error');
    }
}

/**
 * Alterna visibilidad de contraseña
 */
function togglePasswordVisibility(inputId) {
    const input = document.getElementById(inputId);
    const icon = input.nextElementSibling.querySelector('i');
    
    if (input.type === 'password') {
        input.type = 'text';
        icon.classList.remove('fa-eye');
        icon.classList.add('fa-eye-slash');
    } else {
        input.type = 'password';
        icon.classList.remove('fa-eye-slash');
        icon.classList.add('fa-eye');
    }
}

/**
 * Obtiene el nombre del rol por ID
 */
function getRoleNameById(roleId) {
    const roles = {
        1: 'Administrador',
        2: 'Docente',
        3: 'Portería'
    };
    return roles[roleId] || 'Desconocido';
}