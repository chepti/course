<?php
/**
 * API לסוכני AI — עדכון נקודות במרחב עם מפתח מוגבל.
 * לא טוען את וורדפרס ולא נותן שום גישה אליו. אין מחיקה, אין שינוי רקעים או הגדרות.
 * המפתח לא נשמר בשרת: רק ה-SHA-256 שלו, מחוץ ל-public_html.
 */

header('Content-Type: application/json; charset=utf-8');
header('Cache-Control: no-store, no-cache, must-revalidate, max-age=0');
header('X-LiteSpeed-Cache-Control: no-cache');
header('X-Content-Type-Options: nosniff');

$dataFile = __DIR__ . '/data.json';
$privateDir = dirname(__DIR__, 2) . '/home360_data';
$keyFile = $privateDir . '/agent_key.sha256';

$CATEGORIES = array('pwa', 'appsscript', 'tool', 'portfolio', 'game', 'teaching', 'content', 'family');
$TIERS = array('title', 'normal', 'small');
$FIELDS = array('title', 'description', 'icon', 'link', 'linkLabel', 'date', 'category', 'tier', 'parent', 'stats', 'image', 'embed', 'lon', 'lat');

function out($data, $code = 200) {
    http_response_code($code);
    echo json_encode($data, JSON_UNESCAPED_UNICODE | JSON_UNESCAPED_SLASHES);
    exit;
}

function help_doc() {
    global $CATEGORIES, $TIERS;
    $base = 'https://chepti.com/home/agent.php';
    return array(
        'about' => 'עדכון הנקודות בדף הבית 360 של chepti.com. שינויים עולים לאתר מיד.',
        'auth' => 'כותרת X-Key בכל פעולה חוץ מ-help',
        'actions' => array(
            'GET ?action=help' => 'המסמך הזה',
            'GET ?action=state' => 'כל החדרים והנקודות בקיצור. אפשר &space=learn',
            'GET ?action=get&id=ID' => 'כל השדות של נקודה אחת. אפשר &match=חלק מהכותרת',
            'POST ?action=ops' => 'JSON: {"ops":[...]} עד 50 פעולות. כל אחת מדווחת בנפרד',
            'POST ?action=upload_image' => 'JSON: {"data":"data:image/png;base64,...","slug":"name"} עד 3MB. מחזיר path לשדה image'
        ),
        'ops' => array(
            'add' => '{"op":"add","space":"learn","fields":{"title":"..."}} מיקום אוטומטי אם אין lon/lat',
            'update' => '{"op":"update","id":"ID","fields":{"description":"..."}}',
            'hide / show' => '{"op":"hide","match":"חלק מהכותרת"}',
            'move' => '{"op":"move","id":"ID","space":"works"} או {"op":"move","id":"ID","lon":30,"lat":-5}'
        ),
        'fields' => array(
            'title' => 'טקסט, עד 120 תווים',
            'description' => 'טקסט רגיל, שורה חדשה = \n',
            'icon' => 'שם אייקון Lucide, למשל book-open',
            'link' => 'כתובת https / http / mailto / tel',
            'linkLabel' => 'טקסט הכפתור',
            'date' => 'טקסט חופשי',
            'category' => array_merge(array(''), $CATEGORIES),
            'tier' => $TIERS,
            'parent' => 'id של נקודה גדולה באותו חדר (רק כש-tier הוא small), או ריק',
            'stats' => '[{"value":"120","label":"מורים"}] עד 4',
            'image' => 'path שחזר מ-upload_image, או כתובת https',
            'embed' => 'כתובת https להטמעה (יוטיוב, וימאו, אתר)',
            'lon' => '-360 עד 360 (זווית אופקית)',
            'lat' => '-85 עד 85 (גובה, חיובי = למעלה)'
        ),
        'limits' => 'אין מחיקה, אין שינוי חדרים, רקעים, דלתות (kind=room) או הגדרות. להסרה משתמשים ב-hide.',
        'example' => 'curl -H "X-Key: KEY" "' . $base . '?action=state"'
    );
}

