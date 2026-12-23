// Fictional economy layout from the published System specimen. The owner confirms
// the geometry only. No reference supplier inventory, result or price is imported.
export const reference = 'https://github.com/GeorgePlattDemo/new-system/blob/d2686cd01a52fa1c14a8cc03eed220e63832a294/public/live/system-build-base-8d8a9dd.html';
const id = n => String(n).padStart(2, '0');

export function alcove(jobId, revision, top, species) {
  const levels = [12, 24, 36, 45, top];
  const height = 72, span = 45.5 - 1.5, depth = 14, first = 7.25;
  if (!(top > levels.at(-2) && top < height) || !['pine', 'cherry'].includes(species))
    throw Error('Check the top elevation and species');
  const material = { form: 'board', species, nominalT: 1, nominalW: 8, grade: 'select' };
  const group = (role, finishedWidthIn, parts) => ({
    packageId: 'ALCOVE-' + role + '-PARENTS-8-TO-' + finishedWidthIn,
    material, endCut: { angleDeg: 0 }, finishedWidthIn, parts,
  });
  const uprights = Array.from({ length: 4 }, (_, i) => {
    const partId = 'ALCOVE-UPRIGHT-' + id(i + 1);
    return { partId, lengthIn: height, spots: levels.map((xIn, k) => ({
      featureId: partId + '-SPOT-' + id(k + 1), kind: 'SPOT_ON_LOCATION', xIn,
      acrossWidthRule: 'INSET_FROM_EDGE', insetFromEdgeIn: 1.5,
      toolDiameterIn: 0.1875, fullDiameterDepthIn: 0.1875,
    })) };
  });
  const cutPackages = [group('UPRIGHT', first, uprights)];
  for (const [i, width] of [first, depth - first].entries()) {
    cutPackages.push(group('SHELF', width, levels.map((_, k) => {
      const partId = 'ALCOVE-SHELF-' + id(k + 1) + '-STRIP-' + id(i + 1);
      const part = { partId, lengthIn: span };
      if (width < first) part.edgeProfiles = [{ featureId: partId + '-EDGE',
        kind: 'MILL_LONGITUDINAL_PROFILE', pathLengthIn: span, yIn: width, totalDepthIn: 0.75 }];
      return part;
    })));
  }
  const parts = cutPackages.flatMap(p => p.parts);
  const lineId = 'ALCOVE-PINS-AND-SCREWS';
  return {
    requestType: 'CUT_PACKAGE_V1', requestId: jobId + '-' + revision,
    demand: { configurationId: jobId, configurationVersion: revision, cutPackages,
      itemLines: [{ lineId, requirementId: lineId, qty: 1 }] },
    manifest: { jobId, revision, boardPartIds: parts.map(p => p.partId), sheetPackageIds: [],
      featureIds: parts.flatMap(p => [...(p.spots || []), ...(p.edgeProfiles || [])].map(f => f.featureId)),
      items: [{ lineId, qty: 1 }], unresolvedRequirements: [] },
  };
}
