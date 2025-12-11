<?php
// php/servicios.php
include 'conexion.php';

header('Content-Type: application/json; charset=utf-8');
header('Access-Control-Allow-Origin: *');

$accion = $_GET['accion'] ?? '';

try {
    switch($accion) {
        case 'listar':
            listarServicios();
            break;
            
        case 'obtener':
            obtenerServicio();
            break;
            
        case 'crear':
            crearServicio();
            break;
            
        case 'actualizar':
            actualizarServicio();
            break;
            
        case 'eliminar':
            eliminarServicio();
            break;
            
        case 'contar':
            contarServicios();
            break;
            
        default:
            echo json_encode(['success' => false, 'error' => 'Acción no válida']);
    }
} catch (Exception $e) {
    echo json_encode(['success' => false, 'error' => $e->getMessage()]);
}

function listarServicios() {
    global $conn;
    
    // Verificar si la tabla existe
    $checkTable = $conn->query("SHOW TABLES LIKE 'servicios'");
    if ($checkTable->num_rows == 0) {
        echo json_encode([]);
        return;
    }
    
    $sql = "SELECT * FROM servicios ORDER BY nombre";
    $result = $conn->query($sql);
    
    if (!$result) {
        echo json_encode([]);
        return;
    }
    
    $servicios = [];
    while($row = $result->fetch_assoc()) {
        $servicios[] = $row;
    }
    
    echo json_encode($servicios);
}

function obtenerServicio() {
    global $conn;
    
    $id = $_GET['id'] ?? '';
    
    if (empty($id)) {
        throw new Exception('ID de servicio no especificado');
    }
    
    $sql = "SELECT * FROM servicios WHERE id_servicio = ?";
    $stmt = $conn->prepare($sql);
    if (!$stmt) {
        throw new Exception('Error preparando consulta: ' . $conn->error);
    }
    
    $stmt->bind_param("i", $id);
    $stmt->execute();
    $result = $stmt->get_result();
    
    if ($result->num_rows === 0) {
        throw new Exception('Servicio no encontrado');
    }
    
    $servicio = $result->fetch_assoc();
    echo json_encode($servicio);
}

function crearServicio() {
    global $conn;
    
    $nombre = $_POST['nombre'] ?? '';
    $descripcion = $_POST['descripcion'] ?? '';
    $precio = $_POST['precio'] ?? 0;
    $duracion_estimada = $_POST['duracion_estimada'] ?? '';
    $categoria = $_POST['categoria'] ?? '';
    
    if (empty($nombre) || empty($precio)) {
        throw new Exception('Nombre y precio son obligatorios');
    }
    
    $sql = "INSERT INTO servicios (nombre, descripcion, precio, duracion_estimada, categoria) 
            VALUES (?, ?, ?, ?, ?)";
    
    $stmt = $conn->prepare($sql);
    if (!$stmt) {
        throw new Exception('Error preparando consulta: ' . $conn->error);
    }
    
    $stmt->bind_param("ssdss", $nombre, $descripcion, $precio, $duracion_estimada, $categoria);
    
    if ($stmt->execute()) {
        echo json_encode([
            'success' => true,
            'message' => 'Servicio creado exitosamente'
        ]);
    } else {
        throw new Exception('Error creando servicio: ' . $stmt->error);
    }
}

function actualizarServicio() {
    global $conn;
    
    $id_servicio = $_POST['id_servicio'] ?? '';
    $nombre = $_POST['nombre'] ?? '';
    $descripcion = $_POST['descripcion'] ?? '';
    $precio = $_POST['precio'] ?? 0;
    $duracion_estimada = $_POST['duracion_estimada'] ?? '';
    $categoria = $_POST['categoria'] ?? '';
    
    if (empty($id_servicio) || empty($nombre) || empty($precio)) {
        throw new Exception('ID, nombre y precio son obligatorios');
    }
    
    $sql = "UPDATE servicios SET nombre = ?, descripcion = ?, precio = ?, 
            duracion_estimada = ?, categoria = ? WHERE id_servicio = ?";
    
    $stmt = $conn->prepare($sql);
    if (!$stmt) {
        throw new Exception('Error preparando consulta: ' . $conn->error);
    }
    
    $stmt->bind_param("ssdssi", $nombre, $descripcion, $precio, $duracion_estimada, $categoria, $id_servicio);
    
    if ($stmt->execute()) {
        echo json_encode([
            'success' => true,
            'message' => 'Servicio actualizado exitosamente'
        ]);
    } else {
        throw new Exception('Error actualizando servicio: ' . $stmt->error);
    }
}

function eliminarServicio() {
    global $conn;
    
    $id = $_GET['id'] ?? '';
    
    if (empty($id)) {
        throw new Exception('ID de servicio no especificado');
    }
    
    $sql = "DELETE FROM servicios WHERE id_servicio = ?";
    $stmt = $conn->prepare($sql);
    if (!$stmt) {
        throw new Exception('Error preparando consulta: ' . $conn->error);
    }
    
    $stmt->bind_param("i", $id);
    
    if ($stmt->execute()) {
        echo json_encode([
            'success' => true,
            'message' => 'Servicio eliminado exitosamente'
        ]);
    } else {
        throw new Exception('Error eliminando servicio: ' . $stmt->error);
    }
}

function contarServicios() {
    global $conn;
    
    $sql = "SELECT COUNT(*) as total FROM servicios";
    $result = $conn->query($sql);
    
    if (!$result) {
        echo json_encode(['total' => 0]);
        return;
    }
    
    $row = $result->fetch_assoc();
    echo json_encode(['total' => $row['total']]);
}
?>