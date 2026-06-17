export const VISIT_STATUS = {
  COMPLETED: 'completed',
  PARTIAL: 'partial',
  NOT_STARTED: 'not_started'
};

export const getVisitStatus = (doc) => {
  if (!doc) return VISIT_STATUS.NOT_STARTED;

  // Get recommended booths from result
  const recommendedBooths = [];
  
  // Check result.booths array (recommended booths)
  if (doc.result?.booths?.length) {
    recommendedBooths.push(...doc.result.booths.map(b => b.id));
  }
  
  // Check primaryBooth if exists
  if (doc.result?.primaryBooth) {
    recommendedBooths.push(doc.result.primaryBooth);
  }

  // If no recommendations, return not started
  if (!recommendedBooths.length) return VISIT_STATUS.NOT_STARTED;

  // Get unique booths visited
  const visitedBooths = new Set(doc.visits?.map(v => Number(v.booth)) || []);
  
  // Count how many recommended booths were visited
  const visitedRecommended = recommendedBooths.filter(booth => visitedBooths.has(booth));
  
  if (visitedRecommended.length === 0) {
    return VISIT_STATUS.NOT_STARTED;
  }
  
  if (visitedRecommended.length === recommendedBooths.length) {
    return VISIT_STATUS.COMPLETED;
  }
  
  return VISIT_STATUS.PARTIAL;
};

export const STATUS_LABELS = {
  [VISIT_STATUS.COMPLETED]: 'Recommended Booths Visited',
  [VISIT_STATUS.PARTIAL]: 'Some Recommended Booths Visited',
  [VISIT_STATUS.NOT_STARTED]: 'No Recommended Booths Visited'
};

export const STATUS_COLORS = {
  [VISIT_STATUS.COMPLETED]: 'bg-green-100 text-green-800',
  [VISIT_STATUS.PARTIAL]: 'bg-yellow-100 text-yellow-800',
  [VISIT_STATUS.NOT_STARTED]: 'bg-gray-100 text-gray-800'
};