import type { Dayjs } from 'dayjs';

export interface CalendarMonthDailyRate {
  month: string;
  rate: number;
}

const roundToPaise = (amount: number) =>
  Math.round((amount + Number.EPSILON) * 100) / 100;

export const getDailyRateForDate = (monthlyRate: number, date: Dayjs): number =>
  roundToPaise(monthlyRate / date.daysInMonth());

export const getCalendarMonthDailyRates = (
  monthlyRate: number,
  checkInDate: Dayjs,
  totalDays: number
): CalendarMonthDailyRate[] => {
  const ratesByMonth = new Map<string, CalendarMonthDailyRate>();

  for (let day = 0; day < totalDays; day += 1) {
    const night = checkInDate.add(day, 'day');
    const monthKey = night.format('YYYY-MM');

    if (!ratesByMonth.has(monthKey)) {
      ratesByMonth.set(monthKey, {
        month: night.format('MMM YYYY'),
        rate: getDailyRateForDate(monthlyRate, night),
      });
    }
  }

  return Array.from(ratesByMonth.values());
};

export const calculateCalendarMonthPrice = (
  monthlyRate: number,
  checkInDate: Dayjs,
  totalDays: number
): number => {
  let total = 0;

  for (let day = 0; day < totalDays; day += 1) {
    const night = checkInDate.add(day, 'day');
    total += monthlyRate / night.daysInMonth();
  }

  return roundToPaise(total);
};
