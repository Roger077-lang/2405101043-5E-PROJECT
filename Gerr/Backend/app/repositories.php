<?php
declare(strict_types=1);

// Baris tabel games -> objek JSON yang dipakai situs (sama dengan bentuk DEFAULT_GAMES).
function game_to_json(array $row): array
{
    $game = [
        'id' => $row['id'],
        'title' => $row['title'],
        'tagline' => $row['tagline'],
        'url' => $row['url'], // null = coming soon
        'color' => [$row['color1'], $row['color2']],
        // boolean PostgreSQL bisa datang sebagai true / 't' / '1'
        'show' => in_array($row['visible'], [true, 1, '1', 't', 'true'], true),
    ];
    foreach (['icon', 'bg', 'letter'] as $key) {
        if (!empty($row[$key])) {
            $game[$key] = $row[$key];
        }
    }
    return $game;
}

function all_games(PDO $pdo): array
{
    $rows = $pdo->query('SELECT * FROM games ORDER BY sort_order, created_at')->fetchAll();
    return array_map('game_to_json', $rows);
}
