<?php
declare(strict_types=1);

const LOGIN_MAX_FAILS = 5;
const LOGIN_LOCK_SECONDS = 30;

function login_throttle_check(): void
{
    $until = (int) ($_SESSION['login_locked_until'] ?? 0);
    if ($until > time()) {
        fail('Terlalu banyak percobaan. Coba lagi dalam ' . ($until - time()) . ' detik.', 429);
    }
}

function login_throttle_fail(): void
{
    $_SESSION['login_fails'] = (int) ($_SESSION['login_fails'] ?? 0) + 1;
    if ($_SESSION['login_fails'] >= LOGIN_MAX_FAILS) {
        $_SESSION['login_fails'] = 0;
        $_SESSION['login_locked_until'] = time() + LOGIN_LOCK_SECONDS;
    }
    usleep(300000); // perlambat tebak-tebakan password
}

function handle_auth(PDO $pdo, string $action, array $data): never
{
    if ($action === 'login') {
        login_throttle_check();
        $query = $pdo->prepare("SELECT * FROM users WHERE username = ? AND status = 'aktif'");
        $query->execute([strtolower(trim((string) ($data['username'] ?? 'admin')))]);
        $account = $query->fetch();
        if (!$account || !password_verify((string) ($data['password'] ?? ''), $account['password'])) {
            login_throttle_fail();
            fail('Password salah.', 401);
        }
        unset($_SESSION['login_fails'], $_SESSION['login_locked_until']);
        session_regenerate_id(true);
        $_SESSION['user'] = [
            'id_user' => $account['id_user'],
            'nama' => $account['nama'],
            'username' => $account['username'],
            'role' => $account['role'],
        ];
        $_SESSION['csrf'] = bin2hex(random_bytes(32));
        respond(['user' => $_SESSION['user'], 'token' => $_SESSION['csrf']]);
    }

    if ($action === 'logout') {
        csrf_check();
        unset($_SESSION['user']);
        session_regenerate_id(true);
        $_SESSION['csrf'] = bin2hex(random_bytes(32));
        respond(['message' => 'Anda sudah keluar.', 'token' => $_SESSION['csrf']]);
    }

    fail('Aksi autentikasi tidak dikenal.');
}
