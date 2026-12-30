import { useEffect, useRef, useState } from 'react';
import { convertDocument, DocumentError, type SourceFormat, type TargetFormat } from './document-convert';

// The whole document is held in the browser's memory while it is converted
const MAX_BYTES = 25 * 1024 * 1024;

const targetsFor: Record<SourceFormat, TargetFormat[]> = {
  pdf: ['docx', 'txt'],
  docx: ['pdf', 'txt'],
  txt: ['pdf', 'docx'],
};

const formatLabels: Record<SourceFormat | TargetFormat, string> = {
  pdf: 'PDF',
  docx: 'Word (DOCX)',
  txt: 'Plain text (TXT)',
};

const conversionNotes: Record<string, string> = {
  'pdf-docx': 'Extracts the text of the PDF into an editable Word document.',
  'pdf-txt': 'Extracts the text of the PDF into a plain-text file.',
  'docx-pdf': 'Creates a PDF with the text, headings, lists and simple tables of the Word document.',
  'docx-txt': 'Extracts the text of the Word document into a plain-text file.',
  'txt-pdf': 'Creates an A4 PDF from your text, keeping line breaks.',
  'txt-docx': 'Creates a Word document with one paragraph per line.',
};

const detectFormat = (name: string): SourceFormat | null => {
  const ext = name.split('.').pop()?.toLowerCase();
  return ext === 'pdf' || ext === 'docx' || ext === 'txt' ? ext : null;
};

const formatSize = (bytes: number) =>
  bytes >= 1024 * 1024 ? `${(bytes / 1024 / 1024).toFixed(2)} MB` : `${(bytes / 1024).toFixed(1)} KB`;

