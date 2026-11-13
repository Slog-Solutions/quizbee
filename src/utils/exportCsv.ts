import { Report } from '../types';

export function exportReportToCsv(report: Report) {
  const headers = ['Learner Name', 'Email', 'Score', 'Accuracy (%)', 'Status', 'Completed Timestamp'];
  const rows = report.participants.map(p => [
    `"${p.name.replace(/"/g, '""')}"`,
    `"${p.email.replace(/"/g, '""')}"`,
    p.score,
    `${p.accuracyPercent}%`,
    p.status,
    p.completedAt ? `"${p.completedAt}"` : '"N/A"'
  ]);

  const csvContent = [
    `"Quizbee Enterprise Report: ${report.resourceTitle.replace(/"/g, '""')}"`,
    `"Generated: ${new Date().toISOString()}"`,
    `"Session ID: ${report.sessionId}"`,
    `"Total Participants: ${report.totalParticipants} | Completion Rate: ${report.completionRate}% | Average Score: ${report.averageScorePercent}%"`,
    '',
    headers.join(','),
    ...rows.map(r => r.join(','))
  ].join('\n');

  const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8;' });
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.setAttribute('href', url);
  link.setAttribute('download', `Quizbee_Report_${report.sessionId}_${Date.now()}.csv`);
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
  URL.revokeObjectURL(url);
}

