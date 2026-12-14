function buildDefaultPrices() {
  const prices = {};
  for (const cfg of Object.values(CONSUMPTION_TYPES)) {
    for (const entry of cfg.items) {
      if (entry.item !== '金币' && !(entry.item in prices)) {
        prices[entry.item] = DEFAULT_ITEM_PRICES[entry.item] ?? 0;
      }
    }
  }
  prices.__prot__ = 0;
  return prices;
}

function buildDefaultOutputPrices() {
  const outputPrices = {};
  for (const drops of Object.values(OUTPUT_DROPS)) {
    for (const entry of drops) {
      if (!(entry.item in outputPrices)) {
        outputPrices[entry.item] = 0;
      }
    }
  }
  return outputPrices;
}

function clamp(val, min, max) {
  return Math.max(min, Math.min(max, val));
}

function calcBasePct(userLv, itemLv) {
  if (userLv >= itemLv) {
    return 60 + (userLv - itemLv) * 0.03;
  }
  return 58.8 + (userLv - itemLv) * 0.4;
}

function calcProbArray(userLv, itemLv, tableBonusPct) {
  const basePct = calcBasePct(userLv, itemLv);
  const pcts = new Array(LEVEL_MULT.length);
  const probs = new Array(LEVEL_MULT.length);
  for (let x = 0; x < LEVEL_MULT.length; x++) {
    const pPct = clamp(basePct * LEVEL_MULT[x] + tableBonusPct, 0, 100);
    pcts[x] = pPct;
    probs[x] = pPct / 100;
  }
  return { basePct, pcts, probs };
}

/**
 * Exact O(N) Markov expectation solver without matrix subtraction or cancellation.
 * @param {number} to - Target level (1..20)
 * @param {number[]} P - Success probability array P[0..19] in [0, 1]
 * @param {number|null} save - Protection start level (null or >= to means off; 1..to-1 means active)
 * @param {boolean} onlyAboveSave - true: only k >= save protected; false: once reaching save, all k >= 1 protected
 */
function simulate(to, P, save, onlyAboveSave = true) {
  const effSave = (save === null || save === undefined || save >= to) ? null : Math.max(1, Math.floor(save));
  const isProtected = effSave !== null;

  const C = new Array(to + 1).fill(0);
  const dT = new Array(to + 1).fill(0);
  const Pr = new Array(to + 1).fill(0);
  const dP = new Array(to + 1).fill(0);
  const n = new Array(to).fill(0);
  const L = new Array(to).fill(0);

  let impossible = false;
  for (let k = 0; k < to; k++) {
    if (!(P[k] > 1e-12)) {
      impossible = true;
      break;
    }
  }

  if (impossible) {
    for (let k = 0; k <= to; k++) {
      if (k > 0) {
        C[k] = Infinity;
        dT[k] = Infinity;
        Pr[k] = isProtected ? Infinity : 0;
        dP[k] = isProtected ? Infinity : 0;
      }
    }
    n.fill(Infinity);
    L.fill(isProtected ? Infinity : 0);
    return {
      isProtected,
      onlyAboveSave,
      effSave,
      C,
      dT,
      Pr,
      dP,
      n,
      L,
      unprotTries: Infinity,
      protStageTries: isProtected ? Infinity : 0,
      protZoneTries: isProtected ? Infinity : 0,
      totalTries: Infinity,
      protUsed: isProtected ? Infinity : 0
    };
  }

  if (!isProtected || onlyAboveSave) {
    for (let k = 0; k < to; k++) {
      const p = P[k];
      const q = 1 - p;
      if (effSave === null || k === 0 || k < effSave) {
        C[k + 1] = (C[k] + 1) / p;
        dT[k + 1] = (1 + q * C[k]) / p;
        Pr[k + 1] = 0;
        dP[k + 1] = 0;
      } else {
        dT[k + 1] = (1 + q * dT[k]) / p;
        C[k + 1] = C[k] + dT[k + 1];
        dP[k + 1] = (q + q * dP[k]) / p;
        Pr[k + 1] = Pr[k] + dP[k + 1];
      }
    }

    const boundSave = effSave === null ? to : effSave;
    let unprotFailSum = 0;
    for (let k = to - 1; k >= 0; k--) {
      const p = P[k];
      const q = 1 - p;
      if (k === to - 1) {
        n[k] = 1 / p;
      } else if (k + 1 >= boundSave) {
        n[k] = (1 + n[k + 1] * (1 - P[k + 1])) / p;
      } else {
        n[k] = (1 + unprotFailSum) / p;
      }
      if (k < boundSave) {
        unprotFailSum += n[k] * q;
      }
      L[k] = (k >= boundSave && k >= 1) ? n[k] * q : 0;
    }

    let unprotTries = C[to];
    let protStageTries = 0;
    let protZoneTries = 0;
    if (isProtected) {
      unprotTries = C[effSave];
      let stageSum = 0;
      for (let k = effSave + 1; k <= to; k++) {
        stageSum += dT[k];
      }
      protStageTries = stageSum;
      for (let k = effSave; k < to; k++) {
        protZoneTries += n[k];
      }
    }

    return {
      isProtected,
      onlyAboveSave,
      effSave,
      C,
      dT,
      Pr,
      dP,
      n,
      L,
      unprotTries,
      protStageTries,
      protZoneTries,
      totalTries: C[to],
      protUsed: Pr[to]
    };
  }

  // Algorithm 2: once reaching effSave, all k >= 1 levels are protected (k = 0 stays at 0)
  for (let k = 0; k < effSave; k++) {
    const p = P[k];
    const q = 1 - p;
    C[k + 1] = (C[k] + 1) / p;
    dT[k + 1] = (1 + q * C[k]) / p;
    Pr[k + 1] = 0;
    dP[k + 1] = 0;
  }

  const n1 = new Array(effSave).fill(0);
  let unprotFailSum = 0;
  for (let k = effSave - 1; k >= 0; k--) {
    const p = P[k];
    const q = 1 - p;
    n1[k] = (k === effSave - 1) ? (1 / p) : ((1 + unprotFailSum) / p);
    unprotFailSum += n1[k] * q;
  }

  const dTFull = new Array(to + 1).fill(0);
  const dPFull = new Array(to + 1).fill(0);
  for (let k = 0; k < to; k++) {
    const p = P[k];
    const q = 1 - p;
    if (k === 0) {
      dTFull[1] = 1 / p;
      dPFull[1] = 0;
    } else {
      dTFull[k + 1] = (1 + q * dTFull[k]) / p;
      dPFull[k + 1] = (q + q * dPFull[k]) / p;
    }
  }

  for (let k = effSave; k < to; k++) {
    dT[k + 1] = dTFull[k + 1];
    C[k + 1] = C[k] + dT[k + 1];
    dP[k + 1] = dPFull[k + 1];
    Pr[k + 1] = Pr[k] + dP[k + 1];
  }

  const n2 = new Array(to).fill(0);
  for (let k = to - 1; k >= 0; k--) {
    const p = P[k];
    if (k === to - 1) {
      n2[k] = 1 / p;
    } else if (k >= effSave) {
      n2[k] = (1 + n2[k + 1] * (1 - P[k + 1])) / p;
    } else {
      n2[k] = (n2[k + 1] * (1 - P[k + 1])) / p;
    }
  }

  let protStageTries = 0;
  let protZoneTries = 0;
  for (let k = 0; k < to; k++) {
    n[k] = (k < effSave ? n1[k] : 0) + n2[k];
    L[k] = (k >= 1) ? n2[k] * (1 - P[k]) : 0;
    protStageTries += n2[k];
    if (k >= 1) protZoneTries += n2[k];
  }

  return {
    isProtected,
    onlyAboveSave,
    effSave,
    C,
    dT,
    Pr,
    dP,
    n,
    L,
    unprotTries: C[effSave],
    protStageTries,
    protZoneTries,
    totalTries: C[to],
    protUsed: Pr[to]
  };
}

