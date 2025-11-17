<?php
// Simple MySQL connection helper. Reads environment variables if available,
// falls back to sensible defaults.

$envFile = __DIR__ . '/../.env.local';
// If a .env.local file exists in the project root, load it into the environment
// so `getenv()` works when running under Apache/XAMPP.
if (file_exists($envFile)) {
    $lines = file($envFile, FILE_IGNORE_NEW_LINES | FILE_SKIP_EMPTY_LINES);
    foreach ($lines as $line) {
        $line = trim($line);
        if ($line === '' || $line[0] === '#') continue; // skip comments/empty
        if (strpos($line, '=') === false) continue;
        list($k, $v) = explode('=', $line, 2);
        $k = trim($k);
        $v = trim($v, " \t\n\r\0\x0B\"'");
        putenv("$k=$v");
        $_ENV[$k] = $v;
        $_SERVER[$k] = $v;
    }
}

// Use getenv so you can configure DB creds via your environment or a process manager.
$DB_HOST = getenv('DB_HOST') ?: '127.0.0.1';
$DB_USER = getenv('DB_USER') ?: 'agri';
$DB_PASS = getenv('DB_PASS') ?: 'agri123';
$DB_NAME = getenv('DB_NAME') ?: 'agrisuite';
// Read DB port if provided; default to 3306 (standard MySQL/MariaDB port).
$DB_PORT = intval(getenv('DB_PORT') ?: 3306);

// Use the mysqli constructor that accepts a port parameter to support non-default ports.
$conn = new mysqli($DB_HOST, $DB_USER, $DB_PASS, $DB_NAME, $DB_PORT);
if ($conn->connect_error) {
    http_response_code(500);
    header('Content-Type: application/json');
    echo json_encode(['error' => 'Database connection failed', 'details' => $conn->connect_error]);
    exit;
}

// Use utf8mb4 for proper unicode support
$conn->set_charset('utf8mb4');

// Export $conn for other scripts to use
return $conn;
