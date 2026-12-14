const STORAGE_KEY = 'inf_adv_alchemy_sim_v1';

const DEFAULT_STATE = {
  userLv: 85,
  itemLv: 65,
  tableLv: 10,
  tableBonus: ALCHEMY_TABLE_BONUS[10],
  bonusCustom: false,
  toLv: 12,
  protEnabled: false,
  onlyAboveSave: true,
  saveLv: 10,
  consumeType: '奥钢',
  extraMult: 100,
  prices: buildDefaultPrices(),
  outputPrices: buildDefaultOutputPrices(),
  fmtMode: 'smart', // 'smart' | 'kmb' | 'exact'
  pinned: true,
  compactHud: false,
  collapsed: {
    params: false,
    strategy: false,
    cost: false,
    results: false,
    probs: false,
    details: true,
    compare: true
  }
};

function loadState() {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) return structuredCloneCompat(DEFAULT_STATE);
    const parsed = JSON.parse(raw);
    const merged = structuredCloneCompat(DEFAULT_STATE);
    if (typeof parsed.userLv === 'number') merged.userLv = clamp(Math.round(parsed.userLv), 1, 200);
    if (typeof parsed.itemLv === 'number') merged.itemLv = clamp(Math.round(parsed.itemLv), 1, 70);
    if (typeof parsed.tableLv === 'number') merged.tableLv = clamp(Math.round(parsed.tableLv), 0, 20);
    if (typeof parsed.bonusCustom === 'boolean') merged.bonusCustom = parsed.bonusCustom;
    if (typeof parsed.tableBonus === 'number') merged.tableBonus = clamp(parsed.tableBonus, 0, 15);
    if (!merged.bonusCustom) merged.tableBonus = ALCHEMY_TABLE_BONUS[merged.tableLv];
    if (typeof parsed.toLv === 'number') merged.toLv = clamp(Math.round(parsed.toLv), 1, 20);
    if (typeof parsed.protEnabled === 'boolean') merged.protEnabled = parsed.protEnabled;
    if (typeof parsed.onlyAboveSave === 'boolean') merged.onlyAboveSave = parsed.onlyAboveSave;
    if (typeof parsed.saveLv === 'number') merged.saveLv = clamp(Math.round(parsed.saveLv), 1, 19);
    if (CONSUMPTION_TYPES[parsed.consumeType]) merged.consumeType = parsed.consumeType;
    if (typeof parsed.extraMult === 'number') merged.extraMult = clamp(Math.round(parsed.extraMult), 50, 150);
    if (parsed.prices && typeof parsed.prices === 'object') {
      for (const k of Object.keys(merged.prices)) {
        if (typeof parsed.prices[k] === 'number' && parsed.prices[k] >= 0) {
          merged.prices[k] = parsed.prices[k];
        }
      }
    }
    if (parsed.outputPrices && typeof parsed.outputPrices === 'object') {
      for (const k of Object.keys(merged.outputPrices)) {
        if (typeof parsed.outputPrices[k] === 'number' && parsed.outputPrices[k] >= 0) {
          merged.outputPrices[k] = parsed.outputPrices[k];
        }
      }
    }
    if (FORMAT_MODES.some(m => m.id === parsed.fmtMode)) merged.fmtMode = parsed.fmtMode;
    if (typeof parsed.pinned === 'boolean') merged.pinned = parsed.pinned;
    if (typeof parsed.compactHud === 'boolean') merged.compactHud = parsed.compactHud;
    if (parsed.collapsed && typeof parsed.collapsed === 'object') {
      for (const k of Object.keys(merged.collapsed)) {
        if (typeof parsed.collapsed[k] === 'boolean') merged.collapsed[k] = parsed.collapsed[k];
      }
    }
    return merged;
  } catch (_) {
    return structuredCloneCompat(DEFAULT_STATE);
  }
}

function structuredCloneCompat(obj) {
  return JSON.parse(JSON.stringify(obj));
}

let state = loadState();

function saveState() {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
  } catch (_) {
    // Ignore storage quota errors
  }
}

// ===== Number Formatting =====
function formatNum(val, mode) {
  const fmt = mode || state.fmtMode;
  if (!isFinite(val)) return '∞';
  if (val < 0) return '-' + formatNum(-val, fmt);
  if (val === 0) return '0';

  if (fmt === 'exact') {
    if (val >= 1000) {
      return val.toLocaleString('zh-CN', { maximumFractionDigits: 2 });
    }
    return Number(val.toFixed(2)).toLocaleString('zh-CN', { maximumFractionDigits: 2 });
  }

  if (fmt === 'kmb') {
    const units = [
      { v: 1e9, s: 'b' },
      { v: 1e6, s: 'm' },
      { v: 1e3, s: 'k' }
    ];
    for (const u of units) {
      if (val >= u.v) {
        const x = val / u.v;
        const d = x >= 100 ? 0 : x >= 10 ? 1 : 2;
        return x.toFixed(d).replace(/\.0+$/, '').replace(/(\.\d*?)0+$/, '$1') + u.s;
      }
    }
    const d = val >= 100 ? 0 : val >= 10 ? 1 : 2;
    return val.toFixed(d).replace(/\.0+$/, '').replace(/(\.\d*?)0+$/, '$1');
  }

  // smart mode: readable Chinese/short notation
  if (val >= 1e8) {
    const x = val / 1e8;
    const d = x >= 100 ? 0 : x >= 10 ? 1 : 2;
    return x.toFixed(d).replace(/\.0+$/, '').replace(/(\.\d*?)0+$/, '$1') + ' 亿';
  }
  if (val >= 1e4) {
    const x = val / 1e4;
    const d = x >= 100 ? 0 : x >= 10 ? 1 : 2;
    return x.toFixed(d).replace(/\.0+$/, '').replace(/(\.\d*?)0+$/, '$1') + ' 万';
  }
  if (val >= 1000) {
    return Math.round(val).toLocaleString('zh-CN');
  }
  const d = val >= 100 ? 1 : 2;
  return val.toFixed(d).replace(/\.0+$/, '').replace(/(\.\d*?)0+$/, '$1');
}

