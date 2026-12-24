<?php
if (!defined('ABSPATH')) { exit; }

/**
 * גישת משתלמים: תפקיד "משתלם" שרואה רק עמודים פרטיים שנבחרו לקבוצה שלו.
 *
 * התפקיד עצמו לא מקבל read_private_pages (הרשאה כזו פותחת את כל היחידות).
 * הגישה ניתנת לכל עמוד בנפרד ב-map_meta_cap, לפי הקבוצות של המשתמש.
 *
 * קבוצה (באופציה cga_groups, לפי מזהה):
 *   name, token, pages[], join_until (Y-m-d), access_until (Y-m-d)
 * join_until   - אחרי התאריך אי אפשר להצטרף בקישור. מי שהצטרף לא נפגע.
 * access_until - אחרי התאריך נסגרת גם הגישה של מי שהצטרף.
 * שיוך משתמש: user meta בשם cga_groups (רשימת מזהי קבוצות).
 *
 * קישור הצטרפות: /join/{token}/
 */

const CGA_ROLE   = 'course_guest';
const CGA_OPTION = 'cga_groups';
const CGA_META   = 'cga_groups';
const CGA_COOKIE = 'cga_join';

function cga_groups() {
    $g = get_option(CGA_OPTION, []);
    return is_array($g) ? $g : [];
}

function cga_date_open($date) {
    return $date === '' || current_time('Y-m-d') <= $date;
}

function cga_group_by_token($token) {
    if (!is_string($token) || $token === '') { return null; }
    foreach (cga_groups() as $id => $g) {
        if (hash_equals((string) $g['token'], $token)) { return ['id' => $id] + $g; }
    }
    return null;
}

function cga_user_groups($user_id) {
    $ids = get_user_meta($user_id, CGA_META, true);
    return is_array($ids) ? array_intersect_key(cga_groups(), array_flip($ids)) : [];
}

function cga_is_guest($user_id) {
    $user = $user_id ? get_userdata($user_id) : false;
    return $user && in_array(CGA_ROLE, (array) $user->roles, true);
}

/** העמודים שפתוחים כרגע למשתמש דרך קבוצות. */
function cga_user_pages($user_id) {
    if (!cga_is_guest($user_id)) { return []; }
    $pages = [];
    foreach (cga_user_groups($user_id) as $g) {
        if (cga_date_open($g['access_until'])) { $pages = array_merge($pages, $g['pages']); }
    }
    return array_values(array_unique(array_map('intval', $pages)));
}

add_action('init', function () {
    if (!get_role(CGA_ROLE)) { add_role(CGA_ROLE, 'משתלם', ['read' => true]); }
}, 1);

add_filter('map_meta_cap', function ($caps, $cap, $user_id, $args) {
    if (($cap !== 'read_post' && $cap !== 'read_page') || empty($args[0]) || !$user_id) { return $caps; }
    $post = get_post($args[0]);
    if (!$post || $post->post_type !== 'page' || $post->post_status !== 'private') { return $caps; }
    return in_array((int) $post->ID, cga_user_pages($user_id), true) ? ['read'] : $caps;
}, 10, 4);

// תגובות של משתלמים בעמודים שלהם מתפרסמות מיד, כמו אצל הלומדים. ספאם לא מושפע.
add_filter('pre_comment_approved', function ($approved, $data) {
    if ($approved !== 0 && $approved !== '0') { return $approved; }
    $uid  = isset($data['user_id']) ? (int) $data['user_id'] : 0;
    $post = isset($data['comment_post_ID']) ? (int) $data['comment_post_ID'] : 0;
    return ($uid && in_array($post, cga_user_pages($uid), true)) ? 1 : $approved;
}, 99, 2);

// יחידות שהמשתלם לא יכול לפתוח מוצגות נעולות בסרגל היחידות.
add_filter('cpt_course_units', function ($units) {
    $uid = get_current_user_id();
    if (!cga_is_guest($uid) || user_can($uid, 'read_private_pages')) { return $units; }
    $open = array_map(function ($id) { return get_post_field('post_name', $id); }, cga_user_pages($uid));
    foreach ($units as &$u) {
        if (!in_array($u['slug'], $open, true)) {
            $u['locked'] = true;
            $u['url'] = home_url('/aia/');
        }
    }
    unset($u);
    return $units;
});

