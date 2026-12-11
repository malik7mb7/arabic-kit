<?php

declare(strict_types=1);

namespace ArabicKit;

/** IBAN checks (ISO 13616 mod-97) with exact lengths for the region. Same rules as js/iban.js. */
final class Iban
{
    public const LENGTHS = [
        'JO' => 30, 'PS' => 29, 'LB' => 28, 'SA' => 24, 'AE' => 23, 'KW' => 30, 'QA' => 29, 'BH' => 22, 'OM' => 23,
        'EG' => 29, 'IQ' => 23, 'TR' => 26, 'GB' => 22, 'DE' => 22, 'FR' => 27,
    ];

    private static function mod97(string $text): int
    {
        $rest = 0;
        foreach (str_split($text) as $ch) {
            $v = ctype_alpha($ch) ? (string) (ord($ch) - 55) : $ch;
            foreach (str_split($v) as $d) {
                $rest = ($rest * 10 + (int) $d) % 97;
            }
        }
        return $rest;
    }

    /** @return array{country: string, checkDigits: string, bban: string, iban: string}|null */
    public static function parseIban(string $input): ?array
    {
        $s = preg_replace('/[' . Text::SPACE_CHARS . Text::BIDI_MARKS . '\-]/u', '', Text::toLatinDigits($input));
        if ($s === null) {
            return null; // not valid UTF-8
        }
        $s = strtoupper($s);
        if (!preg_match('/^[A-Z]{2}\d{2}[A-Z0-9]{11,30}$/', $s)) {
            return null;
        }
        $country = substr($s, 0, 2);
        $check = (int) substr($s, 2, 2);
        if ($check < 2 || $check > 98) {
            return null;
        }
        if (isset(self::LENGTHS[$country]) && strlen($s) !== self::LENGTHS[$country]) {
            return null;
        }
        if (self::mod97(substr($s, 4) . substr($s, 0, 4)) !== 1) {
            return null;
        }
        return ['country' => $country, 'checkDigits' => substr($s, 2, 2), 'bban' => substr($s, 4), 'iban' => $s];
    }

    public static function isValidIban(string $input, ?string $country = null): bool
    {
        $p = self::parseIban($input);
        return $p !== null && ($country === null || $p['country'] === strtoupper($country));
    }

    public static function formatIban(string $input): ?string
    {
        $p = self::parseIban($input);
        return $p === null ? null : trim(chunk_split($p['iban'], 4, ' '));
    }
}