function formatPerAttempt(val) {
  return Number(val.toFixed(2)).toString();
}

// ===== DOM References =====
const el = {
  pinnedHud: document.getElementById('pinnedHud'),
  btnPinHud: document.getElementById('btnPinHud'),
  btnCompactHud: document.getElementById('btnCompactHud'),
  fmtSwitch: document.getElementById('fmtSwitch'),
  btnToggleAll: document.getElementById('btnToggleAll'),
  btnReset: document.getElementById('btnReset'),
  hudStrategyBadge: document.getElementById('hudStrategyBadge'),
  hudLvDiff: document.getElementById('hudLvDiff'),
  hudKpiStrategy: document.getElementById('hudKpiStrategy'),
  hudKpiRates: document.getElementById('hudKpiRates'),
  hudTriesTag: document.getElementById('hudTriesTag'),
  hudKpiTries: document.getElementById('hudKpiTries'),
  hudKpiTriesSub: document.getElementById('hudKpiTriesSub'),
  hudProtTag: document.getElementById('hudProtTag'),
  hudKpiProt: document.getElementById('hudKpiProt'),
  hudKpiProtSub: document.getElementById('hudKpiProtSub'),
  hudKpiCost: document.getElementById('hudKpiCost'),
  hudKpiCostSub: document.getElementById('hudKpiCostSub'),

  userLvRange: document.getElementById('userLvRange'),
  userLvNum: document.getElementById('userLvNum'),
  itemLvRange: document.getElementById('itemLvRange'),
  itemLvNum: document.getElementById('itemLvNum'),
  itemLvChips: document.getElementById('itemLvChips'),
  tableLvRange: document.getElementById('tableLvRange'),
  tableLvNum: document.getElementById('tableLvNum'),
  tableBonusRange: document.getElementById('tableBonusRange'),
  tableBonusNum: document.getElementById('tableBonusNum'),
  bonusLinkBadge: document.getElementById('bonusLinkBadge'),
  btnRestoreBonus: document.getElementById('btnRestoreBonus'),
  baseRateBar: document.getElementById('baseRateBar'),
  lvDiffText: document.getElementById('lvDiffText'),
  baseProbText: document.getElementById('baseProbText'),

  toLvRange: document.getElementById('toLvRange'),
  toLvNum: document.getElementById('toLvNum'),
  protEnable: document.getElementById('protEnable'),
  onlyAboveSave: document.getElementById('onlyAboveSave'),
  onlyAboveSaveDesc: document.getElementById('onlyAboveSaveDesc'),
  saveControlWrap: document.getElementById('saveControlWrap'),
  saveLvRange: document.getElementById('saveLvRange'),
  saveLvNum: document.getElementById('saveLvNum'),
  saveHintText: document.getElementById('saveHintText'),
  segVisualBar: document.getElementById('segVisualBar'),
  segUnprot: document.getElementById('segUnprot'),
  segProt: document.getElementById('segProt'),
  protWarnBar: document.getElementById('protWarnBar'),

  consumeType: document.getElementById('consumeType'),
  baseRecipePill: document.getElementById('baseRecipePill'),
  extraMultRange: document.getElementById('extraMultRange'),
  extraMultNum: document.getElementById('extraMultNum'),
  effRecipeText: document.getElementById('effRecipeText'),
  dynamicPriceInputs: document.getElementById('dynamicPriceInputs'),
  dynamicOutputPriceInputs: document.getElementById('dynamicOutputPriceInputs'),

  sumParams: document.getElementById('sumParams'),
  sumStrategy: document.getElementById('sumStrategy'),
  sumCost: document.getElementById('sumCost'),
  sumResults: document.getElementById('sumResults'),
  sumProbs: document.getElementById('sumProbs'),
  sumDetails: document.getElementById('sumDetails'),
  sumCompare: document.getElementById('sumCompare'),

  triesMetricsGrid: document.getElementById('triesMetricsGrid'),
  consumptionList: document.getElementById('consumptionList'),
  outputDropList: document.getElementById('outputDropList'),
  costBreakdown: document.getElementById('costBreakdown'),
  probGrid: document.getElementById('probGrid'),
  detailTbody: document.getElementById('detailTbody'),
  compareTbody: document.getElementById('compareTbody'),
  compareNote: document.getElementById('compareNote')
};

