<?php

namespace App\Support;

use DOMDocument;
use DOMElement;
use DOMXPath;
use GdImage;

/**
 * The picture of an article or community case (1200 x 675): its title beside a drawing of its own content.
 * The drawing uses what the page really shows: the numbers of its bars, the steps of its diagram, its code or its headings.
 * ThumbnailController draws it on the first request and keeps the file.
 */
class Thumbnail
{
    /** Raise it when the design changes, so every picture gets a new address. */
    private const VERSION = 1;

    private const SCALE = 2;

    private const NAMES = ['github' => 'GitHub', 'gitlab' => 'GitLab', 'mysql' => 'MySQL', 'postgresql' => 'PostgreSQL', 'postgres' => 'Postgres', 'mongodb' => 'MongoDB', 'nodejs' => 'Node.js', 'nextjs' => 'Next.js', 'langchain' => 'LangChain', 'openai' => 'OpenAI', 'devops' => 'DevOps', 'javascript' => 'JavaScript', 'typescript' => 'TypeScript', 'graphql' => 'GraphQL', 'whatsapp' => 'WhatsApp'];

    /** background, light, title, accent, panel, text on the panel, line, highlight, text on the highlight */
    private const COLORS = [
        ['#082026', '#25828a', '#ffffff', '#ffbe3d', '#123a41', '#f1f8f8', '#7dc1c4', '#ffbe3d', '#10272c'],
        ['#d9eeec', '#ffffff', '#10272c', '#146b75', '#ffffff', '#10272c', '#146b75', '#ffbe3d', '#10272c'],
        ['#fdebc3', '#ffffff', '#10272c', '#8a4b00', '#ffffff', '#10272c', '#146b75', '#146b75', '#ffffff'],
        ['#146b75', '#3aa3ab', '#ffffff', '#ffd98a', '#0b444b', '#f1f8f8', '#8fd0d2', '#ffbe3d', '#10272c'],
    ];

    /** Icon by topic, first match wins. The files in resources/icons come from frontend/scripts/thumb-icons.mjs. */
    private const ICONS = [
        'message-circle' => 'whatsapp|chat|conversation|message|first reply|short reply|sms',
        'mail' => 'e-?mail|newsletter|smtp|gmail',
        'webhook' => 'webhook|trigger',
        'shield-check' => 'security|secur|compliance|threat|fraud|sanction|ethic|legal|protect|governance',
        'key-round' => 'auth|token|credential|jwt|permission|iam|identity|access|vault|rls|login',
        'lock' => 'tls|ssl|certificate|encrypt|lock|privacy',
        'timer' => 'timeout|time out|slow|latency|rate limit|late|real-time|cron|schedule|hours|minutes',
        'calendar' => 'calendar|booking|appointment|visit|viewing|month',
        'credit-card' => 'payment|checkout|billing|price|pricing|stripe',
        'shopping-cart' => 'commerce|shop|cart|order|selling|amazon|retail',
        'package' => 'returns?(?![a-z])|inventory|stock|package|supply|artifact|goods|product|npm|composer',
        'house' => 'real estate|property|listing|villa',
        'stethoscope' => 'clinic|hospital|health|patient|doctor',
        'factory' => 'manufactur|factory|machine|supplier',
        'landmark' => 'finance|bank|tax|invoice|accounting',
        'badge-dollar-sign' => 'roi|cost|revenue|savings|profit|benefit|budget',
        'trending-up' => 'predict|forecast|growth|trend|seo|marketing|campaign',
        'chart-column' => 'power bi|dashboard|report|analytics|visual|chart|intelligence|tableau|metric|kpi|dax|measure',
        'funnel' => 'lead|qualif|scoring|crm|sales|pipeline stages',
        'users' => 'customer|client|team|owner|user|people|person|support|manager',
        'smartphone' => 'mobile|phone|android|ios|app store',
        'bot' => '\\bai\\b|agent|llm|gpt|openai|ollama|langchain|gemini|claude|language model|chatbot|prompt',
        'brain' => 'machine learning|embedding|vector|memory|context',
        'database' => 'database|sql|postgres|mongo|redis|dump|data warehouse|dynamo|rds',
        'container' => 'docker|container|kubernetes|pod|eks|image',
        'cloud' => 'cloud|aws|azure|gcp|lambda|s3|server',
        'git-branch' => 'git|ci/cd|deploy|release|devops|pipeline|version|upgrade',
        'network' => 'dns|network|vpc|proxy|gateway|connection|connect|cors',
        'plug' => 'api|integration|integrat|connector|plugin|node',
        'workflow' => 'workflow|automation|automat|n8n|zapier|make|orchestrat|queue|process|steps',
        'flask-conical' => 'test|qa|check|quality|experiment',
        'search' => 'search|google|find|discover|what is|scrap',
        'file-text' => 'document|file|pdf|report draft|contract|content|record',
        'code' => 'code|script|python|node.js|react|laravel|php|javascript|typescript|html|css|json|function|java',
        'triangle-alert' => 'error|fail|crash|problem|issue|exception|pitfall|warning|challenge',
        'wrench' => 'fix|setup|set up|install|configur|build|restore|maintenance|tool|implement',
        'lightbulb' => 'why|matter|idea|tip|best practice|example|understand|benefit',
        'rocket' => 'start|launch|beginner|first|step|begin|new',
        'scale' => 'vs|versus|compare|which|difference|choose|decide',
        'layers' => '.',
    ];

