// js/scriptv2.js - Sistema de Gestión de Taller de Motocicletas
// PARTE 1: Configuración inicial y funciones utilitarias

const API_BASE = 'php/';

// ==================== VERIFICACIÓN INICIAL ====================
console.log('=== INICIANDO SCRIPT ===');

// Cargar estadísticas al iniciar
document.addEventListener('DOMContentLoaded', function() {
    cargarEstadisticas();
});

// ==================== FUNCIONES UTILITARIAS ====================

// Función para formatear fecha
function formatearFecha(fecha) {
    if (!fecha) return '-';
    const date = new Date(fecha);
    return date.toLocaleDateString('es-MX', {
        year: 'numeric',
        month: 'short',
        day: 'numeric'
    });
}

// Función para mostrar mensajes
function mostrarMensaje(mensaje, tipo = 'success') {
    const alerta = document.createElement('div');
    alerta.className = `alert alert-${tipo}`;
    alerta.textContent = mensaje;
    
    document.body.prepend(alerta);
    
    setTimeout(() => {
        alerta.remove();
    }, 5000);
}

// Función auxiliar para manejar respuestas JSON
function handleJsonResponse(response) {
    if (!response.ok) {
        throw new Error(`HTTP ${response.status}`);
    }
    return response.json().catch(error => {
        console.warn('Respuesta JSON inválida, usando valor por defecto');
        return { total: 0 };
    });
}

// Función para cargar estadísticas rápidas
async function cargarEstadisticas() {
    try {
        const [clientesResp, productosResp, serviciosResp] = await Promise.all([
            fetch(`${API_BASE}clientes.php?accion=contar`).then(handleJsonResponse),
            fetch(`${API_BASE}productos.php?accion=contar`).then(handleJsonResponse),
            fetch(`${API_BASE}servicios.php?accion=contar`).then(handleJsonResponse)
        ]);

        document.getElementById('total-clientes').textContent = clientesResp.total || '0';
        document.getElementById('total-productos').textContent = productosResp.total || '0';
        document.getElementById('total-servicios').textContent = serviciosResp.total || '0';
        
    } catch (error) {
        console.error('Error cargando estadísticas:', error);
        // Si hay error, mostrar valores por defecto
        document.getElementById('total-clientes').textContent = '0';
        document.getElementById('total-productos').textContent = '0';
        document.getElementById('total-servicios').textContent = '0';
    }
}

// PARTE 2: Secciones Clientes y Productos

// ==================== SECCIÓN CLIENTES ====================

function cargarSeccionClientes() {
    const contenido = document.getElementById('contenido-principal');
    
    contenido.innerHTML = `
        <section id="seccion-clientes">
            <h2>👥 Gestión de Clientes</h2>
            
            <div class="form-cliente">
                <h3 id="titulo-form-cliente">➕ Agregar Nuevo Cliente</h3>
                <form id="formCliente" onsubmit="guardarCliente(event)" class="grid-form">
                    <input type="hidden" id="clienteId" name="id_cliente">
                    
                    <div class="form-group">
                        <label for="clienteNombre">Nombre *</label>
                        <input type="text" id="clienteNombre" name="nombre" required>
                    </div>
                    
                    <div class="form-group">
                        <label for="clienteApellido">Apellido</label>
                        <input type="text" id="clienteApellido" name="apellido">
                    </div>
                    
                    <div class="form-group">
                        <label for="clienteTelefono">Teléfono</label>
                        <input type="tel" id="clienteTelefono" name="telefono">
                    </div>
                    
                    <div class="form-group">
                        <label for="clienteEmail">Email</label>
                        <input type="email" id="clienteEmail" name="email">
                    </div>
                    
                    <div class="form-group form-full-width">
                        <label for="clienteDireccion">Dirección</label>
                        <textarea id="clienteDireccion" name="direccion" rows="3"></textarea>
                    </div>
                    
                    <div class="form-full-width">
                        <button type="submit" class="btn btn-success">💾 Guardar Cliente</button>
                        <button type="button" class="btn" onclick="limpiarFormularioCliente()">🔄 Limpiar</button>
                    </div>
                </form>
            </div>

            <div class="table-container">
                <h3>📋 Lista de Clientes</h3>
                <div id="lista-clientes">
                    <p>Cargando clientes...</p>
                </div>
            </div>
        </section>
    `;
    
    // Cargar la lista de clientes
    cargarClientes();
}

// Cargar lista de clientes desde la base de datos
async function cargarClientes() {
    try {
        const response = await fetch(`${API_BASE}clientes.php?accion=listar`);
        const clientes = await response.json();
        
        mostrarClientes(clientes);
    } catch (error) {
        document.getElementById('lista-clientes').innerHTML = 
            '<p class="error">Error al cargar clientes: ' + error.message + '</p>';
    }
}

// Mostrar clientes en la tabla
function mostrarClientes(clientes) {
    const contenedor = document.getElementById('lista-clientes');
    
    if (!clientes || clientes.length === 0) {
        contenedor.innerHTML = '<p>No hay clientes registrados.</p>';
        return;
    }
    
    let html = `
        <table>
            <thead>
                <tr>
                    <th>ID</th>
                    <th>Nombre</th>
                    <th>Apellido</th>
                    <th>Teléfono</th>
                    <th>Email</th>
                    <th>Fecha Registro</th>
                    <th>Acciones</th>
                </tr>
            </thead>
            <tbody>
    `;
    
    clientes.forEach(cliente => {
        html += `
            <tr>
                <td>${cliente.id_cliente}</td>
                <td>${cliente.nombre}</td>
                <td>${cliente.apellido || '-'}</td>
                <td>${cliente.telefono || '-'}</td>
                <td>${cliente.email || '-'}</td>
                <td>${formatearFecha(cliente.fecha_registro)}</td>
                <td class="acciones">
                    <button class="btn btn-warning" onclick="editarCliente(${cliente.id_cliente})">
                        ✏️ Editar
                    </button>
                    <button class="btn btn-danger" onclick="eliminarCliente(${cliente.id_cliente})">
                        🗑️ Eliminar
                    </button>
                </td>
            </tr>
        `;
    });
    
    html += '</tbody></table>';
    contenedor.innerHTML = html;
}

// Guardar cliente (crear o actualizar)
async function guardarCliente(event) {
    event.preventDefault();
    
    const formData = new FormData(document.getElementById('formCliente'));
    const clienteId = document.getElementById('clienteId').value;
    
    const accion = clienteId ? 'actualizar' : 'crear';
    const url = `${API_BASE}clientes.php?accion=${accion}`;
    
    try {
        const response = await fetch(url, {
            method: 'POST',
            body: formData
        });
        
        const resultado = await response.json();
        
        if (resultado.success) {
            alert('✅ ' + resultado.message);
            limpiarFormularioCliente();
            cargarClientes();
            cargarEstadisticas();
        } else {
            alert('❌ Error: ' + resultado.error);
        }
    } catch (error) {
        alert('❌ Error de conexión: ' + error.message);
    }
}