// ===== Dynamic Price Inputs Rendering =====
function renderDynamicPrices() {
  const recipe = CONSUMPTION_TYPES[state.consumeType].items;
  const nonGoldItems = recipe.filter(x => x.item !== '金币');
  let html = '';

  for (const entry of nonGoldItems) {
    const val = state.prices[entry.item] ?? 0;
    html += `
      <div class="price-row">
        <label for="priceInput_${entry.item}">
          <span>${entry.item} 单价</span>
          <span class="unit-hint">(金币/个)</span>
        </label>
        <input type="number" class="dyn-price-input" data-price-key="${entry.item}" id="priceInput_${entry.item}" min="0" step="1" value="${val}">
      </div>
    `;
  }

  if (state.protEnabled) {
    const protVal = state.prices.__prot__ ?? 0;
    html += `
      <div class="price-row">
        <label for="priceInput___prot__">
          <span class="emerald">保护素材 单价</span>
          <span class="unit-hint">(选填，金币/个)</span>
        </label>
        <input type="number" class="dyn-price-input" data-price-key="__prot__" id="priceInput___prot__" min="0" step="1" placeholder="选填，算含保护总成本" value="${protVal > 0 ? protVal : ''}">
      </div>
    `;
  }

  el.dynamicPriceInputs.innerHTML = html;
  el.dynamicPriceInputs.querySelectorAll('.dyn-price-input').forEach(input => {
    input.addEventListener('input', () => {
      const key = input.dataset.priceKey;
      const parsed = parseFloat(input.value);
      state.prices[key] = isNaN(parsed) || parsed < 0 ? 0 : parsed;
      saveState();
      recalcAndRender();
    });
  });

  const drops = OUTPUT_DROPS[state.consumeType] || [];
  let outHtml = '';
  for (const entry of drops) {
    const val = state.outputPrices[entry.item] ?? 0;
    outHtml += `
      <div class="price-row">
        <label for="outPriceInput_${entry.item}">
          <span class="sky">${entry.item} 单价</span>
          <span class="unit-hint">(${entry.probabilityPct}%/次)</span>
        </label>
        <input type="number" class="dyn-out-price-input" data-out-key="${entry.item}" id="outPriceInput_${entry.item}" min="0" step="1" placeholder="选填，抵扣总成本" value="${val > 0 ? val : ''}">
      </div>
    `;
  }
  el.dynamicOutputPriceInputs.innerHTML = outHtml;
  el.dynamicOutputPriceInputs.querySelectorAll('.dyn-out-price-input').forEach(input => {
    input.addEventListener('input', () => {
      const key = input.dataset.outKey;
      const parsed = parseFloat(input.value);
      state.outputPrices[key] = isNaN(parsed) || parsed < 0 ? 0 : parsed;
      saveState();
      recalcAndRender();
    });
  });
}

// ===== Sync Inputs with State =====
function syncInputsFromState() {
  el.userLvRange.value = state.userLv;
  el.userLvNum.value = state.userLv;
  el.itemLvRange.value = state.itemLv;
  el.itemLvNum.value = state.itemLv;
  el.tableLvRange.value = state.tableLv;
  el.tableLvNum.value = state.tableLv;
  el.tableBonusRange.value = state.tableBonus.toFixed(2);
  el.tableBonusNum.value = state.tableBonus.toFixed(2);

  if (state.bonusCustom) {
    el.bonusLinkBadge.textContent = '自定义';
    el.bonusLinkBadge.className = 'badge-tag badge-custom';
    el.btnRestoreBonus.classList.remove('hidden');
  } else {
    el.bonusLinkBadge.textContent = '联动';
    el.bonusLinkBadge.className = 'badge-tag badge-linked';
    el.btnRestoreBonus.classList.add('hidden');
  }

  el.itemLvChips.querySelectorAll('.chip').forEach(ch => {
    ch.classList.toggle('active', Number(ch.dataset.itemlv) === state.itemLv);
  });

  el.toLvRange.value = state.toLv;
  el.toLvNum.value = state.toLv;
  el.protEnable.checked = state.protEnabled;
  el.onlyAboveSave.checked = state.onlyAboveSave;
  el.onlyAboveSaveDesc.textContent = state.onlyAboveSave
    ? '仅等级 ≥ save 时使用保护，跌出后失败归零'
    : '首次到达 save 后，后续所有强化(+1起)均用保护';
  el.saveControlWrap.classList.toggle('hidden', !state.protEnabled);
  el.saveLvRange.value = state.saveLv;
  el.saveLvNum.value = state.saveLv;

  el.consumeType.value = state.consumeType;
  el.extraMultRange.value = state.extraMult;
  el.extraMultNum.value = state.extraMult;

  // HUD controls
  el.pinnedHud.classList.toggle('unpinned', !state.pinned);
  el.btnPinHud.classList.toggle('active', state.pinned);
  el.btnPinHud.textContent = state.pinned ? '📌 已置顶' : '📌 取消置顶';

  el.pinnedHud.classList.toggle('compact', state.compactHud);
  el.btnCompactHud.classList.toggle('active', state.compactHud);

  el.fmtSwitch.querySelectorAll('.seg-btn').forEach(btn => {
    btn.classList.toggle('active', btn.dataset.fmt === state.fmtMode);
  });

  // Collapsed cards
  document.querySelectorAll('.card[data-card]').forEach(card => {
    const key = card.dataset.card;
    const isCol = !!state.collapsed[key];
    card.classList.toggle('collapsed', isCol);
    const head = card.querySelector('.card-head');
    if (head) head.setAttribute('aria-expanded', String(!isCol));
  });

  const allCollapsed = Object.values(state.collapsed).every(Boolean);
  el.btnToggleAll.textContent = allCollapsed ? '📂 全部展开' : '📁 全部折叠';
}

