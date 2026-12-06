<?php
declare(strict_types=1);

$root = dirname(__DIR__);

ob_start();
require $root . '/config.php';
ob_end_clean();

require $root . '/app/helpers.php';
require $root . '/app/repositories.php';
require $root . '/app/actions/auth.php';
require $root . '/app/actions/games.php';

header('Content-Type: application/json; charset=utf-8');
header('Cache-Control: no-store');