// Editar cliente
async function editarCliente(id) {
    try {
        const response = await fetch(`${API_BASE}clientes.php?accion=obtener&id=${id}`);
        const cliente = await response.json();
        
        if (cliente.error) {
            alert('Error: ' + cliente.error);
            return;
        }
        
        // Llenar el formulario con los datos del cliente
        document.getElementById('clienteId').value = cliente.id_cliente;
        document.getElementById('clienteNombre').value = cliente.nombre;
        document.getElementById('clienteApellido').value = cliente.apellido || '';
        document.getElementById('clienteTelefono').value = cliente.telefono || '';
        document.getElementById('clienteEmail').value = cliente.email || '';
        document.getElementById('clienteDireccion').value = cliente.direccion || '';
        
        document.getElementById('titulo-form-cliente').textContent = '✏️ Editar Cliente';
        
        // Hacer scroll al formulario
        document.getElementById('formCliente').scrollIntoView({ behavior: 'smooth' });
        
    } catch (error) {
        alert('Error al cargar cliente: ' + error.message);
    }
}

// Eliminar cliente
async function eliminarCliente(id) {
    if (!confirm('¿Estás seguro de que quieres eliminar este cliente?')) {
        return;
    }
    
    try {
        const response = await fetch(`${API_BASE}clientes.php?accion=eliminar&id=${id}`);
        const resultado = await response.json();
        
        if (resultado.success) {
            alert('✅ ' + resultado.message);
            cargarClientes();
            cargarEstadisticas();
        } else {
            alert('❌ Error: ' + resultado.error);
        }
    } catch (error) {
        alert('❌ Error de conexión: ' + error.message);
    }
}

// Limpiar formulario de cliente
function limpiarFormularioCliente() {
    document.getElementById('formCliente').reset();
    document.getElementById('clienteId').value = '';
    document.getElementById('titulo-form-cliente').textContent = '➕ Agregar Nuevo Cliente';
}

// ==================== SECCIÓN PRODUCTOS ====================

function cargarSeccionProductos() {
    const contenido = document.getElementById('contenido-principal');
    
    contenido.innerHTML = `
        <section id="seccion-productos">
            <h2>📦 Gestión de Inventario</h2>
            
            <div class="form-cliente">
                <h3 id="titulo-form-producto">➕ Agregar Nuevo Producto</h3>
                <form id="formProducto" onsubmit="guardarProducto(event)" class="grid-form">
                    <input type="hidden" id="productoId" name="id_producto">
                    
                    <div class="form-group form-full-width">
                        <label for="productoNombre">Nombre del Producto *</label>
                        <input type="text" id="productoNombre" name="nombre" required>
                    </div>
                    
                    <div class="form-group form-full-width">
                        <label for="productoDescripcion">Descripción</label>
                        <textarea id="productoDescripcion" name="descripcion" rows="2"></textarea>
                    </div>
                    
                    <div class="form-group">
                        <label for="productoCategoria">Categoría</label>
                        <select id="productoCategoria" name="id_categoria" onchange="toggleNuevaCategoria()">
                            <option value="">Seleccionar categoría</option>
                            <option value="nueva">Otros (escribir categoria)</option>
                        </select>
                    </div>
                    
                    <div class="form-group" id="nuevaCategoriaGroup" style="display: none;">
                        <label for="nuevaCategoria">Nueva Categoría</label>
                        <input type="text" id="nuevaCategoria" name="nueva_categoria" placeholder="Escribe la nueva categoría">
                    </div>
                    
                    <div class="form-group">
                        <label for="productoProveedor">Proveedor</label>
                        <select id="productoProveedor" name="id_proveedor" onchange="toggleNuevoProveedor()">
                            <option value="">Seleccionar proveedor</option>
                            <option value="nueva">Otros (escribir Proveedor)</option>
                        </select>
                    </div>
                    
                    <div class="form-group" id="nuevoProveedorGroup" style="display: none;">
                        <label for="nuevoProveedor">Nuevo Proveedor</label>
                        <input type="text" id="nuevoProveedor" name="nuevo_proveedor" placeholder="Escribe el nuevo proveedor">
                    </div>
                    
                    <div class="form-group">
                        <label for="productoPrecioCompra">Precio de Compra</label>
                        <input type="number" id="productoPrecioCompra" name="precio_compra" step="0.01" min="0">
                    </div>
                    
                    <div class="form-group">
                        <label for="productoPrecioVenta">Precio de Venta</label>
                        <input type="number" id="productoPrecioVenta" name="precio_venta" step="0.01" min="0">
                    </div>
                    
                    <div class="form-group">
                        <label for="productoStock">Stock Actual</label>
                        <input type="number" id="productoStock" name="stock" min="0" value="0">
                    </div>
                    
                    <div class="form-group">
                        <label for="productoStockMinimo">Stock Mínimo</label>
                        <input type="number" id="productoStockMinimo" name="stock_minimo" min="0" value="5">
                    </div>
                    
                    <div class="form-group">
                        <label for="productoCodigoBarras">Código de Barras</label>
                        <input type="text" id="productoCodigoBarras" name="codigo_barras">
                    </div>
                    
                    <div class="form-full-width">
                        <button type="submit" class="btn btn-success">💾 Guardar Producto</button>
                        <button type="button" class="btn" onclick="limpiarFormularioProducto()">🔄 Limpiar</button>
                    </div>
                </form>
            </div>

            <div class="table-container">
                <h3>📋 Inventario de Productos</h3>
                <div id="lista-productos">
                    <p>Cargando productos...</p>
                </div>
            </div>
        </section>
    `;
    
    // Cargar datos para los selectores
    cargarCategoriasYProveedores();
    // Cargar la lista de productos
    cargarProductos();
}

// PARTE 3: Funciones de Productos y Navegación

// ==================== FUNCIONES DE PRODUCTOS ====================

// NUEVAS FUNCIONES PARA MOSTRAR/OCULTAR CAMPOS "OTROS"
function toggleNuevaCategoria() {
    const categoriaSelect = document.getElementById('productoCategoria');
    const nuevaCategoriaGroup = document.getElementById('nuevaCategoriaGroup');
    const nuevaCategoriaInput = document.getElementById('nuevaCategoria');
    
    if (categoriaSelect.value === 'nueva') {
        nuevaCategoriaGroup.style.display = 'block';
        nuevaCategoriaInput.required = true;
    } else {
        nuevaCategoriaGroup.style.display = 'none';
        nuevaCategoriaInput.required = false;
        nuevaCategoriaInput.value = '';
    }
}

function toggleNuevoProveedor() {
    const proveedorSelect = document.getElementById('productoProveedor');
    const nuevoProveedorGroup = document.getElementById('nuevoProveedorGroup');
    const nuevoProveedorInput = document.getElementById('nuevoProveedor');
    
    if (proveedorSelect.value === 'nueva') {
        nuevoProveedorGroup.style.display = 'block';
        nuevoProveedorInput.required = true;
    } else {
        nuevoProveedorGroup.style.display = 'none';
        nuevoProveedorInput.required = false;
        nuevoProveedorInput.value = '';
    }
}

// Cargar categorías y proveedores para los formularios
async function cargarCategoriasYProveedores() {
    try {
        const [categoriasResponse, proveedoresResponse] = await Promise.all([
            fetch(`${API_BASE}productos.php?accion=categorias`),
            fetch(`${API_BASE}productos.php?accion=proveedores`)
        ]);
        
        const categorias = await categoriasResponse.json();
        const proveedores = await proveedoresResponse.json();
        
        // Llenar selector de categorías
        const selectCategoria = document.getElementById('productoCategoria');
        // Limpiar opciones excepto las primeras dos
        while (selectCategoria.options.length > 2) {
            selectCategoria.remove(2);
        }
        
        // Agregar categorías existentes
        categorias.forEach(categoria => {
            if (categoria.nombre !== 'Otros') {
                const option = document.createElement('option');
                option.value = categoria.id_categoria;
                option.textContent = categoria.nombre;
                selectCategoria.appendChild(option);
            }
        });
        
        // Llenar selector de proveedores
        const selectProveedor = document.getElementById('productoProveedor');
        // Limpiar opciones excepto las primeras dos
        while (selectProveedor.options.length > 2) {
            selectProveedor.remove(2);
        }
        
        // Agregar proveedores existentes
        proveedores.forEach(proveedor => {
            if (proveedor.nombre_empresa !== 'Otros') {
                const option = document.createElement('option');
                option.value = proveedor.id_proveedor;
                option.textContent = proveedor.nombre_empresa;
                selectProveedor.appendChild(option);
            }
        });
        
    } catch (error) {
        console.error('Error cargando categorías y proveedores:', error);
    }
}

