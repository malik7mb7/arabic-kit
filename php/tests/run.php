<?php

// Runs the shared cases in tests/cases.json against the PHP code. The JavaScript tests read the same file.
// Usage: php php/tests/run.php   (no Composer install needed)

declare(strict_types=1);

spl_autoload_register(static function (string $class): void {
    $prefix = 'ArabicKit\\';
    if (str_starts_with($class, $prefix)) {
        require __DIR__ . '/../src/' . substr($class, strlen($prefix)) . '.php';
    }
});

use ArabicKit\Arabic;

$cases = json_decode(file_get_contents(__DIR__ . '/../../tests/cases.json'), true, 512, JSON_THROW_ON_ERROR);

// JavaScript error names and the PHP classes that stand for them.
$errors = ['TypeError' => \TypeError::class, 'RangeError' => \ValueError::class];

$runners = [
    'normalize' => fn ($c) => Arabic::normalize($c['in'], $c['options'] ?? []),
    'removeDiacritics' => fn ($c) => Arabic::removeDiacritics($c['in']),
    'removeTatweel' => fn ($c) => Arabic::removeTatweel($c['in']),
    'toLatinDigits' => fn ($c) => Arabic::toLatinDigits($c['in']),
    'toArabicDigits' => fn ($c) => Arabic::toArabicDigits($c['in']),
    'searchKey' => fn ($c) => Arabic::searchKey($c['in']),
    'sort' => function ($c) {
        $list = $c['in'];
        usort($list, [Arabic::class, 'compare']);
        return $list;
    },
    'numberToWords' => fn ($c) => Arabic::numberToWords($c['in'], $c['options'] ?? []),
    'amountToWords' => fn ($c) => Arabic::amountToWords($c['in'], $c['currency'], $c['options'] ?? []),
    'toHijri' => fn ($c) => Arabic::toHijri($c['in'], $c['options'] ?? []),
    'formatHijri' => fn ($c) => Arabic::formatHijri($c['in'], $c['options'] ?? []),
    'parseMobile' => fn ($c) => Arabic::parseMobile($c['in'], $c['options'] ?? []),
    'isValidMobile' => fn ($c) => Arabic::isValidMobile($c['in'], $c['country'] ?? null),
    'formatMobile' => fn ($c) => Arabic::formatMobile($c['in'], $c['options'] ?? []),
    'parseIban' => fn ($c) => Arabic::parseIban($c['in']),
    'isValidIban' => fn ($c) => Arabic::isValidIban($c['in'], $c['country'] ?? null),
    'formatIban' => fn ($c) => Arabic::formatIban($c['in']),
];

$pass = 0;
$fail = 0;
$missing = array_diff(array_keys($cases), array_keys($runners));
if ($missing) {
    echo 'No PHP runner for: ' . implode(', ', $missing) . "\n";
    $fail++;
}

foreach ($cases as $name => $list) {
    if (!isset($runners[$name])) {
        continue;
    }
    foreach ($list as $c) {
        $label = $name . '(' . json_encode($c['in'], JSON_UNESCAPED_UNICODE) . (isset($c['currency']) ? ', ' . json_encode($c['currency'], JSON_UNESCAPED_UNICODE) : '')
            . (isset($c['options']) ? ', ' . json_encode($c['options'], JSON_UNESCAPED_UNICODE) : '') . ')';
        try {
            $got = $runners[$name]($c);
            if (isset($c['error'])) {
                echo "FAIL $label: expected {$c['error']}, got " . json_encode($got, JSON_UNESCAPED_UNICODE) . "\n";
                $fail++;
            } elseif ($got === $c['out']) {
                $pass++;
            } else {
                echo "FAIL $label\n  expected " . json_encode($c['out'], JSON_UNESCAPED_UNICODE) . "\n  got      " . json_encode($got, JSON_UNESCAPED_UNICODE) . "\n";
                $fail++;
            }
        } catch (\Throwable $e) {
            if (isset($c['error']) && $e instanceof $errors[$c['error']]) {
                $pass++;
            } else {
                echo "FAIL $label: " . get_class($e) . ': ' . $e->getMessage() . "\n";
                $fail++;
            }
        }
    }
}

// PHP-only behaviour that cases.json cannot describe.
$check = static function (string $label, bool $ok) use (&$pass, &$fail): void {
    if ($ok) {
        $pass++;
    } else {
        echo "FAIL $label\n";
        $fail++;
    }
};
// A DateTime with an offset time zone (as parsed from "...+03:00") is read in that zone; ICU does not know "+03:00".
$check('toHijri(DateTime +03:00)', Arabic::toHijri(new \DateTimeImmutable('2026-12-09T23:30:00+03:00'))['day'] === 29);
// 22:30 on 9 Dec at UTC-5 is already 10 Dec (1 Rajab) in UTC, but still 9 Dec (29 Jumada II) in its own zone.
$check('toHijri(DateTime -05:00)', Arabic::toHijri(new \DateTimeImmutable('2026-12-09T22:30:00-05:00'))['day'] === 29);
$check('toHijri(DateTime EST)', Arabic::toHijri(new \DateTimeImmutable('2026-12-09 22:30:00 EST'))['day'] === 29);
$check('toHijri(DateTime Asia/Amman)', Arabic::toHijri(new \DateTimeImmutable('2026-12-10 00:30:00', new \DateTimeZone('Asia/Amman')))['day'] === 1);
$check('toHijri(timeZone "+03:00")', Arabic::toHijri(1_796_859_000_000, ['timeZone' => '+03:00'])['day'] === 1); // 23:30 UTC on 9 Dec
// Text that is not valid UTF-8 is not a mobile number or an IBAN.
$check('parseMobile(invalid UTF-8)', Arabic::parseMobile("\xff0791234567", ['country' => 'JO']) === null);
$check('parseIban(invalid UTF-8)', Arabic::parseIban("\xffJO94CBJO0010000000000131000302") === null);

// amountToWords on a float must not depend on the server's serialize_precision (some hosts set 17).
$precision = ini_get('serialize_precision');
ini_set('serialize_precision', '17');
$check('amountToWords(1.005) with serialize_precision=17', Arabic::amountToWords(1.005, 'USD') === 'دولار واحد وسنت واحد');
$check('serialize_precision restored', ini_get('serialize_precision') === '17');
ini_set('serialize_precision', (string) $precision);

echo "PHP cases: $pass passed, $fail failed\n";
exit($fail ? 1 : 0);