function cga_set_cookie($value, $expires) {
    setcookie(CGA_COOKIE, $value, [
        'expires' => $expires, 'path' => '/', 'secure' => is_ssl(), 'httponly' => true, 'samesite' => 'Lax',
    ]);
}

/** מצרף משתמש לקבוצה ומחזיר את כתובת העמוד הראשון שלה. */
function cga_join_user($user_id, $group) {
    $user = new WP_User($user_id);
    if (!$user->has_cap('read_private_pages')) {
        $ids = get_user_meta($user_id, CGA_META, true);
        $ids = is_array($ids) ? $ids : [];
        if (!in_array($group['id'], $ids, true)) {
            $ids[] = $group['id'];
            update_user_meta($user_id, CGA_META, $ids);
        }
        if (!in_array(CGA_ROLE, (array) $user->roles, true)) { $user->add_role(CGA_ROLE); }
    }
    $url = $group['pages'] ? get_permalink((int) $group['pages'][0]) : '';
    // הפרמטר עוקף הפניה 301 שנשמרה במטמון מביקור לפני ההצטרפות
    return $url ? add_query_arg('joined', '1', $url) : home_url('/aia/');
}

add_action('init', function () {
    if (wp_doing_ajax() || wp_doing_cron() || (defined('REST_REQUEST') && REST_REQUEST)) { return; }
    if (($_SERVER['REQUEST_METHOD'] ?? 'GET') !== 'GET') { return; }

    $path  = (string) wp_parse_url($_SERVER['REQUEST_URI'] ?? '', PHP_URL_PATH);
    $base  = rtrim((string) wp_parse_url(home_url(), PHP_URL_PATH), '/');
    $on_join = preg_match('~^' . preg_quote($base, '~') . '/join/([A-Za-z0-9]{6,40})/?$~', $path, $m);
    $uid   = get_current_user_id();

    if (!$on_join) {
        // חזרה מההתחברות לעמוד אחר (למשל הפרופיל): משלימים את ההצטרפות מהעוגייה.
        if (!$uid || empty($_COOKIE[CGA_COOKIE])) { return; }
        $group = cga_group_by_token(sanitize_text_field(wp_unslash($_COOKIE[CGA_COOKIE])));
        cga_set_cookie('', time() - 3600);
        if (!$group || !cga_date_open($group['join_until'])) { return; }
        nocache_headers();
        wp_safe_redirect(cga_join_user($uid, $group));
        exit;
    }

    nocache_headers();
    do_action('litespeed_control_set_nocache', 'join link');
    $group = cga_group_by_token($m[1]);

    if (!$group) {
        cga_page(404, 'הקישור לא מוכר', 'כדאי לבדוק שהקישור הועתק במלואו, או לבקש אותו שוב.');
    }
    // חברי הקבוצה ולומדי הקורס המלא נכנסים גם אחרי שההצטרפות נסגרה
    $member = cga_is_guest($uid) && array_key_exists($group['id'], cga_user_groups($uid)) && cga_date_open($group['access_until']);
    if ($uid && ($member || user_can($uid, 'read_private_pages'))) {
        wp_safe_redirect(cga_join_user($uid, $group));
        exit;
    }
    if (!cga_date_open($group['join_until']) || !cga_date_open($group['access_until'])) {
        cga_page(410, 'ההצטרפות נסגרה', 'הקישור של "' . $group['name'] . '" כבר לא פעיל. מי שהצטרף קודם יכול להתחבר ולהמשיך כרגיל.',
            'התחברות', wp_login_url($group['pages'] ? get_permalink((int) $group['pages'][0]) : home_url('/aia/')));
    }
    if ($uid) {
        cga_set_cookie('', time() - 3600);
        wp_safe_redirect(cga_join_user($uid, $group));
        exit;
    }
    cga_set_cookie($group['token'], time() + HOUR_IN_SECONDS);
    cga_page(200, $group['name'], 'כניסה עם חשבון גוגל, ומשם ישר אל היחידה. בפעמים הבאות אפשר להשתמש באותו קישור.',
        'כניסה עם גוגל', wp_login_url(home_url('/join/' . $group['token'] . '/')));
}, 20);