export default function DocumentConverter() {
  const [selectedFile, setSelectedFile] = useState<File | null>(null);
  const [sourceFormat, setSourceFormat] = useState<SourceFormat | null>(null);
  const [targetFormat, setTargetFormat] = useState<TargetFormat>('pdf');
  const [downloadUrl, setDownloadUrl] = useState('');
  const [filename, setFilename] = useState('');
  const [printHtml, setPrintHtml] = useState('');
  const [isProcessing, setIsProcessing] = useState(false);
  const [error, setError] = useState('');
  const [isDragOver, setIsDragOver] = useState(false);
  const fileInputRef = useRef<HTMLInputElement>(null);

  // Frees the converted file when it is replaced or the page is left
  useEffect(() => (downloadUrl ? () => URL.revokeObjectURL(downloadUrl) : undefined), [downloadUrl]);

  const clearResult = () => {
    setError('');
    setDownloadUrl('');
    setPrintHtml('');
    setFilename('');
  };

  const loadFile = (file: File | undefined) => {
    if (!file) return;
    clearResult();

    const format = detectFormat(file.name);
    if (!format) {
      setSelectedFile(null);
      setSourceFormat(null);
      setError(
        /\.doc$/i.test(file.name)
          ? 'This is the old Word format (.doc). Open it in Word or Google Docs, save it as DOCX, and choose that file.'
          : 'Unsupported file type. Please choose a PDF, DOCX or TXT file.',
      );
      return;
    }
    if (file.size > MAX_BYTES) {
      setSelectedFile(null);
      setSourceFormat(null);
      setError(`${file.name} is ${formatSize(file.size)}. The maximum file size is 25 MB.`);
      return;
    }
    if (file.size === 0) {
      setSelectedFile(null);
      setSourceFormat(null);
      setError(`${file.name} is empty.`);
      return;
    }
    setSelectedFile(file);
    setSourceFormat(format);
    setTargetFormat(targetsFor[format][0]);
  };

  const convert = async () => {
    if (!selectedFile || !sourceFormat) {
      setError('Please select a file first.');
      return;
    }
    clearResult();
    setIsProcessing(true);
    try {
      const result = await convertDocument(selectedFile, sourceFormat, targetFormat);
      setFilename(result.name);
      if (result.kind === 'file') setDownloadUrl(URL.createObjectURL(result.blob));
      else setPrintHtml(result.html);
    } catch (err) {
      setError(err instanceof DocumentError ? err.message : 'The document could not be converted. Please check your connection and try again.');
    } finally {
      setIsProcessing(false);
    }
  };

  const print = () => {
    const tab = window.open('', '_blank');
    if (!tab) {
      setError('The print window was blocked. Allow pop-ups for this page and try again.');
      return;
    }
    tab.document.open();
    tab.document.write(printHtml);
    tab.document.close();
    tab.focus();
    tab.print();
  };

  const reset = () => {
    setSelectedFile(null);
    setSourceFormat(null);
    clearResult();
    if (fileInputRef.current) fileInputRef.current.value = '';
  };

  return (
    <div className="min-w-0">
      <div className="rounded-2xl bg-white p-4 shadow-sm ring-1 ring-slate-200 sm:p-6 lg:p-8">
        {/* File Upload */}
        <div
          className={`mb-6 rounded-lg border-2 border-dashed p-4 transition-colors ${isDragOver ? 'border-blue-500 bg-blue-50' : 'border-slate-300'}`}
          onDragOver={(e) => {
            e.preventDefault();
            setIsDragOver(true);
          }}
          onDragLeave={() => setIsDragOver(false)}
          onDrop={(e) => {
            e.preventDefault();
            setIsDragOver(false);
            loadFile(e.dataTransfer.files?.[0]);
          }}
        >
          <label htmlFor="document-converter-input" className="block text-sm font-medium text-slate-700 mb-2">
            Select a document to convert (or drop it here)
          </label>
          <input
            id="document-converter-input"
            ref={fileInputRef}
            type="file"
            accept=".pdf,.doc,.docx,.txt"
            onChange={(e) => loadFile(e.target.files?.[0])}
            aria-describedby="document-converter-hint"
            className="block w-full min-w-0 text-sm text-slate-600 file:mr-4 file:py-2 file:px-4 file:rounded-lg file:border-0 file:text-sm file:font-semibold file:bg-blue-50 file:text-blue-700 hover:file:bg-blue-100"
          />
          <p id="document-converter-hint" className="text-sm text-slate-500 mt-2">
            PDF, DOCX or TXT up to 25 MB. The file stays on your device.
          </p>
        </div>

        {/* Format Selection */}
        {selectedFile && sourceFormat && (
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4 mb-4">
            <div>
              <span className="block text-sm font-medium text-slate-700 mb-2">From</span>
              <p className="w-full px-4 py-2 border border-slate-200 rounded-lg bg-slate-50 truncate" data-testid="source-format">
                {formatLabels[sourceFormat]} · {selectedFile.name}
              </p>
            </div>
            <div>
              <label htmlFor="document-converter-target" className="block text-sm font-medium text-slate-700 mb-2">
                Convert to
              </label>
              <select
                id="document-converter-target"
                value={targetFormat}
                onChange={(e) => {
                  setTargetFormat(e.target.value as TargetFormat);
                  clearResult();
                }}
                className="w-full px-4 py-2 border border-slate-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
              >
                {targetsFor[sourceFormat].map((t) => (
                  <option key={t} value={t}>
                    {formatLabels[t]}
                  </option>
                ))}
              </select>
            </div>
          </div>
        )}

        {selectedFile && sourceFormat && (
          <p className="mb-6 p-3 bg-blue-50 border border-blue-200 rounded-lg text-sm text-blue-900">
            {conversionNotes[`${sourceFormat}-${targetFormat}`]} Page layout and pictures are not kept.
          </p>
        )}

        {/* Error Message */}
        {error && (
          <div role="alert" className="mb-6 p-4 bg-red-50 border border-red-200 rounded-lg">
            <p className="text-red-800 text-sm">{error}</p>
          </div>
        )}

        {/* Success Message */}
        {downloadUrl && (
          <div role="status" className="mb-6 p-4 bg-green-50 border border-green-200 rounded-lg">
            <p className="text-green-800 text-sm mb-3">Document converted successfully.</p>
            <a
              href={downloadUrl}
              download={filename}
              className="block w-full text-center bg-green-600 text-white py-2 px-4 rounded-lg font-medium hover:bg-green-700 transition-colors break-all"
            >
              Download {filename}
            </a>
          </div>
        )}

        {printHtml && (
          <div role="status" className="mb-6 rounded-lg border border-green-200 bg-green-50 p-4">
            <p className="mb-3 text-sm text-green-800">
              Your document is ready. It has Arabic or other letters that need the fonts of your device, so it is saved through the print window: choose &ldquo;Save as PDF&rdquo; there.
            </p>
            <button type="button" onClick={print} className="block w-full rounded-lg bg-green-700 px-4 py-2 font-medium text-white transition-colors hover:bg-green-800">
              Open the print window
            </button>
          </div>
        )}

        {/* Action Buttons */}
        <div className="flex flex-wrap gap-3">
          <button
            type="button"
            onClick={convert}
            disabled={isProcessing || !selectedFile}
            className="flex-1 bg-blue-700 text-white py-2 px-4 rounded-lg font-medium hover:bg-blue-800 transition-colors disabled:bg-slate-400 disabled:cursor-not-allowed"
          >
            {isProcessing ? 'Converting…' : 'Convert document'}
          </button>
          <button
            type="button"
            onClick={reset}
            className="px-6 py-2 bg-slate-200 text-slate-800 rounded-lg font-medium hover:bg-slate-300 transition-colors"
          >
            Reset
          </button>
        </div>

        <p className="mt-6 text-xs text-slate-500">
          Your document is converted in your browser. It is not uploaded, and we cannot see it.
        </p>
      </div>
    </div>
  );
}
