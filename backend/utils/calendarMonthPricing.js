const toUtcCalendarDate = (dateValue) => {
  const [year, month, day] = dateValue.slice(0, 10).split('-').map(Number);
  return new Date(Date.UTC(year, month - 1, day));
};

export const countCalendarNights = (checkInDate, checkOutDate) => {
  const start = toUtcCalendarDate(checkInDate);
  const end = toUtcCalendarDate(checkOutDate);
  return (end.getTime() - start.getTime()) / (1000 * 60 * 60 * 24);
};

export const calculateCalendarMonthPrice = (monthlyRate, checkInDate, totalDays) => {
  const night = toUtcCalendarDate(checkInDate);
  let total = 0;

  for (let day = 0; day < totalDays; day += 1) {
    const daysInMonth = new Date(
      Date.UTC(night.getUTCFullYear(), night.getUTCMonth() + 1, 0)
    ).getUTCDate();
    total += monthlyRate / daysInMonth;
    night.setUTCDate(night.getUTCDate() + 1);
  }

  return Math.round((total + Number.EPSILON) * 100) / 100;
};
