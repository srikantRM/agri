<?php
// Basic REST endpoints for `farmers` table.
// Supports: GET (list all), POST (create). Add PUT/DELETE as needed.

// Allow CORS from frontend (adjust origin in production)
header('Access-Control-Allow-Origin: *');
header('Access-Control-Allow-Methods: GET, POST, OPTIONS');
header('Access-Control-Allow-Headers: Content-Type');

if ($_SERVER['REQUEST_METHOD'] === 'OPTIONS') {
	// preflight
	http_response_code(204);
	exit;
}

header('Content-Type: application/json; charset=utf-8');

// Load DB connection
$conn = require __DIR__ . '/db.php';

$method = $_SERVER['REQUEST_METHOD'];

if ($method === 'GET') {
	$res = $conn->query("SELECT serialNumber, name, aadhar, phone, totalLand, surveyNo, village, hobli, taluka, nslRaitCode FROM farmers");
	$list = [];
	if ($res) {
		while ($row = $res->fetch_assoc()) {
			$list[] = $row;
		}
		echo json_encode($list);
		exit;
	}
	http_response_code(500);
	echo json_encode(['error' => 'Query failed', 'details' => $conn->error]);
	exit;
}

if ($method === 'POST') {
	$input = json_decode(file_get_contents('php://input'), true);
	if (!is_array($input)) {
		http_response_code(400);
		echo json_encode(['error' => 'Invalid JSON']);
		exit;
	}

	// Minimal required fields. Add validation as needed.
	$serialNumber = $input['serialNumber'] ?? null;
	$name = $input['name'] ?? null;
	$aadhar = $input['aadhar'] ?? null;
	$phone = $input['phone'] ?? null;

	if (!$serialNumber || !$name || !$aadhar || !$phone) {
		http_response_code(422);
		echo json_encode(['error' => 'Missing required fields: serialNumber, name, aadhar, phone']);
		exit;
	}

	$stmt = $conn->prepare("INSERT INTO farmers (serialNumber, name, aadhar, phone, totalLand, surveyNo, village, hobli, taluka, nslRaitCode) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)");
	if (!$stmt) {
		http_response_code(500);
		echo json_encode(['error' => 'Prepare failed', 'details' => $conn->error]);
		exit;
	}

	$totalLand = $input['totalLand'] ?? null;
	$surveyNo = $input['surveyNo'] ?? null;
	$village = $input['village'] ?? null;
	$hobli = $input['hobli'] ?? null;
	$taluka = $input['taluka'] ?? null;
	$nslRaitCode = $input['nslRaitCode'] ?? null;

	$stmt->bind_param('ssssssssss', $serialNumber, $name, $aadhar, $phone, $totalLand, $surveyNo, $village, $hobli, $taluka, $nslRaitCode);
	$ok = $stmt->execute();
	if ($ok) {
		http_response_code(201);
		echo json_encode(['success' => true]);
	} else {
		http_response_code(500);
		echo json_encode(['error' => 'Execute failed', 'details' => $stmt->error]);
	}
	$stmt->close();
	exit;
}

// Method not allowed
http_response_code(405);
echo json_encode(['error' => 'Method not allowed']);

