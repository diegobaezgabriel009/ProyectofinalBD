<?php
include 'conexion.php';

header('Content-Type: application/json');

$accion = $_GET['accion'] ?? '';

switch($accion) {
    case 'listar':
        listarClientes();
        break;
    case 'obtener':
        obtenerCliente();
        break;
    case 'crear':
        crearCliente();
        break;
    case 'actualizar':
        actualizarCliente();
        break;
    case 'eliminar':
        eliminarCliente();
        break;
    case 'contar':
        contarClientes();
        break;
    default:
        echo json_encode(['error' => 'Acción no válida']);
}

function listarClientes() {
    global $conn;
    
    $sql = "SELECT * FROM clientes ORDER BY fecha_registro DESC";
    $result = $conn->query($sql);
    
    $clientes = [];
    while($row = $result->fetch_assoc()) {
        $clientes[] = $row;
    }
    
    echo json_encode($clientes);
}

function obtenerCliente() {
    global $conn;
    
    $id = $_GET['id'] ?? '';
    
    if (empty($id)) {
        echo json_encode(['error' => 'ID de cliente no especificado']);
        return;
    }
    
    $sql = "SELECT * FROM clientes WHERE id_cliente = ?";
    $stmt = $conn->prepare($sql);
    $stmt->bind_param("i", $id);
    $stmt->execute();
    $result = $stmt->get_result();
    
    if ($result->num_rows === 0) {
        echo json_encode(['error' => 'Cliente no encontrado']);
        return;
    }
    
    $cliente = $result->fetch_assoc();
    echo json_encode($cliente);
}

function crearCliente() {
    global $conn;
    
    $nombre = $_POST['nombre'] ?? '';
    $apellido = $_POST['apellido'] ?? '';
    $telefono = $_POST['telefono'] ?? '';
    $email = $_POST['email'] ?? '';
    $direccion = $_POST['direccion'] ?? '';
    
    if (empty($nombre)) {
        echo json_encode(['error' => 'El nombre es obligatorio']);
        return;
    }
    
    $sql = "INSERT INTO clientes (nombre, apellido, telefono, email, direccion) 
            VALUES (?, ?, ?, ?, ?)";
    
    $stmt = $conn->prepare($sql);
    $stmt->bind_param("sssss", $nombre, $apellido, $telefono, $email, $direccion);
    
    if ($stmt->execute()) {
        echo json_encode(['success' => true, 'message' => 'Cliente creado exitosamente']);
    } else {
        echo json_encode(['error' => 'Error al crear cliente: ' . $stmt->error]);
    }
}

function actualizarCliente() {
    global $conn;
    
    $id = $_POST['id_cliente'] ?? '';
    $nombre = $_POST['nombre'] ?? '';
    $apellido = $_POST['apellido'] ?? '';
    $telefono = $_POST['telefono'] ?? '';
    $email = $_POST['email'] ?? '';
    $direccion = $_POST['direccion'] ?? '';
    
    if (empty($id) || empty($nombre)) {
        echo json_encode(['error' => 'ID y nombre son obligatorios']);
        return;
    }
    
    $sql = "UPDATE clientes SET nombre=?, apellido=?, telefono=?, email=?, direccion=? 
            WHERE id_cliente=?";
    
    $stmt = $conn->prepare($sql);
    $stmt->bind_param("sssssi", $nombre, $apellido, $telefono, $email, $direccion, $id);
    
    if ($stmt->execute()) {
        echo json_encode(['success' => true, 'message' => 'Cliente actualizado exitosamente']);
    } else {
        echo json_encode(['error' => 'Error al actualizar cliente: ' . $stmt->error]);
    }
}

function eliminarCliente() {
    global $conn;
    
    $id = $_GET['id'] ?? '';
    
    if (empty($id)) {
        echo json_encode(['error' => 'ID de cliente no especificado']);
        return;
    }
    
    $sql = "DELETE FROM clientes WHERE id_cliente=?";
    $stmt = $conn->prepare($sql);
    $stmt->bind_param("i", $id);
    
    if ($stmt->execute()) {
        echo json_encode(['success' => true, 'message' => 'Cliente eliminado exitosamente']);
    } else {
        echo json_encode(['error' => 'Error al eliminar cliente: ' . $stmt->error]);
    }
}

function contarClientes() {
    global $conn;
    
    $sql = "SELECT COUNT(*) as total FROM clientes";
    $result = $conn->query($sql);
    $row = $result->fetch_assoc();
    
    echo json_encode(['total' => $row['total']]);
}
?>