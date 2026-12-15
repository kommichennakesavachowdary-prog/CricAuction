import { RosterPlayer } from '../types';
import { ALL_IPL_PLAYERS } from './players';

export interface RetentionSlot {
  playerId: string;
  price: number; // in Lakhs
}

export const MINI_2027_RETENTIONS: Record<string, RetentionSlot[]> = {
  MI: [
    { playerId: 'p2', price: 1800 },
    { playerId: 'p11', price: 1635 },
    { playerId: 'p8', price: 1635 },
    { playerId: 'p3', price: 1630 },
    { playerId: 'p19', price: 800 },
    { playerId: 'p60', price: 1250 },
    { playerId: 'p55', price: 400 },
    { playerId: 'p89', price: 525 },
  ],
  CSK: [
    { playerId: 'p15', price: 1800 },
    { playerId: 'p31', price: 1800 },
    { playerId: 'p63', price: 1300 },
    { playerId: 'p20', price: 1200 },
    { playerId: 'p45', price: 400 },
    { playerId: 'p77', price: 1000 },
    { playerId: 'p72', price: 480 },
  ],
  RCB: [
    { playerId: 'p1', price: 2100 },
    { playerId: 'p23', price: 1100 },
    { playerId: 'p98', price: 500 },
    { playerId: 'p62', price: 1250 },
    { playerId: 'p49', price: 1150 },
    { playerId: 'p66', price: 1075 },
    { playerId: 'p44', price: 575 },
  ],
  KKR: [
    { playerId: 'p18', price: 1300 },
    { playerId: 'p75', price: 1200 },
    { playerId: 'p29', price: 1200 },
    { playerId: 'p30', price: 1200 },
    { playerId: 'p64', price: 400 },
    { playerId: 'p92', price: 400 },
    { playerId: 'p38', price: 1800 },
    { playerId: 'p51', price: 360 },
  ],
  SRH: [
    { playerId: 'p46', price: 2300 },
    { playerId: 'p12', price: 1800 },
    { playerId: 'p17', price: 1400 },
    { playerId: 'p16', price: 1400 },
    { playerId: 'p37', price: 600 },
    { playerId: 'p50', price: 1125 },
    { playerId: 'p58', price: 1000 },
  ],
  RR: [
    { playerId: 'p48', price: 1800 },
    { playerId: 'p14', price: 1800 },
    { playerId: 'p90', price: 1400 },
    { playerId: 'p53', price: 1400 },
    { playerId: 'p27', price: 1100 },
    { playerId: 'p96', price: 400 },
    { playerId: 'p65', price: 1250 },
  ],
  DC: [
    { playerId: 'p32', price: 1650 },
    { playerId: 'p73', price: 1325 },
    { playerId: 'p28', price: 1000 },
    { playerId: 'p10', price: 1400 },
    { playerId: 'p9', price: 1175 },
    { playerId: 'p67', price: 1075 },
    { playerId: 'p25', price: 900 },
  ],
  PBKS: [
    { playerId: 'p5', price: 2100 },
    { playerId: 'p57', price: 1800 },
    { playerId: 'p74', price: 1800 },
    { playerId: 'p83', price: 550 },
    { playerId: 'p85', price: 400 },
    { playerId: 'p36', price: 1100 },
    { playerId: 'p40', price: 700 },
  ],
  GT: [
    { playerId: 'p7', price: 1800 },
    { playerId: 'p13', price: 1650 },
    { playerId: 'p22', price: 850 },
    { playerId: 'p6', price: 1575 },
    { playerId: 'p59', price: 1225 },
    { playerId: 'p61', price: 1075 },
    { playerId: 'p41', price: 320 },
  ],
  LSG: [
    { playerId: 'p4', price: 2100 },
    { playerId: 'p47', price: 2100 },
    { playerId: 'p76', price: 1100 },
    { playerId: 'p71', price: 1100 },
    { playerId: 'p100', price: 400 },
    { playerId: 'p88', price: 400 },
    { playerId: 'p68', price: 975 },
    { playerId: 'p24', price: 750 },
  ],
};

export function getRetainedRoster(teamCode: string): { roster: RosterPlayer[]; spent: number } {
  const slots = MINI_2027_RETENTIONS[teamCode] ?? [];
  const roster: RosterPlayer[] = [];
  let spent = 0;

  for (const slot of slots) {
    const player = ALL_IPL_PLAYERS.find((p) => p.id === slot.playerId);
    if (!player) continue;
    roster.push({
      ...player,
      soldPrice: slot.price,
      acquiredVia: 'RETAINED',
    });
    spent += slot.price;
  }

  return { roster, spent };
}

export function getAllRetainedPlayerIds(): Set<string> {
  const ids = new Set<string>();
  Object.values(MINI_2027_RETENTIONS).forEach((slots) => {
    slots.forEach((s) => ids.add(s.playerId));
  });
  return ids;
}
