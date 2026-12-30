<?php

namespace Tests\Feature;

use App\Services\FileProcessingService;
use Illuminate\Http\UploadedFile;
use Illuminate\Support\Facades\Storage;
use Tests\TestCase;

class VisitorFilesTest extends TestCase
{
    public function test_only_old_files_of_the_tools_are_removed(): void
    {
        $public = Storage::fake('public');
        Storage::fake('local');
        foreach (['converted-files/old.csv', 'converted-files/new.csv', 'home-images/old.jpg', 'uploads/old.png'] as $file) {
            $public->put($file, 'x');
            if (str_contains($file, 'old')) {
                touch($public->path($file), time() - 7200);
            }
        }

        $this->get('/api/utility-tools/image-resizer/presets')->assertOk();

        $public->assertMissing('converted-files/old.csv');
        $public->assertExists(['converted-files/new.csv', 'home-images/old.jpg', 'uploads/old.png']);
    }

    public function test_the_copy_a_deploy_makes_is_cleared_too(): void
    {
        Storage::fake('public'); // the settings name another folder than storage/app/public
        $folder = storage_path('app/public/converted-files');
        \Illuminate\Support\Facades\File::ensureDirectoryExists($folder);
        $file = $folder.'/test-'.uniqid().'.csv';
        touch($file, time() - 7200);

        $this->get('/api/utility-tools/image-resizer/presets')->assertOk();

        clearstatcache();
        $this->assertFileDoesNotExist($file);
    }

    public function test_only_files_in_the_public_folder_are_served(): void
    {
        $file = 'converted-files/test-'.uniqid().'.txt';
        \Illuminate\Support\Facades\File::ensureDirectoryExists(storage_path('app/public/converted-files'));
        file_put_contents(storage_path('app/public/'.$file), 'hello');
        try {
            $this->get('/api/storage/'.$file)->assertOk();
        } finally {
            unlink(storage_path('app/public/'.$file));
        }

        foreach (['../../framework/.gitignore', '..%2f..%2fframework/.gitignore', '..%252f..%252fframework%252f.gitignore', '../../../composer.json', '..%252f..%252f..%252fcomposer.json', '.gitignore', 'converted-files', ''] as $path) {
            $this->get('/api/storage/'.$path)->assertNotFound();
        }
    }

    public function test_a_short_text_pdf_keeps_its_text_and_lines(): void
    {
        $pdf = $this->pdf(['Sara Ahmed', 'Accountant in Dubai', 'sara@example.com']);
        $text = (new FileProcessingService())->extractTextContent(UploadedFile::fake()->createWithContent('cv.pdf', $pdf), 'pdf');

        $this->assertStringContainsString("Sara Ahmed\n", $text);
        $this->assertStringContainsString('sara@example.com', $text);
        $this->assertStringNotContainsString('PAGE', $text);
    }

    public function test_word_tables_headers_and_lines_are_read(): void
    {
        $path = tempnam(sys_get_temp_dir(), 'docx');
        $zip = new \ZipArchive();
        $zip->open($path, \ZipArchive::OVERWRITE);
        $p = fn ($t) => "<w:p><w:r><w:t>{$t}</w:t></w:r></w:p>";
        $zip->addFromString('word/header1.xml', "<w:hdr>{$p('Sara Ahmed')}</w:hdr>");
        $zip->addFromString('word/document.xml', "<w:document><w:body>{$p('R&amp;D lead')}<w:tbl><w:tr><w:tc>{$p('Skills')}</w:tc><w:tc>{$p('Excel')}</w:tc></w:tr></w:tbl></w:body></w:document>");
        $zip->close();

        $text = (new FileProcessingService())->extractTextContent(new UploadedFile($path, 'cv.docx', null, null, true), 'docx');

        $this->assertSame(['Sara Ahmed', 'R&D lead', 'Skills', 'Excel'], array_values(array_filter(array_map('trim', explode("\n", $text)))));
    }

    /** A one-page PDF with one line of text per entry. */
    private function pdf(array $lines): string
    {
        $stream = "BT /F1 12 Tf 72 720 Td\n".implode("\n", array_map(fn ($l) => "({$l}) Tj 0 -20 Td", $lines))."\nET";
        $objects = [
            '<< /Type /Catalog /Pages 2 0 R >>',
            '<< /Type /Pages /Kids [3 0 R] /Count 1 >>',
            '<< /Type /Page /Parent 2 0 R /MediaBox [0 0 612 792] /Contents 4 0 R /Resources << /Font << /F1 5 0 R >> >> >>',
            '<< /Length '.strlen($stream)." >>\nstream\n{$stream}\nendstream",
            '<< /Type /Font /Subtype /Type1 /BaseFont /Helvetica >>',
        ];
        $pdf = "%PDF-1.4\n";
        $offsets = [];
        foreach ($objects as $i => $object) {
            $offsets[] = strlen($pdf);
            $pdf .= ($i + 1)." 0 obj\n{$object}\nendobj\n";
        }
        $xref = strlen($pdf);
        $pdf .= "xref\n0 6\n0000000000 65535 f \n".implode('', array_map(fn ($o) => sprintf("%010d 00000 n \n", $o), $offsets));

        return $pdf."trailer << /Size 6 /Root 1 0 R >>\nstartxref\n{$xref}\n%%EOF";
    }
}
