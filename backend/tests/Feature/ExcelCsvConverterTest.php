<?php

namespace Tests\Feature;

use Illuminate\Http\UploadedFile;
use Illuminate\Support\Facades\Storage;
use PhpOffice\PhpSpreadsheet\Cell\DataType;
use PhpOffice\PhpSpreadsheet\IOFactory;
use PhpOffice\PhpSpreadsheet\Spreadsheet;
use PhpOffice\PhpSpreadsheet\Worksheet\Worksheet;
use PhpOffice\PhpSpreadsheet\Writer\Xls;
use PhpOffice\PhpSpreadsheet\Writer\Xlsx;
use Tests\TestCase;

class ExcelCsvConverterTest extends TestCase
{
    public function test_sheets_wider_than_column_z_are_fully_exported(): void
    {
        Storage::fake('public');
        $sheet = (new Spreadsheet())->getActiveSheet();
        for ($c = 1; $c <= 28; $c++) { // A .. AB
            $sheet->setCellValue([$c, 1], "H{$c}");
            $sheet->setCellValue([$c, 2], $c);
        }
        $path = tempnam(sys_get_temp_dir(), 'xlsx').'.xlsx';
        (new Xlsx($sheet->getParent()))->save($path);

        $this->post('/api/utility-tools/excel-csv-converter/convert', [
            'file' => new UploadedFile($path, 'wide.xlsx', 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet', null, true),
            'target_format' => 'csv',
        ])->assertOk();

        $files = Storage::disk('public')->files('converted-files');
        $this->assertCount(1, $files);
        $lines = preg_split('/\r?\n/', trim(Storage::disk('public')->get($files[0])));
        $this->assertCount(28, explode(',', $lines[0]), 'header row should have 28 columns');
        $this->assertSame('H1', trim(explode(',', $lines[0])[0], '"'));
        $this->assertSame('H28', trim(explode(',', $lines[0])[27], '"'));
    }

    /** Converts CSV text and returns the first sheet of the XLSX. */
    private function sheetFromCsv(string $csv): Worksheet
    {
        Storage::fake('public');
        $this->post('/api/utility-tools/excel-csv-converter/convert', [
            'file' => UploadedFile::fake()->createWithContent('list.csv', $csv),
            'target_format' => 'xlsx',
        ])->assertOk();

        return IOFactory::load(Storage::disk('public')->path(Storage::disk('public')->files('converted-files')[0]))->getActiveSheet();
    }

    public function test_small_and_uneven_csv_files_are_accepted(): void
    {
        $this->assertSame('b@example.com', $this->sheetFromCsv("email\na@example.com\nb@example.com\n")->getCell('A3')->getValue());
        $this->assertSame(4, $this->sheetFromCsv("Name,Qty\nChair,4\n")->getCell('B2')->getValue());
        $this->assertSame('tall, black', $this->sheetFromCsv("Name,Qty,Note\nChair,4\nLamp,1,\"tall, black\"\n")->getCell('C3')->getValue());
    }

    public function test_semicolon_and_tab_separators_are_detected(): void
    {
        $sheet = $this->sheetFromCsv("Name;City;Amount\nAnna;Köln;12,50\nعمر;الشارقة;99,00\n");
        $this->assertSame('Amount', $sheet->getCell('C1')->getValue());
        $this->assertSame('12,50', $sheet->getCell('C2')->getValue());
        $this->assertSame('الشارقة', $sheet->getCell('B3')->getValue());

        $this->assertSame('Dubai', $this->sheetFromCsv("Name\tCity\nSara, Lee\tDubai\n")->getCell('B2')->getValue());
    }

    public function test_csv_values_are_kept_as_written(): void
    {
        $sheet = $this->sheetFromCsv("\xEF\xBB\xBFName,Phone,Code,Long,Formula,Price,Zero\nA,+971500000000,1E5,1234567890123456789,=1+1,-12.5,007\n");

        $this->assertSame('Name', $sheet->getCell('A1')->getValue(), 'no byte order mark in the first header');
        $this->assertSame('+971500000000', $sheet->getCell('B2')->getValue());
        $this->assertSame('1E5', $sheet->getCell('C2')->getValue());
        $this->assertSame('1234567890123456789', $sheet->getCell('D2')->getValue());
        $this->assertSame('=1+1', $sheet->getCell('E2')->getValue());
        $this->assertSame(DataType::TYPE_STRING, $sheet->getCell('E2')->getDataType());
        $this->assertSame(-12.5, $sheet->getCell('F2')->getValue());
        $this->assertSame('007', $sheet->getCell('G2')->getValue());
    }

    public function test_utf16_csv_from_excel_is_read(): void
    {
        $csv = "\xFF\xFE".mb_convert_encoding("Name\tCity\nعمر\tDubai\n", 'UTF-16LE', 'UTF-8');
        $this->assertSame('عمر', $this->sheetFromCsv($csv)->getCell('A2')->getValue());
    }

    public function test_empty_columns_and_rows_at_the_end_are_left_out(): void
    {
        Storage::fake('public');
        $book = new Spreadsheet();
        $book->getActiveSheet()->fromArray([['Name', 'City', 'Note'], ['Omar', '', 'ok']]);
        $book->getActiveSheet()->getStyle('A1:Z20')->getFont()->setBold(true);
        $path = tempnam(sys_get_temp_dir(), 'xls').'.xls';
        (new Xls($book))->save($path);

        $this->post('/api/utility-tools/excel-csv-converter/convert', [
            'file' => new UploadedFile($path, 'staff.xls', null, null, true),
            'target_format' => 'csv',
        ])->assertOk();

        $this->assertSame("Name,City,Note\nOmar,,ok", Storage::disk('public')->get(Storage::disk('public')->files('converted-files')[0]));
    }

    public function test_files_with_the_wrong_content_or_extension_are_refused(): void
    {
        foreach (['pdf.xlsx' => ['%PDF-1.4 text', 'not a valid Excel file'], 'image.csv' => ["\x89PNG\0\0", 'not a valid CSV file'], 'notes.txt' => ['a,b', 'must be Excel']] as $name => [$content, $message]) {
            $response = $this->postJson('/api/utility-tools/excel-csv-converter/convert', [
                'file' => UploadedFile::fake()->createWithContent($name, $content),
                'target_format' => str_ends_with($name, 'xlsx') ? 'csv' : 'xlsx',
            ])->assertStatus(422);
            $this->assertStringContainsString($message, $response->json('errors.file.0'));
        }
        $this->postJson('/api/utility-tools/excel-csv-converter/convert', ['target_format' => 'csv'])->assertJsonPath('errors.file.0', 'Please upload a file.');
    }
}
