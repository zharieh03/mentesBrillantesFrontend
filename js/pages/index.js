
        // Verificar si ya está logueado
        if (isAuthenticated()) {
            redirectToDashboard();
        }

        /**
         * Maneja el submit del formulario
         */
        async function handleLogin(event) {
            event.preventDefault();
            
            const username = document.getElementById('username').value.trim();
            const password = document.getElementById('password').value;
            const remember = document.getElementById('rememberMe').checked;
            
            // Deshabilitar botón
            const btn = document.getElementById('loginBtn');
            const originalText = btn.innerHTML;
            btn.disabled = true;
            btn.innerHTML = '<i class="fas fa-spinner fa-spin"></i> Iniciando...';
            
            // Intentar login
            await login(username, password, remember);
            
            // Rehabilitar botón
            btn.disabled = false;
            btn.innerHTML = originalText;
        }

        /**
         * Alterna visibilidad de contraseña
         */
        function togglePassword() {
            const passwordInput = document.getElementById('password');
            const icon = document.getElementById('toggleIcon');
            
            if (passwordInput.type === 'password') {
                passwordInput.type = 'text';
                icon.classList.remove('fa-eye');
                icon.classList.add('fa-eye-slash');
            } else {
                passwordInput.type = 'password';
                icon.classList.remove('fa-eye-slash');
                icon.classList.add('fa-eye');
            }
        }

        /**
         * Muestra/oculta usuarios de prueba
         */
        function toggleDevUsers() {
            const devUsers = document.getElementById('devUsers');
            devUsers.style.display = devUsers.style.display === 'none' ? 'block' : 'none';
        }

        /**
         * Llena las credenciales automáticamente
         */
        function fillCredentials(username, password) {
            document.getElementById('username').value = username;
            document.getElementById('password').value = password;
            document.getElementById('rememberMe').checked = true;
            
            showToast(`Credenciales cargadas: ${username}`, 'info');
        }
    