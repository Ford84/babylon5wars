// Rules Compendium pp62–65, ordinary engine, sensor and single C&C charts.
// Timing and permanent/temporary state application belong to the caller.
export const engineCriticalOutcome=total=>({engineLoss:total>=15&&total<=20||total>=28?2:0,requiresSecondary:total>=21});
export const sensorCriticalLoss=total=>total<15?0:total<19?1:total<23?2:total<27?3:4;
export const commandCriticalOutcome=total=>({
 ewLock:total<=8,initiativeLoss:total>=9&&total<=11?1:total>=18?2:0,
 majorCommunications:total>=18,fireControlLoss:total>=12&&total<=14||total>=24?1:0,
 sensorLoss:total>=15&&total<=17||total>=21?2:0,disabled:total>=24
});
