const ALCHEMY_TABLE_BONUS = [
  3.00, 3.15, 3.30, 3.45, 3.63, 3.81, 3.99, 4.20, 4.41, 4.62,
  4.83, 5.07, 5.31, 5.55, 5.82, 6.09, 6.39, 6.69, 6.99, 7.29, 7.59
];

const LEVEL_MULT = [
  12 / 12, 10 / 12, 9 / 12,
  8 / 12, 8 / 12, 8 / 12,
  7 / 12, 7 / 12, 7 / 12, 7 / 12,
  6 / 12, 6 / 12, 6 / 12, 6 / 12, 6 / 12, 6 / 12, 6 / 12, 6 / 12, 6 / 12, 6 / 12
];

const LEVEL_MULT_LABELS = [
  '12/12', '10/12', '9/12',
  '8/12', '8/12', '8/12',
  '7/12', '7/12', '7/12', '7/12',
  '6/12', '6/12', '6/12', '6/12', '6/12', '6/12', '6/12', '6/12', '6/12', '6/12'
];

const CONSUMPTION_TYPES = {
  '石': { itemLvHint: 1, items: [{ item: '石', count: 4 }, { item: '金币', count: 15 }] },
  '青铜': { itemLvHint: 10, items: [{ item: '青铜', count: 5 }, { item: '金币', count: 35 }] },
  '黑铁': { itemLvHint: 20, items: [{ item: '黑铁', count: 6 }, { item: '金币', count: 60 }] },
  '秘银': { itemLvHint: 35, items: [{ item: '秘银', count: 7 }, { item: '金币', count: 100 }] },
  '精金': { itemLvHint: 50, items: [{ item: '精金', count: 8 }, { item: '金币', count: 200 }] },
  '奥钢': { itemLvHint: 65, items: [{ item: '奥钢', count: 9 }, { item: '金币', count: 450 }] },
  '风蚀': { itemLvHint: 70, items: [{ item: '魔纹布', count: 9 }, { item: '风蚀精华', count: 50 }, { item: '金币', count: 250 }] }
};

const OUTPUT_DROPS = {
  '石': [{ item: '箱子(一级)', probabilityPct: 0.08 }, { item: '心得', probabilityPct: 10 }],
  '青铜': [{ item: '箱子(一级)', probabilityPct: 0.09 }, { item: '心得', probabilityPct: 11 }],
  '黑铁': [{ item: '箱子(一级)', probabilityPct: 0.1 }, { item: '心得', probabilityPct: 12 }],
  '秘银': [{ item: '箱子(二级)', probabilityPct: 0.055 }, { item: '心得', probabilityPct: 13.5 }],
  '精金': [{ item: '箱子(二级)', probabilityPct: 0.065 }, { item: '心得', probabilityPct: 15 }],
  '奥钢': [{ item: '箱子(二级)', probabilityPct: 0.075 }, { item: '心得', probabilityPct: 16.5 }],
  '风蚀': [{ item: '箱子(二级)', probabilityPct: 0.08 }, { item: '心得', probabilityPct: 16.5 }]
};

const FORMAT_MODES = [
  { id: 'smart', label: '智能简写' },
  { id: 'kmb', label: 'k·m·b' },
  { id: 'exact', label: '精确' }
];

const DEFAULT_ITEM_PRICES = {
  '奥钢': 1100
};
