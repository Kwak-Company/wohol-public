// Specified work 지정 지역 우편번호 표(Table 1~4).
// 원본: docs/sources/snapshots/specified-work-postcodes-2026-12-06.md
// (공식 페이지 "Last updated: 4 November 2026"를 2026-12-06 브라우저로 옮긴 사본)
// 셀 문자열은 사본을 그대로 옮겼다. "a to b"는 양 끝을 포함한다.
// 산불(Table 5)·자연재해(Table 6) 지역 표는 넣지 않는다(PRD 8절 결정 1).
//
// Next 빌드와 `node --test`(타입 제거 실행)가 함께 쓰므로 Next 전용 기능이나 경로 별칭(@/)을 쓰지 않는다.

export type StateCode = 'NSW' | 'VIC' | 'QLD' | 'SA' | 'TAS' | 'WA' | 'NT' | 'NORFOLK';

/** 한 표의 한 행. `postcodes`가 'ALL'이면 그 주(지역) 전체가 인정된다. */
export interface PostcodeRow {
  state: StateCode;
  /** 공식 표의 셀 문자열 그대로. 'ALL'은 "All postcodes in ... are eligible". */
  postcodes: string | 'ALL';
}

export type AreaTableId = 'remote-1' | 'remote-2' | 'northern-3' | 'regional-4';

export interface AreaTable {
  id: AreaTableId;
  /** 공식 표 이름 */
  title: string;
  /** 사용자 화면용 이름 */
  label: string;
  note: string;
  sourceId: 'specified-work';
  rows: PostcodeRow[];
}

export const POSTCODE_SNAPSHOT = {
  path: 'docs/sources/snapshots/specified-work-postcodes-2026-12-06.md',
  pageUpdated: '2026-11-04',
  checkedOn: '2026-12-06',
} as const;

export const AREA_TABLES: Record<AreaTableId, AreaTable> = {
  'remote-1': {
    id: 'remote-1',
    title: 'Table 1: Remote and Very Remote Australia',
    label: '원격지',
    note: '관광·숙박 업무. 2021-06-22 이후 일한 것, 2022-03-05 이후 신청한 세컨·써드 비자에 인정.',
    sourceId: 'specified-work',
    rows: [
      {
        state: 'NSW',
        postcodes:
          '2356, 2386, 2387, 2396, 2405, 2406, 2672, 2675, 2825, 2826, 2829, 2832 to 2836, 2838 to 2840, 2873, 2878, 2879, 2898, 2899',
      },
      { state: 'NT', postcodes: 'ALL' },
      {
        state: 'QLD',
        postcodes:
          '4025, 4183, 4417 to 4420, 4422, 4423, 4426 to 4428, 4454, 4461, 4462, 4465, 4467, 4468, 4470, 4474, 4475, 4477 to 4482, 4486 to 4494, 4496, 4497, 4680, 4694, 4695, 4697, 4699 to 4707, 4709 to 4714, 4717, 4720 to 4728, 4730 to 4733, 4735 to 4746, 4750, 4751, 4753, 4754, 4756, 4757, 4798 to 4812, 4814 to 4825, 4828 to 4830, 4849, 4850, 4852, 4854 to 4856, 4858 to 4861, 4865, 4868 to 4888, 4890 to 4892, 4895',
      },
      { state: 'VIC', postcodes: '3424, 3506, 3509, 3512, 3889 to 3892' },
      {
        state: 'SA',
        postcodes:
          '5220 to 5223, 5302 to 5304, 5440, 5576, 5577, 5582, 5583, 5602 to 5607, 5611, 5630 to 5633, 5640 to 5642, 5650 to 5655, 5660, 5661, 5670, 5671, 5680, 5690, 5713, 5715, 5717, 5719, 5720, 5722 to 5725, 5730 to 5734',
      },
      { state: 'TAS', postcodes: '7139, 7255 to 7257, 7466 to 7470' },
      {
        state: 'WA',
        postcodes:
          '6161, 6335 to 6338, 6341, 6343, 6346, 6348, 6350 to 6353, 6355 to 6359, 6361, 6363, 6365, 6367 to 6369, 6373, 6375, 6385, 6386, 6418 to 6429, 6431, 6434, 6436 to 6438, 6440, 6443, 6445 to 6448, 6450, 6452, 6466 to 6468, 6470, 6472, 6473, 6475 to 6477, 6479, 6480, 6484, 6487 to 6490, 6515, 6517 to 6519, 6536, 6605, 6606, 6608, 6609, 6612 to 6614, 6616, 6620, 6623, 6625, 6627, 6628, 6630 to 6632, 6635, 6638 to 6640, 6731, 6733, 6798, 6799',
      },
    ],
  },
  'remote-2': {
    id: 'remote-2',
    title: 'Table 2: Remote and Very Remote Australia',
    label: '원격지',
    note: '관광·숙박 업무. 2021-06-22 이후 일한 것, 2022-07-01 이후 신청한 세컨·써드 비자에 인정.',
    sourceId: 'specified-work',
    rows: [
      { state: 'QLD', postcodes: '4406, 4416, 4498' },
      { state: 'TAS', postcodes: '7215' },
    ],
  },
  'northern-3': {
    id: 'northern-3',
    title: 'Table 3: Northern Australia',
    label: '북부',
    note: '관광·숙박 업무. 2021-06-22 이후 일한 것, 2022-03-05 이후 신청한 세컨·써드 비자에 인정.',
    sourceId: 'specified-work',
    rows: [
      {
        state: 'QLD',
        postcodes:
          '4472, 4478, 4481, 4482, 4680, 4694, 4695, 4697, 4699 to 4707, 4709 to 4714, 4717, 4720 to 4728, 4730 to 4733, 4735 to 4746, 4750, 4751, 4753, 4754, 4756, 4757, 4798 to 4812, 4814 to 4825, 4828 to 4830, 4849, 4850, 4852, 4854 to 4856, 4858 to 4861, 4865, 4868 to 4888, 4890 to 4892, 4895',
      },
      {
        state: 'WA',
        postcodes:
          '0872, 6537, 6642, 6646, 6701, 6705, 6707, 6710 to 6714, 6716, 6718, 6720 to 6722, 6725, 6726, 6728, 6740, 6743, 6751, 6753, 6754, 6758, 6760, 6762, 6765, 6770',
      },
      { state: 'NT', postcodes: 'ALL' },
    ],
  },
  'regional-4': {
    id: 'regional-4',
    title: 'Table 4: Regional Australia',
    label: '지방',
    note: '지방 지역에서 한 specified work를 세컨·써드 비자에 인정.',
    sourceId: 'specified-work',
    rows: [
      {
        state: 'NSW',
        postcodes:
          '2311 to 2312, 2328 to 2411, 2420 to 2490, 2536 to 2551, 2575 to 2594, 2618 to 2739, 2787 to 2898',
      },
      {
        state: 'VIC',
        postcodes:
          '3139, 3211 to 3334, 3340 to 3424, 3430 to 3649, 3658 to 3749, 3753, 3756, 3758, 3762, 3764, 3778 to 3781, 3783, 3797, 3799, 3810 to 3909, 3921 to 3925, 3945 to 3974, 3979, 3981 to 3996',
      },
      {
        state: 'QLD',
        postcodes:
          '4124 to 4125, 4133, 4211, 4270 to 4272, 4275, 4280, 4285, 4287, 4307 to 4499, 4510, 4512, 4515 to 4519, 4522 to 4899',
      },
      { state: 'SA', postcodes: 'ALL' },
      { state: 'TAS', postcodes: 'ALL' },
      {
        state: 'WA',
        postcodes:
          '6041 to 6044, 6055 to 6056, 6069, 6076, 6083 to 6084, 6111, 6121 to 6126, 6200 to 6799',
      },
      { state: 'NT', postcodes: 'ALL' },
      { state: 'NORFOLK', postcodes: 'ALL' },
    ],
  },
};