    private GdImage $im;

    /** @var array<string, int> */
    private array $inks = [];

    /** Place and size of the drawing. */
    private float $zoom = 1;

    private float $dx = 0;

    private float $dy = 0;

    /** Address of the picture. It changes with the content, so browsers may keep each one forever. */
    public static function url(string $type, int $id, string $title, ?string $html, array $labels = []): string
    {
        return "/api/thumbs/$type/$id-".self::hash($title, $html, $labels).'.webp';
    }

    public static function hash(string $title, ?string $html, array $labels = []): string
    {
        return substr(md5(json_encode([self::VERSION, $title, $html, $labels], JSON_INVALID_UTF8_SUBSTITUTE)), 0, 10);
    }

    public static function supported(): bool
    {
        return function_exists('imagettftext') && function_exists('imagewebp');
    }

    /** @return array{title: string, tag: string, kind: string, items: array} */
    public static function describe(string $title, ?string $html, string $tag = '', ?array $labels = null, array $keywords = []): array
    {
        $title = self::plain($title);
        // An article "Power BI Gateway: When You Need It" is clear without its second half; a case keeps its full error text
        if ($labels === null && preg_match('~^(.{12,60}?)(?::|\?) ~u', $title, $m)) {
            $title = $m[1].(str_contains($m[0], '?') ? '?' : '');
        }
        [$kind, $items] = self::motif((string) $html);
        $labels = array_values(array_filter(array_map(fn ($l) => is_string($l) ? self::label($l) : '', $labels ?? ($items ? [] : $keywords))));
        if ($kind === 'headings' && $labels) {
            [$kind, $items] = ['labels', array_slice($labels, 0, 4)];
        }

        return ['title' => $title, 'tag' => $labels[0] ?? self::plain($tag), 'kind' => $kind, 'items' => $items];
    }

