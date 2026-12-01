<?php
declare(strict_types=1);

session_name('2405101043_5E_Project');
session_set_cookie_params(['httponly' => true, 'secure' => !empty($_SERVER['HTTPS']), 'samesite' => 'Lax']);
session_start();
date_default_timezone_set('Asia/Jakarta');

const DB_HOST = '127.0.0.1';
const DB_PORT = '5432';
const DB_NAME = 'Gerr';
const DB_USER = 'postgres';
const DB_PASS = 'roger010724';
const UPLOAD_DIR = __DIR__ . '/uploads';

try {
    $pdo = new PDO('pgsql:host=' . DB_HOST . ';port=' . DB_PORT . ';dbname=' . DB_NAME . ";options='--client_encoding=UTF8'", DB_USER, DB_PASS, [
        PDO::ATTR_ERRMODE => PDO::ERRMODE_EXCEPTION,
        PDO::ATTR_DEFAULT_FETCH_MODE => PDO::FETCH_ASSOC,
        PDO::ATTR_EMULATE_PREPARES => false,
    ]);
} catch (PDOException) {
    http_response_code(500);
    header('Content-Type: application/json; charset=utf-8');
    echo json_encode(['error' => 'Database belum siap. Buat database Gerr (mis. createdb Gerr), impor backend/database.sql via psql, lalu sesuaikan backend/config.php.']);
    exit;
}
