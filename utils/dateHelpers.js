const SCHOOL_TIME_ZONE = 'Africa/Lagos';

function parseDateTimeLocal(value) {
  if (!value?.trim()) return null;

  const match = value.trim().match(/^(\d{4})-(\d{2})-(\d{2})T(\d{2}):(\d{2})/);
  if (!match) {
    const date = new Date(value.trim());
    return Number.isNaN(date.getTime()) ? null : date;
  }

  const [, year, month, day, hour, minute] = match;
  const pad = (part) => String(part).padStart(2, '0');
  const isoWithOffset = `${year}-${pad(month)}-${pad(day)}T${pad(hour)}:${pad(minute)}:00+01:00`;
  const date = new Date(isoWithOffset);
  return Number.isNaN(date.getTime()) ? null : date;
}

function toDateTimeLocalValue(date) {
  if (!date) return '';

  const parts = new Intl.DateTimeFormat('en-GB', {
    timeZone: SCHOOL_TIME_ZONE,
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
    hour: '2-digit',
    minute: '2-digit',
    hour12: false
  }).formatToParts(new Date(date));

  const get = (type) => parts.find((part) => part.type === type)?.value || '';
  return `${get('year')}-${get('month')}-${get('day')}T${get('hour')}:${get('minute')}`;
}

function formatSchoolDateTime(date, options = {}) {
  if (!date) return '';
  return new Date(date).toLocaleString('en-NG', {
    timeZone: SCHOOL_TIME_ZONE,
    ...options
  });
}

function formatSchoolEventMonth(date) {
  return formatSchoolDateTime(date, { month: 'short' });
}

function formatSchoolEventDay(date) {
  return formatSchoolDateTime(date, { day: 'numeric' });
}

function formatSchoolEventTime(date) {
  return formatSchoolDateTime(date, { hour: 'numeric', minute: '2-digit', hour12: true });
}

module.exports = {
  SCHOOL_TIME_ZONE,
  parseDateTimeLocal,
  toDateTimeLocalValue,
  formatSchoolDateTime,
  formatSchoolEventMonth,
  formatSchoolEventDay,
  formatSchoolEventTime
};
