<?php
include 'conexion.php';

header('Content-Type: application/json');

$accion = $_GET['accion'] ?? '';

switch($accion) {
    case 'listar':
        listarProductos();
        break;
    case 'obtener':
        obtenerProducto();
        break;
    case 'crear':
        crearProducto();
        break;
    case 'actualizar':
        actualizarProducto();
        break;
    case 'eliminar':
        eliminarProducto();
        break;
    case 'contar':
        contarProductos();
        break;
    case 'categorias':
        obtenerCategorias();
        break;
    case 'proveedores':
        obtenerProveedores();
        break;
    default:
        echo json_encode(['error' => 'Acción no válida']);
}

function listarProductos() {
    global $conn;
    
    $sql = "SELECT p.*, c.nombre as categoria_nombre, pr.nombre_empresa as proveedor_nombre 
            FROM productos p
            LEFT JOIN categorias c ON p.id_categoria = c.id_categoria
            LEFT JOIN proveedores pr ON p.id_proveedor = pr.id_proveedor
            ORDER BY p.nombre";
    
    $result = $conn->query($sql);
    
    $productos = [];
    while($row = $result->fetch_assoc()) {
        $productos[] = $row;
    }
    
    echo json_encode($productos);
}

function obtenerProducto() {
    global $conn;
    
    $id = $_GET['id'] ?? '';
    
    if (empty($id)) {
        echo json_encode(['error' => 'ID de producto no especificado']);
        return;
    }
    
    $sql = "SELECT p.*, c.nombre as categoria_nombre, pr.nombre_empresa as proveedor_nombre 
            FROM productos p
            LEFT JOIN categorias c ON p.id_categoria = c.id_categoria
            LEFT JOIN proveedores pr ON p.id_proveedor = pr.id_proveedor
            WHERE p.id_producto = ?";
    
    $stmt = $conn->prepare($sql);
    $stmt->bind_param("i", $id);
    $stmt->execute();
    $result = $stmt->get_result();
    
    if ($result->num_rows === 0) {
        echo json_encode(['error' => 'Producto no encontrado']);
        return;
    }
    
    $producto = $result->fetch_assoc();
    echo json_encode($producto);
}

//función crearProducto
function crearProducto() {
    global $conn;
    
    $nombre = $_POST['nombre'] ?? '';
    $descripcion = $_POST['descripcion'] ?? '';
    $id_categoria = $_POST['id_categoria'] ?? null;
    $nueva_categoria = $_POST['nueva_categoria'] ?? '';
    $id_proveedor = $_POST['id_proveedor'] ?? null;
    $nuevo_proveedor = $_POST['nuevo_proveedor'] ?? '';
    $precio_compra = $_POST['precio_compra'] ?? 0;
    $precio_venta = $_POST['precio_venta'] ?? 0;
    $stock = $_POST['stock'] ?? 0;
    $stock_minimo = $_POST['stock_minimo'] ?? 5;
    $codigo_barras = $_POST['codigo_barras'] ?? '';
    
    if (empty($nombre)) {
        echo json_encode(['error' => 'El nombre es obligatorio']);
        return;
    }
    
    // manejo de categoria (Si se escribió una nueva categoría)
    if (!empty($nueva_categoria)) {
        // Insertar nueva categoría
        $sql_categoria = "INSERT INTO categorias (nombre, descripcion) VALUES (?, ?)";
        $stmt_categoria = $conn->prepare($sql_categoria);
        $stmt_categoria->bind_param("ss", $nueva_categoria, $nueva_categoria);
        
        if ($stmt_categoria->execute()) {
            $id_categoria = $conn->insert_id;
        } else {
            echo json_encode(['error' => 'Error al crear categoría: ' . $stmt_categoria->error]);
            return;
        }
    }
    
    //Manejo de Proveedores(Si se escribió un nuevo proveedor)
    if (!empty($nuevo_proveedor)) {
        // Insertar nuevo proveedor
        $sql_proveedor = "INSERT INTO proveedores (nombre_empresa, contacto) VALUES (?, ?)";
        $stmt_proveedor = $conn->prepare($sql_proveedor);
        $stmt_proveedor->bind_param("ss", $nuevo_proveedor, $nuevo_proveedor);
        
        if ($stmt_proveedor->execute()) {
            $id_proveedor = $conn->insert_id;
        } else {
            echo json_encode(['error' => 'Error al crear proveedor: ' . $stmt_proveedor->error]);
            return;
        }
    }
    
    // Convertir valores vacíos a NULL si no se crearon nuevos
    $id_categoria = empty($id_categoria) ? null : $id_categoria;
    $id_proveedor = empty($id_proveedor) ? null : $id_proveedor;
    
    $sql = "INSERT INTO productos (nombre, descripcion, id_categoria, id_proveedor, precio_compra, precio_venta, stock, stock_minimo, codigo_barras) 
            VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)";
    
    $stmt = $conn->prepare($sql);
    $stmt->bind_param("ssiiddiis", $nombre, $descripcion, $id_categoria, $id_proveedor, $precio_compra, $precio_venta, $stock, $stock_minimo, $codigo_barras);
    
    if ($stmt->execute()) {
        echo json_encode(['success' => true, 'message' => 'Producto creado exitosamente']);
    } else {
        echo json_encode(['error' => 'Error al crear producto: ' . $stmt->error]);
    }
}

