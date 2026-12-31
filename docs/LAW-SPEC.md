# LAW-SPEC: Indonesia Statutory Overtime Pay (`id-lembur-calc`)

## 1. Metadata & Effective Window
- **App Slug**: `id-lembur-calc`
- **Jurisdiction**: Indonesia (ID)
- **Statute / Scheme**: Peraturan Pemerintah (PP) No. 35 Tahun 2021 (Pasal 31–32) — Statutory 1/173 Hourly Wage Base & Overtime Multipliers (1.5×, 2×, 3×, 4×)
- **Active Law Window**: `2021-02-02` to `2026-12-31`
- **Review Due (`reviewDue`)**: `2027-01-01`
- **Currency & Rounding**: IDR (Rp); hourly base and overtime totals rounded to nearest integer rupiah.
- **R0 Status**: `R0-VERIFIED`

## 2. Official Primary Sources
| ID | Authority | Document / Page | Official URL |
|---|---|---|---|
| S1 | Kementerian Ketenagakerjaan (JDIH Kemnaker) | PP Nomor 35 Tahun 2021 (Perhitungan Upah Kerja Lembur Pasal 31–32: 1/173, 1,5x/2x/3x/4x) | https://jdih.kemnaker.go.id/katalog-1748-Peraturan%20Pemerintah.html |
| S2 | JDIH BPK RI | Peraturan Pemerintah Nomor 35 Tahun 2021 tentang PKWT, Alih Daya, Waktu Kerja dan Waktu Istirahat, dan PHK | https://peraturan.bpk.go.id/Details/161904/pp-no-35-tahun-2021 |

## 3. Statutory Parameters, Rules & Exact Formula

### 3.1 Input Fields & Cross-Field Guards
| Field | Type | Range / Enum | Default | Guard / Validation Rule |
|---|---|---|---|---|
| `monthlyWageIdr` | number | `>= 0` | `4325000` | Monthly wage base (basic salary + fixed allowances; 75% of total wage if non-fixed allowances exceed 25%). |
| `dayType` | enum | `weekday` \| `holiday` | `weekday` | `weekday` = normal working day; `holiday` = weekly rest day or official public holiday. |
| `workWeekDays` | enum | `5` \| `6` | `5` | 5-day (40h/wk, 8h/d) or 6-day (40h/wk, 7h/d) schedule (determines holiday tier thresholds). |
| `hours` | number | `>= 0` | `2` | Overtime hours worked (statutory max 4h/day and 18h/week on weekdays). |

### 3.2 Core Statutory Constants (PP 35/2021 Pasal 31–32)
1. **Hourly Wage Divisor**: **`1 / 173 × monthlyWageIdr`** (S1, S2).
2. **Weekday Overtime Multipliers**: Hour 1 = **`1.5×`**; Hour 2+ = **`2.0×`**.
3. **Weekly Rest / Public Holiday Multipliers**:
   - **5-Day Workweek**: Hours 1–8 = **`2.0×`**, Hour 9 = **`3.0×`**, Hours 10–12 = **`4.0×`**.
   - **6-Day Workweek**: Hours 1–7 = **`2.0×`**, Hour 8 = **`3.0×`**, Hours 9–11 = **`4.0×`** (shortest workday holiday: 1–5 = 2×, 6 = 3×, 7–9 = 4×).

### 3.3 Exact Calculation Algorithm
```text
hourly = monthlyWageIdr / 173
if dayType == 'weekday':
  multSum = min(hours, 1) * 1.5 + max(0, hours - 1) * 2.0
elif workWeekDays == 5:
  multSum = min(hours, 8) * 2.0 + max(0, min(hours, 9) - 8) * 3.0 + max(0, hours - 9) * 4.0
else:
  multSum = min(hours, 7) * 2.0 + max(0, min(hours, 8) - 7) * 3.0 + max(0, hours - 8) * 4.0
overtimePayIdr = round0(hourly * multSum)
```

## 4. Independent Ground-Truth Spot Checks (5 Cases)
1. **Case 1 (Weekday 2h @ Rp 4,325,000 -> hourly Rp 25k × 3.5 = Rp 87,500)**: `monthlyWageIdr=4325000, dayType=weekday, hours=2, hourlyIdr=25000, multSum=3.5, overtimePayIdr=87500` (S1).
2. **Case 2 (Weekday 4h @ Rp 4,325,000 -> 7.5× = Rp 187,500)**: `monthlyWageIdr=4325000, dayType=weekday, hours=4, hourlyIdr=25000, multSum=7.5, overtimePayIdr=187500` (S1).
3. **Case 3 (5-day Holiday 10h @ Rp 4,325,000 -> 23× = Rp 575,000)**: `monthlyWageIdr=4325000, dayType=holiday, workWeekDays=5, hours=10, hourlyIdr=25000, multSum=23, overtimePayIdr=575000` (S1).
4. **Case 4 (6-day Holiday 9h @ Rp 4,325,000 -> 21× = Rp 525,000)**: `monthlyWageIdr=4325000, dayType=holiday, workWeekDays=6, hours=9, hourlyIdr=25000, multSum=21, overtimePayIdr=525000` (S1).
5. **Case 5 (Weekday 1h @ Rp 8,650,000 -> 1.5× = Rp 75,000)**: `monthlyWageIdr=8650000, dayType=weekday, hours=1, hourlyIdr=50000, multSum=1.5, overtimePayIdr=75000` (S2).

## 5. Uncertainties & Open Questions
- None.

## 6. Change Verification Gate Log
| Date | Verified By | Status | Summary | Sources Checked |
|---|---|---|---|---|
| 2026-12-31 | codex-law-backfill | `verified-enacted-in-force` | Verified PP 35/2021 Art. 31–32 1/173 hourly divisor and weekday/5-day/6-day holiday overtime multipliers across 5 independent spot checks before runtime audit. | S1, S2 |
| 2026-12-31 | r0-auditor-p2t1b3 | `verified-enacted-in-force` | Independent read-only audit vs `calc.js`: 1/173 divisor, 75% wage basis option, weekday 1.5x/2x, and 5-day/6-day/shortest-day holiday multipliers all match PP 35/2021. | S1, S2 |
