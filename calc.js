'use strict';

// Indonesia statutory overtime engine based on PP No. 35 Tahun 2021 (Pasal 31–34)
// and UU Cipta Kerja: 1/173 monthly wage hourly base.

const OVERTIME_DIVISOR = 173;
const DEFAULT_WAGE = 5500000;
const MIN_WAGE = 100000;
const MAX_WAGE = 500000000;
const MAX_HOURS = 24;

function clamp(n, lo, hi) {
  return Math.min(hi, Math.max(lo, n));
}

function roundHours(n) {
  return Math.round(n * 100) / 100;
}

function normalizeConfig(raw = {}) {
  const scheduleRaw = raw.schedule === '6day' ? '6day' : '5day';
  const dayType = raw.dayType === 'holiday' || raw.dayType === 'shortest' ? raw.dayType : 'workday';
  // Shortest-workday holiday rule (Pasal 31(1)(d)) applies to 6-day workweek schedules.
  const schedule = dayType === 'shortest' ? '6day' : scheduleRaw;
  const wageBasis = raw.wageBasis === '75' ? '75' : '100';

  const wageNum = Number(raw.monthlyWage);
  const monthlyWage = Number.isFinite(wageNum)
    ? Math.round(clamp(wageNum, MIN_WAGE, MAX_WAGE))
    : DEFAULT_WAGE;

  const hoursNum = Number(raw.overtimeHours);
  const overtimeHours = Number.isFinite(hoursNum)
    ? roundHours(clamp(hoursNum, 0, MAX_HOURS))
    : 3;

  return {
    monthlyWage,
    overtimeHours,
    schedule,
    dayType,
    wageBasis
  };
}

function rateForHourIndex(hourIndex, config) {
  if (config.dayType === 'workday') {
    return hourIndex <= 1 ? 1.5 : 2;
  }
  if (config.dayType === 'shortest') {
    if (hourIndex <= 5) return 2;
    if (hourIndex <= 6) return 3;
    return 4;
  }
  if (config.schedule === '5day') {
    if (hourIndex <= 8) return 2;
    if (hourIndex <= 9) return 3;
    return 4;
  }
  // 6-day holiday / rest day
  if (hourIndex <= 7) return 2;
  if (hourIndex <= 8) return 3;
  return 4;
}

function computeLembur(rawConfig = {}) {
  const config = normalizeConfig(rawConfig);
  const effectiveWage = config.wageBasis === '75'
    ? config.monthlyWage * 0.75
    : config.monthlyWage;
  const hourlyBase = effectiveWage / OVERTIME_DIVISOR;
  const hours = config.overtimeHours;

  let tiers;
  let statutoryDailyCap;
  if (config.dayType === 'workday') {
    const h1 = roundHours(Math.min(hours, 1));
    const h2 = roundHours(Math.max(0, hours - 1));
    tiers = [
      { key: 'tierWork1', rate: 1.5, hours: h1, range: '1' },
      { key: 'tierWork2', rate: 2, hours: h2, range: '2+' }
    ];
    statutoryDailyCap = 4;
  } else if (config.dayType === 'shortest') {
    const h2 = roundHours(Math.min(hours, 5));
    const h3 = roundHours(Math.min(Math.max(0, hours - 5), 1));
    const h4 = roundHours(Math.max(0, hours - 6));
    tiers = [
      { key: 'tierHol1', rate: 2, hours: h2, range: '1–5' },
      { key: 'tierHol2', rate: 3, hours: h3, range: '6' },
      { key: 'tierHol3', rate: 4, hours: h4, range: '7–9+' }
    ];
    statutoryDailyCap = 9;
  } else if (config.schedule === '5day') {
    const h2 = roundHours(Math.min(hours, 8));
    const h3 = roundHours(Math.min(Math.max(0, hours - 8), 1));
    const h4 = roundHours(Math.max(0, hours - 9));
    tiers = [
      { key: 'tierHol1', rate: 2, hours: h2, range: '1–8' },
      { key: 'tierHol2', rate: 3, hours: h3, range: '9' },
      { key: 'tierHol3', rate: 4, hours: h4, range: '10–12+' }
    ];
    statutoryDailyCap = 12;
  } else {
    const h2 = roundHours(Math.min(hours, 7));
    const h3 = roundHours(Math.min(Math.max(0, hours - 7), 1));
    const h4 = roundHours(Math.max(0, hours - 8));
    tiers = [
      { key: 'tierHol1', rate: 2, hours: h2, range: '1–7' },
      { key: 'tierHol2', rate: 3, hours: h3, range: '8' },
      { key: 'tierHol3', rate: 4, hours: h4, range: '9–11+' }
    ];
    statutoryDailyCap = 11;
  }

  let totalPoints = 0;
  const detailedTiers = tiers.map(tier => {
    const points = Math.round(tier.rate * tier.hours * 1000) / 1000;
    const amount = hourlyBase * points;
    totalPoints += points;
    return { ...tier, points, amount };
  });

  totalPoints = Math.round(totalPoints * 1000) / 1000;
  const totalPay = hourlyBase * totalPoints;
  const wageSharePct = effectiveWage > 0 ? (totalPay / config.monthlyWage) * 100 : 0;
  const overCap = hours > statutoryDailyCap;

  const baseMaxChart = config.dayType === 'workday'
    ? 6
    : config.dayType === 'shortest'
      ? 9
      : config.schedule === '5day' ? 12 : 11;
  const chartHours = Math.min(MAX_HOURS, Math.max(baseMaxChart, Math.ceil(hours)));

  const hourBlocks = [];
  for (let i = 1; i <= chartHours; i++) {
    const rate = rateForHourIndex(i, config);
    const filledFraction = clamp(hours - (i - 1), 0, 1);
    hourBlocks.push({
      hour: i,
      rate,
      filledFraction,
      isOverCap: i > statutoryDailyCap,
      pay: hourlyBase * rate * filledFraction
    });
  }

  return {
    config,
    effectiveWage,
    hourlyBase,
    totalPoints,
    totalPay,
    wageSharePct,
    statutoryDailyCap,
    overCap,
    tiers: detailedTiers,
    hourBlocks
  };
}

if (typeof module !== 'undefined') {
  module.exports = {
    OVERTIME_DIVISOR,
    DEFAULT_WAGE,
    MIN_WAGE,
    MAX_WAGE,
    MAX_HOURS,
    normalizeConfig,
    rateForHourIndex,
    computeLembur
  };
}
