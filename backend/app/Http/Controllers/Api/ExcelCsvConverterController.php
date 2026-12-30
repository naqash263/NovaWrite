<?php

namespace App\Http\Controllers\Api;

use App\Http\Controllers\Controller;
use Illuminate\Http\Request;
use Illuminate\Http\UploadedFile;
use Illuminate\Support\Facades\Storage;
use Illuminate\Support\Str;
use PhpOffice\PhpSpreadsheet\Cell\DataType;
use PhpOffice\PhpSpreadsheet\IOFactory;
use PhpOffice\PhpSpreadsheet\Spreadsheet;

class ExcelCsvConverterController extends Controller
{
    public function convert(Request $request)
    {
        $request->validate([
            // Not "mimes:": it takes a CSV with one column or uneven rows for plain text and refuses it.
            'file' => ['required', 'file', 'max:10240', function ($attribute, $value, $fail) {
                if (!$value instanceof UploadedFile || !$value->isValid()) {
                    return; // the rules above report it
                }
                if ($message = $this->fileProblem($value)) {
                    $fail($message);
                }
            }],
            'target_format' => 'required|string|in:xlsx,csv',
        ], [
            'file.required' => 'Please upload a file.',
            'file.max' => 'File size must not exceed 10MB.',
            'target_format.required' => 'Please select target format.',
        ]);

        try {
            $file = $request->file('file');
            $targetFormat = $request->input('target_format');
            $sourceFormat = $this->detectFormat($file);
            
            if ($sourceFormat === $targetFormat) {
                return response()->json([
                    'success' => false,
                    'message' => 'Source and target formats are the same.'
                ], 422);
            }

            $convertedFile = $this->performConversion($file, $sourceFormat, $targetFormat);

            if ($convertedFile === null || $convertedFile === '') {
                return response()->json([
                    'success' => false,
                    'message' => 'Conversion not supported or failed.'
                ], 422);
            }

            $filename = 'converted_' . Str::random(10) . '_' . time() . '.' . $targetFormat;
            $path = 'converted-files/' . $filename;
            
            // Ensure directory exists
            $directory = Storage::disk('public')->path('converted-files');
            if (!is_dir($directory)) {
                mkdir($directory, 0755, true);
            }
            
            Storage::disk('public')->put($path, $convertedFile);
            
            // Generate URL using API route instead of storage URL
            $apiUrl = config('app.url') . '/api/storage/' . $path;

            return response()->json([
                'success' => true,
                'message' => 'File converted successfully',
                'data' => [
                    'url' => $apiUrl,
                    'path' => $path,
                    'filename' => $filename,
                    'source_format' => $sourceFormat,
                    'target_format' => $targetFormat,
                ]
            ]);
        } catch (\Exception $e) {
            \Log::error('Excel/CSV conversion error: ' . $e->getMessage());
            return response()->json([
                'success' => false,
                'message' => 'Failed to convert file: ' . $e->getMessage()
            ], 500);
        }
    }

    /** Why the file cannot be converted, or null when its extension and content fit. */
    private function fileProblem(UploadedFile $file): ?string
    {
        $extension = strtolower($file->getClientOriginalExtension());

        if (in_array($extension, ['xlsx', 'xls'])) {
            return $this->excelReader($file) ? null : 'This is not a valid Excel file. Please open it in Excel, save it again and retry.';
        }
        if ($extension === 'csv') {
            return str_contains($this->csvText($file), "\0") ? 'This is not a valid CSV file. Please save it as CSV and retry.' : null;
        }

        return 'File must be Excel (XLSX, XLS) or CSV format.';
    }

    /** "Xlsx" or "Xls" by content, whatever the extension says; null for any other file. */
    private function excelReader(UploadedFile $file): ?string
    {
        try {
            return IOFactory::identify($file->getRealPath(), ['Xlsx', 'Xls']);
        } catch (\Throwable) {
            return null;
        }
    }

    /** The text of the CSV as UTF-8, without the byte order mark that Excel writes. */
    private function csvText(UploadedFile $file): string
    {
        $text = (string) file_get_contents($file->getRealPath());
        if (str_starts_with($text, "\xFF\xFE")) {
            return mb_convert_encoding(substr($text, 2), 'UTF-8', 'UTF-16LE');
        }
        if (str_starts_with($text, "\xFE\xFF")) {
            return mb_convert_encoding(substr($text, 2), 'UTF-8', 'UTF-16BE');
        }

        return str_starts_with($text, "\xEF\xBB\xBF") ? substr($text, 3) : $text;
    }

    private function detectFormat($file): string
    {
        $extension = strtolower($file->getClientOriginalExtension());
        
        if (in_array($extension, ['xlsx', 'xls'])) {
            return 'xlsx';
        }
        
        return 'csv';
    }

    private function performConversion($file, string $sourceFormat, string $targetFormat)
    {
        // Excel to CSV
        if ($sourceFormat === 'xlsx' && $targetFormat === 'csv') {
            return $this->excelToCsv($file);
        }
        
        // CSV to Excel
        if ($sourceFormat === 'csv' && $targetFormat === 'xlsx') {
            return $this->csvToExcel($file);
        }

        return null;
    }