/**
 * 주 전체 인정 행(SA, TAS, NT)을 판정하려면 우편번호가 어느 주인지 알아야 한다.
 * 공식 표에는 주별 우편번호 범위가 없으므로 아래 첫 자리 관례를 쓴다(가정, 공식 출처 미확인).
 * 노퍽섬(Norfolk Island)은 사본에 우편번호가 없어 추측하지 않는다. 대신 불인정 판정에 안내를 붙인다.
 */
export const STATE_BY_PREFIX_ASSUMPTION: { state: StateCode; prefixes: string[] }[] = [
  { state: 'NT', prefixes: ['08', '09'] },
  { state: 'SA', prefixes: ['5'] },
  { state: 'TAS', prefixes: ['7'] },
];

export type PostcodeRange = readonly [number, number];

/** 셀 문자열("4417 to 4420, 4422")을 양 끝 포함 범위 목록으로 바꾼다. */
export function parsePostcodeCell(cell: string): PostcodeRange[] {
  return cell.split(',').map((part) => {
    const text = part.trim();
    const match = /^(\d{4})(?:\s+to\s+(\d{4}))?$/.exec(text);
    if (!match) throw new Error(`우편번호 셀을 읽을 수 없다: "${text}"`);
    const from = Number(match[1]);
    const to = match[2] ? Number(match[2]) : from;
    if (to < from) throw new Error(`우편번호 범위가 거꾸로다: "${text}"`);
    return [from, to] as const;
  });
}

/** 4자리 우편번호 문자열이면 true */
export function isPostcode(value: string): boolean {
  return /^\d{4}$/.test(value);
}

/** 첫 자리 관례로 주를 추정한다. 주 전체 인정 행 판정에만 쓴다. */
export function inferStateByPrefix(postcode: string): StateCode | null {
  for (const { state, prefixes } of STATE_BY_PREFIX_ASSUMPTION) {
    if (prefixes.some((prefix) => postcode.startsWith(prefix))) return state;
  }
  return null;
}

export interface TableMatch {
  tableId: AreaTableId;
  state: StateCode;
  /** 'range'는 표의 범위·개별 번호와 일치, 'state'는 주 전체 인정 행과 일치 */
  by: 'range' | 'state';
}

const parsedRows = new Map<AreaTableId, { state: StateCode; ranges: PostcodeRange[] | 'ALL' }[]>();

function rowsOf(tableId: AreaTableId) {
  let rows = parsedRows.get(tableId);
  if (!rows) {
    rows = AREA_TABLES[tableId].rows.map((row) => ({
      state: row.state,
      ranges: row.postcodes === 'ALL' ? ('ALL' as const) : parsePostcodeCell(row.postcodes),
    }));
    parsedRows.set(tableId, rows);
  }
  return rows;
}

/** 우편번호가 표에 있으면 일치한 행을 돌려준다. 없으면 null. */
export function matchTable(tableId: AreaTableId, postcode: string): TableMatch | null {
  if (!isPostcode(postcode)) return null;
  const value = Number(postcode);
  const rows = rowsOf(tableId);
  for (const row of rows) {
    if (row.ranges === 'ALL') continue;
    if (row.ranges.some(([from, to]) => value >= from && value <= to)) {
      return { tableId, state: row.state, by: 'range' };
    }
  }
  const state = inferStateByPrefix(postcode);
  if (state && rows.some((row) => row.ranges === 'ALL' && row.state === state)) {
    return { tableId, state, by: 'state' };
  }
  return null;
}