// Cargar lista de productos desde la base de datos
async function cargarProductos() {
    try {
        const response = await fetch(`${API_BASE}productos.php?accion=listar`);
        const productos = await response.json();
        
        mostrarProductos(productos);
    } catch (error) {
        document.getElementById('lista-productos').innerHTML = 
            '<p class="error">Error al cargar productos: ' + error.message + '</p>';
    }
}

// Mostrar productos en la tabla
function mostrarProductos(productos) {
    const contenedor = document.getElementById('lista-productos');
    
    if (!productos || productos.length === 0) {
        contenedor.innerHTML = '<p>No hay productos en el inventario.</p>';
        return;
    }
    
    let html = `
        <table>
            <thead>
                <tr>
                    <th>ID</th>
                    <th>Nombre</th>
                    <th>Categoría</th>
                    <th>Proveedor</th>
                    <th>P. Compra</th>
                    <th>P. Venta</th>
                    <th>Stock</th>
                    <th>Stock Mín</th>
                    <th>Acciones</th>
                </tr>
            </thead>
            <tbody>
    `;
    
    productos.forEach(producto => {
        // Resaltar productos con stock bajo
        const stockBajo = producto.stock <= producto.stock_minimo;
        const filaStyle = stockBajo ? 'style="background-color: #ffcccc;"' : '';
        
        html += `
            <tr ${filaStyle}>
                <td>${producto.id_producto}</td>
                <td><strong>${producto.nombre}</strong></td>
                <td>${producto.categoria_nombre || '-'}</td>
                <td>${producto.proveedor_nombre || '-'}</td>
                <td>$${parseFloat(producto.precio_compra).toFixed(2)}</td>
                <td><strong>$${parseFloat(producto.precio_venta).toFixed(2)}</strong></td>
                <td>
                    <span class="${stockBajo ? 'stock-bajo' : ''}">${producto.stock}</span>
                </td>
                <td>${producto.stock_minimo}</td>
                <td class="acciones">
                    <button class="btn btn-warning" onclick="editarProducto(${producto.id_producto})">
                        ✏️ Editar
                    </button>
                    <button class="btn btn-danger" onclick="eliminarProducto(${producto.id_producto})">
                        🗑️ Eliminar
                    </button>
                </td>
            </tr>
        `;
    });
    
    html += '</tbody></table>';
    contenedor.innerHTML = html;
}

// Guardar producto (crear o actualizar)
async function guardarProducto(event) {
    event.preventDefault();
    
    const formData = new FormData(document.getElementById('formProducto'));
    const productoId = document.getElementById('productoId').value;
    
    const accion = productoId ? 'actualizar' : 'crear';
    const url = `${API_BASE}productos.php?accion=${accion}`;
    
    try {
        const response = await fetch(url, {
            method: 'POST',
            body: formData
        });
        
        const resultado = await response.json();
        
        if (resultado.success) {
            mostrarMensaje('✅ ' + resultado.message);
            limpiarFormularioProducto();
            cargarProductos();
            cargarEstadisticas();
        } else {
            mostrarMensaje('❌ Error: ' + resultado.error, 'error');
        }
    } catch (error) {
        mostrarMensaje('❌ Error de conexión: ' + error.message, 'error');
    }
}

// Editar producto
async function editarProducto(id) {
    try {
        const response = await fetch(`${API_BASE}productos.php?accion=obtener&id=${id}`);
        const producto = await response.json();
        
        if (producto.error) {
            mostrarMensaje('Error: ' + producto.error, 'error');
            return;
        }
        
        // Llenar el formulario con los datos del producto
        document.getElementById('productoId').value = producto.id_producto;
        document.getElementById('productoNombre').value = producto.nombre;
        document.getElementById('productoDescripcion').value = producto.descripcion || '';
        document.getElementById('productoPrecioCompra').value = producto.precio_compra;
        document.getElementById('productoPrecioVenta').value = producto.precio_venta;
        document.getElementById('productoStock').value = producto.stock;
        document.getElementById('productoStockMinimo').value = producto.stock_minimo;
        document.getElementById('productoCodigoBarras').value = producto.codigo_barras || '';
        
        // Seleccionar categoría y proveedor
        if (producto.id_categoria) {
            document.getElementById('productoCategoria').value = producto.id_categoria;
        }
        if (producto.id_proveedor) {
            document.getElementById('productoProveedor').value = producto.id_proveedor;
        }
        
        document.getElementById('titulo-form-producto').textContent = '✏️ Editar Producto';
        
        // Ocultar campos de "nuevo" en edición
        document.getElementById('nuevaCategoriaGroup').style.display = 'none';
        document.getElementById('nuevoProveedorGroup').style.display = 'none';
        
        // Hacer scroll al formulario
        document.getElementById('formProducto').scrollIntoView({ behavior: 'smooth' });
        
    } catch (error) {
        mostrarMensaje('Error al cargar producto: ' + error.message, 'error');
    }
}

// Eliminar producto
async function eliminarProducto(id) {
    if (!confirm('¿Estás seguro de que quieres eliminar este producto?')) {
        return;
    }
    
    try {
        const response = await fetch(`${API_BASE}productos.php?accion=eliminar&id=${id}`);
        const resultado = await response.json();
        
        if (resultado.success) {
            mostrarMensaje('✅ ' + resultado.message);
            cargarProductos();
            cargarEstadisticas();
        } else {
            mostrarMensaje('❌ Error: ' + resultado.error, 'error');
        }
    } catch (error) {
        mostrarMensaje('❌ Error de conexión: ' + error.message, 'error');
    }
}

// Limpiar formulario de producto
function limpiarFormularioProducto() {
    document.getElementById('formProducto').reset();
    document.getElementById('productoId').value = '';
    document.getElementById('productoStock').value = '0';
    document.getElementById('productoStockMinimo').value = '5';
    document.getElementById('titulo-form-producto').textContent = '➕ Agregar Nuevo Producto';
    
    // Ocultar campos de "nuevo"
    document.getElementById('nuevaCategoriaGroup').style.display = 'none';
    document.getElementById('nuevoProveedorGroup').style.display = 'none';
}

// ==================== FUNCIÓN PARA CARGAR SECCIONES ====================

function cargarSeccion(seccion) {
    const contenido = document.getElementById('contenido-principal');
    
    // Mostrar cargando
    contenido.innerHTML = '<div class="cargando">Cargando...</div>';
    
    // Cargar contenido según la sección
    switch(seccion) {
        case 'clientes':
            cargarSeccionClientes();
            break;
        case 'productos':
            cargarSeccionProductos();
            break;
        case 'ordenes':
            cargarSeccionOrdenes();
            break;
        case 'servicios':
            cargarSeccionServicios();
            break;
        default:
            contenido.innerHTML = '<p>Sección no encontrada</p>';
    }
}