    private function excelToCsv($file)
    {
        try {
            $reader = IOFactory::createReader($this->excelReader($file) ?? 'Xlsx');
            $worksheet = $reader->load($file->getRealPath())->getActiveSheet();

            // Get highest row and column
            $highestRow = $worksheet->getHighestRow();
            $highestColumn = $worksheet->getHighestColumn();
            $highestColumnIndex = \PhpOffice\PhpSpreadsheet\Cell\Coordinate::columnIndexFromString($highestColumn);

            $rows = [];
            $columns = 0;
            $lastRow = 0;
            for ($row = 1; $row <= $highestRow; $row++) {
                $rowData = [];
                // Iterate by numeric index: comparing letters as strings ('B' <= 'AB' is false)
                // exported only column A for sheets wider than Z.
                for ($colIndex = 1; $colIndex <= $highestColumnIndex; $colIndex++) {
                    $col = \PhpOffice\PhpSpreadsheet\Cell\Coordinate::stringFromColumnIndex($colIndex);
                    $cellValue = $worksheet->getCell($col . $row)->getFormattedValue();
                    if ($cellValue !== '') {
                        $columns = max($columns, $colIndex);
                        $lastRow = $row;
                    }
                    // Escape quotes and wrap in quotes if contains comma, quote, or newline
                    if (strpos($cellValue, ',') !== false || strpos($cellValue, '"') !== false || strpos($cellValue, "\n") !== false) {
                        $cellValue = '"' . str_replace('"', '""', $cellValue) . '"';
                    }
                    $rowData[] = $cellValue;
                }
                $rows[] = $rowData;
            }

            // Leave out the empty columns and rows at the end: some programs save formatted but empty cells there.
            $csvData = [];
            foreach (array_slice($rows, 0, $lastRow) as $rowData) {
                $csvData[] = implode(',', array_slice($rowData, 0, $columns));
            }

            return implode("\n", $csvData);
        } catch (\Exception $e) {
            \Log::error('Excel to CSV conversion error: ' . $e->getMessage());
            throw new \Exception('Failed to convert Excel to CSV: ' . $e->getMessage());
        }
    }

    private function csvToExcel($file)
    {
        try {
            // Read the CSV line by line
            $handle = fopen('php://temp', 'r+');
            fwrite($handle, $this->csvText($file));
            $separator = $this->detectSeparator($handle);
            rewind($handle);

            // Create new spreadsheet
            $spreadsheet = new Spreadsheet();
            $worksheet = $spreadsheet->getActiveSheet();
            
            $row = 1;
            while (($data = fgetcsv($handle, null, $separator, '"', '')) !== false) {
                $col = 'A';
                foreach ($data as $cellValue) {
                    $this->writeCell($worksheet, $col . $row, (string) $cellValue);
                    $col++;
                }
                $row++;
            }
            fclose($handle);
            
            // Save to temporary file
            $tempFile = tempnam(sys_get_temp_dir(), 'xlsx_');
            $writer = new \PhpOffice\PhpSpreadsheet\Writer\Xlsx($spreadsheet);
            $writer->save($tempFile);
            
            // Read and return content
            $content = file_get_contents($tempFile);
            unlink($tempFile);
            
            return $content;
        } catch (\Exception $e) {
            \Log::error('CSV to Excel conversion error: ' . $e->getMessage());
            throw new \Exception('Failed to convert CSV to Excel: ' . $e->getMessage());
        }
    }

    /** The separator (comma, semicolon or tab) that splits the first rows into the most columns. */
    private function detectSeparator($handle): string
    {
        $best = ',';
        $bestScore = [1, 0];
        foreach ([',', ';', "\t"] as $separator) {
            rewind($handle);
            $counts = [];
            while (count($counts) < 10 && ($data = fgetcsv($handle, null, $separator, '"', '')) !== false) {
                if ($data !== [null]) { // blank line
                    $counts[] = count($data);
                }
            }
            // Columns in every row first: "12,50" in a semicolon file must not count as two columns.
            $score = $counts ? [min($counts), array_sum($counts)] : [0, 0];
            if ($score > $bestScore && max($counts) > 1) {
                $best = $separator;
                $bestScore = $score;
            }
        }

        return $best;
    }

    /**
     * Plain numbers become numbers. Everything else stays text as written: "+971..." keeps its plus,
     * "007" its zeros, "1E5" is a code, a long number keeps all digits and "=1+1" is not run as a formula.
     */
    private function writeCell($worksheet, string $cell, string $value): void
    {
        if ($value === '') {
            return;
        }
        $isNumber = preg_match('/^-?(0|[1-9]\d*)(\.\d+)?$/', $value) && strlen(preg_replace('/\D/', '', $value)) <= 15;
        $worksheet->setCellValueExplicit($cell, $value, $isNumber ? DataType::TYPE_NUMERIC : DataType::TYPE_STRING);
    }
}
