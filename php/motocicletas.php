<?php
include 'conexion.php';

header('Content-Type: application/json; charset=utf-8');

$accion = $_GET['accion'] ?? '';

try {
    switch($accion) {
        case 'crear':
            crearMotocicleta();
            break;
            
        case 'listar':
            listarMotocicletas();
            break;
        
        case 'listar_por_cliente': 
            listarMotocicletasPorCliente(); 
            break;    
            
        default:
            echo json_encode(['success' => false, 'error' => 'Acción no válida']);
    }
} catch (Exception $e) {
    echo json_encode(['success' => false, 'error' => $e->getMessage()]);
}

function crearMotocicleta() {
    global $conn;
    
    $id_cliente = $_POST['id_cliente'] ?? '';
    $marca = $_POST['marca'] ?? '';
    $modelo = $_POST['modelo'] ?? '';
    $año = $_POST['año'] ?? null;
    $placa = $_POST['placa'] ?? '';
    $color = $_POST['color'] ?? '';
    $kilometraje = $_POST['kilometraje'] ?? 0;
    
    if (empty($id_cliente) || empty($marca) || empty($modelo)) {
        throw new Exception('Cliente, marca y modelo son obligatorios');
    }
    
    $sql = "INSERT INTO motocicletas (id_cliente, marca, modelo, año, placa, color, kilometraje, fecha_registro) 
            VALUES (?, ?, ?, ?, ?, ?, ?, NOW())";
    
    $stmt = $conn->prepare($sql);
    if (!$stmt) {
        throw new Exception('Error preparando consulta: ' . $conn->error);
    }
    
    $stmt->bind_param("isssssi", $id_cliente, $marca, $modelo, $año, $placa, $color, $kilometraje);
    
    if ($stmt->execute()) {
        $id_motocicleta = $conn->insert_id;
        
        echo json_encode([
            'success' => true,
            'message' => 'Motocicleta creada exitosamente',
            'id_motocicleta' => $id_motocicleta
        ]);
    } else {
        throw new Exception('Error al crear motocicleta: ' . $stmt->error);
    }
}

function listarMotocicletas() {
    global $conn;
    
    $id_cliente = $_GET['id_cliente'] ?? '';
    
    $sql = "SELECT * FROM motocicletas";
    if ($id_cliente) {
        $sql .= " WHERE id_cliente = ? ORDER BY marca, modelo";
        $stmt = $conn->prepare($sql);
        $stmt->bind_param("i", $id_cliente);
        $stmt->execute();
        $result = $stmt->get_result();
    } else {
        $sql .= " ORDER BY marca, modelo";
        $result = $conn->query($sql);
    }
    
    $motocicletas = [];
    while($row = $result->fetch_assoc()) {
        $motocicletas[] = $row;
    }
    
    echo json_encode([
        'success' => true,
        'data' => $motocicletas,
        'total' => count($motocicletas)
    ]);
}

function listarMotocicletasPorCliente() {
    global $conn;
    
    $id_cliente = $_GET['id_cliente'] ?? '';
    
    if (empty($id_cliente)) {
        echo json_encode(['success' => false, 'error' => 'ID de cliente no especificado']);
        return;
    }
    
    $sql = "SELECT * FROM motocicletas WHERE id_cliente = ? ORDER BY marca, modelo";
    
    $stmt = $conn->prepare($sql);
    if (!$stmt) {
        throw new Exception('Error preparando consulta: ' . $conn->error);
    }
    
    $stmt->bind_param("i", $id_cliente);
    $stmt->execute();
    $result = $stmt->get_result();
    
    $motocicletas = [];
    while($row = $result->fetch_assoc()) {
        $motocicletas[] = $row;
    }
    
    echo json_encode([
        'success' => true,
        'data' => $motocicletas,
        'total' => count($motocicletas)
    ]);
}
?>