function cargarSeccionOrdenes() {
    console.log('🔧 Iniciando carga de sección órdenes...');
    
    const contenido = document.getElementById('contenido-principal');
    if (!contenido) {
        console.error('❌ No se encuentra el contenido principal');
        return;
    }

    contenido.innerHTML = `
        <section id="seccion-ordenes">
            <div class="estado-sistema">
                <strong>🔍 Estado:</strong> <span id="estado-ordenes">Inicializando...</span>
            </div>
            
            <h2>📋 Órdenes de Servicio</h2>
            
            <!-- Formulario de orden -->
            <div class="form-cliente">
                <h3 id="titulo-form-orden">➕ Nueva Orden de Servicio</h3>
                <form id="formOrden" onsubmit="guardarOrden(event)" class="grid-form">
                    <input type="hidden" id="ordenId" name="id_orden">
                    
                    <div class="form-group">
                        <label for="ordenCliente">Cliente *</label>
                        <select id="ordenCliente" name="id_cliente" required onchange="cargarMotocicletasCliente()">
                            <option value="">Cargando clientes...</option>
                        </select>
                    </div>
                    
                    <!-- MOTOCICLETA: SELECT + BOTÓN PARA AGREGAR NUEVA -->
                    <div class="form-group">
                        <div style="display: flex; justify-content: space-between; align-items: center; margin-bottom: 0.5rem;">
                            <label for="ordenMotocicleta">Motocicleta *</label>
                            <button type="button" class="btn btn-sm btn-success" onclick="mostrarModalAgregarMotocicleta()">
                                ➕ Agregar Nueva
                            </button>
                        </div>
                        <select id="ordenMotocicleta" name="id_motocicleta" required>
                            <option value="">Seleccione cliente primero</option>
                        </select>
                    </div>
                    
                    <div class="form-group">
                        <label for="ordenMecanico">Mecánico asignado</label>
                        <select id="ordenMecanico" name="id_empleado_mecanico">
                            <option value="">Cargando mecánicos...</option>
                        </select>
                    </div>
                    
                    <div class="form-group form-full-width">
                        <label for="ordenProblema">Descripción del problema *</label>
                        <textarea id="ordenProblema" name="descripcion_problema" rows="3" required 
                                  placeholder="Describa detalladamente el problema..."></textarea>
                    </div>
                    
                    <div class="form-group form-full-width">
                        <label for="ordenDiagnostico">Diagnóstico inicial</label>
                        <textarea id="ordenDiagnostico" name="diagnostico" rows="2" 
                                  placeholder="Diagnóstico preliminar..."></textarea>
                    </div>
                    
                    <div class="form-full-width">
                        <button type="submit" class="btn btn-success">💾 Crear Orden</button>
                        <button type="button" class="btn" onclick="limpiarFormularioOrden()">🔄 Limpiar</button>
                    </div>
                </form>
            </div>
            
    
    <div id="modalAgregarMotocicleta" style="display: none; position: fixed; top: 0; left: 0; width: 100%; height: 100%; background: rgba(0,0,0,0.5); justify-content: center; align-items: center; z-index: 1000;">
    <div style="background: white; padding: 2rem; border-radius: 10px; max-width: 500px; width: 90%;">
        <h3>➕ Agregar Nueva Motocicleta</h3>
        <form id="formAgregarMotocicleta" onsubmit="guardarMotocicleta(event)" class="grid-form">
            <div class="form-group">
                <label for="modalMotoMarca">Marca *</label>
                <input type="text" id="modalMotoMarca" name="marca" required placeholder="Ej: Yamaha">
            </div>
            
            <div class="form-group">
                <label for="modalMotoModelo">Modelo *</label>
                <input type="text" id="modalMotoModelo" name="modelo" required placeholder="Ej: YZF-R3">
            </div>
            
            <div class="form-group">
                <label for="modalMotoAño">Año</label>
                <input type="number" id="modalMotoAño" name="año" min="1900" max="2024" placeholder="Ej: 2023">
            </div>
            
            <div class="form-group">
                <label for="modalMotoPlaca">Placa</label>
                <input type="text" id="modalMotoPlaca" name="placa" placeholder="Ej: ABC-123">
            </div>
            
            <div class="form-group">
                <label for="modalMotoColor">Color</label>
                <input type="text" id="modalMotoColor" name="color" placeholder="Ej: Rojo">
            </div>
            
            <div class="form-group">
                <label for="modalMotoKilometraje">Kilometraje</label>
                <input type="number" id="modalMotoKilometraje" name="kilometraje" min="0" placeholder="Ej: 5000">
            </div>
            
            <input type="hidden" id="modalMotoClienteId" name="id_cliente">
            
            <div class="form-full-width" style="display: flex; gap: 1rem; margin-top: 1rem;">
                <button type="submit" class="btn btn-success">💾 Guardar</button>
                <button type="button" class="btn" onclick="cerrarModalAgregarMotocicleta()">Cancelar</button>
            </div>
        </form>
    </div>
</div>

            <!-- Lista de órdenes -->
            <div class="table-container">
                <div style="display: flex; justify-content: space-between; align-items: center;">
                    <h3>📋 Lista de Órdenes de Servicio</h3>
                    <button onclick="recargarOrdenes()" class="btn btn-info">🔄 Actualizar Lista</button>
                </div>
                <div id="lista-ordenes">
                    <div class="cargando">🔄 Cargando órdenes...</div>
                </div>
            </div>
        </section>
    `;

        // Función interna para cargar datos del formulario
    async function cargarDatosFormularioOrden() {
        try {
            actualizarEstado('Cargando datos del formulario...');
            
            console.log('📡 Solicitando datos del formulario...');
            const response = await fetch('php/ordenes.php?accion=datos_formulario&_=' + Date.now());
            
            console.log('📨 Respuesta recibida, status:', response.status);
            
            if (!response.ok) {
                throw new Error(`HTTP ${response.status}: ${response.statusText}`);
            }
            
            const texto = await response.text();
            console.log('📝 Respuesta completa:', texto.substring(0, 500));
            
            let resultado;
            try {
                resultado = JSON.parse(texto);
            } catch (e) {
                console.error('❌ Error parseando JSON:', e);
                throw new Error('Respuesta no es JSON válido: ' + texto.substring(0, 200));
            }
            
            if (!resultado.success) {
                throw new Error(resultado.error || 'Error en la respuesta del servidor');
            }
            
            const datos = resultado.data;
            
            console.log('✅ Datos recibidos:', {
                clientes: datos.clientes?.length || 0,
                motocicletas: datos.motocicletas?.length || 0,
                mecanicos: datos.mecanicos?.length || 0
            });
            
            // Llenar clientes
            const selectCliente = document.getElementById('ordenCliente');
            selectCliente.innerHTML = '<option value="">Seleccionar cliente</option>';
            
            if (datos.clientes && datos.clientes.length > 0) {
                datos.clientes.forEach(cliente => {
                    const option = document.createElement('option');
                    option.value = cliente.id_cliente;
                    option.textContent = `${cliente.nombre} ${cliente.apellido || ''}`.trim();
                    selectCliente.appendChild(option);
                });
            } else {
                selectCliente.innerHTML = '<option value="">No hay clientes registrados</option>';
            }
            
            // Llenar mecánicos
            const selectMecanico = document.getElementById('ordenMecanico');
            selectMecanico.innerHTML = '<option value="">Seleccionar mecánico</option>';
            
            if (datos.mecanicos && datos.mecanicos.length > 0) {
                datos.mecanicos.forEach(mecanico => {
                    const option = document.createElement('option');
                    option.value = mecanico.id_empleado;
                    option.textContent = `${mecanico.nombre} ${mecanico.apellido || ''}`.trim();
                    selectMecanico.appendChild(option);
                });
            } else {
                selectMecanico.innerHTML = '<option value="">No hay mecánicos registrados</option>';
            }
            
            // Guardar datos globalmente para motocicletas
            window.datosFormularioOrden = datos;
            
            actualizarEstado(`✅ Datos cargados: ${datos.clientes?.length || 0} clientes, ${datos.mecanicos?.length || 0} mecánicos`);
            
        } catch (error) {
            console.error('❌ Error cargando datos:', error);
            actualizarEstado(`❌ Error: ${error.message}`);
            
            document.getElementById('ordenCliente').innerHTML = '<option value="">Error cargando clientes</option>';
            document.getElementById('ordenMecanico').innerHTML = '<option value="">Error cargando mecánicos</option>';
        }
    }
    
    // Función interna para cargar clientes y mecánicos (backup)
    async function cargarClientesYMecanicos() {
        try {
            // Cargar clientes
            const clientesResponse = await fetch('php/clientes.php?accion=listar&_=' + Date.now());
            const clientesResult = await clientesResponse.json();
            
            // Cargar empleados (mecánicos)
            const mecanicosResponse = await fetch('php/empleados.php?accion=listar&_=' + Date.now());
            const mecanicosResult = await mecanicosResponse.json();
            
            // Llenar clientes
            const selectCliente = document.getElementById('ordenCliente');
            selectCliente.innerHTML = '<option value="">Seleccionar cliente</option>';
            
            if (clientesResult && clientesResult.length > 0) {
                clientesResult.forEach(cliente => {
                    const option = document.createElement('option');
                    option.value = cliente.id_cliente;
                    option.textContent = `${cliente.nombre} ${cliente.apellido || ''}`.trim();
                    selectCliente.appendChild(option);
                });
            }
            
            // Llenar mecánicos
            const selectMecanico = document.getElementById('ordenMecanico');
            selectMecanico.innerHTML = '<option value="">Seleccionar mecánico</option>';
            
            if (mecanicosResult && mecanicosResult.length > 0) {
                // Filtrar solo mecánicos si hay campo "puesto", si no pos no y  muestra todos
                const mecanicos = mecanicosResult.filter(e => 
                    !e.puesto || e.puesto.toLowerCase().includes('mecánico') || e.puesto.toLowerCase().includes('mecanico')
                );
                
                if (mecanicos.length > 0) {
                    mecanicos.forEach(mecanico => {
                        const option = document.createElement('option');
                        option.value = mecanico.id_empleado || mecanico.id;
                        option.textContent = `${mecanico.nombre} ${mecanico.apellido || ''}`.trim();
                        selectMecanico.appendChild(option);
                    });
                } else {
                    // Si no quieres especificamente a don chuy pues muestra a todos los empleados
                    mecanicosResult.forEach(empleado => {
                        const option = document.createElement('option');
                        option.value = empleado.id_empleado || empleado.id;
                        option.textContent = `${empleado.nombre} ${empleado.apellido || ''}`.trim();
                        selectMecanico.appendChild(option);
                    });
                }
            }
            
            actualizarEstado('✅ Datos básicos cargados');
            
        } catch (error) {
            console.error('❌ Error cargando datos básicos:', error);
            actualizarEstado(`❌ Error: ${error.message}`);
        }
    }
        // Iniciar carga de datos
    setTimeout(() => {
        // Intentar primero cargar los datos completos
        cargarDatosFormularioOrden();
        
        // Si tarda al rededor de  3 sec pues utiliza otro metodo (por eso es tan grande este maldito codigo)
        setTimeout(() => {
            const clienteSelect = document.getElementById('ordenCliente');
            const mecanicoSelect = document.getElementById('ordenMecanico');
            
            if (clienteSelect.innerHTML.includes('Cargando') || 
                mecanicoSelect.innerHTML.includes('Cargando')) {
                console.log('🔄 Usando método alternativo...');
                cargarClientesYMecanicos();
            }
        }, 3000);
        
        cargarOrdenes();
        
        // Agregar evento para cerrar modal al hacer clic fuera
        const modal = document.getElementById('modalAgregarMotocicleta');
        if (modal) {
            modal.onclick = function(event) {
                if (event.target === this) {
                    cerrarModalAgregarMotocicleta();
                }
            };
        }
    }, 100);

    // Función interna para actualizar estado
    function actualizarEstado(mensaje) {
        const elemento = document.getElementById('estado-ordenes');
        if (elemento) {
            elemento.textContent = mensaje;
        }
        console.log('📢 Estado:', mensaje);
    }

    // Función interna para cargar órdenes
    window.cargarOrdenes = async function() {
        try {
            actualizarEstado('Cargando lista de órdenes...');
            
            console.log('📡 Solicitando órdenes...');
            const response = await fetch('php/ordenes.php?accion=listar&_=' + Date.now());
            
            console.log('📨 Respuesta recibida, status:', response.status);
            
            if (!response.ok) {
                throw new Error(`Error HTTP: ${response.status} ${response.statusText}`);
            }
            
            const texto = await response.text();
            console.log('📝 Respuesta completa:', texto);
            
            let resultado;
            try {
                resultado = JSON.parse(texto);
            } catch (e) {
                console.error('❌ Error parseando JSON:', e);
                throw new Error('Respuesta no es JSON válido: ' + texto.substring(0, 100));
            }
            
            if (!resultado.success) {
                throw new Error(resultado.error || 'Error en la respuesta del servidor');
            }
            
            const ordenes = resultado.data || [];
            console.log('✅ Órdenes parseadas:', ordenes);
            
            mostrarOrdenes(ordenes);
            actualizarEstado(`✅ ${ordenes.length} órdenes cargadas correctamente`);
            
        } catch (error) {
            console.error('❌ Error cargando órdenes:', error);
            actualizarEstado(`❌ Error: ${error.message}`);
            
            document.getElementById('lista-ordenes').innerHTML = `
                <div class="alert alert-error">
                    <strong>Error al cargar órdenes:</strong> ${error.message}
                    <br><small>Revisa la consola para más detalles</small>
                </div>
            `;
        }
    }

    // Función interna para mostrar órdenes
    window.mostrarOrdenes = function(ordenes) {
        const contenedor = document.getElementById('lista-ordenes');
        
        if (!ordenes || ordenes.length === 0) {
            contenedor.innerHTML = `
                <div class="alert alert-info">
                    <p>No hay órdenes de servicio registradas.</p>
                    <p><small>Crea una nueva orden usando el formulario superior.</small></p>
                </div>
            `;
            return;
        }
        
        let html = `
            <table class="tabla-ordenes">
                <thead>
                    <tr>
                        <th>ID</th>
                        <th>Cliente</th>
                        <th>Motocicleta</th>
                        <th>Fecha</th>
                        <th>Estado</th>
                        <th>Total</th>
                        <th>Acciones</th>
                    </tr>
                </thead>
                <tbody>
        `;
        
        ordenes.forEach(orden => {
            const estadoInfo = {
                'Recibido': { color: '#f39c12', icon: '📥' },
                'En Diagnóstico': { color: '#3498db', icon: '🔍' },
                'En Reparación': { color: '#9b59b6', icon: '🔧' },
                'Completado': { color: '#27ae60', icon: '✅' },
                'Entregado': { color: '#2c3e50', icon: '🚀' }
            }[orden.estado] || { color: '#7f8c8d', icon: '❓' };
            
            html += `
                <tr>
                    <td><strong>#${orden.id_orden}</strong></td>
                    <td>${orden.cliente_nombre} ${orden.cliente_apellido || ''}</td>
                    <td>${orden.motocicleta_marca} ${orden.motocicleta_modelo}</td>
                    <td>${orden.fecha_entrada}</td>
                    <td>
                        <span class="badge-estado" style="background: ${estadoInfo.color}">
                            ${estadoInfo.icon} ${orden.estado}
                        </span>
                    </td>
                    <td><strong>$${parseFloat(orden.total_orden || 0).toFixed(2)}</strong></td>
                    <td class="acciones">
                        <button class="btn btn-info btn-sm" onclick="verDetallesOrden(${orden.id_orden})" title="Ver detalles">
                            👁️
                        </button>
                        <button class="btn btn-warning btn-sm" onclick="editarOrden(${orden.id_orden})" title="Editar">
                            ✏️
                        </button>
                        <button class="btn btn-danger btn-sm" onclick="eliminarOrden(${orden.id_orden})" title="Eliminar">
                            🗑️
                        </button>
                    </td>
                </tr>
            `;
        });
        
        html += '</tbody></table>';
        contenedor.innerHTML = html;
    }
}
    

