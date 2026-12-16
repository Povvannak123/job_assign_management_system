#!/bin/bash
set -e

echo "=== Job Assign Management System — Backend ==="

# ── Validate APP_KEY ──────────────────────────────────────────────────────────
# Render's generateValue:true produces a hex/random string, not Laravel's
# required "base64:<32-bytes>" format. Auto-fix it if needed so the app
# doesn't return 500 on every request due to an invalid encryption cipher.
if [ -z "$APP_KEY" ] || ! echo "$APP_KEY" | grep -qE "^base64:.{40,}"; then
    echo "WARNING: APP_KEY is missing or not in Laravel format (base64:...)."
    GENERATED_KEY="base64:$(head -c 32 /dev/urandom | base64 | tr -d '\n=')"
    export APP_KEY="$GENERATED_KEY"
    echo "  ✔  Generated a temporary APP_KEY for this boot."
    echo "  ➜  Set this permanently on your hosting platform:"
    echo "     APP_KEY=$APP_KEY"
fi

# ── Resolve database connection from DATABASE_URL if individual vars are missing ──
# Render wires the database via DATABASE_URL (connectionString). The individual
# DB_HOST / DB_PORT / etc. vars are only set when fromDatabase is used in the
# Blueprint. If they are absent, parse them from DATABASE_URL so the wait
# loop below works correctly.
if [ -z "$DB_HOST" ] && [ -n "$DATABASE_URL" ]; then
    # postgres://user:pass@host:port/dbname?sslmode=require  (or postgresql://)
    eval "$(php -r '
        $parts = parse_url(getenv("DATABASE_URL") ?: "");
        $query = [];
        if (!empty($parts["query"])) {
            parse_str($parts["query"], $query);
        }
        $q = chr(39);
        $put = function ($key, $value) use ($q) {
            $value = str_replace($q, $q . "\"" . $q . "\"" . $q, (string) $value);
            echo $key . "=" . $q . $value . $q . "\n";
        };
        if (!empty($parts["host"])) $put("DB_HOST", $parts["host"]);
        $put("DB_PORT", $parts["port"] ?? "5432");
        if (!empty($parts["user"])) $put("DB_USERNAME", rawurldecode($parts["user"]));
        if (isset($parts["pass"])) $put("DB_PASSWORD", rawurldecode($parts["pass"]));
        if (!empty($parts["path"])) $put("DB_DATABASE", ltrim(rawurldecode($parts["path"]), "/"));
        if (!empty($query["sslmode"]) && getenv("DB_SSLMODE") === false) $put("DB_SSLMODE", $query["sslmode"]);
    ')"
    export DB_HOST DB_PORT DB_USERNAME DB_PASSWORD DB_DATABASE DB_SSLMODE
    echo "  Parsed DATABASE_URL → host=${DB_HOST} port=${DB_PORT} db=${DB_DATABASE}"
fi

# Wait for PostgreSQL to be ready (max 90 seconds)
echo "Waiting for PostgreSQL at ${DB_HOST}:${DB_PORT:-5432} (sslmode=${DB_SSLMODE:-prefer})..."
RETRIES=30
until php -r '
    $host = getenv("DB_HOST") ?: "";
    $port = getenv("DB_PORT") ?: "5432";
    $db   = getenv("DB_DATABASE") ?: "";
    $user = getenv("DB_USERNAME") ?: "";
    $pass = getenv("DB_PASSWORD") ?: "";
    $ssl  = getenv("DB_SSLMODE") ?: "prefer";
    if ($host === "") { echo "skip"; exit(0); }
    try {
        new PDO("pgsql:host={$host};port={$port};dbname={$db};sslmode={$ssl}", $user, $pass);
        echo "ok";
    } catch (Exception $e) {
        fwrite(STDERR, $e->getMessage() . "\n");
        exit(1);
    }
' | grep -qE "ok|skip"; do
    RETRIES=$((RETRIES - 1))
    if [ "$RETRIES" -le 0 ]; then
        echo "ERROR: PostgreSQL did not become ready in time. Starting anyway..."
        break
    fi
    echo "  PostgreSQL not ready yet — retrying in 3s... (${RETRIES} attempts left)"
    sleep 3
done
echo "PostgreSQL is ready (or timed out — continuing)."

# Re-apply permissions at runtime (Docker volume mounts can reset ownership)
mkdir -p storage/framework/{sessions,views,cache/data,testing} storage/logs bootstrap/cache
chown -R www-data:www-data /var/www/html/storage /var/www/html/bootstrap/cache
chmod -R 775 /var/www/html/storage /var/www/html/bootstrap/cache

# Clear config cache to pick up environment variables
php artisan config:clear 2>/dev/null || true

# Run migrations. A database error must not stop Apache from booting,
# otherwise Railway reports "Application failed to respond" with no HTTP error.
echo "Running migrations..."
php artisan migrate --force || echo "ERROR: migrations failed — check DATABASE_URL and DB_SSLMODE. Starting Apache anyway."

# Clear application cache now that tables exist
php artisan cache:clear 2>/dev/null || true

# Create the public storage symlink so uploaded files are web-accessible
php artisan storage:link --force 2>/dev/null || true

# Sync the admin account. Sample staff are created only when none exist, so a deleted staff member stays deleted.
echo "Syncing default user accounts..."
php artisan db:seed --class=Database\\Seeders\\UserSeeder --force || echo "UserSeeder encountered errors — continuing."

# Seed sample tasks only on a fresh database
echo "Checking if database needs task seeding..."
TASK_COUNT=$(php -r "
require '/var/www/html/vendor/autoload.php';
\$app = require_once '/var/www/html/bootstrap/app.php';
\$kernel = \$app->make(Illuminate\Contracts\Console\Kernel::class);
\$kernel->bootstrap();
echo App\Models\Task::count();
" 2>/dev/null || echo "0")

if [ "$TASK_COUNT" = "0" ]; then
    echo "Seeding sample tasks..."
    php artisan db:seed --class=Database\\Seeders\\TaskSeeder --force || echo "TaskSeeder encountered errors — continuing."
else
    echo "Tasks already seeded (${TASK_COUNT} found) — skipping."
fi

# Set up Laravel scheduler cron (runs every minute, artisan handles the schedule)
echo "* * * * * www-data cd /var/www/html && php artisan schedule:run >> /var/log/laravel-schedule.log 2>&1" > /etc/cron.d/laravel-scheduler
chmod 0644 /etc/cron.d/laravel-scheduler
cron || echo "WARNING: cron did not start"

# Railway routes traffic to $PORT. Local Docker Compose does not set PORT, so Apache
# keeps listening on 80. When both differ, listen on each so either target port works.
PORT="${PORT:-80}"
{
    echo "Listen 80"
    if [ "$PORT" != "80" ]; then
        echo "Listen ${PORT}"
    fi
} > /etc/apache2/ports.conf

write_vhost() {
    cat <<EOF
<VirtualHost *:${1}>
    DocumentRoot /var/www/html/public
    <Directory /var/www/html/public>
        Options Indexes FollowSymLinks
        AllowOverride All
        Require all granted
    </Directory>
    ErrorLog \${APACHE_LOG_DIR}/error.log
    CustomLog \${APACHE_LOG_DIR}/access.log combined
</VirtualHost>
EOF
}

{
    write_vhost 80
    if [ "$PORT" != "80" ]; then
        write_vhost "$PORT"
    fi
} > /etc/apache2/sites-available/000-default.conf

echo "Starting Apache on port ${PORT}..."
exec "$@"
