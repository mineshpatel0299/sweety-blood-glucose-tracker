export const formatDate = (date, options = { day: 'numeric', month: 'short', year: 'numeric' }) =>
  new Date(`${date}T12:00:00`).toLocaleDateString('en-GB', options);
export const formatRange = (report) =>
  report
    ? `${formatDate(report.from, { day: 'numeric', month: 'short' })} – ${formatDate(report.to, { day: 'numeric', month: 'short', year: 'numeric' })}`
    : '';