// PARTE 4: Secciones Órdenes, Servicios y Funciones Globales

// ==================== SECCIÓN SERVICIOS ====================

function cargarSeccionServicios() {
    const contenido = document.getElementById('contenido-principal');
    
    contenido.innerHTML = `
        <section id="seccion-servicios">
            <h2>🔧 Gestión de Servicios</h2>
            
            <div class="form-cliente">
                <h3 id="titulo-form-servicio">➕ Agregar Nuevo Servicio</h3>
                <form id="formServicio" onsubmit="guardarServicio(event)" class="grid-form">
                    <input type="hidden" id="servicioId" name="id_servicio">
                    
                    <div class="form-group form-full-width">
                        <label for="servicioNombre">Nombre del Servicio *</label>
                        <input type="text" id="servicioNombre" name="nombre" required>
                    </div>
                    
                    <div class="form-group form-full-width">
                        <label for="servicioDescripcion">Descripción</label>
                        <textarea id="servicioDescripcion" name="descripcion" rows="2"></textarea>
                    </div>
                    
                    <div class="form-group">
                        <label for="servicioPrecio">Precio ($)</label>
                        <input type="number" id="servicioPrecio" name="precio" step="0.01" min="0" required>
                    </div>
                    
                    <div class="form-group">
                        <label for="servicioDuracion">Duración Estimada</label>
                        <input type="text" id="servicioDuracion" name="duracion_estimada" placeholder="Ej: 2 horas">
                    </div>
                    
                    <div class="form-group">
                        <label for="servicioCategoria">Categoría</label>
                        <select id="servicioCategoria" name="categoria">
                            <option value="">Seleccionar categoría</option>
                            <option value="Mantenimiento">Mantenimiento</option>
                            <option value="Mecánica">Mecánica</option>
                            <option value="Motor">Motor</option>
                            <option value="Suspensión">Suspensión</option>
                            <option value="Eléctrico">Eléctrico</option>
                            <option value="Chasis">Chasis</option>
                            <option value="Otros">Otros</option>
                        </select>
                    </div>
                    
                    <div class="form-full-width">
                        <button type="submit" class="btn btn-success">💾 Guardar Servicio</button>
                        <button type="button" class="btn" onclick="limpiarFormularioServicio()">🔄 Limpiar</button>
                    </div>
                </form>
            </div>

            <div class="table-container">
                <h3>📋 Lista de Servicios</h3>
                <div id="lista-servicios">
                    <p>Cargando servicios...</p>
                </div>
            </div>
        </section>
    `;
    
    // Cargar la lista de servicios
    cargarServicios();
}

