<?php
declare(strict_types=1);

const GAME_LIMIT = 200;

// PUT ?resource=games  body: {"games": [ {id,title,tagline,url,icon,bg,color,letter,show}, ... ]}
// Urutan array = urutan di beranda. Game yang tidak ada di daftar akan dihapus.
function handle_save_games(PDO $pdo, array $data): never
{
    require_admin();
    csrf_check();

    $items = $data['games'] ?? null;
    if (!is_array($items) || count($items) > GAME_LIMIT) {
        fail('Daftar game tidak valid.');
    }

    $games = [];
    $ids = [];
    foreach (array_values($items) as $index => $item) {
        $game = normalize_game(is_array($item) ? $item : [], $index + 1);
        if (in_array($game['id'], $ids, true)) {
            fail('ID game ganda: ' . $game['id']);
        }
        $ids[] = $game['id'];
        $games[] = $game;
    }

    $pdo->beginTransaction();
    if ($ids) {
        $marks = implode(',', array_fill(0, count($ids), '?'));
        $pdo->prepare("DELETE FROM games WHERE id NOT IN ($marks)")->execute($ids);
    } else {
        $pdo->exec('DELETE FROM games');
    }

    $save = $pdo->prepare(
        'INSERT INTO games(id,title,tagline,url,icon,bg,color1,color2,letter,visible,sort_order) VALUES(?,?,?,?,?,?,?,?,?,?,?)'
        . ' ON CONFLICT (id) DO UPDATE SET title=EXCLUDED.title, tagline=EXCLUDED.tagline, url=EXCLUDED.url,'
        . ' icon=EXCLUDED.icon, bg=EXCLUDED.bg, color1=EXCLUDED.color1, color2=EXCLUDED.color2,'
        . ' letter=EXCLUDED.letter, visible=EXCLUDED.visible, sort_order=EXCLUDED.sort_order'
    );
    foreach ($games as $g) {
        $save->execute([
            $g['id'], $g['title'], $g['tagline'], $g['url'], $g['icon'], $g['bg'],
            $g['color1'], $g['color2'], $g['letter'], $g['visible'] ? 'true' : 'false', $g['order'],
        ]);
    }
    $pdo->commit();

    respond(['message' => 'Daftar game tersimpan.', 'games' => all_games($pdo)]);
}

function normalize_game(array $item, int $order): array
{
    $id = trim((string) ($item['id'] ?? ''));
    $title = trim((string) ($item['title'] ?? ''));
    $tagline = trim((string) ($item['tagline'] ?? ''));
    $letter = trim((string) ($item['letter'] ?? ''));
    $color = is_array($item['color'] ?? null) ? $item['color'] : [];

    if (!preg_match('/^[a-z0-9][a-z0-9-]{0,62}$/i', $id)) {
        fail('ID game tidak valid.');
    }
    if ($title === '' || strlen($title) > 60) {
        fail('Judul wajib diisi (maksimal 60 karakter).');
    }
    if (strlen($tagline) > 120) {
        fail('Tagline maksimal 120 karakter.');
    }
    if ($letter !== '' && preg_match('/^.{1,2}$/us', $letter) !== 1) {
        fail('Huruf ikon maksimal 2 karakter.');
    }

    return [
        'id' => $id,
        'title' => $title,
        'tagline' => $tagline,
        'url' => clean_path($item['url'] ?? null, 'URL game', false),
        'icon' => clean_path($item['icon'] ?? null, 'Ikon', true),
        'bg' => clean_path($item['bg'] ?? null, 'Latar', true),
        'color1' => clean_color($color[0] ?? null),
        'color2' => clean_color($color[1] ?? null),
        'letter' => $letter === '' ? null : $letter,
        'visible' => filter_var($item['show'] ?? true, FILTER_VALIDATE_BOOLEAN, FILTER_NULL_ON_FAILURE) ?? true,
        'order' => $order,
    ];
}

// Hanya http(s):// atau path relatif. "javascript:", "data:" dan sejenisnya ditolak karena
// nilai ini dipakai sebagai iframe.src / CSS url(...).
function clean_path(mixed $value, string $label, bool $forCss): ?string
{
    $path = trim((string) ($value ?? ''));
    if ($path === '') {
        return null;
    }
    $bad = $forCss ? '/[\x00-\x1f\x7f\'"()<>\\\\]/' : '/[\x00-\x1f\x7f\'"<>\\\\]/';
    if (strlen($path) > 255 || preg_match($bad, $path)) {
        fail($label . ' tidak valid.');
    }
    if (preg_match('#^[a-z][a-z0-9+.\-]*:#i', $path)) {
        if (!preg_match('#^https?://#i', $path)) {
            fail($label . ' harus diawali http:// atau https://, atau berupa path relatif.');
        }
    } elseif (str_starts_with($path, '//')) {
        fail($label . ' tidak valid.');
    }
    return $path;
}

function clean_color(mixed $value): string
{
    $color = trim((string) ($value ?? ''));
    return preg_match('/^#[0-9a-f]{3,8}$/i', $color) === 1 ? $color : '#3da5ff';
}
