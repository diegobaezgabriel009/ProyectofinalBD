<?php
include 'conexion.php';

// ==================== CONFIGURACIÓN ESENCIAL ====================
// Headers para CORS y JSON
header('Content-Type: application/json; charset=utf-8');
header('Access-Control-Allow-Origin: *');
header('Access-Control-Allow-Methods: GET, POST, OPTIONS, DELETE');
header('Access-Control-Allow-Headers: Content-Type, Authorization, X-Requested-With');

// Manejar preflight CORS
if ($_SERVER['REQUEST_METHOD'] == 'OPTIONS') {
    http_response_code(200);
    exit();
}

// Configurar manejo de errores
ini_set('display_errors', 0);
error_reporting(E_ALL);

// ==================== FUNCIÓN DE LOGGING ====================
function logDebug($message) {
    $timestamp = date('Y-m-d H:i:s');
    $logMessage = "[$timestamp] ÓRDENES: $message\n";
    file_put_contents('debug_ordenes.log', $logMessage, FILE_APPEND | LOCK_EX);
}

// ==================== MANEJO CENTRALIZADO DE ERRORES ====================
set_error_handler(function($severity, $message, $file, $line) {
    logDebug("ERROR: $message en $file:$line");
    throw new ErrorException($message, 0, $severity, $file, $line);
});

set_exception_handler(function($e) {
    logDebug("EXCEPCIÓN: " . $e->getMessage());
    http_response_code(500);
    echo json_encode([
        'success' => false,
        'error' => 'Error interno del servidor: ' . $e->getMessage()
    ]);
    exit();
});

// ==================== PROCESAMIENTO PRINCIPAL ====================
try {
    logDebug("=== INICIO DE SOLICITUD ===");
    logDebug("Método: " . $_SERVER['REQUEST_METHOD']);
    logDebug("URL: " . ($_SERVER['REQUEST_URI'] ?? ''));
    logDebug("GET: " . json_encode($_GET));
    logDebug("POST: " . json_encode($_POST));

    $accion = $_GET['accion'] ?? '';
    
    if (empty($accion)) {
        throw new Exception('No se especificó la acción');
    }

    logDebug("Procesando acción: $accion");

    switch($accion) {
        case 'listar':
            listarOrdenes();
            break;
        case 'obtener':
            obtenerOrden();
            break;
        case 'crear':
            crearOrden();
            break;
        case 'actualizar':
            actualizarOrden();
            break;
        case 'eliminar':
            eliminarOrden();
            break;
        case 'cambiar_estado':
            cambiarEstadoOrden();
            break;
        case 'datos_formulario':
            obtenerDatosFormulario();
            break;
        case 'agregar_servicio':
            agregarServicioOrden();
            break;
        case 'agregar_producto':
            agregarProductoOrden();
            break;
        case 'eliminar_servicio':
            eliminarServicioOrden();
            break;
        case 'eliminar_producto':
            eliminarProductoOrden();
            break;
        default:
            throw new Exception("Acción no válida: $accion");
    }

    logDebug("=== FIN DE SOLICITUD - ÉXITO ===");

} catch (Exception $e) {
    logDebug("=== FIN DE SOLICITUD - ERROR: " . $e->getMessage() . " ===");
    http_response_code(400);
    echo json_encode([
        'success' => false,
        'error' => $e->getMessage()
    ]);
    exit();
}

// ==================== FUNCIONES PRINCIPALES ====================

function listarOrdenes() {
    global $conn;
    
    logDebug("Iniciando listarOrdenes");
    
    $sql = "SELECT o.*, 
                   c.nombre as cliente_nombre, 
                   c.apellido as cliente_apellido,
                   m.marca as motocicleta_marca, 
                   m.modelo as motocicleta_modelo,
                   e.nombre as mecanico_nombre,
                   e.apellido as mecanico_apellido
            FROM ordenes_servicio o
            LEFT JOIN clientes c ON o.id_cliente = c.id_cliente
            LEFT JOIN motocicletas m ON o.id_motocicleta = m.id_motocicleta
            LEFT JOIN empleados e ON o.id_empleado_mecanico = e.id_empleado
            ORDER BY o.fecha_entrada DESC";
    
    logDebug("Ejecutando SQL: " . $sql);
    
    $result = $conn->query($sql);
    
    if (!$result) {
        throw new Exception('Error en consulta SQL: ' . $conn->error);
    }
    
    $ordenes = [];
    while($row = $result->fetch_assoc()) {
        // Asegurar que los totales sean números válidos
        $row['total_servicios'] = floatval($row['total_servicios'] ?? 0);
        $row['total_productos'] = floatval($row['total_productos'] ?? 0);
        $row['total_orden'] = floatval($row['total_orden'] ?? 0);
        
        $ordenes[] = $row;
    }
    
    logDebug("Encontradas " . count($ordenes) . " órdenes");
    
    echo json_encode([
        'success' => true,
        'data' => $ordenes,
        'total' => count($ordenes)
    ]);
}

