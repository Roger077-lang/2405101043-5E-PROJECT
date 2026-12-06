<?php
declare(strict_types=1);

require __DIR__ . '/bootstrap.php';

$resource = $_GET['resource'] ?? '';
$method = $_SERVER['REQUEST_METHOD'];
$data = body();

try {
    match (true) {
        $resource === 'csrf' && $method === 'GET' => respond(['token' => csrf_issue()]),
        $resource === 'games' && $method === 'GET' => respond(all_games($pdo)),
        $resource === 'games' && $method === 'PUT' => handle_save_games($pdo, $data),
        $resource === 'auth' && $method === 'GET' => respond(['user' => $_SESSION['user'] ?? null]),
        $resource === 'auth' && $method === 'POST' => handle_auth($pdo, (string) ($data['action'] ?? ''), $data),
        default => fail('Endpoint tidak ditemukan.', 404),
    };
} catch (Throwable $error) {
    if ($pdo->inTransaction()) {
        $pdo->rollBack();
    }
    if ($error instanceof PDOException) {
        fail('Data gagal disimpan. Pastikan nilai tidak duplikat.', 409);
    }
    fail($error->getMessage(), 500);
}
