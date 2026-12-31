'use strict';

// Single-engine adapter for Indonesia statutory overtime (PP No. 35 Tahun 2021 Pasal 31–34).
// Source of truth: tools/calculator-kit/descriptor.json -> calc-descriptor.js + calc-kit.js.
(function (root, factory) {
  const api = factory(root);
  if (typeof module === 'object' && module.exports) {
    module.exports = api;
  }
  if (root) {
    root.IdLemburCalc = api;
  }
})(typeof globalThis !== 'undefined' ? globalThis : this, root => {
  const isCjs = typeof module === 'object' && module.exports;
  const CK = isCjs ? require('./calc-kit.js') : root.CalculatorKit;
  const DESC = isCjs ? require('./calc-descriptor.js') : root.CalculatorDescriptor;

  if (!CK || !DESC) {
    throw new Error('id-lembur-calc: calc-kit.js and calc-descriptor.js must load before calc.js');
  }

  const engine = CK.createCalculatorEngine(DESC);

  const OVERTIME_DIVISOR = 173;
  const DEFAULT_WAGE = 5500000;
  const MIN_WAGE = 100000;
  const MAX_WAGE = 500000000;
  const MAX_HOURS = 24;
  const DEFAULT_EVAL_DATE = '2026-12-31';

  const LAW_META = Object.freeze({
    ruleSetId: DESC.ruleSets[0].id,
    region: DESC.LAW_META.region,
    jurisdiction: DESC.LAW_META.jurisdiction,
    taxYear: DESC.LAW_META.taxYear,
    effectiveFrom: DESC.LAW_META.effectiveFrom,
    effectiveTo: DESC.LAW_META.effectiveTo,
    reviewDue: DESC.LAW_META.reviewDue,
    authority: DESC.LAW_META.authority,
    officialUrl: DESC.LAW_META.officialUrl,
    checkedAt: DESC.LAW_META.checkedAt,
    timeZone: DESC.LAW_META.timeZone,
    sources: Object.freeze([...DESC.LAW_META.sources]),
    exclusions: Object.freeze([...DESC.LAW_META.exclusions]),
    assumptions: Object.freeze([...DESC.LAW_META.assumptions])
  });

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

  function toNum(v) {
    return typeof v === 'bigint' ? CK.toSafeIntegerOrThrow(v) : Number(v);
  }

  function checkReviewNotice(now = new Date()) {
    if (typeof CK.checkLawReviewDue === 'function') {
      return CK.checkLawReviewDue(LAW_META, now);
    }
    return { due: false, localDate: null };
  }

  function evaluateStrict(rawInput = {}, options = {}) {
    const evalDate = options.evaluationDate !== undefined ? options.evaluationDate : DEFAULT_EVAL_DATE;
    const now = options.now instanceof Date ? options.now : new Date();
    const mapped = {
      monthlyWageIdr: rawInput.monthlyWageIdr !== undefined ? String(rawInput.monthlyWageIdr) : '',
      dayType: rawInput.dayType ?? 'workday',
      workWeekDays: rawInput.workWeekDays !== undefined
        ? String(rawInput.workWeekDays)
        : (rawInput.schedule === '6day' ? '6' : '5'),
      wageBasis: rawInput.wageBasis !== undefined ? String(rawInput.wageBasis) : '100',
      hours: rawInput.hours !== undefined ? String(rawInput.hours) : ''
    };
    const res = engine.evaluate(mapped, { evaluationDate: evalDate, now });
    if (!res.actionsAllowed) {
      return {
        ok: false,
        status: res.status,
        errorField: res.errorField,
        reason: res.reason,
        reviewNotice: res.reviewNotice || checkReviewNotice(now),
        ruleSetId: res.ruleSetId || LAW_META.ruleSetId,
        evaluationDate: res.evaluationDate || evalDate,
        outputs: null,
        snapshot: null
      };
    }
    const o = res.snapshot.outputs;
    return {
      ok: true,
      status: 'ok',
      errorField: null,
      reason: null,
      reviewNotice: res.snapshot.reviewNotice || checkReviewNotice(now),
      ruleSetId: res.snapshot.ruleSetId,
      evaluationDate: res.snapshot.evaluationDate,
      outputs: {
        effectiveSchedule: o.effectiveSchedule,
        effectiveWageIdr: toNum(o.effectiveWageIdr),
        hourlyIdr: toNum(o.hourlyIdr),
        multSumMilli: toNum(o.multSumMilli),
        overtimePayIdr: toNum(o.overtimePayIdr),
        wageShareTenthsPct: toNum(o.wageShareTenthsPct),
        statutoryDailyCap: toNum(o.statutoryDailyCap),
        overCap: Boolean(o.overCap),
        tier1HoursHund: toNum(o.tier1HoursHund),
        tier2HoursHund: toNum(o.tier2HoursHund),
        tier3HoursHund: toNum(o.tier3HoursHund),
        tier1PtsMilli: toNum(o.tier1PtsMilli),
        tier2PtsMilli: toNum(o.tier2PtsMilli),
        tier3PtsMilli: toNum(o.tier3PtsMilli),
        tier1AmountIdr: toNum(o.tier1AmountIdr),
        tier2AmountIdr: toNum(o.tier2AmountIdr),
        tier3AmountIdr: toNum(o.tier3AmountIdr)
      },
      snapshot: res.snapshot
    };
  }

  function buildResultFromConfigAndOutputs(config, o, meta) {
    const hours = config.overtimeHours;
    const hourlyBase = o.hourlyIdr;
    const statutoryDailyCap = o.statutoryDailyCap;

    let tierDefs;
    if (config.dayType === 'workday') {
      tierDefs = [
        { key: 'tierWork1', rate: 1.5, hours: o.tier1HoursHund / 100, points: o.tier1PtsMilli / 1000, amount: o.tier1AmountIdr, range: '1' },
        { key: 'tierWork2', rate: 2, hours: o.tier2HoursHund / 100, points: o.tier2PtsMilli / 1000, amount: o.tier2AmountIdr, range: '2+' }
      ];
    } else if (config.dayType === 'shortest') {
      tierDefs = [
        { key: 'tierHol1', rate: 2, hours: o.tier1HoursHund / 100, points: o.tier1PtsMilli / 1000, amount: o.tier1AmountIdr, range: '1–5' },
        { key: 'tierHol2', rate: 3, hours: o.tier2HoursHund / 100, points: o.tier2PtsMilli / 1000, amount: o.tier2AmountIdr, range: '6' },
        { key: 'tierHol3', rate: 4, hours: o.tier3HoursHund / 100, points: o.tier3PtsMilli / 1000, amount: o.tier3AmountIdr, range: '7–9+' }
      ];
    } else if (config.schedule === '5day') {
      tierDefs = [
        { key: 'tierHol1', rate: 2, hours: o.tier1HoursHund / 100, points: o.tier1PtsMilli / 1000, amount: o.tier1AmountIdr, range: '1–8' },
        { key: 'tierHol2', rate: 3, hours: o.tier2HoursHund / 100, points: o.tier2PtsMilli / 1000, amount: o.tier2AmountIdr, range: '9' },
        { key: 'tierHol3', rate: 4, hours: o.tier3HoursHund / 100, points: o.tier3PtsMilli / 1000, amount: o.tier3AmountIdr, range: '10–12+' }
      ];
    } else {
      tierDefs = [
        { key: 'tierHol1', rate: 2, hours: o.tier1HoursHund / 100, points: o.tier1PtsMilli / 1000, amount: o.tier1AmountIdr, range: '1–7' },
        { key: 'tierHol2', rate: 3, hours: o.tier2HoursHund / 100, points: o.tier2PtsMilli / 1000, amount: o.tier2AmountIdr, range: '8' },
        { key: 'tierHol3', rate: 4, hours: o.tier3HoursHund / 100, points: o.tier3PtsMilli / 1000, amount: o.tier3AmountIdr, range: '9–11+' }
      ];
    }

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
      effectiveWage: o.effectiveWageIdr,
      hourlyBase,
      hourlyIdr: o.hourlyIdr,
      totalPoints: o.multSumMilli / 1000,
      totalPay: o.overtimePayIdr,
      overtimePayIdr: o.overtimePayIdr,
      wageSharePct: o.wageShareTenthsPct / 10,
      statutoryDailyCap,
      overCap: o.overCap,
      tiers: tierDefs,
      hourBlocks,
      reviewNotice: meta.reviewNotice,
      ruleSetId: meta.ruleSetId,
      evaluationDate: meta.evaluationDate,
      engineVersion: CK.ENGINE_VERSION,
      lawMeta: LAW_META
    };
  }

  function computeLembur(rawConfig = {}, options = {}) {
    const config = normalizeConfig(rawConfig);
    const strict = evaluateStrict({
      monthlyWageIdr: String(config.monthlyWage),
      dayType: config.dayType,
      workWeekDays: config.schedule === '6day' ? '6' : '5',
      wageBasis: config.wageBasis,
      hours: String(config.overtimeHours)
    }, options);
    if (!strict.ok) {
      throw new Error(`id-lembur-calc engine error: ${strict.reason || strict.status}`);
    }
    return buildResultFromConfigAndOutputs(config, strict.outputs, strict);
  }

  return Object.freeze({
    OVERTIME_DIVISOR,
    DEFAULT_WAGE,
    MIN_WAGE,
    MAX_WAGE,
    MAX_HOURS,
    DEFAULT_EVAL_DATE,
    LAW_META,
    normalizeConfig,
    rateForHourIndex,
    checkReviewNotice,
    evaluateStrict,
    computeLembur
  });
});
