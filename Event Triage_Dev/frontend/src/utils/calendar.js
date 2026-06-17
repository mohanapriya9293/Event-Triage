export const generateICS = (booths) => {
  const now = new Date();
  const tomorrow = new Date(now.setDate(now.getDate() + 1));
  
  const boothList = booths
    .map(booth => {
      if (booth.id && booth.name) {
        return `* Booth ${booth.id}: ${booth.name}`;
      }
      return `* ${booth.name || booth.id || 'Unknown booth'}`;
    })
    .join('\\n');

  const icsContent = [
    'BEGIN:VCALENDAR',
    'VERSION:2.0',
    'BEGIN:VEVENT',
    `DTSTART:${tomorrow.toISOString().replace(/[-:]/g, '').split('.')[0]}`,
    `SUMMARY:Joblogic Event - Booth Visits`,
    `DESCRIPTION:Recommended Booths to Visit:\\n${boothList}`,
    'DURATION:PT2H',
    'END:VEVENT',
    'END:VCALENDAR'
  ].join('\r\n');

  const blob = new Blob([icsContent], { type: 'text/calendar;charset=utf-8' });
  return URL.createObjectURL(blob);
};