    /** What to draw, best first: numbers, a diagram, code, a table, headings. */
    private static function motif(string $html): array
    {
        $doc = new DOMDocument;
        @$doc->loadHTML('<?xml encoding="utf-8"?><div>'.$html.'</div>');
        $x = new DOMXPath($doc);
        $words = fn (string $query, ?DOMElement $in = null, int $max = 4) => array_slice(array_values(array_filter(array_map(
            fn ($n) => preg_replace('~^\d+\.\s*~', '', self::plain($n->textContent)), iterator_to_array($x->query($query, $in)),
        ))), 0, $max);

        if ($list = $x->query('//ul[contains(@class,"bars")]')->item(0)) {
            $bars = [];
            foreach (array_slice(iterator_to_array($x->query('./li', $list)), 0, 4) as $li) {
                $number = self::plain($x->evaluate('string(./b)', $li));
                if (preg_match('~--v:\s*([\d.]+)~', $li->getAttribute('style'), $v)) {
                    $bars[] = [self::plain(str_replace($x->evaluate('string(./b)', $li), '', $li->textContent)), $number, min(100, (float) $v[1]), $li->getAttribute('class') === 'key'];
                }
            }
            if (count($bars) > 1) {
                return ['bars', $bars];
            }
        }
        foreach (['flow', 'pyramid', 'star', 'steps', 'ladder'] as $kind) {
            $list = $x->query('//ol[@class="'.$kind.'"]')->item(0);
            if ($list && count($items = $words('./li/b', $list)) > 2) {
                // "Software, Software, Software" says nothing: then the words after the name do
                if (count(array_unique($items)) < count($items) - 1) {
                    $items = array_map(fn ($li) => ucfirst(trim(mb_substr(self::plain($li->textContent), mb_strlen(self::plain($x->evaluate('string(./b)', $li)))))), array_slice(iterator_to_array($x->query('./li', $list)), 0, 4));
                }
                return [$kind === 'steps' ? 'headings' : $kind, $items];
            }
        }
        // Short commands together fill one window
        $code = [];
        foreach ($x->query('//pre') as $pre) {
            foreach (preg_split('~\R~', str_replace("\t", '  ', $pre->textContent)) as $line) {
                $line = rtrim(preg_replace('~[^\x20-\x7e\xa0-\xff]~u', '', mb_scrub($line)));
                if (trim($line) !== '') {
                    $code[] = $line;
                }
            }
            if (count($code) > 4) {
                break;
            }
        }
        if (count(array_filter($code, fn ($l) => ! preg_match('~^\s*(//|/\*|#|--)~', $l))) > 2) {
            return ['code', array_slice($code, 0, 7)];
        }
        $rows = $words('(//table)[1]//tr/td[1]');
        if (count($rows) > 2) {
            return ['headings', $rows];
        }
        foreach (['//h2', '//h3'] as $level) {
            $all = array_filter($words($level, null, 20), fn ($h) => ! preg_match('~table of contents|short answer|faq|frequently asked|questions people|conclusion|final thoughts|author|introduction|^welcome|^start with this~i', $h));
            if (count($all) > 2) {
                return ['headings', array_slice(array_values($all), 0, 4)];
            }
        }

        return ['headings', []];
    }

    /** "ai-agent" becomes "AI agent". */
    private static function label(string $text): string
    {
        $words = preg_split('~[\s_-]+~', self::plain($text), -1, PREG_SPLIT_NO_EMPTY);
        $words = array_map(fn ($w) => self::NAMES[strtolower($w)] ?? (preg_match('~^(ai|api|aws|ci|cd|cors|cpu|crm|css|dns|ec2|eks|gcp|gpu|gpt|html|https?|iam|json|jwt|llm|nsg|pdf|php|rag|rds|s3|sam|sdk|seo|sql|ssh|ssl|tls|ui|url|vm|vpc|xml|yaml)$~i', $w) ? strtoupper($w) : $w), $words);
        $label = implode(' ', $words);

        return str_starts_with($label, 'n8n') ? $label : ucfirst($label);
    }

    /** The fonts hold Latin letters only. */
    private static function plain(string $text): string
    {
        $text = strtr(html_entity_decode($text, ENT_QUOTES | ENT_HTML5), ['’' => "'", '‘' => "'", '“' => '"', '”' => '"', '–' => '-', '—' => '-', '…' => '...', '→' => 'to']);

        return trim(preg_replace(['~[^\x20-\x7e\xa0-\xff]~u', '~\s+~u'], ['', ' '], mb_scrub($text)));
    }

    /** @param  string  $variant  '' the whole picture, '-s' a small copy for lists, '-art' the drawing alone, for a place beside the title */
    public static function draw(array $page, int $look, string $variant = ''): string
    {
        return (new self)->render($page, self::COLORS[$look % count(self::COLORS)], $variant, $look);
    }