$action = isset($_GET['action']) ? $_GET['action'] : 'help';
if ($action === 'help') out(help_doc());

// ——— אימות ———
$hash = is_readable($keyFile) ? trim(file_get_contents($keyFile)) : '';
if ($hash === '') out(array('error' => 'agent access is disabled'), 503);
$key = isset($_SERVER['HTTP_X_KEY']) ? $_SERVER['HTTP_X_KEY'] : '';
if ($key === '' || !hash_equals($hash, hash('sha256', $key))) out(array('error' => 'bad key'), 401);

function load_data() {
    global $dataFile;
    $d = json_decode((string) file_get_contents($dataFile), true);
    if (!is_array($d) || !isset($d['spaces'])) out(array('error' => 'data file unreadable'), 500);
    return $d;
}

// מחזיר [space index, hotspot index] או מערך שגיאה
function find_hs($d, $ref) {
    $hits = array();
    $id = isset($ref['id']) ? (string) $ref['id'] : '';
    $match = isset($ref['match']) ? (string) $ref['match'] : '';
    if ($id === '' && $match === '') return array('error' => 'id or match required');
    foreach ($d['spaces'] as $si => $s) {
        foreach ($s['hotspots'] as $hi => $h) {
            $title = isset($h['title']) ? $h['title'] : '';
            if ($id !== '' ? $h['id'] === $id : mb_stripos($title, $match) !== false) {
                $hits[] = array($si, $hi, array('id' => $h['id'], 'title' => $title, 'space' => $s['id']));
            }
        }
    }
    if (!$hits) return array('error' => 'not found');
    if (count($hits) > 1) {
        return array('error' => 'ambiguous', 'candidates' => array_map(function ($x) { return $x[2]; }, $hits));
    }
    return array('si' => $hits[0][0], 'hi' => $hits[0][1]);
}

function space_index($d, $id) {
    foreach ($d['spaces'] as $i => $s) if ($s['id'] === $id) return $i;
    return -1;
}

function clean_text($v, $max) {
    if (!is_string($v) && !is_numeric($v)) return null;
    $v = str_replace("\r", '', (string) $v);
    return mb_strlen($v) <= $max ? $v : null;
}

function safe_url($v, $schemes) {
    if ($v === '') return true;
    if (mb_strlen($v) > 2000 || preg_match('/[\s"\'<>\\\\]/u', $v)) return false;
    return (bool) preg_match('#^(' . $schemes . ')#i', $v);
}

// בודק את השדות ומחזיר [fields, error]
function validate_fields($in) {
    global $CATEGORIES, $TIERS, $FIELDS;
    if (!is_array($in) || !$in) return array(null, 'fields required');
    $res = array();
    foreach ($in as $k => $v) {
        if (!in_array($k, $FIELDS, true)) return array(null, 'field not allowed: ' . $k);
        $ok = true;
        switch ($k) {
            case 'title': $v = clean_text($v, 120); $ok = $v !== null && trim($v) !== ''; break;
            case 'description': $v = clean_text($v, 4000); $ok = $v !== null; break;
            case 'linkLabel':
            case 'date': $v = clean_text($v, 60); $ok = $v !== null; break;
            case 'icon': $ok = is_string($v) && preg_match('/^[a-z0-9-]{0,40}$/', $v); break;
            case 'link': $ok = is_string($v) && safe_url($v, 'https?://|mailto:|tel:'); break;
            case 'embed': $ok = is_string($v) && safe_url($v, 'https://'); break;
            case 'image': $ok = is_string($v) && (preg_match('#^img/uploads/[a-z0-9_-]+\.(jpg|png|webp|gif)$#', $v) || safe_url($v, 'https://')); break;
            case 'category': $ok = $v === '' || in_array($v, $CATEGORIES, true); break;
            case 'tier': $ok = in_array($v, $TIERS, true); break;
            case 'parent': $ok = is_string($v); break;
            case 'lon':
            case 'lat':
                $lim = $k === 'lon' ? 360 : 85;
                $ok = is_numeric($v) && abs($v) <= $lim;
                if ($ok) $v = round((float) $v, 1);
                break;
            case 'stats':
                $ok = is_array($v) && count($v) <= 4;
                if ($ok) {
                    $list = array();
                    foreach ($v as $st) {
                        $val = is_array($st) && isset($st['value']) ? clean_text($st['value'], 20) : null;
                        $lab = is_array($st) && isset($st['label']) ? clean_text($st['label'], 40) : '';
                        if ($val === null || $lab === null) { $ok = false; break; }
                        $list[] = array('value' => $val, 'label' => $lab);
                    }
                    $v = $list;
                }
                break;
        }
        if (!$ok) return array(null, 'bad value for ' . $k);
        $res[$k] = $v;
    }
    return array($res, null);
}