// פג תוקף הגישה: הסבר במקום 404. עדיפות 5, לפני redirect_canonical שמנחש הפניה לעמוד אחר.
add_action('template_redirect', function () {
    $uid = get_current_user_id();
    if (!is_404() || !cga_is_guest($uid)) { return; }
    $slug = basename(rtrim((string) wp_parse_url($_SERVER['REQUEST_URI'] ?? '', PHP_URL_PATH), '/'));
    foreach (cga_user_groups($uid) as $g) {
        if (cga_date_open($g['access_until'])) { continue; }
        foreach ($g['pages'] as $pid) {
            if (get_post_field('post_name', $pid) === $slug) {
                cga_page(403, 'הגישה ליחידה הסתיימה', 'הגישה של "' . $g['name'] . '" הייתה פתוחה עד ' . mysql2date('j.n.Y', $g['access_until']) . '.',
                    'לפרטים על הקורס המלא', home_url('/aia/'));
            }
        }
    }
}, 5);

function cga_page($status, $title, $text, $btn = '', $url = '') {
    status_header($status);
    nocache_headers();
    header('Content-Type: text/html; charset=utf-8');
    $mail = 'mailto:chepti@gmail.com?subject=' . rawurlencode('משוב: הצטרפות ליחידה בקורס');
    ?><!DOCTYPE html>
<html lang="he" dir="rtl"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1">
<meta name="robots" content="noindex"><title><?php echo esc_html($title); ?> | חולמים תקשוב</title>
<link rel="stylesheet" href="https://fonts.googleapis.com/css2?family=Varela+Round&display=swap">
<style>
*{box-sizing:border-box}body{margin:0;min-height:100vh;display:flex;flex-direction:column;font-family:'Varela Round',sans-serif;color:#22343c;background:radial-gradient(circle at 85% 10%,#ffd9c2 0,transparent 38%),radial-gradient(circle at 10% 85%,#c9e4ff 0,transparent 42%),#fff}
main{flex:1;display:grid;place-items:center;padding:24px}section{max-width:460px;text-align:center;background:#fff;border-radius:28px;padding:36px 28px;box-shadow:0 12px 40px rgba(34,52,60,.12)}
svg{width:56px;height:56px;color:#2a8c8c}h1{font-size:26px;margin:14px 0 10px}p{font-size:17px;line-height:1.6;margin:0 0 22px}
.b{display:inline-block;background:#2a8c8c;color:#fff;text-decoration:none;padding:13px 30px;border-radius:999px;font-size:17px}.b:hover,.b:focus-visible{background:#1f6d6d}
footer{display:flex;justify-content:space-between;padding:14px 22px;font-size:14px}footer a{color:#4b626c;text-decoration:none}footer a:hover{text-decoration:underline}
</style></head><body><main><section>
<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M22 10v6M2 10l10-5 10 5-10 5z"/><path d="M6 12v5c3 3 9 3 12 0v-5"/></svg>
<h1><?php echo esc_html($title); ?></h1><p><?php echo esc_html($text); ?></p>
<?php if ($btn) : ?><a class="b" href="<?php echo esc_url($url); ?>"><?php echo esc_html($btn); ?></a><?php endif; ?>
</section></main><footer><a href="https://chepti.com">חולמים תקשוב</a><a href="<?php echo esc_attr($mail); ?>">משוב</a></footer></body></html><?php
    exit;
}

/* ---------- מסך ניהול ---------- */

add_action('admin_menu', function () {
    add_users_page('קבוצות השתלמות', 'קבוצות השתלמות', 'manage_options', 'cga-groups', 'cga_admin_page');
});

function cga_clean_date($v) {
    $v = sanitize_text_field((string) $v);
    $d = DateTime::createFromFormat('!Y-m-d', $v);
    return ($d && $d->format('Y-m-d') === $v) ? $v : '';
}

add_action('admin_post_cga_save', function () {
    if (!current_user_can('manage_options')) { wp_die('אין הרשאה', 403); }
    check_admin_referer('cga_save');
    $in = wp_unslash($_POST);
    $groups = cga_groups();
    $id = isset($in['id']) ? sanitize_key($in['id']) : '';
    $name = sanitize_text_field($in['name'] ?? '');
    $pages = array_values(array_filter(array_map('absint', (array) ($in['pages'] ?? [])), function ($p) {
        return get_post_type($p) === 'page' && get_post_status($p) === 'private';
    }));
    $join = cga_clean_date($in['join_until'] ?? '');
    $access = cga_clean_date($in['access_until'] ?? '');
    $ok = $name !== '' && $pages && $join !== '' && $access !== '' && $join <= $access;
    if ($ok) {
        if ($id === '' || !isset($groups[$id])) {
            $id = 'g' . strtolower(wp_generate_password(8, false));
            $groups[$id] = ['token' => wp_generate_password(12, false)];
        }
        $groups[$id] = ['name' => $name, 'pages' => $pages, 'join_until' => $join, 'access_until' => $access] + $groups[$id];
        update_option(CGA_OPTION, $groups, false);
    }
    wp_safe_redirect(add_query_arg(['page' => 'cga-groups', 'cga' => $ok ? 'saved' : 'invalid'], admin_url('users.php')));
    exit;
});

function cga_admin_form($id, $g, $units) {
    ?>
    <form method="post" action="<?php echo esc_url(admin_url('admin-post.php')); ?>">
        <input type="hidden" name="action" value="cga_save"><input type="hidden" name="id" value="<?php echo esc_attr($id); ?>">
        <?php wp_nonce_field('cga_save'); ?>
        <p><label>שם הקבוצה<br><input type="text" name="name" class="regular-text" required value="<?php echo esc_attr($g['name']); ?>"></label></p>
        <p><label>הצטרפות בקישור עד <input type="date" name="join_until" required value="<?php echo esc_attr($g['join_until']); ?>"></label>
        &nbsp; <label>גישה לתוכן עד <input type="date" name="access_until" required value="<?php echo esc_attr($g['access_until']); ?>"></label></p>
        <fieldset><legend>עמודים פתוחים</legend>
        <?php foreach ($units as $u) : ?>
            <label style="display:inline-block;margin:4px 0 4px 16px"><input type="checkbox" name="pages[]" value="<?php echo (int) $u->ID; ?>" <?php checked(in_array((int) $u->ID, $g['pages'], true)); ?>> <?php echo esc_html($u->post_title); ?></label>
        <?php endforeach; ?></fieldset>
        <p><button class="button button-primary"><?php echo $id ? 'שמירה' : 'יצירת קבוצה'; ?></button></p>
    </form>
    <?php
}

function cga_admin_page() {
    if (!current_user_can('manage_options')) { return; }
    $aia = get_page_by_path('aia');
    $units = get_posts(['post_type' => 'page', 'post_status' => 'private', 'numberposts' => 100, 'orderby' => 'title', 'order' => 'ASC'] + ($aia ? ['post_parent' => $aia->ID] : []));
    $members = [];
    foreach (get_users(['role' => CGA_ROLE]) as $u) {
        foreach (array_keys(cga_user_groups($u->ID)) as $gid) { $members[$gid][] = $u; }
    }
    $msg = isset($_GET['cga']) ? sanitize_key($_GET['cga']) : '';
    echo '<div class="wrap"><h1>קבוצות השתלמות</h1><p>משתלמים רואים רק את העמודים שסומנו לקבוצה שלהם. שאר היחידות נעולות.</p>';
    if ($msg === 'saved') { echo '<div class="notice notice-success"><p>נשמר.</p></div>'; }
    if ($msg === 'invalid') { echo '<div class="notice notice-error"><p>לא נשמר: צריך שם, לפחות עמוד אחד, ותאריך הצטרפות שאינו מאוחר מתאריך הגישה.</p></div>'; }
    foreach (cga_groups() as $id => $g) {
        $list = $members[$id] ?? [];
        echo '<div class="card" style="max-width:820px"><h2>' . esc_html($g['name']) . '</h2>';
        echo '<p><label>קישור הצטרפות' . (cga_date_open($g['join_until']) ? '' : ' (סגור)') . '<br><input type="text" readonly dir="ltr" class="large-text code" onclick="this.select()" value="' . esc_url(home_url('/join/' . $g['token'] . '/')) . '"></label></p>';
        cga_admin_form($id, $g, $units);
        echo '<details><summary>משתתפים (' . count($list) . ')</summary><ul>';
        foreach ($list as $u) { echo '<li>' . esc_html($u->display_name . ' - ' . $u->user_email) . '</li>'; }
        echo '</ul></details></div>';
    }
    echo '<div class="card" style="max-width:820px"><h2>קבוצה חדשה</h2>';
    cga_admin_form('', ['name' => '', 'join_until' => '', 'access_until' => '', 'pages' => []], $units);
    echo '</div></div>';
}
