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

const REGISTER_MAX = 5;      // maksimal pendaftaran per sesi
const REGISTER_WINDOW = 600; // dalam detik (10 menit)

function register_throttle(): void
{
    $now = time();
    $hits = array_filter((array) ($_SESSION['register_hits'] ?? []), fn ($t) => $t > $now - REGISTER_WINDOW);
    if (count($hits) >= REGISTER_MAX) {
        fail('Terlalu banyak pendaftaran. Coba lagi beberapa menit lagi.', 429);
    }
    $hits[] = $now;
    $_SESSION['register_hits'] = $hits;
}

function handle_register(PDO $pdo, array $data): never
{
    csrf_check();
    register_throttle();

    $nama = trim((string) ($data['nama'] ?? ''));
    $username = strtolower(trim((string) ($data['username'] ?? '')));
    $password = (string) ($data['password'] ?? '');

    if (mb_strlen($nama) < 2 || mb_strlen($nama) > 50) {
        fail('Nama harus 2-50 karakter.');
    }
    if (!preg_match('/^[a-z0-9_]{3,30}$/', $username)) {
        fail('Username 3-30 karakter: huruf kecil, angka, atau garis bawah (_).');
    }
    if (strlen($password) < 8) {
        fail('Password minimal 8 karakter.');
    }
    if (isset($data['password2']) && $password !== (string) $data['password2']) {
        fail('Konfirmasi password tidak sama.');
    }

    $exists = $pdo->prepare('SELECT 1 FROM users WHERE username = ?');
    $exists->execute([$username]);
    if ($exists->fetchColumn()) {
        fail('Username sudah dipakai. Pilih username lain.', 409);
    }

    // role selalu 'user': pendaftaran tidak pernah bisa membuat admin
    $insert = $pdo->prepare("INSERT INTO users(nama,username,password,role,status) VALUES(?,?,?,'user','aktif') RETURNING id_user");
    $insert->execute([$nama, $username, password_hash($password, PASSWORD_DEFAULT)]);

    session_regenerate_id(true);
    $_SESSION['user'] = [
        'id_user' => $insert->fetchColumn(),
        'nama' => $nama,
        'username' => $username,
        'role' => 'user',
    ];
    $_SESSION['csrf'] = bin2hex(random_bytes(32));
    respond(['user' => $_SESSION['user'], 'token' => $_SESSION['csrf']], 201);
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

    if ($action === 'register') {
        handle_register($pdo, $data);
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