// מקום פנוי ליד זווית הפתיחה של החדר
function free_spot($space) {
    $start = isset($space['startLon']) ? (float) $space['startLon'] : 0;
    $best = array($start, 0);
    $bestDist = -1;
    foreach (array(0, -12, 12, -24) as $lat) {
        for ($step = 0; $step < 360; $step += 12) {
            $lon = $start + ($step / 12 % 2 ? 1 : -1) * ceil($step / 24) * 12;
            $min = 999;
            foreach ($space['hotspots'] as $h) {
                $dl = fmod(abs($lon - $h['lon']), 360);
                if ($dl > 180) $dl = 360 - $dl;
                $min = min($min, sqrt($dl * $dl + pow($lat - $h['lat'], 2)));
            }
            if ($min >= 11) return array(round($lon, 1), $lat);
            if ($min > $bestDist) { $bestDist = $min; $best = array(round($lon, 1), $lat); }
        }
    }
    return $best;
}

function parent_ok($space, $id, $parent) {
    if ($parent === '') return true;
    if ($parent === $id) return false;
    foreach ($space['hotspots'] as $h) {
        if ($h['id'] === $parent) return (isset($h['tier']) ? $h['tier'] : 'normal') !== 'small';
    }
    return false;
}

function apply_op(&$d, $op) {
    if (!is_array($op) || empty($op['op'])) return array('ok' => false, 'error' => 'op required');
    $type = $op['op'];
    $fail = function ($e) { return array('ok' => false, 'error' => $e); };

    if ($type === 'add') {
        $si = space_index($d, isset($op['space']) ? $op['space'] : '');
        if ($si < 0) return $fail('unknown space');
        list($f, $err) = validate_fields(isset($op['fields']) ? $op['fields'] : null);
        if ($err) return $fail($err);
        if (!isset($f['title'])) return $fail('title required');
        $spot = free_spot($d['spaces'][$si]);
        $hs = array_merge(array(
            'id' => 'ag' . base_convert((string) time(), 10, 36) . bin2hex(random_bytes(2)),
            'lon' => $spot[0], 'lat' => $spot[1], 'icon' => 'map-pin', 'title' => '', 'description' => '',
            'kind' => 'card', 'tier' => 'normal', 'parent' => '', 'category' => '', 'date' => '', 'stats' => array(),
            'image' => '', 'link' => '', 'linkLabel' => '', 'embed' => '', 'video' => '', 'lottie' => ''
        ), $f);
        if ($hs['parent'] !== '' && ($hs['tier'] !== 'small' || !parent_ok($d['spaces'][$si], $hs['id'], $hs['parent']))) return $fail('bad parent');
        $d['spaces'][$si]['hotspots'][] = $hs;
        return array('ok' => true, 'id' => $hs['id']);
    }

    if (!in_array($type, array('update', 'hide', 'show', 'move'), true)) return $fail('unknown op');
    $r = find_hs($d, $op);
    if (isset($r['error'])) return array_merge(array('ok' => false), $r);
    $si = $r['si'];
    $hi = $r['hi'];
    $hs = $d['spaces'][$si]['hotspots'][$hi];
    $kind = isset($hs['kind']) ? $hs['kind'] : 'card';
    if ($kind === 'room') return $fail('doors between rooms cannot be changed');

    if ($type === 'hide') $d['spaces'][$si]['hotspots'][$hi]['hidden'] = true;
    if ($type === 'show') unset($d['spaces'][$si]['hotspots'][$hi]['hidden']);

    if ($type === 'update') {
        list($f, $err) = validate_fields(isset($op['fields']) ? $op['fields'] : null);
        if ($err) return $fail($err);
        $new = array_merge($hs, $f);
        if ((isset($new['tier']) ? $new['tier'] : 'normal') !== 'small') $new['parent'] = '';
        if (!empty($new['parent']) && !parent_ok($d['spaces'][$si], $new['id'], $new['parent'])) return $fail('bad parent');
        $d['spaces'][$si]['hotspots'][$hi] = $new;
    }

    if ($type === 'move') {
        $pos = array_intersect_key($op, array('lon' => 1, 'lat' => 1));
        $ti = isset($op['space']) ? space_index($d, $op['space']) : $si;
        if ($ti < 0) return $fail('unknown space');
        if (!$pos && $ti === $si) return $fail('space or lon/lat required');
        if ($pos) {
            list($pos, $err) = validate_fields($pos);
            if ($err) return $fail($err);
        }
        if ($ti !== $si) {
            // הנקודה עוברת יחד עם הנקודות הקטנות שמתכנסות אליה
            $moving = array();
            $stay = array();
            foreach ($d['spaces'][$si]['hotspots'] as $h) {
                if ($h['id'] === $hs['id']) continue;
                if (!empty($h['parent']) && $h['parent'] === $hs['id']) $moving[] = $h;
                else $stay[] = $h;
            }
            $d['spaces'][$si]['hotspots'] = $stay;
            $hs['parent'] = '';
            if (!isset($pos['lon'], $pos['lat'])) {
                $spot = free_spot($d['spaces'][$ti]);
                $pos += array('lon' => $spot[0], 'lat' => $spot[1]);
            }
            $d['spaces'][$ti]['hotspots'][] = array_merge($hs, $pos);
            foreach ($moving as $m) {
                $spot = free_spot($d['spaces'][$ti]);
                $m['lon'] = $spot[0];
                $m['lat'] = $spot[1];
                $d['spaces'][$ti]['hotspots'][] = $m;
            }
        } else {
            $d['spaces'][$si]['hotspots'][$hi] = array_merge($hs, $pos);
        }
    }
    return array('ok' => true, 'id' => $hs['id']);
}