// función actualizar Producto
function actualizarProducto() {
    global $conn;
    
    $id = $_POST['id_producto'] ?? '';
    $nombre = $_POST['nombre'] ?? '';
    $descripcion = $_POST['descripcion'] ?? '';
    $id_categoria = $_POST['id_categoria'] ?? null;
    $nueva_categoria = $_POST['nueva_categoria'] ?? '';
    $id_proveedor = $_POST['id_proveedor'] ?? null;
    $nuevo_proveedor = $_POST['nuevo_proveedor'] ?? '';
    $precio_compra = $_POST['precio_compra'] ?? 0;
    $precio_venta = $_POST['precio_venta'] ?? 0;
    $stock = $_POST['stock'] ?? 0;
    $stock_minimo = $_POST['stock_minimo'] ?? 5;
    $codigo_barras = $_POST['codigo_barras'] ?? '';
    
    if (empty($id) || empty($nombre)) {
        echo json_encode(['error' => 'ID y nombre son obligatorios']);
        return;
    }
    
    // majeno de categoria (Si se escribió una nueva categoría) (otra vez pero cuando se actualiza el producto)
    if (!empty($nueva_categoria)) {
        // Insertar nueva categoría
        $sql_categoria = "INSERT INTO categorias (nombre, descripcion) VALUES (?, ?)";
        $stmt_categoria = $conn->prepare($sql_categoria);
        $stmt_categoria->bind_param("ss", $nueva_categoria, $nueva_categoria);
        
        if ($stmt_categoria->execute()) {
            $id_categoria = $conn->insert_id;
        } else {
            echo json_encode(['error' => 'Error al crear categoría: ' . $stmt_categoria->error]);
            return;
        }
    }
    
    // manejo de proveedor (Si se escribió un nuevo proveedor)(lo mismo pero esto es para actualizar misma burra diferente corral)
    if (!empty($nuevo_proveedor)) {
        // Insertar nuevo proveedor
        $sql_proveedor = "INSERT INTO proveedores (nombre_empresa, contacto) VALUES (?, ?)";
        $stmt_proveedor = $conn->prepare($sql_proveedor);
        $stmt_proveedor->bind_param("ss", $nuevo_proveedor, $nuevo_proveedor);
        
        if ($stmt_proveedor->execute()) {
            $id_proveedor = $conn->insert_id;
        } else {
            echo json_encode(['error' => 'Error al crear proveedor: ' . $stmt_proveedor->error]);
            return;
        }
    }
    
    // Convertir valores vacíos a NULL si no se crearon nuevos
    $id_categoria = empty($id_categoria) ? null : $id_categoria;
    $id_proveedor = empty($id_proveedor) ? null : $id_proveedor;
    
    $sql = "UPDATE productos SET nombre=?, descripcion=?, id_categoria=?, id_proveedor=?, precio_compra=?, precio_venta=?, stock=?, stock_minimo=?, codigo_barras=?
            WHERE id_producto=?";
    
    $stmt = $conn->prepare($sql);
    $stmt->bind_param("ssiiddiisi", $nombre, $descripcion, $id_categoria, $id_proveedor, $precio_compra, $precio_venta, $stock, $stock_minimo, $codigo_barras, $id);
    
    if ($stmt->execute()) {
        echo json_encode(['success' => true, 'message' => 'Producto actualizado exitosamente']);
    } else {
        echo json_encode(['error' => 'Error al actualizar producto: ' . $stmt->error]);
    }
}

function eliminarProducto() {
    global $conn;
    
    $id = $_GET['id'] ?? '';
    
    if (empty($id)) {
        echo json_encode(['error' => 'ID de producto no especificado']);
        return;
    }
    
    $sql = "DELETE FROM productos WHERE id_producto=?";
    $stmt = $conn->prepare($sql);
    $stmt->bind_param("i", $id);
    
    if ($stmt->execute()) {
        echo json_encode(['success' => true, 'message' => 'Producto eliminado exitosamente']);
    } else {
        echo json_encode(['error' => 'Error al eliminar producto: ' . $stmt->error]);
    }
}

function contarProductos() {
    global $conn;
    
    $sql = "SELECT COUNT(*) as total FROM productos";
    $result = $conn->query($sql);
    $row = $result->fetch_assoc();
    
    echo json_encode(['total' => $row['total']]);
}

function obtenerCategorias() {
    global $conn;
    
    $sql = "SELECT * FROM categorias ORDER BY nombre";
    $result = $conn->query($sql);
    
    $categorias = [];
    while($row = $result->fetch_assoc()) {
        $categorias[] = $row;
    }
    
    echo json_encode($categorias);
}

function obtenerProveedores() {
    global $conn;
    
    $sql = "SELECT * FROM proveedores ORDER BY nombre_empresa";
    $result = $conn->query($sql);
    
    $proveedores = [];
    while($row = $result->fetch_assoc()) {
        $proveedores[] = $row;
    }
    
    echo json_encode($proveedores);
}
?>