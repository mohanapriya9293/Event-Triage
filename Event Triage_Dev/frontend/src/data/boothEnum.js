// src/data/boothEnum.js
export const BoothEnum = {
  1: 'Booth 1: Winning Work & Customer Management',
  2: 'Booth 2: Field Operations & Scheduling',
  3: 'Booth 3: Compliance, Reporting & Insights',
  4: 'Booth 4: Safety & Risk Management',
  5: 'Booth 5: Joblogic Knowledge & Support Bar',
  6: 'Booth 6: Systems Integration & AI Innovation Zone'
};

export const getBoothName = (boothNumber) => {
  return BoothEnum[boothNumber] || `Booth ${boothNumber}`;
};

export const sortBooths = (booths) => {
  if (!Array.isArray(booths)) return [];
  
  return [...booths].sort((a, b) => {
    const aId = typeof a === 'object' ? (a.id || a.booth) : a;
    const bId = typeof b === 'object' ? (b.id || b.booth) : b;
    return Number(aId) - Number(bId);
  });
};