if ($action === 'state') {
    $d = load_data();
    $only = isset($_GET['space']) ? $_GET['space'] : '';
    $spaces = array();
    foreach ($d['spaces'] as $s) {
        if ($only !== '' && $s['id'] !== $only) continue;
        $pts = array();
        foreach ($s['hotspots'] as $h) {
            $p = array('id' => $h['id'], 'title' => isset($h['title']) ? $h['title'] : '');
            if (!empty($h['kind']) && $h['kind'] !== 'card') $p['kind'] = $h['kind'];
            if (!empty($h['tier']) && $h['tier'] !== 'normal') $p['tier'] = $h['tier'];
            foreach (array('parent', 'category', 'hidden', 'link') as $k) if (!empty($h[$k])) $p[$k] = $h[$k];
            $p['pos'] = array($h['lon'], $h['lat']);
            $pts[] = $p;
        }
        $spaces[] = array('id' => $s['id'], 'title' => $s['title'], 'points' => $pts);
    }
    out(array('spaces' => $spaces));
}

if ($action === 'get') {
    $d = load_data();
    $r = find_hs($d, $_GET);
    if (isset($r['error'])) out($r, 404);
    $h = $d['spaces'][$r['si']]['hotspots'][$r['hi']];
    if (!empty($h['lottie'])) $h['lottie'] = '(animation, ' . strlen($h['lottie']) . ' chars)';
    out(array('space' => $d['spaces'][$r['si']]['id'], 'point' => $h));
}

