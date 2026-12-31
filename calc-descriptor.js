'use strict';
// Auto-generated calculator-kit descriptor payload for classic script & CommonJS adapters.
(function (root) {
  const descriptor = Object.freeze({
  "schemaVersion": "1.0.0",
  "id": "id-lembur-calc",
  "revision": "1.0.0",
  "mode": "production",
  "templates": [
    "A"
  ],
  "crossPeriodPolicy": "eventDate",
  "LAW_META": {
    "region": "ID",
    "jurisdiction": "ID",
    "taxYear": 2026,
    "effectiveFrom": "2021-02-02",
    "effectiveTo": "2026-12-31",
    "reviewDue": "2027-01-01",
    "authority": "Kementerian Ketenagakerjaan (JDIH Kemnaker) & BPK RI",
    "officialUrl": "https://peraturan.bpk.go.id/Details/161904/pp-no-35-tahun-2021",
    "checkedAt": "2026-12-31",
    "timeZone": "Asia/Jakarta",
    "sources": [
      "PP Nomor 35 Tahun 2021 Pasal 31–32 (JDIH Kemnaker): https://jdih.kemnaker.go.id/katalog-1748-Peraturan%20Pemerintah.html",
      "Peraturan Pemerintah Nomor 35 Tahun 2021 tentang PKWT, Alih Daya, Waktu Kerja dan Waktu Istirahat, dan PHK (JDIH BPK RI): https://peraturan.bpk.go.id/Details/161904/pp-no-35-tahun-2021"
    ],
    "exclusions": [
      "Excludes PPh 21 income tax withholding (TER/PTKP) and company-specific allowances above statutory minimums"
    ],
    "assumptions": [
      "Indonesia statutory 1/173 monthly wage hourly base; hourly base and overtime totals rounded HALF_UP to nearest integer rupiah",
      "Shortest-workday holiday rule (Pasal 31(1)(d)) applies to 6-day workweek schedules; 75% basis applies under Pasal 32 when fixed pay is below 75% of total wage"
    ]
  },
  "ruleSets": [
    {
      "id": "id-pp35-2021-2026",
      "from": "2021-02-02",
      "toExclusive": "2027-01-01",
      "paramsRef": "pp35_2021"
    }
  ],
  "format": {
    "currency": "IDR",
    "moneyDigits": 0,
    "decimal": ".",
    "group": ",",
    "date": "YYYY-MM-DD",
    "rounding": "HALF_UP"
  },
  "inputs": [
    {
      "id": "monthlyWageIdr",
      "type": "integer",
      "min": "0",
      "max": "500000000",
      "default": "5500000",
      "allowGrouping": false,
      "privacy": "private",
      "required": true
    },
    {
      "id": "dayType",
      "type": "enum",
      "options": [
        "workday",
        "holiday",
        "shortest"
      ],
      "default": "workday",
      "privacy": "public",
      "required": true
    },
    {
      "id": "workWeekDays",
      "type": "enum",
      "options": [
        "5",
        "6"
      ],
      "default": "5",
      "privacy": "public",
      "required": true
    },
    {
      "id": "wageBasis",
      "type": "enum",
      "options": [
        "100",
        "75"
      ],
      "default": "100",
      "privacy": "public",
      "required": true
    },
    {
      "id": "hours",
      "type": "decimal",
      "scale": 2,
      "min": "0",
      "max": "2400",
      "default": "3",
      "allowGrouping": false,
      "privacy": "private",
      "required": true
    }
  ],
  "params": {
    "pp35_2021": {
      "maxWageIdr": "500000000",
      "maxHoursHund": "2400",
      "hourlyDivisorScaled": "692",
      "payDivisorScaled": "138400",
      "basisNum75": "3",
      "basisDen": "4",
      "workdayCap1Hund": "100",
      "hol5Cap1Hund": "800",
      "hol5Cap2Hund": "900",
      "hol6Cap1Hund": "700",
      "hol6Cap2Hund": "800",
      "shortCap1Hund": "500",
      "shortCap2Hund": "600",
      "workdayDailyCap": "4",
      "hol5DailyCap": "12",
      "hol6DailyCap": "11",
      "shortDailyCap": "9"
    }
  },
  "nodes": [
    {
      "id": "checkedWage",
      "op": "round.clamp",
      "args": [
        "$in.monthlyWageIdr"
      ],
      "hardMin": {
        "int": "0"
      },
      "hardMax": "$p.maxWageIdr",
      "errorField": "monthlyWageIdr"
    },
    {
      "id": "checkedHoursHund",
      "op": "round.clamp",
      "args": [
        "$in.hours"
      ],
      "hardMin": {
        "int": "0"
      },
      "hardMax": "$p.maxHoursHund",
      "errorField": "hours"
    },
    {
      "id": "isWorkday",
      "op": "logic.eq",
      "args": [
        "$in.dayType",
        {
          "literal": "workday"
        }
      ]
    },
    {
      "id": "isShortest",
      "op": "logic.eq",
      "args": [
        "$in.dayType",
        {
          "literal": "shortest"
        }
      ]
    },
    {
      "id": "isRaw6Day",
      "op": "logic.eq",
      "args": [
        "$in.workWeekDays",
        {
          "literal": "6"
        }
      ]
    },
    {
      "id": "is6DayEffective",
      "op": "logic.or",
      "args": [
        "$n.isShortest",
        "$n.isRaw6Day"
      ]
    },
    {
      "id": "effectiveSchedule",
      "op": "logic.if",
      "args": [
        "$n.is6DayEffective",
        {
          "literal": "6day"
        },
        {
          "literal": "5day"
        }
      ]
    },
    {
      "id": "isBasis75",
      "op": "logic.eq",
      "args": [
        "$in.wageBasis",
        {
          "literal": "75"
        }
      ]
    },
    {
      "id": "wageFactor",
      "op": "logic.if",
      "args": [
        "$n.isBasis75",
        "$p.basisNum75",
        "$p.basisDen"
      ]
    },
    {
      "id": "wageQuarterNum",
      "op": "math.mul",
      "args": [
        "$n.checkedWage",
        "$n.wageFactor"
      ]
    },
    {
      "id": "effectiveWageIdr",
      "op": "math.divRound",
      "args": [
        "$n.wageQuarterNum",
        "$p.basisDen"
      ],
      "rounding": "HALF_UP"
    },
    {
      "id": "hourlyIdr",
      "op": "math.divRound",
      "args": [
        "$n.wageQuarterNum",
        "$p.hourlyDivisorScaled"
      ],
      "rounding": "HALF_UP"
    },
    {
      "id": "holStdCap1",
      "op": "logic.if",
      "args": [
        "$n.is6DayEffective",
        "$p.hol6Cap1Hund",
        "$p.hol5Cap1Hund"
      ]
    },
    {
      "id": "holCap1",
      "op": "logic.if",
      "args": [
        "$n.isShortest",
        "$p.shortCap1Hund",
        "$n.holStdCap1"
      ]
    },
    {
      "id": "tier1Cap",
      "op": "logic.if",
      "args": [
        "$n.isWorkday",
        "$p.workdayCap1Hund",
        "$n.holCap1"
      ]
    },
    {
      "id": "holStdCap2",
      "op": "logic.if",
      "args": [
        "$n.is6DayEffective",
        "$p.hol6Cap2Hund",
        "$p.hol5Cap2Hund"
      ]
    },
    {
      "id": "holCap2",
      "op": "logic.if",
      "args": [
        "$n.isShortest",
        "$p.shortCap2Hund",
        "$n.holStdCap2"
      ]
    },
    {
      "id": "tier2Cap",
      "op": "logic.if",
      "args": [
        "$n.isWorkday",
        "$p.maxHoursHund",
        "$n.holCap2"
      ]
    },
    {
      "id": "tier1RateHalves",
      "op": "logic.if",
      "args": [
        "$n.isWorkday",
        {
          "int": "3"
        },
        {
          "int": "4"
        }
      ]
    },
    {
      "id": "tier2RateHalves",
      "op": "logic.if",
      "args": [
        "$n.isWorkday",
        {
          "int": "4"
        },
        {
          "int": "6"
        }
      ]
    },
    {
      "id": "tier3RateHalves",
      "op": "logic.if",
      "args": [
        "$n.isWorkday",
        {
          "int": "0"
        },
        {
          "int": "8"
        }
      ]
    },
    {
      "id": "holStdDailyCap",
      "op": "logic.if",
      "args": [
        "$n.is6DayEffective",
        "$p.hol6DailyCap",
        "$p.hol5DailyCap"
      ]
    },
    {
      "id": "holDailyCap",
      "op": "logic.if",
      "args": [
        "$n.isShortest",
        "$p.shortDailyCap",
        "$n.holStdDailyCap"
      ]
    },
    {
      "id": "statutoryDailyCap",
      "op": "logic.if",
      "args": [
        "$n.isWorkday",
        "$p.workdayDailyCap",
        "$n.holDailyCap"
      ]
    },
    {
      "id": "statutoryDailyCapHund",
      "op": "math.mul",
      "args": [
        "$n.statutoryDailyCap",
        {
          "int": "100"
        }
      ]
    },
    {
      "id": "overCap",
      "op": "logic.gt",
      "args": [
        "$n.checkedHoursHund",
        "$n.statutoryDailyCapHund"
      ]
    },
    {
      "id": "tier1HoursHund",
      "op": "math.min",
      "args": [
        "$n.checkedHoursHund",
        "$n.tier1Cap"
      ]
    },
    {
      "id": "rawRemAfterT1",
      "op": "math.sub",
      "args": [
        "$n.checkedHoursHund",
        "$n.tier1Cap"
      ]
    },
    {
      "id": "remAfterT1",
      "op": "math.max",
      "args": [
        {
          "int": "0"
        },
        "$n.rawRemAfterT1"
      ]
    },
    {
      "id": "tier2Span",
      "op": "math.sub",
      "args": [
        "$n.tier2Cap",
        "$n.tier1Cap"
      ]
    },
    {
      "id": "tier2HoursHund",
      "op": "math.min",
      "args": [
        "$n.remAfterT1",
        "$n.tier2Span"
      ]
    },
    {
      "id": "rawRemAfterT2",
      "op": "math.sub",
      "args": [
        "$n.checkedHoursHund",
        "$n.tier2Cap"
      ]
    },
    {
      "id": "tier3HoursHund",
      "op": "math.max",
      "args": [
        {
          "int": "0"
        },
        "$n.rawRemAfterT2"
      ]
    },
    {
      "id": "tier1Pts200",
      "op": "math.mul",
      "args": [
        "$n.tier1HoursHund",
        "$n.tier1RateHalves"
      ]
    },
    {
      "id": "tier2Pts200",
      "op": "math.mul",
      "args": [
        "$n.tier2HoursHund",
        "$n.tier2RateHalves"
      ]
    },
    {
      "id": "tier3Pts200",
      "op": "math.mul",
      "args": [
        "$n.tier3HoursHund",
        "$n.tier3RateHalves"
      ]
    },
    {
      "id": "pts12",
      "op": "math.add",
      "args": [
        "$n.tier1Pts200",
        "$n.tier2Pts200"
      ]
    },
    {
      "id": "totalPts200",
      "op": "math.add",
      "args": [
        "$n.pts12",
        "$n.tier3Pts200"
      ]
    },
    {
      "id": "tier1PtsMilli",
      "op": "math.mul",
      "args": [
        "$n.tier1Pts200",
        {
          "int": "5"
        }
      ]
    },
    {
      "id": "tier2PtsMilli",
      "op": "math.mul",
      "args": [
        "$n.tier2Pts200",
        {
          "int": "5"
        }
      ]
    },
    {
      "id": "tier3PtsMilli",
      "op": "math.mul",
      "args": [
        "$n.tier3Pts200",
        {
          "int": "5"
        }
      ]
    },
    {
      "id": "multSumMilli",
      "op": "math.mul",
      "args": [
        "$n.totalPts200",
        {
          "int": "5"
        }
      ]
    },
    {
      "id": "tier1AmountIdr",
      "op": "math.mulDivRound",
      "args": [
        "$n.wageQuarterNum",
        "$n.tier1Pts200",
        "$p.payDivisorScaled"
      ],
      "rounding": "HALF_UP"
    },
    {
      "id": "tier2AmountIdr",
      "op": "math.mulDivRound",
      "args": [
        "$n.wageQuarterNum",
        "$n.tier2Pts200",
        "$p.payDivisorScaled"
      ],
      "rounding": "HALF_UP"
    },
    {
      "id": "tier3AmountIdr",
      "op": "math.mulDivRound",
      "args": [
        "$n.wageQuarterNum",
        "$n.tier3Pts200",
        "$p.payDivisorScaled"
      ],
      "rounding": "HALF_UP"
    },
    {
      "id": "overtimePayIdr",
      "op": "math.mulDivRound",
      "args": [
        "$n.wageQuarterNum",
        "$n.totalPts200",
        "$p.payDivisorScaled"
      ],
      "rounding": "HALF_UP"
    },
    {
      "id": "isWageZero",
      "op": "logic.eq",
      "args": [
        "$n.checkedWage",
        {
          "int": "0"
        }
      ]
    },
    {
      "id": "safeWageDenom",
      "op": "logic.if",
      "args": [
        "$n.isWageZero",
        {
          "int": "1"
        },
        "$n.checkedWage"
      ]
    },
    {
      "id": "shareDenom",
      "op": "math.mul",
      "args": [
        "$n.safeWageDenom",
        "$p.payDivisorScaled"
      ]
    },
    {
      "id": "shareNum",
      "op": "math.mul",
      "args": [
        "$n.wageQuarterNum",
        "$n.totalPts200"
      ]
    },
    {
      "id": "rawShareTenths",
      "op": "math.mulDivRound",
      "args": [
        "$n.shareNum",
        {
          "int": "1000"
        },
        "$n.shareDenom"
      ],
      "rounding": "HALF_UP"
    },
    {
      "id": "wageShareTenthsPct",
      "op": "logic.if",
      "args": [
        "$n.isWageZero",
        {
          "int": "0"
        },
        "$n.rawShareTenths"
      ]
    }
  ],
  "outputs": [
    {
      "id": "effectiveSchedule",
      "ref": "$n.effectiveSchedule",
      "type": "text"
    },
    {
      "id": "effectiveWageIdr",
      "ref": "$n.effectiveWageIdr",
      "type": "money"
    },
    {
      "id": "hourlyIdr",
      "ref": "$n.hourlyIdr",
      "type": "money"
    },
    {
      "id": "multSumMilli",
      "ref": "$n.multSumMilli",
      "type": "integer",
      "scale": 3,
      "unit": "x"
    },
    {
      "id": "overtimePayIdr",
      "ref": "$n.overtimePayIdr",
      "type": "money"
    },
    {
      "id": "wageShareTenthsPct",
      "ref": "$n.wageShareTenthsPct",
      "type": "integer",
      "scale": 1,
      "unit": "%"
    },
    {
      "id": "statutoryDailyCap",
      "ref": "$n.statutoryDailyCap",
      "type": "integer",
      "unit": "h"
    },
    {
      "id": "overCap",
      "ref": "$n.overCap",
      "type": "boolean"
    },
    {
      "id": "tier1HoursHund",
      "ref": "$n.tier1HoursHund",
      "type": "integer",
      "scale": 2,
      "unit": "h"
    },
    {
      "id": "tier2HoursHund",
      "ref": "$n.tier2HoursHund",
      "type": "integer",
      "scale": 2,
      "unit": "h"
    },
    {
      "id": "tier3HoursHund",
      "ref": "$n.tier3HoursHund",
      "type": "integer",
      "scale": 2,
      "unit": "h"
    },
    {
      "id": "tier1PtsMilli",
      "ref": "$n.tier1PtsMilli",
      "type": "integer",
      "scale": 3,
      "unit": "x"
    },
    {
      "id": "tier2PtsMilli",
      "ref": "$n.tier2PtsMilli",
      "type": "integer",
      "scale": 3,
      "unit": "x"
    },
    {
      "id": "tier3PtsMilli",
      "ref": "$n.tier3PtsMilli",
      "type": "integer",
      "scale": 3,
      "unit": "x"
    },
    {
      "id": "tier1AmountIdr",
      "ref": "$n.tier1AmountIdr",
      "type": "money"
    },
    {
      "id": "tier2AmountIdr",
      "ref": "$n.tier2AmountIdr",
      "type": "money"
    },
    {
      "id": "tier3AmountIdr",
      "ref": "$n.tier3AmountIdr",
      "type": "money"
    }
  ],
  "layout": {
    "blocks": [
      {
        "type": "header"
      },
      {
        "type": "kpi",
        "refs": [
          "overtimePayIdr",
          "hourlyIdr",
          "multSumMilli"
        ]
      },
      {
        "type": "quickInputs"
      },
      {
        "type": "chart"
      },
      {
        "type": "breakdown"
      },
      {
        "type": "actions"
      },
      {
        "type": "sources"
      }
    ],
    "mobileTabs": [
      "result",
      "input",
      "detail"
    ]
  },
  "privacy": {
    "storage": "optIn",
    "share": "none",
    "shareFields": [],
    "allowSensitiveShare": false
  },
  "oracles": {
    "manifest": "tools/oracles/index.json",
    "required": [
      "LAW-SPEC-CASE-1-WD-2H",
      "LAW-SPEC-CASE-2-WD-4H",
      "LAW-SPEC-CASE-3-HOL5-10H",
      "LAW-SPEC-CASE-4-HOL6-9H",
      "LAW-SPEC-CASE-5-WD-1H",
      "PP35-SHORTEST-8H-FORCES-6DAY",
      "PP35-PASAL32-75PCT-WD-2H",
      "PP35-TAX-ID-LAW-3H-55K",
      "PP35-ZERO-WAGE-GUARD",
      "PP35-HALF-UP-EXACT-TIE",
      "PP35-FLOAT-HALF-TIE-501"
    ]
  },
  "acceptance": {
    "capabilities": [
      "amount",
      "boundary",
      "field"
    ],
    "print": false,
    "offline": true
  }
});
  if (typeof module !== 'undefined' && module.exports) {
    module.exports = descriptor;
  } else {
    root.CalculatorDescriptor = descriptor;
  }
})(typeof globalThis !== 'undefined' ? globalThis : (typeof self !== 'undefined' ? self : this));
