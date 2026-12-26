import { Download } from 'lucide-react';
import type { JobMock } from '@/content/job/types';

/** The mock as one file: paper, OMR sheet, answers (public/job-pdf, made by scripts/job-think/pdf.ts). */
export default function PdfButton({ pdf, className }: { pdf: JobMock['pdf']; className: string }) {
  return <a href={pdf.file} download={pdf.name} className={className}><Download size={16} className="shrink-0" /><span>PDF 내려받기 <span className="text-[12px] font-bold opacity-70">{pdf.kb >= 1000 ? `${(pdf.kb / 1000).toFixed(1)}MB` : `${pdf.kb}KB`}</span></span></a>;
}