    private function render(array $page, array $c, string $variant, int $look): string
    {
        [$back, $light, $title, $accent] = $c;
        $this->im = imagecreatetruecolor(1200 * self::SCALE, 675 * self::SCALE);
        $this->background($back, $light);
        $n = count($page['items']);
        // Three layouts take turns, so neighbours in a list look different
        $style = intdiv($look, count(self::COLORS)) + $look;
        $kind = match (true) {
            $n === 0 => 'orbit',
            in_array($page['kind'], ['flow', 'headings'], true) && $n > 2 && $style % 3 === 0 => 'row',
            $page['kind'] === 'headings' && $style % 3 === 1, $page['kind'] === 'labels' && $style % 2 === 0 => 'orbit',
            $page['kind'] === 'bars' && $style % 2 === 0 => 'columns',
            default => $page['kind'],
        };
        $wide = $kind === 'row';
        $this->pattern($style % 3, $light, $back);

        if ($variant === '-art') {
            // The drawing moves from the right half to the middle
            [$this->zoom, $this->dx, $this->dy] = $wide ? [1.06, 600 - 600 * 1.06, 337.5 - 478 * 1.06] : [1.28, 600 - 906 * 1.28, 337.5 - 337.5 * 1.28];
        } else {
            $this->words($page, $title, $accent, $wide);
        }

        $items = $page['items'];
        match (true) {
            $kind === 'row' => $this->row($items, $c, $page['kind'] === 'flow'),
            $kind === 'orbit' => $this->orbit($page, $c),
            $kind === 'columns' => $this->columns($items, $c),
            $kind === 'bars' => $this->bars($items, $c),
            $kind === 'code' => $this->code($items, $c),
            $kind === 'pyramid' => $this->pyramid($items, $c),
            $kind === 'star' => $this->star($items, $c),
            $kind === 'ladder' => $this->ladder($items, $c),
            $kind === 'flow' => $this->chain($items, $c),
            $kind === 'labels' => $this->labels($items, $c),
            default => $this->headings($items, $c),
        };

        [$w, $h] = $variant === '-s' ? [640, 360] : [1200, 675];
        $small = imagecreatetruecolor($w, $h);
        imagecopyresampled($small, $this->im, 0, 0, 0, 0, $w, $h, 1200 * self::SCALE, 675 * self::SCALE);
        ob_start();
        imagewebp($small, null, 84);

        return ob_get_clean();
    }

    private function words(array $page, string $title, string $accent, bool $wide): void
    {
        // Beside the drawing, or above it when that is wide
        [$width, $room, $middle] = $wide ? [1040, 190, 230] : [560, 400, 355];
        $x = 72;
        if ($page['tag'] !== '') {
            $this->icon(self::topic($page['tag'].' '.$page['title']), 72, $wide ? 74 : 96, 34, $accent);
            $this->text($this->cut($page['tag'], 24, 480), 118, $wide ? 99 : 121, 24, $accent);
        }
        $words = explode(' ', $page['title']);
        for ($size = $wide ? 68 : 76; $size > 38; $size -= 2) {
            $lines = $this->wrap($page['title'], $size, $width);
            if (count($lines) * $size * 1.12 <= $room && max(array_map(fn ($w) => $this->width($w, $size), $words)) <= $width) {
                break;
            }
        }
        $lines = array_slice($lines, 0, $wide ? 4 : 9);
        $y = $middle - count($lines) * $size * 0.56 + $size * 0.85;
        foreach ($lines as $line) {
            $this->text($line, $x - 2, $y, $size, $title);
            $y += $size * 1.12;
        }
        $wide ? $this->text('naqashthaheem.com', 1128 - $this->width('naqashthaheem.com', 20), 98, 20, $accent) : $this->text('naqashthaheem.com', 72, 612, 20, $accent);
    }

    /** Faint dots, rings or stripes behind everything. */
    private function pattern(int $kind, string $light, string $back): void
    {
        $ink = $this->mix($back, $light, 0.3);
        if ($kind === 0) {
            for ($x = 24; $x < 1200; $x += 48) {
                for ($y = 24; $y < 675; $y += 48) {
                    $this->box($x, $y, 4, 4, 2, $ink);
                }
            }
        } elseif ($kind === 1) {
            foreach ([260, 360, 460, 560] as $r) {
                $this->ring(1130, 40, $r, 2, $ink);
            }
        } else {
            for ($x = -600; $x < 1200; $x += 90) {
                $this->line($x, 675, $x + 675, 0, 1, $ink);
            }
        }
    }

