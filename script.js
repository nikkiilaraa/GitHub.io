
// ==========================================
// CONFIGURACIÓN DE SUPABASE
// ==========================================
const SUPABASE_URL = "PEGA_AQUI_TU_PROJECT_URL";
const SUPABASE_KEY = "PEGA_AQUI_TU_PUBLISHABLE_KEY";

const db = window.supabase.createClient(SUPABASE_URL, SUPABASE_KEY);

// ==========================================
// FORMULARIO ORIGINAL
// ==========================================
function handleRegister(event) {
  event.preventDefault();

  const formContainer = document.getElementById('form-container');
  const confirmationContainer = document.getElementById('confirmation-container');

  if (formContainer && confirmationContainer) {
    formContainer.classList.add('hidden');
    confirmationContainer.classList.remove('hidden');
  }
}

function resetForm() {
  const formContainer = document.getElementById('form-container');
  const confirmationContainer = document.getElementById('confirmation-container');
  const signupForm = document.getElementById('signup-form');

  if (signupForm) signupForm.reset();

  if (formContainer && confirmationContainer) {
    confirmationContainer.classList.add('hidden');
    formContainer.classList.remove('hidden');
  }
}

// ==========================================
// CUENTAS DE USUARIO
// ==========================================
let usuarioActual = null;

function mensaje(texto, error = false) {
  const elemento = document.getElementById('account-message');
  if (!elemento) return;

  elemento.textContent = texto;
  elemento.style.color = error ? '#dc2626' : '#047857';
}

async function registrarUsuario(event) {
  event.preventDefault();

  const email = document.getElementById('register-email').value.trim();
  const password = document.getElementById('register-password').value;

  const { data, error } = await db.auth.signUp({ email, password });

  if (error) {
    mensaje('Error al crear cuenta: ' + error.message, true);
    return;
  }

  if (data.session) {
    usuarioActual = data.user;
    mensaje('¡Cuenta creada correctamente!');
    await actualizarPantalla();
  } else {
    mensaje('Cuenta creada. Revisa tu correo para confirmar tu registro.');
  }

  document.getElementById('register-form').reset();
}

async function entrarUsuario(event) {
  event.preventDefault();

  const email = document.getElementById('login-email').value.trim();
  const password = document.getElementById('login-password').value;

  const { data, error } = await db.auth.signInWithPassword({
    email,
    password
  });

  if (error) {
    mensaje('Error al iniciar sesión: ' + error.message, true);
    return;
  }

  usuarioActual = data.user;
  mensaje('¡Bienvenido!');
  document.getElementById('login-form').reset();
  await actualizarPantalla();
}

async function salirUsuario() {
  const { error } = await db.auth.signOut();

  if (error) {
    mensaje('Error al cerrar sesión: ' + error.message, true);
    return;
  }

  usuarioActual = null;
  mensaje('Sesión cerrada.');
  await actualizarPantalla();
}

// ==========================================
// MOSTRAR CUENTA Y FAVORITOS
// ==========================================
async function actualizarPantalla() {
  const authPanel = document.getElementById('auth-panel');
  const userPanel = document.getElementById('user-panel');
  const lista = document.getElementById('favorites-list');
  const vacio = document.getElementById('empty-favorites');

  if (!usuarioActual) {
    authPanel.classList.remove('hidden');
    userPanel.classList.add('hidden');
    lista.replaceChildren();
    vacio.classList.remove('hidden');
    return;
  }

  authPanel.classList.add('hidden');
  userPanel.classList.remove('hidden');

  document.getElementById('current-user').textContent =
    usuarioActual.email;

  await cargarFavoritos();
}

// ==========================================
// GUARDAR CURSO FAVORITO
// ==========================================
async function guardarFavorito(nombreCurso) {
  if (!usuarioActual) {
    mensaje('Inicia sesión para guardar cursos.', true);
    document.getElementById('favoritos').scrollIntoView({
      behavior: 'smooth'
    });
    return;
  }

  const { error } = await db
    .from('cursos_favoritos')
    .insert({
      user_id: usuarioActual.id,
      curso_nombre: nombreCurso
    });

  if (error) {
    mensaje(
      error.code === '23505'
        ? 'Ese curso ya está en tus favoritos.'
        : 'Error al guardar: ' + error.message,
      error.code !== '23505'
    );
    return;
  }

  mensaje('Curso guardado correctamente.');
  await cargarFavoritos();
}

// ==========================================
// CONSULTAR FAVORITOS DE LA CUENTA ACTUAL
// ==========================================
async function cargarFavoritos() {
  const lista = document.getElementById('favorites-list');
  const vacio = document.getElementById('empty-favorites');

  const { data, error } = await db
    .from('cursos_favoritos')
    .select('id, curso_nombre')
    .eq('user_id', usuarioActual.id)
    .order('creado_en', { ascending: false });

  if (error) {
    mensaje('Error al cargar favoritos: ' + error.message, true);
    return;
  }

  lista.replaceChildren();

  if (!data || data.length === 0) {
    vacio.classList.remove('hidden');
    return;
  }

  vacio.classList.add('hidden');

  data.forEach(curso => {
    const elemento = document.createElement('li');
    elemento.className = 'favorite-item';

    const nombre = document.createElement('span');
    nombre.textContent = curso.curso_nombre;

    const boton = document.createElement('button');
    boton.textContent = 'Quitar';
    boton.type = 'button';
    boton.className = 'remove-button';

    boton.addEventListener('click', () => eliminarFavorito(curso.id));

    elemento.append(nombre, boton);
    lista.appendChild(elemento);
  });
}

// ==========================================
// ELIMINAR FAVORITO
// ==========================================
async function eliminarFavorito(id) {
  const { error } = await db
    .from('cursos_favoritos')
    .delete()
    .eq('id', id)
    .eq('user_id', usuarioActual.id);

  if (error) {
    mensaje('Error al eliminar: ' + error.message, true);
    return;
  }

  mensaje('Curso eliminado.');
  await cargarFavoritos();
}

// ==========================================
// INICIO Y MENÚ MÓVIL
// ==========================================
document.addEventListener('DOMContentLoaded', async () => {
  const menuBtn = document.getElementById('mobile-menu-btn');
  const mobileMenu = document.getElementById('mobile-menu');
  const mobileLinks = document.querySelectorAll('.mobile-link');

  if (menuBtn && mobileMenu) {
    menuBtn.addEventListener('click', () => {
      mobileMenu.classList.toggle('hidden');
    });

    mobileLinks.forEach(link => {
      link.addEventListener('click', () => {
        mobileMenu.classList.add('hidden');
      });
    });
  }

  document.getElementById('register-form')
    ?.addEventListener('submit', registrarUsuario);

  document.getElementById('login-form')
    ?.addEventListener('submit', entrarUsuario);

  document.getElementById('logout-button')
    ?.addEventListener('click', salirUsuario);

  document.getElementById('signup-form')
    ?.addEventListener('submit', handleRegister);

  document.getElementById('reset-form-button')
    ?.addEventListener('click', resetForm);

  document.querySelectorAll('.favorite-button').forEach(boton => {
    boton.addEventListener('click', () => {
      guardarFavorito(boton.dataset.course);
    });
  });

  const { data, error } = await db.auth.getSession();

  if (error) {
    mensaje(error.message, true);
    return;
  }

  usuarioActual = data.session?.user ?? null;
  await actualizarPantalla();

  db.auth.onAuthStateChange((_evento, session) => {
    usuarioActual = session?.user ?? null;
    setTimeout(() => actualizarPantalla(), 0);
  });
});