// ===== Main Calculation & Render =====
function recalcAndRender() {
  const { basePct, pcts, probs } = calcProbArray(state.userLv, state.itemLv, state.tableBonus);
  const requestedSave = state.protEnabled ? state.saveLv : null;
  const sim = simulate(state.toLv, probs, requestedSave, state.onlyAboveSave);
  const costs = calcCosts(sim, state.consumeType, state.extraMult, state.prices);
  const outputs = calcOutputs(sim, state.consumeType, state.outputPrices);
  const baseGrossGold = (sim.isProtected && costs.protTotalGold > 0) ? costs.grandTotalGold : costs.enhanceTotalGold;
  const netGold = (isFinite(baseGrossGold) && isFinite(outputs.outputTotalGold))
    ? (baseGrossGold - outputs.outputTotalGold)
    : Infinity;

  const lvDiff = state.userLv - state.itemLv;
  const diffStr = (lvDiff >= 0 ? '+' : '') + lvDiff;

  // 1. Base rate info bar
  el.lvDiffText.textContent = diffStr;
  el.baseProbText.textContent = basePct.toFixed(2) + '%';
  el.baseRateBar.classList.toggle('danger', lvDiff < 0);

  // 2. Protection visual segment & warnings
  if (state.protEnabled) {
    el.saveHintText.textContent = sim.isProtected
      ? (state.onlyAboveSave ? `+${sim.effSave} 起(仅≥保护等级)` : `达 +${sim.effSave} 后全程保护`)
      : `save ≥ to，未生效`;

    if (sim.isProtected) {
      const unprotPct = (sim.effSave / state.toLv) * 100;
      const protPct = 100 - unprotPct;
      el.segVisualBar.classList.remove('hidden');
      el.segUnprot.style.width = unprotPct.toFixed(1) + '%';
      el.segProt.style.width = protPct.toFixed(1) + '%';
      if (state.onlyAboveSave) {
        el.segUnprot.textContent = `+0→+${sim.effSave} 归零`;
        el.segProt.textContent = `+${sim.effSave}→+${state.toLv} 保护`;
      } else {
        el.segUnprot.textContent = `首次 +0→+${sim.effSave} 无保`;
        el.segProt.textContent = `达+${sim.effSave}后全程保护→+${state.toLv}`;
      }
    } else {
      el.segVisualBar.classList.add('hidden');
    }

    if (state.saveLv >= state.toLv) {
      el.protWarnBar.classList.remove('hidden');
      el.protWarnBar.textContent = `⚠️ 开始保护等级 (${state.saveLv}) ≥ 目标等级 (${state.toLv})，当前按全程无保护 E(${state.toLv - 1}) 计算。`;
    } else if (state.saveLv === 1) {
      el.protWarnBar.classList.remove('hidden');
      el.protWarnBar.textContent = `💡 +0→+1 失败停留在 +0 本身不会掉级，实际从 +1→+2 起触发掉级保护与素材消耗。`;
    } else {
      el.protWarnBar.classList.add('hidden');
    }
  }

  // 3. Recipe pill & effective consumption text
  const recipe = CONSUMPTION_TYPES[state.consumeType].items;
  el.baseRecipePill.textContent = recipe.map(r => `${r.count} ${r.item}`).join(' + ');
  el.effRecipeText.textContent = '单次: ' + recipe.map(r => `${formatPerAttempt(r.count * state.extraMult / 100)} ${r.item}`).join(' + ');

  // 4. Card summaries
  el.sumParams.textContent = `用户${state.userLv} · 物品${state.itemLv} · 台+${state.tableLv} (${state.tableBonus.toFixed(2)}%)`;
  el.sumStrategy.textContent = sim.isProtected
    ? (state.onlyAboveSave ? `目标 +${state.toLv} · +${sim.effSave}起(仅≥)` : `目标 +${state.toLv} · 达+${sim.effSave}后全保`)
    : `目标 +${state.toLv} · 不保护`;
  const nonGoldItems = recipe.filter(r => r.item !== '金币');
  const priceSummary = nonGoldItems.length === 1
    ? `${nonGoldItems[0].item} ${formatNum(state.prices[nonGoldItems[0].item] || 0)}`
    : `${nonGoldItems.length}项素材`;
  el.sumCost.textContent = `${state.consumeType} · ${state.extraMult}% · ${priceSummary}`;
  el.sumResults.textContent = `${formatNum(sim.totalTries)}次 · ${formatNum(costs.enhanceTotalGold)}金币`;
  el.sumProbs.textContent = `共 ${state.toLv} 级 · 末级 ${pcts[state.toLv - 1].toFixed(2)}%`;
  el.sumDetails.textContent = `+0→+${state.toLv} (${state.toLv} 级)`;

  // 5. Sticky HUD KPIs
  el.hudLvDiff.textContent = `Δ${diffStr}`;
  el.hudStrategyBadge.textContent = sim.isProtected
    ? (state.onlyAboveSave ? `+0 → +${sim.effSave} → +${state.toLv} (仅≥保)` : `+0 → +${sim.effSave} → +${state.toLv} (后全保)`)
    : `+0 → +${state.toLv}`;
  el.hudKpiStrategy.textContent = sim.isProtected
    ? `+0 → +${sim.effSave} → +${state.toLv}`
    : `+0 → +${state.toLv}`;
  el.hudKpiRates.textContent = `基础 ${basePct.toFixed(2)}% · 台子 +${state.tableBonus.toFixed(2)}%`;

  el.hudTriesTag.textContent = sim.isProtected
    ? `E(${sim.effSave - 1}) + 保护段`
    : `E(${state.toLv - 1})`;
  el.hudKpiTries.textContent = `${formatNum(sim.totalTries)} 次`;
  el.hudKpiTriesSub.textContent = sim.isProtected
    ? `无保 ${formatNum(sim.unprotTries)} + 保护段 ${formatNum(sim.protStageTries)}`
    : `全程无保护 (+0→+${state.toLv})`;

  el.hudProtTag.textContent = sim.isProtected
    ? (state.onlyAboveSave ? `+${sim.effSave}起(仅≥)` : `达+${sim.effSave}后全保`)
    : '未启用';
  el.hudKpiProt.textContent = sim.isProtected ? `${formatNum(sim.protUsed)} 个` : '—';
  el.hudKpiProtSub.textContent = sim.isProtected
    ? (costs.protTotalGold > 0 ? `保护费 ${formatNum(costs.protTotalGold)} 金币` : '保护素材未填单价')
    : '失败归零';

  el.hudKpiCost.textContent = `${formatNum(costs.enhanceTotalGold)} 金币`;
  if (outputs.outputTotalGold > 0) {
    const netStr = !isFinite(netGold)
      ? '∞'
      : (netGold < 0 ? `净赚 +${formatNum(-netGold)}` : `净计 ${formatNum(netGold)}`);
    el.hudKpiCostSub.textContent = `${(sim.isProtected && costs.protTotalGold > 0) ? '含保护 ' : ''}扣产出${netStr} 金币`;
  } else {
    el.hudKpiCostSub.textContent = (sim.isProtected && costs.protTotalGold > 0)
      ? `含保护总计 ${formatNum(costs.grandTotalGold)} 金币`
      : `${state.consumeType} × ${state.extraMult}%`;
  }

  // 6. Card A: Expectation Tries Grid
  if (sim.isProtected) {
    const stageSub = state.onlyAboveSave
      ? `+${sim.effSave} → +${state.toLv}（含跌出重爬；保护区实点 ${formatNum(sim.protZoneTries)} 次）`
      : `首次达 +${sim.effSave} 后全程保护 → +${state.toLv}（永不归零）`;
    el.triesMetricsGrid.innerHTML = `
      <div class="metric-box highlight-amber">
        <div class="metric-k">无保护段 E(${sim.effSave - 1})</div>
        <div class="metric-val amber">${formatNum(sim.unprotTries)} 次</div>
        <div class="metric-sub">+0 → +${sim.effSave}（失败归零）</div>
      </div>
      <div class="metric-box highlight-emerald">
        <div class="metric-k">保护段期望次数</div>
        <div class="metric-val emerald">${formatNum(sim.protStageTries)} 次</div>
        <div class="metric-sub">${stageSub}</div>
      </div>
      <div class="metric-box highlight-sky">
        <div class="metric-k">总期望尝试次数</div>
        <div class="metric-val sky">${formatNum(sim.totalTries)} 次</div>
        <div class="metric-sub">+0 → +${state.toLv} 合计</div>
      </div>
    `;
  } else {
    el.triesMetricsGrid.innerHTML = `
      <div class="metric-box highlight-sky">
        <div class="metric-k">非保护期望次数 E(${state.toLv - 1})</div>
        <div class="metric-val sky">${formatNum(sim.totalTries)} 次</div>
        <div class="metric-sub">从 +0 强化到 +${state.toLv}（失败归零）</div>
      </div>
      <div class="metric-box">
        <div class="metric-k">期望失败次数</div>
        <div class="metric-val">${formatNum(Math.max(0, sim.totalTries - state.toLv))} 次</div>
        <div class="metric-sub">总次数减去 ${state.toLv} 次成功</div>
      </div>
    `;
  }

  // 7. Card A: Consumption List
  let consumeHtml = '';
  if (sim.isProtected) {
    const protRuleText = state.onlyAboveSave
      ? `在 +${sim.effSave}..+${state.toLv - 1} 每次失败消耗 1 个`
      : `达 +${sim.effSave} 后在 +1..+${state.toLv - 1} 每次失败消耗 1 个`;
    consumeHtml += `
      <div class="consume-item" style="border-color:rgba(52,211,153,0.35);">
        <div class="consume-left">
          <span class="consume-name emerald">🛡️ 保护消耗</span>
          <span class="consume-per">${protRuleText}</span>
        </div>
        <div class="consume-right">
          <div class="consume-total emerald">${formatNum(sim.protUsed)} 个</div>
          <div class="consume-split">保护素材总需求</div>
        </div>
      </div>
    `;
  }
  for (const row of costs.breakdown) {
    const splitStr = sim.isProtected
      ? `无保 ${formatNum(row.unprotAmount)} + 保护段 ${formatNum(row.protStageAmount)}`
      : `${formatNum(sim.totalTries)} 次 × ${formatPerAttempt(row.perAttempt)}`;
    consumeHtml += `
      <div class="consume-item">
        <div class="consume-left">
          <span class="consume-name">${row.item}</span>
          <span class="consume-per">${formatPerAttempt(row.perAttempt)} / 次</span>
        </div>
        <div class="consume-right">
          <div class="consume-total">${formatNum(row.totalAmount)} ${row.item === '金币' ? '金币' : '个'}</div>
          <div class="consume-split">${splitStr}</div>
        </div>
      </div>
    `;
  }
  el.consumptionList.innerHTML = consumeHtml;

  // 7.5 Card A: Output Drops List
  let dropHtml = '';
  for (const row of outputs.items) {
    const icon = row.item.includes('箱子') ? '🎁' : '📘';
    const splitParts = [];
    if (sim.isProtected) {
      splitParts.push(`无保 ${formatNum(row.unprotAmount)} + 保护段 ${formatNum(row.protStageAmount)}`);
    }
    if (row.unitPrice > 0) {
      splitParts.push(`估值 ≈ ${formatNum(row.goldValue)} 金币`);
    }
    const subText = splitParts.length > 0
      ? splitParts.join(' · ')
      : `${formatNum(sim.totalTries)} 次 × ${row.probabilityPct}%`;
    dropHtml += `
      <div class="consume-item" style="border-color:rgba(56,189,248,0.3);">
        <div class="consume-left">
          <span class="consume-name sky">${icon} ${row.item}</span>
          <span class="consume-per">${row.probabilityPct}% / 次</span>
        </div>
        <div class="consume-right">
          <div class="consume-total sky">${formatNum(row.totalAmount)} 个</div>
          <div class="consume-split">${subText}</div>
        </div>
      </div>
    `;
  }
  el.outputDropList.innerHTML = dropHtml;

  // 8. Card A: Cost Breakdown
  const lineParts = costs.breakdown.map(row => {
    if (row.item === '金币') {
      return `直接金币: ${formatNum(row.goldCost)}`;
    }
    return `${row.item}费: ${formatNum(row.goldCost)} (${formatNum(row.totalAmount)}×${formatNum(row.unitPrice)})`;
  });
  let grandLine = '';
  if (sim.isProtected) {
    if (costs.protTotalGold > 0) {
      grandLine = `
        <div class="cost-main" style="border-top:1px dashed var(--border);padding-top:8px;">
          <span class="label emerald">含保护总成本 (金币)</span>
          <span class="val emerald" style="font-size:19px;">${formatNum(costs.grandTotalGold)} 金币</span>
        </div>
      `;
      lineParts.push(`保护素材费: ${formatNum(costs.protTotalGold)} (${formatNum(sim.protUsed)}×${formatNum(costs.protUnitPrice)})`);
    } else {
      lineParts.push(`保护素材未填单价（仅计强化消耗）`);
    }
  }
  let netLine = '';
  if (outputs.outputTotalGold > 0) {
    const dropDetails = outputs.items
      .filter(r => r.unitPrice > 0)
      .map(r => `${r.item} ${formatNum(r.goldValue)}`)
      .join(' + ');
    lineParts.push(`产出回血: -${formatNum(outputs.outputTotalGold)} (${dropDetails})`);
    if (!isFinite(netGold)) {
      netLine = `
        <div class="cost-main" style="border-top:1px dashed var(--border);padding-top:8px;">
          <span class="label sky">扣除产出净成本 (金币)</span>
          <span class="val sky" style="font-size:19px;">∞</span>
        </div>
      `;
    } else if (netGold < 0) {
      netLine = `
        <div class="cost-main" style="border-top:1px dashed var(--border);padding-top:8px;">
          <span class="label emerald">扣除产出净收益 (金币)</span>
          <span class="val emerald" style="font-size:19px;">+${formatNum(-netGold)} 金币</span>
        </div>
      `;
    } else {
      netLine = `
        <div class="cost-main" style="border-top:1px dashed var(--border);padding-top:8px;">
          <span class="label sky">扣除产出净成本 (金币)</span>
          <span class="val sky" style="font-size:19px;">${formatNum(netGold)} 金币</span>
        </div>
      `;
    }
  }
  el.costBreakdown.innerHTML = `
    <div class="cost-main">
      <span class="label">强化消耗总成本 (金币)</span>
      <span class="val">${formatNum(costs.enhanceTotalGold)} 金币</span>
    </div>
    ${grandLine}
    ${netLine}
    <div class="cost-lines">${lineParts.map(p => `<span>${p}</span>`).join('')}</div>
  `;

  // 9. Card B: Per-level Probabilities P(0)..P(to-1)
  let probHtml = '';
  for (let x = 0; x < state.toLv; x++) {
    const pct = pcts[x];
    let isProtLvl = false;
    let tagText = '归零';
    if (sim.isProtected) {
      if (state.onlyAboveSave) {
        isProtLvl = x >= sim.effSave;
        tagText = isProtLvl ? '保护' : '归零';
      } else {
        if (x === 0) {
          tagText = '底级(+0)';
        } else if (x < sim.effSave) {
          isProtLvl = true;
          tagText = '后段保护';
        } else {
          isProtLvl = true;
          tagText = '全程保护';
        }
      }
    }
    probHtml += `
      <div class="prob-card${isProtLvl ? ' is-prot' : ''}">
        <div class="prob-card-top">
          <span class="prob-lv">P(${x}) +${x}→+${x + 1}</span>
          <span class="prob-mult">${LEVEL_MULT_LABELS[x]}</span>
        </div>
        <div class="rate-pct">${pct.toFixed(2)}%</div>
        <div class="prob-bar-bg"><div class="prob-bar-fill" style="width:${pct.toFixed(1)}%"></div></div>
        <div class="prob-tag">
          <span>增幅 +${state.tableBonus.toFixed(2)}%</span>
          <span class="${isProtLvl ? 'tag-prot' : 'tag-reset'}">${tagText}</span>
        </div>
      </div>
    `;
  }
  el.probGrid.innerHTML = probHtml;

  // 10. Card C: Detailed Level Table
  const perTryCostGold = costs.breakdown.reduce((acc, r) => acc + r.perAttempt * (r.item === '金币' ? 1 : r.unitPrice), 0);
  let detailHtml = '';
  for (let i = 0; i < state.toLv; i++) {
    let statusHtml = '<span class="amber">归零</span>';
    let hasProtCount = false;
    if (sim.isProtected) {
      if (state.onlyAboveSave) {
        hasProtCount = i >= sim.effSave;
        statusHtml = hasProtCount ? '<span class="emerald">保护</span>' : '<span class="amber">归零</span>';
      } else {
        hasProtCount = i >= 1;
        if (i === 0) statusHtml = '<span style="color:var(--text-dim);">底级(+0)</span>';
        else if (i < sim.effSave) statusHtml = '<span class="sky">后段保护</span>';
        else statusHtml = '<span class="emerald">全程保护</span>';
      }
    }
    const cumEnhanceCost = isFinite(sim.C[i + 1]) ? sim.C[i + 1] * perTryCostGold : Infinity;
    detailHtml += `
      <tr>
        <td class="num">+${i} → +${i + 1}</td>
        <td class="num sky">${pcts[i].toFixed(2)}%</td>
        <td>${statusHtml}</td>
        <td class="num">${formatNum(sim.n[i])}</td>
        <td class="num">${formatNum(sim.dT[i + 1])}</td>
        <td class="num">${formatNum(sim.C[i + 1])}</td>
        <td class="num ${hasProtCount ? 'emerald' : ''}">${hasProtCount ? formatNum(sim.L[i]) : '—'}</td>
        <td class="num">${formatNum(cumEnhanceCost)}</td>
      </tr>
    `;
  }
  detailHtml += `
    <tr class="row-total">
      <td>合计</td>
      <td>—</td>
      <td>${sim.isProtected ? (state.onlyAboveSave ? `+${sim.effSave}起(仅≥)` : `达+${sim.effSave}后全保`) : '无保护'}</td>
      <td class="num">${formatNum(sim.totalTries)}</td>
      <td class="num">${formatNum(sim.totalTries)}</td>
      <td class="num">${formatNum(sim.totalTries)}</td>
      <td class="num">${sim.isProtected ? formatNum(sim.protUsed) : '—'}</td>
      <td class="num">${formatNum(costs.enhanceTotalGold)}</td>
    </tr>
  `;
  el.detailTbody.innerHTML = detailHtml;

  // 11. Card D: Optimal Save Comparison
  const candidates = [null];
  const startS = state.onlyAboveSave ? 2 : 1;
  for (let s = startS; s < state.toLv; s++) {
    candidates.push(s);
  }
  const compRows = candidates.map(s => {
    const sSim = simulate(state.toLv, probs, s, state.onlyAboveSave);
    const sCosts = calcCosts(sSim, state.consumeType, state.extraMult, state.prices);
    const sOutputs = calcOutputs(sSim, state.consumeType, state.outputPrices);
    const sBaseCost = (sCosts.protUnitPrice > 0) ? sCosts.grandTotalGold : sCosts.enhanceTotalGold;
    const sNetCost = (sOutputs.outputTotalGold > 0 && isFinite(sBaseCost) && isFinite(sOutputs.outputTotalGold))
      ? (sBaseCost - sOutputs.outputTotalGold)
      : sBaseCost;
    return {
      s,
      sim: sSim,
      costs: sCosts,
      outputs: sOutputs,
      sortKey: sNetCost
    };
  });

  const finiteKeys = compRows.map(r => r.sortKey).filter(isFinite);
  const minVal = finiteKeys.length > 0 ? Math.min(...finiteKeys) : Infinity;
  const bestRow = compRows.find(r => r.sortKey === minVal) || compRows[0];

  const bestLabel = bestRow.s === null ? '不保护' : (state.onlyAboveSave ? `+${bestRow.s} 起` : `达+${bestRow.s}后全保`);
  el.sumCompare.textContent = `推荐: ${bestLabel} (${formatNum(bestRow.sortKey)} 金币)`;

  let compHtml = '';
  for (const r of compRows) {
    const isBest = isFinite(minVal) && r.sortKey === minVal;
    const isCurr = (sim.effSave === r.s);
    const cls = [isBest ? 'row-best' : '', isCurr ? 'row-current' : ''].filter(Boolean).join(' ');
    const label = r.s === null
      ? '全程不保护'
      : (state.onlyAboveSave ? `从 +${r.s} 起保护` : `达 +${r.s} 后全程保护`);
    let grandStr;
    if (r.outputs.outputTotalGold > 0) {
      const prefix = (r.s !== null && r.costs.protUnitPrice <= 0) ? '未含保护费，' : '';
      grandStr = `${prefix}净 ${formatNum(r.sortKey)}`;
    } else {
      grandStr = r.s === null
        ? formatNum(r.costs.enhanceTotalGold)
        : (r.costs.protUnitPrice > 0 ? formatNum(r.costs.grandTotalGold) : `${formatNum(r.costs.enhanceTotalGold)} (未含保护费)`);
    }
    compHtml += `
      <tr class="${cls}">
        <td>${label}${isBest ? ' 🏆' : ''}${isCurr ? ' (当前)' : ''}</td>
        <td class="num">${formatNum(r.sim.totalTries)}</td>
        <td>${r.s === null ? '归零' : (state.onlyAboveSave ? '仅≥保' : '后全保')}</td>
        <td class="num ${r.s !== null ? 'emerald' : ''}">${r.s !== null ? formatNum(r.sim.protUsed) : '—'}</td>
        <td class="num">${formatNum(r.costs.enhanceTotalGold)}</td>
        <td class="num ${isBest ? 'emerald' : ''}">${grandStr}</td>
        <td><button type="button" class="btn btn-adopt" data-adopt-save="${r.s === null ? 'off' : r.s}">采用</button></td>
      </tr>
    `;
  }
  el.compareTbody.innerHTML = compHtml;
  el.compareTbody.querySelectorAll('[data-adopt-save]').forEach(btn => {
    btn.addEventListener('click', () => {
      const val = btn.dataset.adoptSave;
      if (val === 'off') {
        state.protEnabled = false;
      } else {
        state.protEnabled = true;
        state.saveLv = Number(val);
      }
      saveState();
      syncInputsFromState();
      renderDynamicPrices();
      recalcAndRender();
    });
  });

  const modeHint = state.onlyAboveSave ? '「仅保护 ≥ 保护等级」' : '「首次到达 save 后全程保护」';
  const outHint = outputs.outputTotalGold > 0 ? '（已扣减产出回血）' : '';
  if (costs.protUnitPrice <= 0) {
    el.compareNote.textContent = `当前按${modeHint}模式对比${outHint}；保护素材单价为 0（未填写），仅按强化消耗排序，填写保护素材单价后将按「含保护总成本」自动寻找最优起点。`;
  } else {
    const noProtRow = compRows[0];
    const saved = noProtRow.sortKey - bestRow.sortKey;
    el.compareNote.textContent = bestRow.s === null
      ? `当前按${modeHint}模式对比${outHint}：保护素材单价 (${formatNum(costs.protUnitPrice)}) 较高，全程不保护总成本最低。`
      : `当前按${modeHint}模式对比${outHint}：推荐「${bestLabel}」，总成本 ${formatNum(bestRow.sortKey)} 金币，比全程不保护节省 ${formatNum(saved)} 金币。`;
  }
}

