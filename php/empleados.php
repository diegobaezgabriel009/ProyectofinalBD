<?php
include 'conexion.php';

header('Content-Type: application/json; charset=utf-8');

$accion = $_GET['accion'] ?? '';

try {
    switch($accion) {
        case 'listar':
            listarEmpleados();
            break;
            
        default:
            echo json_encode([]);
    }
} catch (Exception $e) {
    echo json_encode([]);
}

function listarEmpleados() {
    global $conn;
    
    // Intentar diferentes nombres de tabla y columnas
    $sql = "SHOW TABLES LIKE 'empleados'";
    $result = $conn->query($sql);
    
    if ($result->num_rows == 0) {
        echo json_encode([]);
        return;
    }
    
    // Probar diferentes estructuras
    $queries = [
        "SELECT id_empleado, nombre, apellido, puesto FROM empleados",
        "SELECT id, nombre, apellido, puesto FROM empleados",
        "SELECT id_empleado as id, nombre, apellido, puesto FROM empleados"
    ];
    
    foreach ($queries as $sql) {
        $result = $conn->query($sql);
        if ($result) {
            $empleados = [];
            while($row = $result->fetch_assoc()) {
                $empleados[] = $row;
            }
            echo json_encode($empleados);
            return;
        }
    }
    
    echo json_encode([]);
}
?>