// Cargar lista de servicios desde la base de datos
async function cargarServicios() {
    try {
        console.log('📡 Solicitando servicios...');
        const response = await fetch(`${API_BASE}servicios.php?accion=listar&_=${Date.now()}`);
        
        console.log('📨 Respuesta recibida, status:', response.status);
        
        if (!response.ok) {
            throw new Error(`Error HTTP: ${response.status} ${response.statusText}`);
        }
        
        const texto = await response.text();
        console.log('📝 Respuesta completa:', texto.substring(0, 200));
        
        let servicios;
        try {
            servicios = JSON.parse(texto);
        } catch (e) {
            console.error('❌ Error parseando JSON:', e);
            throw new Error('Respuesta no es JSON válido');
        }
        
        console.log('✅ Servicios parseados:', servicios?.length || 0, 'elementos');
        mostrarServicios(servicios);
        
    } catch (error) {
        console.error('❌ Error cargando servicios:', error);
        document.getElementById('lista-servicios').innerHTML = 
            '<div class="alert alert-error">' +
            '<strong>Error al cargar servicios:</strong><br>' +
            error.message + 
            '<br><small>Revisa la consola para más detalles</small>' +
            '</div>';
    }
}

// Mostrar servicios en la tabla
function mostrarServicios(servicios) {
    const contenedor = document.getElementById('lista-servicios');
    
    if (!servicios || servicios.length === 0) {
        contenedor.innerHTML = '<p>No hay servicios registrados.</p>';
        return;
    }
    
    let html = `
        <table>
            <thead>
                <tr>
                    <th>ID</th>
                    <th>Nombre</th>
                    <th>Descripción</th>
                    <th>Precio</th>
                    <th>Duración</th>
                    <th>Categoría</th>
                    <th>Acciones</th>
                </tr>
            </thead>
            <tbody>
    `;
    
    servicios.forEach(servicio => {
        html += `
            <tr>
                <td>${servicio.id_servicio}</td>
                <td><strong>${servicio.nombre}</strong></td>
                <td>${servicio.descripcion || '-'}</td>
                <td><strong>$${parseFloat(servicio.precio).toFixed(2)}</strong></td>
                <td>${servicio.duracion_estimada || '-'}</td>
                <td><span class="badge-estado">${servicio.categoria || '-'}</span></td>
                <td class="acciones">
                    <button class="btn btn-warning" onclick="editarServicio(${servicio.id_servicio})">
                        ✏️ Editar
                    </button>
                    <button class="btn btn-danger" onclick="eliminarServicio(${servicio.id_servicio})">
                        🗑️ Eliminar
                    </button>
                </td>
            </tr>
        `;
    });
    
    html += '</tbody></table>';
    contenedor.innerHTML = html;
}

// Guardar servicio (crear o actualizar)
async function guardarServicio(event) {
    event.preventDefault();
    
    const formData = new FormData(document.getElementById('formServicio'));
    const servicioId = document.getElementById('servicioId').value;
    
    const accion = servicioId ? 'actualizar' : 'crear';
    const url = `${API_BASE}servicios.php?accion=${accion}`;
    
    try {
        const response = await fetch(url, {
            method: 'POST',
            body: formData
        });
        
        const resultado = await response.json();
        
        if (resultado.success) {
            alert('✅ ' + resultado.message);
            limpiarFormularioServicio();
            cargarServicios();
            cargarEstadisticas();
        } else {
            alert('❌ Error: ' + resultado.error);
        }
    } catch (error) {
        alert('❌ Error de conexión: ' + error.message);
    }
}

