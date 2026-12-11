<?php

declare(strict_types=1);

namespace ArabicKit;

/** Mobile numbers for Jordan, the Levant and the Gulf. Same patterns as js/phone.js. */
final class Phone
{
    private const COUNTRIES = [
        'JO' => ['code' => '962', 'trunk' => true, 'mobile' => '/^7[789]\d{7}$/'],
        'PS' => ['code' => '970', 'trunk' => true, 'mobile' => '/^5[69]\d{7}$/'],
        'SY' => ['code' => '963', 'trunk' => true, 'mobile' => '/^9[3-9]\d{7}$/'],
        'LB' => ['code' => '961', 'trunk' => true, 'mobile' => '/^(?:3\d{6}|(?:7[01689]|81)\d{6})$/'],
        'SA' => ['code' => '966', 'trunk' => true, 'mobile' => '/^5\d{8}$/'],
        'AE' => ['code' => '971', 'trunk' => true, 'mobile' => '/^5[024568]\d{7}$/'],
        'KW' => ['code' => '965', 'trunk' => false, 'mobile' => '/^(?:41|[569]\d)\d{6}$/'],
        'QA' => ['code' => '974', 'trunk' => false, 'mobile' => '/^[3567]\d{7}$/'],
        'BH' => ['code' => '973', 'trunk' => false, 'mobile' => '/^(?:3\d|66)\d{6}$/'],
        'OM' => ['code' => '968', 'trunk' => false, 'mobile' => '/^[79]\d{7}$/'],
    ];

    /** @return list<string> */
    public static function countries(): array
    {
        return array_keys(self::COUNTRIES);
    }

    private static function countryOption(?string $country): ?string
    {
        if ($country === null) {
            return null;
        }
        $c = strtoupper($country);
        if (!isset(self::COUNTRIES[$c])) {
            throw new \ValueError("Unknown country: $country. Known: " . implode(', ', self::countries()));
        }
        return $c;
    }

    /**
     * @param array<string, mixed> $options country: used only for numbers written without a country code
     * @return array{country: string, nationalNumber: string, e164: string}|null
     */
    public static function parseMobile(string $input, array $options = []): ?array
    {
        $fallback = self::countryOption($options['country'] ?? null);
        // Spaces, direction marks and the usual separators: 079-123 4567, (079) 1234567, 079.123.4567.
        $s = preg_replace('/[' . Text::SPACE_CHARS . Text::BIDI_MARKS . '\-().]/u', '', Text::toLatinDigits($input));
        if ($s === null) {
            return null; // not valid UTF-8
        }
        $international = false;
        if (str_starts_with($s, '+')) {
            $s = substr($s, 1);
            $international = true;
        } elseif (str_starts_with($s, '00')) {
            $s = substr($s, 2);
            $international = true;
        }
        if (!preg_match('/^\d+$/', $s)) {
            return null;
        }
        $nsn = $s;
        if ($international) {
            $country = null;
            foreach (self::COUNTRIES as $c => $info) {
                if (str_starts_with($s, $info['code'])) {
                    $country = $c;
                    break;
                }
            }
            if ($country === null) {
                return null;
            }
            $nsn = substr($s, 3);
        } else {
            if ($fallback === null) {
                return null;
            }
            $country = $fallback;
            // Exports from WhatsApp and CRMs often drop the + but keep the country code: 962791234567.
            $code = self::COUNTRIES[$country]['code'];
            if (str_starts_with($nsn, $code) && !preg_match(self::COUNTRIES[$country]['mobile'], preg_replace('/^0/', '', $nsn))) {
                $nsn = substr($nsn, strlen($code));
            }
        }
        if (self::COUNTRIES[$country]['trunk'] && str_starts_with($nsn, '0')) {
            $nsn = substr($nsn, 1);
        }
        if (!preg_match(self::COUNTRIES[$country]['mobile'], $nsn)) {
            return null;
        }
        return ['country' => $country, 'nationalNumber' => $nsn, 'e164' => '+' . self::COUNTRIES[$country]['code'] . $nsn];
    }

    public static function isValidMobile(string $input, ?string $country = null): bool
    {
        $c = self::countryOption($country);
        $p = self::parseMobile($input, ['country' => $c]);
        return $p !== null && ($c === null || $p['country'] === $c);
    }

    /** @return list<string> */
    private static function groups(string $country, string $nsn): array
    {
        $len = strlen($nsn);
        if ($len === 9) {
            $sizes = $country === 'SY' ? [3, 3, 3] : [2, 3, 4];
        } elseif ($len === 8) {
            $sizes = $country === 'LB' ? [2, 3, 3] : [4, 4];
        } else {
            $sizes = [1, 3, 3];
        }
        $out = [];
        $i = 0;
        foreach ($sizes as $n) {
            $out[] = substr($nsn, $i, $n);
            $i += $n;
        }
        return $out;
    }

    /** @param array<string, mixed> $options country, style ("international"|"national"|"e164") */
    public static function formatMobile(string $input, array $options = []): ?string
    {
        $style = $options['style'] ?? 'international';
        if (!in_array($style, ['international', 'national', 'e164'], true)) {
            throw new \TypeError('style must be "international", "national" or "e164"');
        }
        $p = self::parseMobile($input, $options);
        if ($p === null) {
            return null;
        }
        if ($style === 'e164') {
            return $p['e164'];
        }
        $g = self::groups($p['country'], $p['nationalNumber']);
        if ($style === 'international') {
            return '+' . self::COUNTRIES[$p['country']]['code'] . ' ' . implode(' ', $g);
        }
        // National style. Lebanon's 8-digit mobile numbers are dialled without the 0.
        if (self::COUNTRIES[$p['country']]['trunk'] && !($p['country'] === 'LB' && strlen($p['nationalNumber']) === 8)) {
            $g[0] = '0' . $g[0];
        }
        return implode(' ', $g);
    }
}