// ===== Event Binding Helpers =====
function bindSliderAndNumber(rangeEl, numEl, min, max, isInt, onUpdate) {
  rangeEl.addEventListener('input', () => {
    const v = isInt ? parseInt(rangeEl.value, 10) : parseFloat(rangeEl.value);
    numEl.value = isInt ? v : v.toFixed(2);
    onUpdate(v);
  });
  numEl.addEventListener('input', () => {
    const raw = isInt ? parseInt(numEl.value, 10) : parseFloat(numEl.value);
    if (isNaN(raw)) return;
    const clamped = clamp(raw, min, max);
    rangeEl.value = clamped;
    onUpdate(clamped);
  });
  numEl.addEventListener('blur', () => {
    const raw = isInt ? parseInt(numEl.value, 10) : parseFloat(numEl.value);
    const clamped = clamp(isNaN(raw) ? min : raw, min, max);
    rangeEl.value = clamped;
    numEl.value = isInt ? clamped : clamped.toFixed(2);
    onUpdate(clamped);
  });
}

function initEvents() {
  bindSliderAndNumber(el.userLvRange, el.userLvNum, 1, 200, true, v => {
    state.userLv = v;
    saveState();
    recalcAndRender();
  });

  bindSliderAndNumber(el.itemLvRange, el.itemLvNum, 1, 70, true, v => {
    state.itemLv = v;
    el.itemLvChips.querySelectorAll('.chip').forEach(ch => {
      ch.classList.toggle('active', Number(ch.dataset.itemlv) === v);
    });
    saveState();
    recalcAndRender();
  });

  el.itemLvChips.addEventListener('click', e => {
    const chip = e.target.closest('.chip');
    if (!chip) return;
    state.itemLv = Number(chip.dataset.itemlv);
    saveState();
    syncInputsFromState();
    recalcAndRender();
  });

  bindSliderAndNumber(el.tableLvRange, el.tableLvNum, 0, 20, true, v => {
    state.tableLv = v;
    if (!state.bonusCustom) {
      state.tableBonus = ALCHEMY_TABLE_BONUS[v];
      el.tableBonusRange.value = state.tableBonus.toFixed(2);
      el.tableBonusNum.value = state.tableBonus.toFixed(2);
    }
    saveState();
    recalcAndRender();
  });

  bindSliderAndNumber(el.tableBonusRange, el.tableBonusNum, 0, 15, false, v => {
    state.tableBonus = v;
    state.bonusCustom = Math.abs(v - ALCHEMY_TABLE_BONUS[state.tableLv]) > 1e-4;
    syncInputsFromState();
    saveState();
    recalcAndRender();
  });

  el.btnRestoreBonus.addEventListener('click', () => {
    state.bonusCustom = false;
    state.tableBonus = ALCHEMY_TABLE_BONUS[state.tableLv];
    saveState();
    syncInputsFromState();
    recalcAndRender();
  });

  bindSliderAndNumber(el.toLvRange, el.toLvNum, 1, 20, true, v => {
    state.toLv = v;
    saveState();
    recalcAndRender();
  });

  el.protEnable.addEventListener('change', () => {
    state.protEnabled = el.protEnable.checked;
    if (state.protEnabled && (!state.saveLv || state.saveLv >= state.toLv)) {
      state.saveLv = clamp(state.toLv > 10 ? 10 : Math.max(1, state.toLv - 2), 1, 19);
    }
    saveState();
    syncInputsFromState();
    renderDynamicPrices();
    recalcAndRender();
  });

  el.onlyAboveSave.addEventListener('change', () => {
    state.onlyAboveSave = el.onlyAboveSave.checked;
    saveState();
    syncInputsFromState();
    recalcAndRender();
  });

  bindSliderAndNumber(el.saveLvRange, el.saveLvNum, 1, 19, true, v => {
    state.saveLv = v;
    saveState();
    recalcAndRender();
  });

  el.consumeType.addEventListener('change', () => {
    state.consumeType = el.consumeType.value;
    saveState();
    renderDynamicPrices();
    recalcAndRender();
  });

  bindSliderAndNumber(el.extraMultRange, el.extraMultNum, 50, 150, true, v => {
    state.extraMult = v;
    saveState();
    recalcAndRender();
  });

  // HUD controls
  el.btnPinHud.addEventListener('click', () => {
    state.pinned = !state.pinned;
    saveState();
    syncInputsFromState();
  });

  el.btnCompactHud.addEventListener('click', () => {
    state.compactHud = !state.compactHud;
    saveState();
    syncInputsFromState();
  });

  el.fmtSwitch.addEventListener('click', e => {
    const btn = e.target.closest('.seg-btn');
    if (!btn) return;
    state.fmtMode = btn.dataset.fmt;
    saveState();
    syncInputsFromState();
    recalcAndRender();
  });

  el.btnToggleAll.addEventListener('click', () => {
    const allCollapsed = Object.values(state.collapsed).every(Boolean);
    const nextVal = !allCollapsed;
    for (const k of Object.keys(state.collapsed)) {
      state.collapsed[k] = nextVal;
    }
    saveState();
    syncInputsFromState();
  });

  el.btnReset.addEventListener('click', () => {
    state = structuredCloneCompat(DEFAULT_STATE);
    saveState();
    syncInputsFromState();
    renderDynamicPrices();
    recalcAndRender();
  });

  // Collapsible card headers
  document.querySelectorAll('.card-head[data-toggle]').forEach(btn => {
    btn.addEventListener('click', () => {
      const key = btn.dataset.toggle;
      state.collapsed[key] = !state.collapsed[key];
      saveState();
      syncInputsFromState();
    });
  });
}

// ===== Data-Driven UI Initialization =====
function initUI() {
  el.fmtSwitch.innerHTML = FORMAT_MODES
    .map(m => `<button type="button" class="seg-btn" data-fmt="${m.id}">${m.label}</button>`)
    .join('');

  el.itemLvChips.innerHTML = Object.entries(CONSUMPTION_TYPES)
    .map(([name, cfg]) => `<button type="button" class="chip" data-itemlv="${cfg.itemLvHint}">${name} ${cfg.itemLvHint}</button>`)
    .join('');

  el.consumeType.innerHTML = Object.entries(CONSUMPTION_TYPES)
    .map(([name, cfg]) => {
      const desc = cfg.items.map(i => `${i.count} ${i.item}`).join(' + ');
      return `<option value="${name}">${name} (${desc} / 次)</option>`;
    })
    .join('');
}

function init() {
  initUI();
  syncInputsFromState();
  renderDynamicPrices();
  initEvents();
  recalcAndRender();
}