function obtenerDatosFormulario() {
    global $conn;
    
    logDebug("Iniciando obtenerDatosFormulario");
    
    $datos = [];
    

    try {
        // Obtener clientes
        $result = $conn->query("SELECT id_cliente, nombre, apellido FROM clientes ORDER BY nombre");
        if (!$result) throw new Exception('Error en clientes: ' . $conn->error);
        $datos['clientes'] = $result->fetch_all(MYSQLI_ASSOC);
        
        // Obtener motocicletas
        $result = $conn->query("SELECT m.*, c.nombre as cliente_nombre, c.apellido as cliente_apellido 
                               FROM motocicletas m 
                               LEFT JOIN clientes c ON m.id_cliente = c.id_cliente 
                               ORDER BY m.marca, m.modelo");
        if (!$result) throw new Exception('Error en motocicletas: ' . $conn->error);
        $datos['motocicletas'] = $result->fetch_all(MYSQLI_ASSOC);
        
        // Obtener empleados mecánicos
        $result = $conn->query("SELECT id_empleado, nombre, apellido FROM empleados 
                               WHERE puesto = 'Mecánico' ORDER BY nombre");
        if (!$result) throw new Exception('Error en mecánicos: ' . $conn->error);
        $datos['mecanicos'] = $result->fetch_all(MYSQLI_ASSOC);
        
        // Obtener servicios
        $result = $conn->query("SELECT * FROM servicios ORDER BY nombre");
        if (!$result) throw new Exception('Error en servicios: ' . $conn->error);
        $datos['servicios'] = $result->fetch_all(MYSQLI_ASSOC);
        
        // Obtener productos en stock
        $result = $conn->query("SELECT * FROM productos WHERE stock > 0 ORDER BY nombre");
        if (!$result) throw new Exception('Error en productos: ' . $conn->error);
        $datos['productos'] = $result->fetch_all(MYSQLI_ASSOC);
        
        logDebug("Datos cargados: " . 
                 count($datos['clientes']) . " clientes, " .
                 count($datos['motocicletas']) . " motos, " .
                 count($datos['mecanicos']) . " mecánicos");
        
        echo json_encode([
            'success' => true,
            'data' => $datos
        ]);
        
    } catch (Exception $e) {
        throw new Exception('Error obteniendo datos del formulario: ' . $e->getMessage());
    }
}

function crearOrden() {
    global $conn;
    
    logDebug("Ejecutando crearOrden");
    
    // Validar datos requeridos
    $id_cliente = $_POST['id_cliente'] ?? '';
    $id_motocicleta = $_POST['id_motocicleta'] ?? '';
    $descripcion_problema = $_POST['descripcion_problema'] ?? '';
    
    if (empty($id_cliente) || empty($id_motocicleta) || empty($descripcion_problema)) {
        throw new Exception('Cliente, motocicleta y descripción del problema son obligatorios');
    }
    
    // Datos opcionales
    $id_empleado_mecanico = !empty($_POST['id_empleado_mecanico']) ? $_POST['id_empleado_mecanico'] : NULL;
    $diagnostico = $_POST['diagnostico'] ?? '';
    
    logDebug("Datos: cliente=$id_cliente, moto=$id_motocicleta, mecanico=$id_empleado_mecanico");
    
    $sql = "INSERT INTO ordenes_servicio (id_cliente, id_motocicleta, id_empleado_mecanico, descripcion_problema, diagnostico) 
            VALUES (?, ?, ?, ?, ?)";
    
    $stmt = $conn->prepare($sql);
    if (!$stmt) {
        throw new Exception('Error preparando consulta: ' . $conn->error);
    }
    
    $stmt->bind_param("iiiss", $id_cliente, $id_motocicleta, $id_empleado_mecanico, $descripcion_problema, $diagnostico);
    
    if ($stmt->execute()) {
        $id_orden = $conn->insert_id;
        logDebug("Orden creada exitosamente con ID: $id_orden");
        
        echo json_encode([
            'success' => true, 
            'message' => 'Orden creada exitosamente', 
            'id_orden' => $id_orden
        ]);
    } else {
        throw new Exception('Error ejecutando consulta: ' . $stmt->error);
    }
}

function obtenerOrden() {
    global $conn;
    
    $id = $_GET['id'] ?? '';
    
    if (empty($id)) {
        throw new Exception('ID de orden no especificado');
    }
    
    logDebug("Obteniendo orden ID: $id");
    
    // Obtener datos básicos de la orden
    $sql = "SELECT o.*, 
                   c.nombre as cliente_nombre, 
                   c.apellido as cliente_apellido,
                   m.marca as motocicleta_marca, 
                   m.modelo as motocicleta_modelo,
                   m.kilometraje,
                   e.nombre as mecanico_nombre,
                   e.apellido as mecanico_apellido
            FROM ordenes_servicio o
            LEFT JOIN clientes c ON o.id_cliente = c.id_cliente
            LEFT JOIN motocicletas m ON o.id_motocicleta = m.id_motocicleta
            LEFT JOIN empleados e ON o.id_empleado_mecanico = e.id_empleado
            WHERE o.id_orden = ?";
    
    $stmt = $conn->prepare($sql);
    if (!$stmt) {
        throw new Exception('Error preparando consulta: ' . $conn->error);
    }
    
    $stmt->bind_param("i", $id);
    $stmt->execute();
    $result = $stmt->get_result();
    
    if ($result->num_rows === 0) {
        throw new Exception('Orden no encontrada');
    }
    
    $orden = $result->fetch_assoc();
    
    // Obtener servicios de la orden
    $sql_servicios = "SELECT ds.*, s.nombre as servicio_nombre, s.precio as precio_base
                     FROM detalle_servicios ds
                     LEFT JOIN servicios s ON ds.id_servicio = s.id_servicio
                     WHERE ds.id_orden = ?";
    $stmt_servicios = $conn->prepare($sql_servicios);
    $stmt_servicios->bind_param("i", $id);
    $stmt_servicios->execute();
    $servicios = $stmt_servicios->get_result()->fetch_all(MYSQLI_ASSOC);
    
    // Obtener productos de la orden
    $sql_productos = "SELECT pu.*, p.nombre as producto_nombre, p.precio_venta as precio_base
                     FROM productos_utilizados pu
                     LEFT JOIN productos p ON pu.id_producto = p.id_producto
                     WHERE pu.id_orden = ?";
    $stmt_productos = $conn->prepare($sql_productos);
    $stmt_productos->bind_param("i", $id);
    $stmt_productos->execute();
    $productos = $stmt_productos->get_result()->fetch_all(MYSQLI_ASSOC);
    
    $orden['servicios'] = $servicios;
    $orden['productos'] = $productos;
    
    logDebug("Orden $id obtenida exitosamente");
    
    echo json_encode([
        'success' => true,
        'data' => $orden
    ]);
}

function actualizarOrden() {
    global $conn;
    
    $id_orden = $_POST['id_orden'] ?? '';
    $diagnostico = $_POST['diagnostico'] ?? '';
    $estado = $_POST['estado'] ?? '';
    
    if (empty($id_orden)) {
        throw new Exception('ID de orden no especificado');
    }
    
    logDebug("Actualizando orden ID: $id_orden");
    
    $sql = "UPDATE ordenes_servicio SET diagnostico = ?, estado = ? WHERE id_orden = ?";
    $stmt = $conn->prepare($sql);
    if (!$stmt) {
        throw new Exception('Error preparando consulta: ' . $conn->error);
    }
    
    $stmt->bind_param("ssi", $diagnostico, $estado, $id_orden);
    
    if ($stmt->execute()) {
        logDebug("Orden $id_orden actualizada exitosamente");
        echo json_encode([
            'success' => true, 
            'message' => 'Orden actualizada exitosamente'
        ]);
    } else {
        throw new Exception('Error ejecutando consulta: ' . $stmt->error);
    }
}

function cambiarEstadoOrden() {
    global $conn;
    
    $id_orden = $_POST['id_orden'] ?? '';
    $estado = $_POST['estado'] ?? '';
    
    if (empty($id_orden) || empty($estado)) {
        throw new Exception('ID de orden y estado son obligatorios');
    }
    
    logDebug("Cambiando estado de orden $id_orden a: $estado");
    
    $sql = "UPDATE ordenes_servicio SET estado = ? WHERE id_orden = ?";
    $stmt = $conn->prepare($sql);
    if (!$stmt) {
        throw new Exception('Error preparando consulta: ' . $conn->error);
    }
    
    $stmt->bind_param("si", $estado, $id_orden);
    
    if ($stmt->execute()) {
        logDebug("Estado de orden $id_orden actualizado exitosamente");
        echo json_encode([
            'success' => true, 
            'message' => 'Estado de orden actualizado exitosamente'
        ]);
    } else {
        throw new Exception('Error ejecutando consulta: ' . $stmt->error);
    }
}

function eliminarOrden() {
    global $conn;
    
    $id = $_GET['id'] ?? '';
    
    if (empty($id)) {
        throw new Exception('ID de orden no especificado');
    }
    
    logDebug("Eliminando orden ID: $id");
    
    // Iniciar transacción para integridad referencial
    $conn->begin_transaction();
    
    try {
        // Eliminar servicios de la orden
        $sql_servicios = "DELETE FROM detalle_servicios WHERE id_orden = ?";
        $stmt_servicios = $conn->prepare($sql_servicios);
        if (!$stmt_servicios) throw new Exception('Error preparando eliminación de servicios');
        $stmt_servicios->bind_param("i", $id);
        $stmt_servicios->execute();
        
        // Eliminar productos de la orden
        $sql_productos = "DELETE FROM productos_utilizados WHERE id_orden = ?";
        $stmt_productos = $conn->prepare($sql_productos);
        if (!$stmt_productos) throw new Exception('Error preparando eliminación de productos');
        $stmt_productos->bind_param("i", $id);
        $stmt_productos->execute();
        
        // Eliminar la orden
        $sql_orden = "DELETE FROM ordenes_servicio WHERE id_orden = ?";
        $stmt_orden = $conn->prepare($sql_orden);
        if (!$stmt_orden) throw new Exception('Error preparando eliminación de orden');
        $stmt_orden->bind_param("i", $id);
        $stmt_orden->execute();
        
        $conn->commit();
        logDebug("Orden $id eliminada exitosamente");
        
        echo json_encode([
            'success' => true, 
            'message' => 'Orden eliminada exitosamente'
        ]);
        
    } catch (Exception $e) {
        $conn->rollback();
        throw new Exception('Error al eliminar orden: ' . $e->getMessage());
    }
}

function agregarServicioOrden() {
    global $conn;
    
    $id_orden = $_POST['id_orden'] ?? '';
    $id_servicio = $_POST['id_servicio'] ?? '';
    $id_empleado_mecanico = $_POST['id_empleado_mecanico'] ?? '';
    $cantidad = $_POST['cantidad'] ?? 1;
    $observaciones = $_POST['observaciones'] ?? '';
    
    if (empty($id_orden) || empty($id_servicio)) {
        throw new Exception('ID de orden y servicio son obligatorios');
    }
    
    logDebug("Agregando servicio $id_servicio a orden $id_orden");
    
    // Obtener precio del servicio
    $sql_precio = "SELECT precio FROM servicios WHERE id_servicio = ?";
    $stmt_precio = $conn->prepare($sql_precio);
    if (!$stmt_precio) throw new Exception('Error obteniendo precio del servicio');
    $stmt_precio->bind_param("i", $id_servicio);
    $stmt_precio->execute();
    $result_precio = $stmt_precio->get_result();
    
    if ($result_precio->num_rows === 0) {
        throw new Exception('Servicio no encontrado');
    }
    
    $precio_data = $result_precio->fetch_assoc();
    $precio = $precio_data['precio'];
    $subtotal = $precio * $cantidad;
    
    // Insertar servicio en la orden
    $sql = "INSERT INTO detalle_servicios (id_orden, id_servicio, id_empleado_mecanico, cantidad, precio, subtotal, observaciones) 
            VALUES (?, ?, ?, ?, ?, ?, ?)";
    
    $stmt = $conn->prepare($sql);
    if (!$stmt) throw new Exception('Error preparando inserción de servicio');
    
    $stmt->bind_param("iiiddss", $id_orden, $id_servicio, $id_empleado_mecanico, $cantidad, $precio, $subtotal, $observaciones);
    
    if ($stmt->execute()) {
        // Actualizar total de servicios en la orden
        actualizarTotalesOrden($id_orden);
        logDebug("Servicio agregado a orden $id_orden exitosamente");
        
        echo json_encode([
            'success' => true, 
            'message' => 'Servicio agregado a la orden'
        ]);
    } else {
        throw new Exception('Error agregando servicio: ' . $stmt->error);
    }
}

function agregarProductoOrden() {
    global $conn;
    
    $id_orden = $_POST['id_orden'] ?? '';
    $id_producto = $_POST['id_producto'] ?? '';
    $cantidad = $_POST['cantidad'] ?? 1;
    
    if (empty($id_orden) || empty($id_producto)) {
        throw new Exception('ID de orden y producto son obligatorios');
    }
    
    logDebug("Agregando producto $id_producto a orden $id_orden");
    
    // Verificar stock disponible
    $sql_stock = "SELECT stock, precio_venta FROM productos WHERE id_producto = ?";
    $stmt_stock = $conn->prepare($sql_stock);
    if (!$stmt_stock) throw new Exception('Error verificando stock');
    $stmt_stock->bind_param("i", $id_producto);
    $stmt_stock->execute();
    $result_stock = $stmt_stock->get_result();
    
    if ($result_stock->num_rows === 0) {
        throw new Exception('Producto no encontrado');
    }
    
    $producto_data = $result_stock->fetch_assoc();
    $stock_disponible = $producto_data['stock'];
    $precio_unitario = $producto_data['precio_venta'];
    
    if ($stock_disponible < $cantidad) {
        throw new Exception('Stock insuficiente. Disponible: ' . $stock_disponible);
    }
    
    $subtotal = $precio_unitario * $cantidad;
    
    // Insertar producto en la orden
    $sql = "INSERT INTO productos_utilizados (id_orden, id_producto, cantidad, precio_unitario, subtotal) 
            VALUES (?, ?, ?, ?, ?)";
    
    $stmt = $conn->prepare($sql);
    if (!$stmt) throw new Exception('Error preparando inserción de producto');
    
    $stmt->bind_param("iiidd", $id_orden, $id_producto, $cantidad, $precio_unitario, $subtotal);
    
    if ($stmt->execute()) {
        // Actualizar stock del producto
        $sql_update_stock = "UPDATE productos SET stock = stock - ? WHERE id_producto = ?";
        $stmt_update = $conn->prepare($sql_update_stock);
        if (!$stmt_update) throw new Exception('Error actualizando stock');
        $stmt_update->bind_param("ii", $cantidad, $id_producto);
        $stmt_update->execute();
        
        // Actualizar total de productos en la orden
        actualizarTotalesOrden($id_orden);
        logDebug("Producto agregado a orden $id_orden exitosamente");
        
        echo json_encode([
            'success' => true, 
            'message' => 'Producto agregado a la orden'
        ]);
    } else {
        throw new Exception('Error agregando producto: ' . $stmt->error);
    }
}

function eliminarServicioOrden() {
    global $conn;
    
    $id_detalle_servicio = $_GET['id'] ?? '';
    
    if (empty($id_detalle_servicio)) {
        throw new Exception('ID de detalle de servicio no especificado');
    }
    
    logDebug("Eliminando servicio de orden, detalle ID: $id_detalle_servicio");
    
    // Obtener ID de la orden antes de eliminar
    $sql_orden = "SELECT id_orden FROM detalle_servicios WHERE id_detalle_servicio = ?";
    $stmt_orden = $conn->prepare($sql_orden);
    if (!$stmt_orden) throw new Exception('Error obteniendo información de la orden');
    $stmt_orden->bind_param("i", $id_detalle_servicio);
    $stmt_orden->execute();
    $result_orden = $stmt_orden->get_result();
    
    if ($result_orden->num_rows === 0) {
        throw new Exception('Detalle de servicio no encontrado');
    }
    
    $orden_data = $result_orden->fetch_assoc();
    $id_orden = $orden_data['id_orden'];
    
    // Eliminar el servicio
    $sql = "DELETE FROM detalle_servicios WHERE id_detalle_servicio = ?";
    $stmt = $conn->prepare($sql);
    if (!$stmt) throw new Exception('Error preparando eliminación de servicio');
    $stmt->bind_param("i", $id_detalle_servicio);
    
    if ($stmt->execute()) {
        // Actualizar totales de la orden
        actualizarTotalesOrden($id_orden);
        logDebug("Servicio eliminado de orden $id_orden exitosamente");
        
        echo json_encode([
            'success' => true, 
            'message' => 'Servicio eliminado de la orden'
        ]);
    } else {
        throw new Exception('Error eliminando servicio: ' . $stmt->error);
    }
}

function eliminarProductoOrden() {
    global $conn;
    
    $id_producto_utilizado = $_GET['id'] ?? '';
    
    if (empty($id_producto_utilizado)) {
        throw new Exception('ID de producto utilizado no especificado');
    }
    
    logDebug("Eliminando producto de orden, utilizado ID: $id_producto_utilizado");
    
    // Obtener datos antes de eliminar
    $sql_datos = "SELECT pu.*, p.id_producto 
                 FROM productos_utilizados pu
                 LEFT JOIN productos p ON pu.id_producto = p.id_producto
                 WHERE pu.id_producto_utilizado = ?";
    $stmt_datos = $conn->prepare($sql_datos);
    if (!$stmt_datos) throw new Exception('Error obteniendo datos del producto');
    $stmt_datos->bind_param("i", $id_producto_utilizado);
    $stmt_datos->execute();
    $result_datos = $stmt_datos->get_result();
    
    if ($result_datos->num_rows === 0) {
        throw new Exception('Producto utilizado no encontrado');
    }
    
    $producto_data = $result_datos->fetch_assoc();
    $id_orden = $producto_data['id_orden'];
    $id_producto = $producto_data['id_producto'];
    $cantidad = $producto_data['cantidad'];
    
    // Eliminar el producto de la orden
    $sql = "DELETE FROM productos_utilizados WHERE id_producto_utilizado = ?";
    $stmt = $conn->prepare($sql);
    if (!$stmt) throw new Exception('Error preparando eliminación de producto');
    $stmt->bind_param("i", $id_producto_utilizado);
    
    if ($stmt->execute()) {
        // Devolver stock al inventario
        $sql_update_stock = "UPDATE productos SET stock = stock + ? WHERE id_producto = ?";
        $stmt_update = $conn->prepare($sql_update_stock);
        if (!$stmt_update) throw new Exception('Error actualizando stock');
        $stmt_update->bind_param("ii", $cantidad, $id_producto);
        $stmt_update->execute();
        
        // Actualizar totales de la orden
        actualizarTotalesOrden($id_orden);
        logDebug("Producto eliminado de orden $id_orden exitosamente");
        
        echo json_encode([
            'success' => true, 
            'message' => 'Producto eliminado de la orden'
        ]);
    } else {
        throw new Exception('Error eliminando producto: ' . $stmt->error);
    }
}

// ==================== FUNCIONES AUXILIARES ====================

function actualizarTotalesOrden($id_orden) {
    global $conn;
    
    logDebug("Actualizando totales para orden: $id_orden");
    
    // Calcular total de servicios
    $sql_servicios = "SELECT COALESCE(SUM(subtotal), 0) as total_servicios FROM detalle_servicios WHERE id_orden = ?";
    $stmt_servicios = $conn->prepare($sql_servicios);
    if (!$stmt_servicios) throw new Exception('Error calculando total de servicios');
    $stmt_servicios->bind_param("i", $id_orden);
    $stmt_servicios->execute();
    $total_servicios = $stmt_servicios->get_result()->fetch_assoc()['total_servicios'];
    
    // Calcular total de productos
    $sql_productos = "SELECT COALESCE(SUM(subtotal), 0) as total_productos FROM productos_utilizados WHERE id_orden = ?";
    $stmt_productos = $conn->prepare($sql_productos);
    if (!$stmt_productos) throw new Exception('Error calculando total de productos');
    $stmt_productos->bind_param("i", $id_orden);
    $stmt_productos->execute();
    $total_productos = $stmt_productos->get_result()->fetch_assoc()['total_productos'];
    
    $total_orden = $total_servicios + $total_productos;
    
    // Actualizar la orden
    $sql_update = "UPDATE ordenes_servicio SET total_servicios = ?, total_productos = ?, total_orden = ? WHERE id_orden = ?";
    $stmt_update = $conn->prepare($sql_update);
    if (!$stmt_update) throw new Exception('Error actualizando totales de orden');
    $stmt_update->bind_param("dddi", $total_servicios, $total_productos, $total_orden, $id_orden);
    
    if (!$stmt_update->execute()) {
        throw new Exception('Error ejecutando actualización de totales: ' . $stmt_update->error);
    }
    
    logDebug("Totales actualizados para orden $id_orden: servicios=$$total_servicios, productos=$$total_productos, total=$$total_orden");
}
?>