import JSZip from 'jszip';
import type { GeneratedProject } from '../../types';

export async function projectToZip(project: GeneratedProject) {
  const zip = new JSZip();
  Object.entries(project.files).forEach(([path, contents]) => zip.file(`model_project/${path}`, contents));
  return zip.generateAsync({ type: 'blob', compression: 'DEFLATE', compressionOptions: { level: 6 } });
}

export function downloadBlob(blob: Blob, fileName: string) {
  const url = URL.createObjectURL(blob);
  const anchor = document.createElement('a');
  anchor.href = url;
  anchor.download = fileName;
  anchor.click();
  window.setTimeout(() => URL.revokeObjectURL(url), 1000);
}

export function downloadText(text: string, fileName: string, type = 'text/plain') { downloadBlob(new Blob([text], { type }), fileName); }
