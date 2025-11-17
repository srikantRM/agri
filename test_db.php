<?php
// Simple DB connectivity tester. Reads env vars or falls back to sensible defaults.
header('Content-Type: application/json; charset=utf-8');

$DB_HOST = getenv('DB_HOST') ?: '127.0.0.1';
$DB_PORT = getenv('DB_PORT') ?: 3306;
$DB_USER = getenv('DB_USER') ?: 'agri';
$DB_PASS = getenv('DB_PASS') ?: 'agri123';
$DB_NAME = getenv('DB_NAME') ?: 'agrisuite';

$out = [
    'db_host' => $DB_HOST,
    'db_port' => $DB_PORT,
    'db_user' => $DB_USER,
    'db_name' => $DB_NAME,
];

$conn = @new mysqli($DB_HOST, $DB_USER, $DB_PASS, $DB_NAME, (int)$DB_PORT);
if ($conn->connect_error) {
    http_response_code(500);
    $out['connected'] = false;
    $out['error'] = $conn->connect_error;
    echo json_encode($out, JSON_PRETTY_PRINT);
    exit;
}

$out['connected'] = true;
$out['server_info'] = $conn->server_info;

$res = $conn->query("SHOW TABLES");
$tables = [];
if ($res) {
    while ($row = $res->fetch_array()) {
        $tables[] = $row[0];
    }
}
$out['tables'] = $tables;

echo json_encode($out, JSON_PRETTY_PRINT);
$conn->close();