// Editar servicio
async function editarServicio(id) {
    try {
        const response = await fetch(`${API_BASE}servicios.php?accion=obtener&id=${id}`);
        const servicio = await response.json();
        
        if (servicio.error) {
            alert('Error: ' + servicio.error);
            return;
        }
        
        // Llenar el formulario con los datos del servicio
        document.getElementById('servicioId').value = servicio.id_servicio;
        document.getElementById('servicioNombre').value = servicio.nombre;
        document.getElementById('servicioDescripcion').value = servicio.descripcion || '';
        document.getElementById('servicioPrecio').value = servicio.precio;
        document.getElementById('servicioDuracion').value = servicio.duracion_estimada || '';
        document.getElementById('servicioCategoria').value = servicio.categoria || '';
        
        document.getElementById('titulo-form-servicio').textContent = '✏️ Editar Servicio';
        
        // Hacer scroll al formulario
        document.getElementById('formServicio').scrollIntoView({ behavior: 'smooth' });
        
    } catch (error) {
        alert('Error al cargar servicio: ' + error.message);
    }
}

// Eliminar servicio
async function eliminarServicio(id) {
    if (!confirm('¿Estás seguro de que quieres eliminar este servicio?')) {
        return;
    }
    
    try {
        const response = await fetch(`${API_BASE}servicios.php?accion=eliminar&id=${id}`);
        const resultado = await response.json();
        
        if (resultado.success) {
            alert('✅ ' + resultado.message);
            cargarServicios();
            cargarEstadisticas();
        } else {
            alert('❌ Error: ' + resultado.error);
        }
    } catch (error) {
        alert('❌ Error de conexión: ' + error.message);
    }
}

// Limpiar formulario de servicio
function limpiarFormularioServicio() {
    document.getElementById('formServicio').reset();
    document.getElementById('servicioId').value = '';
    document.getElementById('titulo-form-servicio').textContent = '➕ Agregar Nuevo Servicio';
}

// ==================== SECCIÓN ÓRDENES DE SERVICIO ====================
//auxiliares que faltabam
let ordenActual = null;

// Función para cargar motocicletas del cliente
async function cargarMotocicletasCliente() {
    const clienteId = document.getElementById('ordenCliente').value;
    const selectMotocicleta = document.getElementById('ordenMotocicleta');
    
    if (!selectMotocicleta) return;
    
    selectMotocicleta.innerHTML = '<option value="">Cargando...</option>';
    
    if (!clienteId) {
        selectMotocicleta.innerHTML = '<option value="">Seleccione cliente primero</option>';
        return;
    }
    
    try {
        // Primero intenta con la acción específica
        let response = await fetch(`php/motocicletas.php?accion=listar_por_cliente&id_cliente=${clienteId}`);
        
        // Si falla intenta la accion normal
        if (!response.ok) {
            console.log('Acción listar_por_cliente no encontrada, intentando con listar...');
            response = await fetch(`php/motocicletas.php?accion=listar&id_cliente=${clienteId}`);
        }
        
        const texto = await response.text();
        
        console.log('Respuesta del servidor:', texto);
        
        let datos;
        try {
            datos = JSON.parse(texto);
        } catch (e) {
            console.error('No es JSON válido:', texto);
            throw new Error('Error en la respuesta del servidor');
        }
        
        // Intentar extraer array de diferentes formatos
        let motos = [];
        
        if (Array.isArray(datos)) {
            motos = datos;
        } else if (datos && datos.data && Array.isArray(datos.data)) {
            motos = datos.data;
        } else if (datos && typeof datos === 'object') {
            // Buscar cualquier propiedad que sea array
            for (const key in datos) {
                if (Array.isArray(datos[key])) {
                    motos = datos[key];
                    break;
                }
            }
        }
        
        // Limpiar y llenar
        selectMotocicleta.innerHTML = '<option value="">Seleccionar motocicleta</option>';
        
        const motosArray = Array.isArray(motos) ? motos : [];
        
        if (motosArray.length === 0) {
            selectMotocicleta.innerHTML = '<option value="">No hay motocicletas registradas</option>';
            return;
        }
        
        // Crear opciones
        motosArray.forEach(moto => {
            const option = document.createElement('option');
            option.value = moto.id_motocicleta || '';
            
            let texto = '';
            if (moto.marca && moto.modelo) {
                texto = `${moto.marca} ${moto.modelo}`;
            } else if (moto.marca) {
                texto = moto.marca;
            } else if (moto.modelo) {
                texto = moto.modelo;
            }
            
            if (moto.año) texto += ` (${moto.año})`;
            if (moto.placa) texto += ` - ${moto.placa}`;
            
            option.textContent = texto || 'Motocicleta';
            selectMotocicleta.appendChild(option);
        });
        
    } catch (error) {
        console.error('Error:', error);
        selectMotocicleta.innerHTML = '<option value="">Error al cargar</option>';
    }
}

// Función para mostrar modal de motocicleta
function mostrarModalAgregarMotocicleta() {
    console.log('mostrarModalAgregarMotocicleta llamado');
    const clienteId = document.getElementById('ordenCliente').value;
    
    if (!clienteId) {
        alert('❌ Por favor, selecciona primero un cliente');
        document.getElementById('ordenCliente').focus();
        return;
    }
    
    const modal = document.getElementById('modalAgregarMotocicleta');
    if (!modal) {
        console.error('Modal no encontrado');
        return;
    }
    
    // Llenar el campo oculto con el ID del cliente
    const clienteIdInput = document.getElementById('modalMotoClienteId');
    if (clienteIdInput) {
        clienteIdInput.value = clienteId;
    }
    
    // Limpiar formulario
    const form = document.getElementById('formAgregarMotocicleta');
    if (form) {
        form.reset();
    }
    
    // Mostrar modal
    modal.style.display = 'flex';
}

