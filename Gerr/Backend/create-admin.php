<?php
declare(strict_types=1);

require __DIR__ . '/config.php';

if (PHP_SAPI !== 'cli') {
    http_response_code(403);
    exit('Jalankan dari terminal.');
}

// Penggunaan (Windows + XAMPP):
//   C:\xampp\php\php.exe Backend\create-admin.php admin password-minimal-8
// Bila username sudah ada, password-nya diganti (berguna jika lupa password).
$username = strtolower($argv[1] ?? 'admin');
$password = $argv[2] ?? '';
if (!preg_match('/^[a-z0-9_]{3,30}$/', $username) || strlen($password) < 8) {
    fwrite(STDERR, "Penggunaan: php backend/create-admin.php admin password-minimal-8\n");
    exit(1);
}

$hash = password_hash($password, PASSWORD_DEFAULT);
$query = $pdo->prepare('SELECT id_user FROM users WHERE username = ?');
$query->execute([$username]);

if ($query->fetchColumn()) {
    $pdo->prepare('UPDATE users SET password = ?, role = ?, status = ? WHERE username = ?')
        ->execute([$hash, 'admin', 'aktif', $username]);
    echo "Password admin diperbarui: $username\n";
    exit(0);
}

$pdo->prepare("INSERT INTO users(nama,username,password,role,status) VALUES('Administrator',?,?,'admin','aktif')")
    ->execute([$username, $hash]);
echo "Admin dibuat: $username\n";