    private function row(array $items, array $c, bool $arrows): void
    {
        [, , $title, , $panel, $text, $line, $key, $onKey] = $c;
        $n = count($items);
        $w = 1056 / $n;
        foreach ($items as $i => $item) {
            $x = 72 + $i * $w;
            $main = $i === ($arrows ? $n - 1 : 0);
            $this->box($x + 8, 365, $w - ($arrows ? 40 : 16), 226, 26, $main ? $key : $panel);
            $middle = $x + 8 + ($w - ($arrows ? 40 : 16)) / 2;
            $this->icon(self::topic($item), $middle - 36, 394, 72, $main ? $onKey : $line);
            foreach ($this->short($item, 23, $w - ($arrows ? 66 : 46), 2) as $k => $part) {
                $this->center($part, $middle, 524 + ($k - ($this->rows - 1) / 2) * 29, 23, $main ? $onKey : $text);
            }
            if ($arrows && $i < $n - 1) {
                $this->poly([[$x + $w - 24, 466], [$x + $w - 24, 490], [$x + $w - 6, 478]], $line);
            }
        }
    }

    /** One large icon for the topic, with smaller ones for its parts around it. */
    private function orbit(array $page, array $c): void
    {
        [, , , , $panel, , $line, $key, $onKey] = $c;
        $main = self::topic($page['title']);
        $this->ring(906, 337, 205, 3, $this->mix($line, $panel, 0.35));
        $this->ring(906, 337, 142, 2, $this->mix($line, $panel, 0.6));
        $icons = array_values(array_diff(array_unique(array_map(fn ($item) => self::topic($item), $page['items'])), [$main, 'layers']));
        $icons = array_slice(array_unique([...$icons, ...array_diff(['workflow', 'search', 'users', 'wrench'], [$main])]), 0, 4);
        foreach ($icons as $i => $icon) {
            $a = deg2rad(-52 + $i * 90);
            [$x, $y] = [906 + 205 * cos($a), 337 + 205 * sin($a)];
            $this->box($x - 48, $y - 48, 96, 96, 48, $i % 2 ? $line : $panel);
            $this->icon($icon, $x - 25, $y - 25, 50, $i % 2 ? $panel : $line);
        }
        $this->box(906 - 98, 337 - 98, 196, 196, 46, $key);
        $this->icon($main, 906 - 56, 337 - 56, 112, $onKey);
    }

    private function columns(array $items, array $c): void
    {
        [, , , , $panel, $text, $line, $key] = $c;
        $this->box(676, 110, 460, 455, 26, $panel);
        $w = 400 / count($items);
        $this->box(706, 474, 400, 4, 2, $this->mix($line, $panel, 0.5));
        foreach ($items as $i => [$label, $number, $value, $isKey]) {
            $x = 706 + $i * $w;
            $bar = min(96, $w - 26);
            $h = max(10, 2.75 * $value);
            $this->box($x + ($w - $bar) / 2, 470 - $h, $bar, $h, 14, $isKey ? $key : $line);
            $size = min(30, 30 * ($w - 8) / max(1, $this->width($number, 30)));
            $this->center($number, $x + $w / 2, 456 - $h, $size, $text);
            foreach ($this->short($label, 17, $w - 8, 2) as $k => $part) {
                $this->center($part, $x + $w / 2, 505 + $k * 22, 17, $text);
            }
        }
    }

    private function background(string $back, string $light): void
    {
        [$a, $b] = [sscanf($back, '#%02x%02x%02x'), sscanf($light, '#%02x%02x%02x')];
        $im = imagecreatetruecolor(240, 135);
        for ($x = 0; $x < 240; $x++) {
            for ($y = 0; $y < 135; $y++) {
                $f = max(0, 1 - hypot($x - 205, ($y - 15) * 1.2) / 175) ** 1.6 * 0.8;
                imagesetpixel($im, $x, $y, imagecolorallocate($im, ...array_map(fn ($p, $q) => (int) round($p + ($q - $p) * $f), $a, $b)));
            }
        }
        imagecopyresampled($this->im, $im, 0, 0, 0, 0, 1200 * self::SCALE, 675 * self::SCALE, 240, 135);
    }