// Función para cerrar modal
function cerrarModalAgregarMotocicleta() {
    const modal = document.getElementById('modalAgregarMotocicleta');
    if (modal) {
        modal.style.display = 'none';
    }
}
//funcion para guardar motocicleta
async function guardarMotocicleta(event) {
    event.preventDefault();
    console.log('🛵 guardarMotocicleta llamado');
    
    try {
        const clienteId = document.getElementById('ordenCliente').value;
        
        if (!clienteId) {
            alert('❌ Por favor, selecciona primero un cliente');
            return;
        }
        
        // Obtener elementos del DOM usando IDs correctos
        const marca = document.getElementById('modalMotoMarca');
        const modelo = document.getElementById('modalMotoModelo');
        const año = document.getElementById('modalMotoAño');  
        const placa = document.getElementById('modalMotoPlaca');
        const color = document.getElementById('modalMotoColor');
        const kilometraje = document.getElementById('modalMotoKilometraje');
        
        // Validar que los elementos existen
        if (!marca || !modelo) {
            alert('❌ Error: formulario no cargado correctamente');
            return;
        }
        
        // Validar datos mínimos
        if (!marca.value || !modelo.value) {
            alert('❌ Marca y modelo son obligatorios');
            return;
        }
        
        // Crear objeto con los datos
        const datos = {
            marca: marca.value,
            modelo: modelo.value,
            año: año ? año.value : '',
            placa: placa ? placa.value : '',
            color: color ? color.value : '',
            kilometraje: kilometraje ? kilometraje.value : 0,
            id_cliente: clienteId
        };
        
        console.log('📤 Enviando datos de motocicleta:', datos);
        
        // Usar FormData
        const formData = new FormData();
        for (const key in datos) {
            formData.append(key, datos[key]);
        }
        
        const response = await fetch('php/motocicletas.php?accion=crear', {
            method: 'POST',
            body: formData
        });
        
        console.log('📨 Respuesta del servidor, status:', response.status);
        
        const texto = await response.text();
        console.log('📝 Respuesta completa:', texto.substring(0, 200));
        
        let resultado;
        try {
            resultado = JSON.parse(texto);
        } catch (e) {
            console.error('❌ Error parseando JSON:', e);
            throw new Error('El servidor devolvió HTML en lugar de JSON');
        }
        
        console.log('📊 Resultado:', resultado);
        
        if (resultado.success) {
            alert('✅ Motocicleta agregada correctamente');
            cerrarModalAgregarMotocicleta();
            
            setTimeout(async () => {
                try {
                    await cargarMotocicletasCliente();
                    
                    if (resultado.id_motocicleta) {
                        const select = document.getElementById('ordenMotocicleta');
                        if (select) {
                            setTimeout(() => {
                                select.value = resultado.id_motocicleta;
                                console.log(`✅ Motocicleta seleccionada: ${resultado.id_motocicleta}`);
                            }, 300);
                        }
                    }
                } catch (error) {
                    console.error('❌ Error al actualizar la lista:', error);
                }
            }, 500);
            
        } else {
            alert('❌ Error: ' + (resultado.error || 'No se pudo guardar la motocicleta'));
        }
    } catch (error) {
        console.error('❌ Error guardando motocicleta:', error);
        alert('❌ Error: ' + error.message);
    }
}

// ==================== INICIALIZACIÓN GLOBAL ====================

// Asegurarse de que las funciones estén disponibles globalmente
window.cargarMotocicletasCliente = cargarMotocicletasCliente;
window.mostrarModalAgregarMotocicleta = mostrarModalAgregarMotocicleta;
window.cerrarModalAgregarMotocicleta = cerrarModalAgregarMotocicleta;
window.guardarMotocicleta = guardarMotocicleta;
window.cargarSeccion = cargarSeccion;
window.cargarSeccionServicios = cargarSeccionServicios;
window.cargarSeccionClientes = cargarSeccionClientes;
window.cargarSeccionProductos = cargarSeccionProductos;
window.guardarCliente = guardarCliente;
window.limpiarFormularioCliente = limpiarFormularioCliente;
window.editarCliente = editarCliente;
window.eliminarCliente = eliminarCliente;
window.toggleNuevaCategoria = toggleNuevaCategoria;
window.toggleNuevoProveedor = toggleNuevoProveedor;
window.guardarProducto = guardarProducto;
window.limpiarFormularioProducto = limpiarFormularioProducto;
window.editarProducto = editarProducto;
window.eliminarProducto = eliminarProducto;
window.guardarServicio = guardarServicio;
window.limpiarFormularioServicio = limpiarFormularioServicio;
window.editarServicio = editarServicio;
window.eliminarServicio = eliminarServicio;
window.guardarOrden = guardarOrden;
window.limpiarFormularioOrden = limpiarFormularioOrden;
window.recargarOrdenes = recargarOrdenes;
window.verDetallesOrden = verDetallesOrden;
window.editarOrden = editarOrden;
window.eliminarOrden = eliminarOrden;


console.log('✅ scriptv2.js completamente cargado');
console.log('✅ Todas las funciones globales inicializadas');

// ==================== FUNCIÓN PARA GUARDAR ORDEN ====================

async function guardarOrden(event) {
    event.preventDefault();
    console.log('📋 guardarOrden llamado');
    
    try {
        const formData = new FormData(document.getElementById('formOrden'));
        const ordenId = document.getElementById('ordenId').value;
        
        // Validar campos obligatorios
        const clienteId = formData.get('id_cliente');
        const motocicletaId = formData.get('id_motocicleta');
        const descripcionProblema = formData.get('descripcion_problema');
        
        if (!clienteId || !motocicletaId || !descripcionProblema) {
            alert('❌ Cliente, motocicleta y descripción del problema son obligatorios');
            return;
        }
        
        const accion = ordenId ? 'actualizar' : 'crear';
        const url = `php/ordenes.php?accion=${accion}`;
        
        console.log('📤 Enviando datos de orden:', {
            accion: accion,
            id_cliente: clienteId,
            id_motocicleta: motocicletaId,
            id_empleado_mecanico: formData.get('id_empleado_mecanico'),
            descripcion_problema: descripcionProblema
        });
        
        const response = await fetch(url, {
            method: 'POST',
            body: formData
        });
        
        console.log('📨 Respuesta del servidor, status:', response.status);
        
        // Verificar si la respuesta es JSON
        const texto = await response.text();
        console.log('📝 Respuesta completa:', texto.substring(0, 200));
        
        let resultado;
        try {
            resultado = JSON.parse(texto);
        } catch (e) {
            console.error('❌ Error parseando JSON:', e);
            throw new Error('El servidor devolvió HTML en lugar de JSON');
        }
        
        console.log('📊 Resultado:', resultado);
        
        if (resultado.success) {
            mostrarMensaje('✅ ' + resultado.message);
            limpiarFormularioOrden();
            
            // Recargar la lista de órdenes
            if (typeof cargarOrdenes === 'function') {
                await cargarOrdenes();
            } else {
                console.warn('⚠️ Función cargarOrdenes no disponible, recargando sección...');
                cargarSeccion('ordenes');
            }
            
            cargarEstadisticas();
        } else {
            mostrarMensaje('❌ Error: ' + resultado.error, 'error');
        }
    } catch (error) {
        console.error('❌ Error guardando orden:', error);
        mostrarMensaje('❌ Error de conexión: ' + error.message, 'error');
    }
}

function limpiarFormularioOrden() {
    const form = document.getElementById('formOrden');
    if (form) {
        form.reset();
        document.getElementById('ordenId').value = '';
        document.getElementById('titulo-form-orden').textContent = '➕ Nueva Orden de Servicio';
        
        // Limpiar selects
        const selectMotocicleta = document.getElementById('ordenMotocicleta');
        if (selectMotocicleta) {
            selectMotocicleta.innerHTML = '<option value="">Seleccione cliente primero</option>';
        }
    }
}

function recargarOrdenes() {
    console.log('🔄 Recargando órdenes manualmente...');
    if (typeof cargarOrdenes === 'function') {
        cargarOrdenes();
    } else {
        cargarSeccion('ordenes');
    }
}

function verDetallesOrden(id) {
    alert(`Detalles de orden #${id}\nEsta función está en desarrollo.`);
}

function editarOrden(id) {
    alert(`Editando orden #${id}\nEsta función está en desarrollo.`);
}

async function eliminarOrden(id) {
    if (!confirm(`¿Estás seguro de que quieres eliminar la orden #${id}?`)) {
        return;
    }
    
    try {
        const response = await fetch(`php/ordenes.php?accion=eliminar&id=${id}`);
        const resultado = await response.json();
        
        if (resultado.success) {
            mostrarMensaje('✅ ' + resultado.message);
            cargarOrdenes();
            cargarEstadisticas();
        } else {
            mostrarMensaje('❌ Error: ' + resultado.error, 'error');
        }
    } catch (error) {
        mostrarMensaje('❌ Error de conexión: ' + error.message, 'error');
    }
}