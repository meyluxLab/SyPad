import JSZip from 'jszip';
import { WINDOWS_PROJECT_FILES } from './manifest';

/**
 * Packages the entire native Windows C# / .NET 8 / WPF SyPad solution
 * into a downloadable .zip archive directly in the browser.
 */
export async function downloadWindowsProjectZip(): Promise<void> {
  const zip = new JSZip();
  const root = zip.folder('SyPad-Windows');
  if (!root) return;

  for (const file of WINDOWS_PROJECT_FILES) {
    root.file(file.path, file.content);
  }

  const blob = await zip.generateAsync({ type: 'blob', compression: 'DEFLATE' });
  const url = URL.createObjectURL(blob);
  const anchor = document.createElement('a');
  anchor.href = url;
  anchor.download = 'SyPad-Windows-Net8-WPF.zip';
  document.body.appendChild(anchor);
  anchor.click();
  anchor.remove();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}