    private function bars(array $items, array $c): void
    {
        [, , , , $panel, $text, $line, $key] = $c;
        $this->box(676, 110, 460, 455, 26, $panel);
        $step = 395 / count($items);
        foreach ($items as $i => [$label, $number, $value, $isKey]) {
            $y = 140 + $i * $step + ($step - 74) / 2;
            $wide = $this->width($number, 28);
            $this->text($this->cut($label, 20, 380 - $wide), 706, $y + 22, 20, $text);
            $this->text($number, 1106 - $wide, $y + 24, 28, $text);
            $this->box(706, $y + 40, 400, 30, 15, $this->mix($line, $panel, 0.78));
            $this->box(706, $y + 40, max(30, 4 * $value), 30, 15, $isKey ? $key : $line);
        }
    }

    private function chain(array $items, array $c): void
    {
        [, , , , $panel, $text, $line, $key, $onKey] = $c;
        $n = count($items);
        $gap = 34;
        $h = min(92, (455 - ($n - 1) * $gap) / $n);
        $y = 337 - ($n * $h + ($n - 1) * $gap) / 2;
        foreach ($items as $i => $item) {
            $last = $i === $n - 1;
            $this->box(706, $y, 400, $h, 20, $last ? $key : $panel);
            $this->box(724, $y + $h / 2 - 20, 40, 40, 20, $last ? $onKey : $line);
            $this->center((string) ($i + 1), 744, $y + $h / 2 + 8, 22, $last ? $key : $panel);
            $size = $this->width($item, 26) > 310 ? 21 : 26;
            foreach ($this->short($item, $size, 310, 2) as $k => $part) {
                $this->text($part, 782, $y + $h / 2 + $size * 0.35 + ($k - ($this->rows - 1) / 2) * 26, $size, $last ? $onKey : $text);
            }
            if (! $last) {
                $this->poly([[896, $y + $h + 10], [916, $y + $h + 10], [906, $y + $h + 25]], $line);
            }
            $y += $h + $gap;
        }
    }

    private function labels(array $items, array $c): void
    {
        [, , , , $panel, $text, $line, $key, $onKey] = $c;
        $y = 337 - (count($items) * 112 - 22) / 2;
        foreach ($items as $i => $item) {
            $item = $this->cut($item, 30, 330);
            $w = $this->width($item, 30) + 106;
            // The rows step to the side, so they read as tags and not as a list of steps
            $x = 1130 - $w - [0, 70, 24, 96][$i % 4];
            $this->box(max(690, $x), $y, $w, 90, 45, $i === 0 ? $key : $panel);
            $this->icon(self::topic($item), max(690, $x) + 26, $y + 28, 34, $i === 0 ? $onKey : $line);
            $this->text($item, max(690, $x) + 74, $y + 55, 30, $i === 0 ? $onKey : $text);
            $y += 112;
        }
    }

    private function ladder(array $items, array $c): void
    {
        [, , , , $panel, $text, $line, $key, $onKey] = $c;
        $this->box(676, 110, 460, 455, 26, $panel);
        $step = 395 / count($items);
        $this->box(733, 140 + $step / 2, 6, 395 - $step, 3, $this->mix($line, $panel, 0.5));
        foreach ($items as $i => $item) {
            $last = $i === count($items) - 1;
            $y = 140 + ($i + 0.5) * $step;
            $this->box(710, $y - 26, 52, 52, 26, $last ? $key : $line);
            $this->center($last ? '!' : '?', 736, $y + 11, 30, $last ? $onKey : $panel);
            foreach ($this->short($item, 21, 320, 2) as $k => $row) {
                $this->text($row, 784, $y + 8 + ($k - ($this->rows - 1) / 2) * 27, 21, $text);
            }
        }
    }

    private function headings(array $items, array $c): void
    {
        [, , , , $panel, $text, $line, $key, $onKey] = $c;
        $this->box(676, 110, 460, 455, 26, $panel);
        $step = 395 / count($items);
        foreach ($items as $i => $item) {
            $y = 140 + ($i + 0.5) * $step;
            $this->box(706, $y - 23, 46, 46, 13, $i === 0 ? $key : $line);
            $this->icon(self::topic($item), 715, $y - 14, 28, $i === 0 ? $onKey : $panel);
            foreach ($this->short($item, 23, 334, 2) as $k => $row) {
                $this->text($row, 774, $y + 8 + ($k - ($this->rows - 1) / 2) * 29, 23, $text);
            }
        }
    }

