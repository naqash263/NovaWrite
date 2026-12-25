<?php

namespace App\Support;

use DOMDocument;
use DOMElement;
use DOMNode;

/**
 * Reduces stored rich text to plain article markup for server-rendered pages. The React app
 * inserts this HTML with innerHTML, which never runs <script>; a server-sent page would.
 */
class HtmlCleaner
{
    private const TAGS = ['p', 'br', 'hr', 'h2', 'h3', 'h4', 'h5', 'h6', 'ul', 'ol', 'li', 'dl', 'dt', 'dd', 'a', 'strong', 'b', 'em', 'i', 'code', 'pre', 'blockquote', 'table', 'thead', 'tbody', 'tr', 'th', 'td', 'figure', 'figcaption', 'img', 'sup', 'sub', 'small'];

    private const DROP = ['script', 'style', 'iframe', 'object', 'embed', 'template', 'noscript', 'svg', 'math', 'form', 'input', 'button', 'textarea', 'select', 'title', 'head'];

    private const ATTRIBUTES = ['a' => ['href'], 'img' => ['src', 'alt', 'width', 'height'], 'td' => ['colspan', 'rowspan'], 'th' => ['colspan', 'rowspan']];

    /** Diagrams are plain lists with one of these names (docs/content-rules.md); every other class is dropped. */
    private const DIAGRAMS = ['figure' => ['guide', 'not-prose'], 'ol' => ['flow', 'ladder', 'steps', 'pyramid', 'star'], 'ul' => ['bars'], 'li' => ['key']];

    public static function clean(?string $html): string
    {
        if (trim((string) $html) === '') {
            return '';
        }

        $doc = new DOMDocument();
        $previous = libxml_use_internal_errors(true);
        $doc->loadHTML('<?xml encoding="utf-8"?><html><body>'.$html.'</body></html>', LIBXML_NONET);
        libxml_clear_errors();
        libxml_use_internal_errors($previous);

        $body = $doc->getElementsByTagName('body')->item(0);

        return $body ? trim(self::children($body)) : '';
    }

    /** Cleaned markup; text typed without any keeps its line breaks. */
    public static function article(?string $text): string
    {
        $text = trim((string) $text);
        if ($text === '' || preg_match('~</?(?:p|div|br|h[1-6]|ul|ol|li|pre|code|a|b|strong|em|i|table|blockquote)\b[^>]*>~i', $text)) {
            return self::clean($text);
        }

        return implode('', array_map(fn ($part) => '<p>'.nl2br(e(trim($part)), false).'</p>', preg_split('/\R{2,}/', $text)));
    }

    /** One line of plain text, cut to a length search results can show. */
    public static function summary(?string $html, int $max = 160): string
    {
        $text = html_entity_decode(strip_tags(str_replace('<', ' <', (string) $html)), ENT_QUOTES | ENT_HTML5, 'UTF-8');
        $text = trim(preg_replace('/\s+/u', ' ', $text) ?? '');

        return mb_strlen($text) > $max ? rtrim(mb_substr($text, 0, $max - 3)).'...' : $text;
    }

    private static function children(DOMNode $node): string
    {
        $out = '';
        foreach ($node->childNodes as $child) {
            if ($child->nodeType === XML_TEXT_NODE) {
                $out .= e($child->nodeValue);
            } elseif ($child instanceof DOMElement) {
                $out .= self::element($child);
            }
        }

        return $out;
    }

    private static function element(DOMElement $element): string
    {
        $tag = strtolower($element->tagName);
        if (in_array($tag, self::DROP, true)) {
            return '';
        }
        // The page title is the only h1
        $tag = $tag === 'h1' ? 'h2' : $tag;
        $inner = self::children($element);
        if (! in_array($tag, self::TAGS, true)) {
            return $inner;
        }

        $attributes = '';
        foreach (self::ATTRIBUTES[$tag] ?? [] as $name) {
            $value = trim($element->getAttribute($name));
            if ($value === '' || (in_array($name, ['href', 'src'], true) && ! self::safeUrl($value))) {
                continue;
            }
            $attributes .= ' '.$name.'="'.e($value).'"';
        }

        $attributes .= self::diagram($element, $tag);

        return in_array($tag, ['br', 'hr', 'img'], true) ? "<{$tag}{$attributes}>" : "<{$tag}{$attributes}>{$inner}</{$tag}>";
    }

    private static function diagram(DOMElement $element, string $tag): string
    {
        $classes = array_intersect(preg_split('/\s+/', $element->getAttribute('class')) ?: [], self::DIAGRAMS[$tag] ?? []);
        $out = $classes ? ' class="'.implode(' ', $classes).'"' : '';
        // Safari does not announce a list whose bullets are hidden
        $out .= $classes && in_array($tag, ['ol', 'ul'], true) ? ' role="list"' : '';

        // The length of a bar in percent is the only style that may pass
        return $out.($tag === 'li' && preg_match('/^--v:(?:100|\d{1,2}(?:\.\d{1,2})?)$/', $element->getAttribute('style')) ? ' style="'.$element->getAttribute('style').'"' : '');
    }

    public static function safeUrl(string $url): bool
    {
        return (bool) preg_match('~^(https?://|mailto:|/(?!/)|#)~i', $url) && ! preg_match('/[\x00-\x20]/', $url);
    }
}