if ($_SERVER['REQUEST_METHOD'] !== 'POST') out(array('error' => 'unknown action, see ?action=help'), 400);
if ((int) ($_SERVER['CONTENT_LENGTH'] ?? 0) > 4500000) out(array('error' => 'request too large'), 413);
$body = json_decode((string) file_get_contents('php://input'), true);
if (!is_array($body)) out(array('error' => 'bad json'), 400);

if ($action === 'upload_image') {
    if (!preg_match('#^data:image/(?:jpeg|jpg|png|webp|gif);base64,(.+)$#s', (string) ($body['data'] ?? ''), $m)) out(array('error' => 'bad image data'), 400);
    $raw = base64_decode($m[1], true);
    if ($raw === false || strlen($raw) > 3 * 1024 * 1024) out(array('error' => 'bad or too large image'), 400);
    $info = @getimagesizefromstring($raw);
    $types = array(IMAGETYPE_JPEG => 'jpg', IMAGETYPE_PNG => 'png', IMAGETYPE_WEBP => 'webp', IMAGETYPE_GIF => 'gif');
    if (!$info || !isset($types[$info[2]])) out(array('error' => 'not an image'), 400);
    $slug = trim(preg_replace('/[^a-z0-9_-]+/', '-', strtolower((string) ($body['slug'] ?? 'agent'))), '-');
    $name = 'ag-' . substr($slug ?: 'img', 0, 40) . '-' . bin2hex(random_bytes(4)) . '.' . $types[$info[2]];
    if (file_put_contents(__DIR__ . '/img/uploads/' . $name, $raw) === false) out(array('error' => 'write failed'), 500);
    out(array('ok' => true, 'path' => 'img/uploads/' . $name));
}

if ($action === 'ops') {
    $ops = isset($body['ops']) ? $body['ops'] : null;
    if (!is_array($ops) || !$ops || count($ops) > 50) out(array('error' => 'ops: 1-50 items required'), 400);

    $lock = fopen($privateDir . '/lock', 'c');
    if (!$lock || !flock($lock, LOCK_EX)) out(array('error' => 'busy'), 503);

    clearstatcache(true, $dataFile);
    $before = (int) filemtime($dataFile);
    $d = load_data();
    $results = array();
    $changed = 0;
    foreach ($ops as $op) {
        $res = apply_op($d, $op);
        if ($res['ok']) $changed++;
        $results[] = $res;
    }

    if ($changed) {
        $backups = $privateDir . '/backups';
        if (!is_dir($backups)) mkdir($backups, 0700, true);
        if (!copy($dataFile, $backups . '/data-' . date('Ymd-His') . '-' . bin2hex(random_bytes(2)) . '.json')) out(array('error' => 'backup failed, nothing saved'), 500);
        $old = glob($backups . '/data-*.json');
        sort($old);
        foreach (array_slice($old, 0, max(0, count($old) - 100)) as $f) unlink($f);

        $json = json_encode($d, JSON_UNESCAPED_UNICODE | JSON_UNESCAPED_SLASHES | JSON_PRETTY_PRINT);
        $tmp = $dataFile . '.agent-tmp';
        if ($json === false || file_put_contents($tmp, $json) === false || !rename($tmp, $dataFile)) out(array('error' => 'write failed'), 500);
        // זמן שינוי חדש בוודאות, כדי שחלון עריכה פתוח יזהה שהנתונים השתנו
        clearstatcache(true, $dataFile);
        if ((int) filemtime($dataFile) <= $before) touch($dataFile, $before + 1);

        file_put_contents($privateDir . '/agent.log', date('c') . ' ' . json_encode(array('ops' => $ops, 'results' => $results), JSON_UNESCAPED_UNICODE | JSON_UNESCAPED_SLASHES) . "\n", FILE_APPEND);
    }
    out(array('ok' => $changed === count($ops), 'changed' => $changed, 'results' => $results));
}

out(array('error' => 'unknown action, see ?action=help'), 400);