    private function pyramid(array $items, array $c): void
    {
        [, , , , $panel, $text, $line, $key, $onKey] = $c;
        foreach (array_slice($items, 0, 3) as $i => $item) {
            $w = 220 + $i * 120;
            $this->box(906 - $w / 2, 170 + $i * 116, $w, 104, 18, [$key, $line, $panel][$i]);
            $this->center($this->cut($item, 25, $w - 36), 906, 231 + $i * 116, 25, [$onKey, $panel, $text][$i]);
        }
    }

    private function star(array $items, array $c): void
    {
        [, , , , $panel, $text, $line, $key, $onKey] = $c;
        $at = [[906, 160], [772, 480], [1040, 480]];
        foreach (array_slice($items, 1, 3) as $i => $item) {
            $this->line(906, 330, ...[...$at[$i], 6, $line]);
        }
        foreach (array_slice($items, 1, 3) as $i => $item) {
            $this->box($at[$i][0] - 100, $at[$i][1] - 42, 200, 84, 18, $panel);
            $this->center($this->cut($item, 25, 176), $at[$i][0], $at[$i][1] + 9, 25, $text);
        }
        $this->box(796, 275, 220, 110, 22, $key);
        $this->center($this->cut($items[0], 30, 190), 906, 341, 30, $onKey);
    }

    private function code(array $lines, array $c): void
    {
        $this->box(660, 120, 480, 435, 24, '#0a1a1f');
        $this->box(660, 120, 480, 56, 24, '#1d3a41');
        $this->box(660, 150, 480, 26, 0, '#1d3a41');
        foreach (['#ff7a6b', '#ffbe3d', '#5ecf9a'] as $i => $dot) {
            $this->box(684 + $i * 28, 139, 16, 16, 8, $dot);
        }
        foreach ($lines as $i => $line) {
            $ink = preg_match('~^\s*(#|//|--)~', $line) ? '#7f9aa0' : (preg_match('~error|fail|denied|refused|exception|timeout~i', $line) ? '#ff9c8f' : ($i % 3 === 1 ? '#ffd98a' : '#d7eeee'));
            $this->text($this->cut($line, 19, 432, true), 684, 224 + $i * 49, 19, $ink, true);
        }
    }

    private static function topic(string $text): string
    {
        foreach (self::ICONS as $icon => $words) {
            if (preg_match('~(?<![a-z])(?:'.$words.')~i', $text)) {
                return $icon;
            }
        }

        return 'layers';
    }

    // Drawing helpers: all sizes are in the 1200 x 675 picture

    private function x(float $x): int
    {
        return (int) round(($x * $this->zoom + $this->dx) * self::SCALE);
    }

    private function y(float $y): int
    {
        return (int) round(($y * $this->zoom + $this->dy) * self::SCALE);
    }

    private function font(bool $mono): string
    {
        return resource_path('fonts/'.($mono ? 'jetbrains-mono-500.ttf' : 'bricolage-grotesque-650.ttf'));
    }

    private function icon(string $name, float $x, float $y, float $size, string $color): void
    {
        $im = @imagecreatefrompng(resource_path("icons/$name.png"));
        if (! $im) {
            return;
        }
        imagealphablending($im, false);
        imagesavealpha($im, true);
        // The mask is black: adding a colour paints it and keeps its soft edges
        imagefilter($im, IMG_FILTER_COLORIZE, ...sscanf($color, '#%02x%02x%02x'));
        $to = (int) round($size * self::SCALE * $this->zoom);
        imagecopyresampled($this->im, $im, $this->x($x), $this->y($y), 0, 0, $to, $to, imagesx($im), imagesy($im));
    }