function calcCosts(simResult, consumeType, extraMultPct, prices) {
  const recipe = CONSUMPTION_TYPES[consumeType] ? CONSUMPTION_TYPES[consumeType].items : [];
  const multFactor = extraMultPct / 100;
  const breakdown = [];
  let enhanceTotalGold = 0;

  for (let i = 0; i < recipe.length; i++) {
    const entry = recipe[i];
    const perAttempt = entry.count * multFactor;
    const totalAmount = isFinite(simResult.totalTries) ? simResult.totalTries * perAttempt : Infinity;
    const unprotAmount = isFinite(simResult.unprotTries) ? simResult.unprotTries * perAttempt : Infinity;
    const protStageAmount = isFinite(simResult.protStageTries) ? simResult.protStageTries * perAttempt : Infinity;

    let unitPrice = 1;
    let goldCost = totalAmount;
    if (entry.item !== '金币') {
      unitPrice = Math.max(0, Number(prices[entry.item]) || 0);
      goldCost = isFinite(totalAmount) ? totalAmount * unitPrice : Infinity;
    }
    if (!isFinite(enhanceTotalGold) || !isFinite(goldCost)) {
      enhanceTotalGold = Infinity;
    } else {
      enhanceTotalGold += goldCost;
    }

    breakdown.push({
      item: entry.item,
      baseCount: entry.count,
      perAttempt,
      totalAmount,
      unprotAmount,
      protStageAmount,
      unitPrice,
      goldCost
    });
  }

  const protUnitPrice = Math.max(0, Number(prices.__prot__) || 0);
  const protTotalGold = simResult.isProtected
    ? (isFinite(simResult.protUsed) ? simResult.protUsed * protUnitPrice : (protUnitPrice > 0 ? Infinity : 0))
    : 0;
  const grandTotalGold = (!isFinite(enhanceTotalGold) || !isFinite(protTotalGold))
    ? Infinity
    : enhanceTotalGold + protTotalGold;

  return {
    multFactor,
    breakdown,
    enhanceTotalGold,
    protUnitPrice,
    protTotalGold,
    grandTotalGold
  };
}

function calcOutputs(simResult, consumeType, outputPrices) {
  const drops = OUTPUT_DROPS[consumeType] || [];
  const items = [];
  let outputTotalGold = 0;

  for (let i = 0; i < drops.length; i++) {
    const entry = drops[i];
    const prob = entry.probabilityPct / 100;
    const totalAmount = isFinite(simResult.totalTries) ? simResult.totalTries * prob : Infinity;
    const unprotAmount = isFinite(simResult.unprotTries) ? simResult.unprotTries * prob : Infinity;
    const protStageAmount = isFinite(simResult.protStageTries) ? simResult.protStageTries * prob : Infinity;
    const unitPrice = Math.max(0, Number(outputPrices && outputPrices[entry.item]) || 0);
    const goldValue = isFinite(totalAmount) ? totalAmount * unitPrice : (unitPrice > 0 ? Infinity : 0);

    if (!isFinite(outputTotalGold) || !isFinite(goldValue)) {
      outputTotalGold = Infinity;
    } else {
      outputTotalGold += goldValue;
    }

    items.push({
      item: entry.item,
      probabilityPct: entry.probabilityPct,
      prob,
      totalAmount,
      unprotAmount,
      protStageAmount,
      unitPrice,
      goldValue
    });
  }

  return {
    items,
    outputTotalGold
  };
}
