<?php
declare(strict_types=1);

function respond(mixed $data, int $status = 200): never
{
    http_response_code($status);
    echo json_encode($data, JSON_UNESCAPED_UNICODE | JSON_UNESCAPED_SLASHES);
    exit;
}

function fail(string $message, int $status = 400): never
{
    respond(['error' => $message], $status);
}

function body(): array
{
    $json = json_decode(file_get_contents('php://input'), true);
    return is_array($json) ? $json : $_POST;
}

function require_admin(): array
{
    if (empty($_SESSION['user'])) {
        fail('Silakan masuk sebagai admin terlebih dahulu.', 401);
    }
    if (($_SESSION['user']['role'] ?? '') !== 'admin') {
        fail('Akses khusus admin.', 403);
    }
    return $_SESSION['user'];
}

function csrf_issue(): string
{
    return $_SESSION['csrf'] ??= bin2hex(random_bytes(32));
}

function csrf_check(): void
{
    $sent = $_SERVER['HTTP_X_CSRF_TOKEN'] ?? '';
    if (empty($_SESSION['csrf']) || !hash_equals($_SESSION['csrf'], $sent)) {
        fail('Token keamanan tidak valid. Muat ulang halaman.', 419);
    }
}