    private function ring(float $x, float $y, float $r, float $thick, string $color): void
    {
        $d = (int) round(2 * $r * self::SCALE * $this->zoom);
        for ($k = 0, $n = (int) ceil($thick * self::SCALE); $k < $n; $k++) {
            imageellipse($this->im, $this->x($x), $this->y($y), $d + 2 * $k, $d + 2 * $k, $this->ink($color));
        }
    }

    private function ink(string $hex): int
    {
        return $this->inks[$hex] ??= imagecolorallocate($this->im, ...sscanf($hex, '#%02x%02x%02x'));
    }

    private function mix(string $a, string $b, float $f): string
    {
        return vsprintf('#%02x%02x%02x', array_map(fn ($p, $q) => (int) round($p + ($q - $p) * $f), sscanf($a, '#%02x%02x%02x'), sscanf($b, '#%02x%02x%02x')));
    }

    /** GD counts letters in points, 0.75 of a pixel. */
    private function width(string $text, float $size, bool $mono = false): float
    {
        $box = imagettfbbox($size * 0.75, 0, $this->font($mono), $text);

        return $box[2] - $box[0];
    }

    private function text(string $text, float $x, float $y, float $size, string $color, bool $mono = false): void
    {
        imagettftext($this->im, $size * 0.75 * self::SCALE * $this->zoom, 0, $this->x($x), $this->y($y), $this->ink($color), $this->font($mono), $text);
    }

    private function center(string $text, float $x, float $y, float $size, string $color): void
    {
        $this->text($text, $x - $this->width($text, $size) / 2, $y, $size, $color);
    }

    private function cut(string $text, float $size, float $width, bool $mono = false): string
    {
        if ($this->width($text, $size, $mono) <= $width) {
            return $text;
        }
        while ($text !== '' && $this->width($text.'...', $size, $mono) > $width) {
            $text = mb_substr($text, 0, -1);
        }

        return rtrim($text, ' ,.-').'...';
    }

    private int $rows = 1;

    /** A text on at most $max rows. */
    private function short(string $text, float $size, float $width, int $max): array
    {
        $rows = $this->wrap($text, $size, $width);
        if (count($rows) > $max) {
            $rows = [...array_slice($rows, 0, $max - 1), $this->cut(implode(' ', array_slice($rows, $max - 1)), $size, $width)];
        }
        $this->rows = count($rows);

        return $rows;
    }

    private function wrap(string $text, float $size, float $width): array
    {
        $rows = [''];
        foreach (explode(' ', $text) as $word) {
            $word = $this->cut($word, $size, $width);
            $try = trim(end($rows).' '.$word);
            if ($this->width($try, $size) <= $width) {
                $rows[array_key_last($rows)] = $try;
            } else {
                $rows[] = $word;
            }
        }

        return array_values(array_filter($rows, fn ($row) => $row !== ''));
    }

    private function box(float $x, float $y, float $w, float $h, float $r, string $color): void
    {
        [$w, $h, $r] = array_map(fn ($v) => (int) round($v * self::SCALE * $this->zoom), [$w, $h, min($r, $w / 2, $h / 2)]);
        [$x, $y] = [$this->x($x), $this->y($y)];
        $ink = $this->ink($color);
        imagefilledrectangle($this->im, $x + $r, $y, $x + $w - $r, $y + $h, $ink);
        imagefilledrectangle($this->im, $x, $y + $r, $x + $w, $y + $h - $r, $ink);
        foreach ($r ? [[$x + $r, $y + $r], [$x + $w - $r, $y + $r], [$x + $r, $y + $h - $r], [$x + $w - $r, $y + $h - $r]] : [] as [$cx, $cy]) {
            imagefilledellipse($this->im, $cx, $cy, 2 * $r, 2 * $r, $ink);
        }
    }

    private function poly(array $points, string $color): void
    {
        imagefilledpolygon($this->im, array_merge(...array_map(fn ($p) => [$this->x($p[0]), $this->y($p[1])], $points)), $this->ink($color));
    }

    private function line(float $x1, float $y1, float $x2, float $y2, int $thick, string $color): void
    {
        imagesetthickness($this->im, $thick * self::SCALE);
        imageline($this->im, ...[$this->x($x1), $this->y($y1), $this->x($x2), $this->y($y2), $this->ink($color)]);
        imagesetthickness($this->im, 1);
    }
}
