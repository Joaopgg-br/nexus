import type { AtividadeHistorico } from './supabase.service';

export function courseCertificateDate(history: AtividadeHistorico[], courseId: number): string | undefined {
  return history
    .filter(item => item.curso_id === courseId && item.tipo === 'curso_concluido')
    .map(item => item.criado_em)
    .filter(date => Number.isFinite(Date.parse(date)))
    .sort((first, second) => Date.parse(first) - Date.parse(second))[0];
}

export async function downloadCourseCertificate(student: string, course: string, completion: string): Promise<void> {
  const pdf = await createCourseCertificate(student, course, completion);
  pdf.save('certificado-nexus.pdf');
}

export async function createCourseCertificate(student: string, course: string, completion: string) {
  const { jsPDF } = await import('jspdf');
  const pdf = new jsPDF({ orientation: 'landscape', unit: 'mm', format: 'a4' });
  const center = 148.5;
  pdf.setProperties({ title: 'Certificado de conclusão — Nexus', author: 'Nexus' });
  pdf.setFillColor('#101d3e');
  pdf.rect(0, 0, 297, 210, 'F');
  pdf.setFillColor('#f7faff');
  pdf.setDrawColor('#89acf8');
  pdf.setLineWidth(0.7);
  pdf.roundedRect(10, 10, 277, 190, 4, 4, 'FD');
  pdf.setTextColor('#3549a0');
  pdf.setFont('helvetica', 'bold');
  pdf.setFontSize(19);
  pdf.text('NEXUS', center, 36, { align: 'center' });
  pdf.setTextColor('#101d3e');
  pdf.setFontSize(34);
  pdf.text('Certificado de conclusão', center, 62, { align: 'center' });
  pdf.setFontSize(26);
  const name = student.trim().replace(/\s+/g, ' ').slice(0, 90) || 'Estudante Nexus';
  pdf.text(pdf.splitTextToSize(name, 242), center, 89, { align: 'center' });
  pdf.setFont('helvetica', 'normal');
  pdf.setFontSize(13);
  pdf.text('Concluiu a formação', center, 123, { align: 'center' });
  pdf.setFont('helvetica', 'bold');
  pdf.setFontSize(19);
  pdf.text(course, center, 138, { align: 'center' });
  pdf.setFont('helvetica', 'normal');
  pdf.setFontSize(13);
  pdf.text(new Date(completion).toLocaleDateString('pt-BR'), center, 157, { align: 'center' });
  pdf.setDrawColor('#b7c6ee');
  pdf.line(42, 170, 255, 170);
  pdf.setFontSize(10);
  pdf.text('Emitido pelo Nexus para fins acadêmicos', center, 183, { align: 'center' });
  return pdf;
}
