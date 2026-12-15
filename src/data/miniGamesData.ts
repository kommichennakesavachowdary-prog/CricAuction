import { ALL_IPL_PLAYERS } from './players';

export interface GridPuzzle {
  id: string;
  title: string;
  rows: Array<{ label: string; check: (p: (typeof ALL_IPL_PLAYERS)[number]) => boolean }>;
  cols: Array<{ label: string; check: (p: (typeof ALL_IPL_PLAYERS)[number]) => boolean }>;
}

export const GRID_PUZZLES: GridPuzzle[] = [
  {
    id: 'grid-1',
    title: 'IPL Franchises & Career Milestones',
    rows: [
      { label: 'Played for MI', check: (p) => Boolean(p.iplTeams?.includes('MI')) },
      { label: 'Played for CSK', check: (p) => Boolean(p.iplTeams?.includes('CSK')) },
      { label: 'Played for RCB', check: (p) => Boolean(p.iplTeams?.includes('RCB')) },
    ],
    cols: [
      { label: 'India', check: (p) => p.country === 'India' },
      { label: 'Overseas', check: (p) => p.isOverseas },
      { label: '100+ Wickets OR 3000+ Runs', check: (p) => p.stats.wickets >= 100 || p.stats.runs >= 3000 },
    ],
  },
  {
    id: 'grid-2',
    title: 'Franchise Crossovers & Roles',
    rows: [
      { label: 'Played for KKR', check: (p) => Boolean(p.iplTeams?.includes('KKR')) },
      { label: 'Played for SRH', check: (p) => Boolean(p.iplTeams?.includes('SRH')) },
      { label: 'Played for DC', check: (p) => Boolean(p.iplTeams?.includes('DC')) },
    ],
    cols: [
      { label: 'Wicket-Keeper', check: (p) => p.role === 'Wicket-Keeper' },
      { label: 'All-Rounder', check: (p) => p.role === 'All-Rounder' },
      { label: 'Bowler', check: (p) => p.role === 'Bowler' },
    ],
  },
];

export interface CareerPathQuestion {
  playerId: string;
  name: string;
  journey: string[];
  clues: string[];
}

export const CAREER_PATH_QUESTIONS: CareerPathQuestion[] = [
  {
    playerId: 'p10',
    name: 'KL Rahul',
    journey: ['RCB (2013, 2016)', 'SRH (2014–2015)', 'PBKS (2018–2021)', 'LSG (2022–2024)', 'DC (2025+)'],
    clues: ['Wicket-Keeper Batter from India', '4,600+ IPL runs at an average over 45', 'Won the 2020 IPL Orange Cap'],
  },
  {
    playerId: 'p74',
    name: 'Yuzvendra Chahal',
    journey: ['MI (2011–2013)', 'RCB (2014–2021)', 'RR (2022–2024)', 'PBKS (2025+)'],
    clues: ['Indian Right-Arm Leg Spinner', 'All-time highest IPL wicket-taker (205)', 'Played 8 seasons at Chinnaswamy'],
  },
  {
    playerId: 'p51',
    name: 'Quinton de Kock',
    journey: ['SRH (2013)', 'DC (2014–2017)', 'RCB (2018)', 'MI (2019–2021)', 'LSG (2022–2024)', 'KKR (2025+)'],
    clues: ['Overseas Left-Hand Wicket-Keeper', 'Scored 140* for LSG vs KKR in 2022', 'South Africa white-ball star'],
  },
  {
    playerId: 'p60',
    name: 'Trent Boult',
    journey: ['SRH (2015–2016)', 'KKR (2017)', 'DC (2018–2019)', 'MI (2020–2021, 2025+)', 'RR (2022–2024)'],
    clues: ['Left-Arm Swing Fast Bowler from New Zealand', 'Known as the first-over wicket specialist', 'Won the 2020 IPL title with Mumbai Indians'],
  },
  {
    playerId: 'p6',
    name: 'Jos Buttler',
    journey: ['MI (2016–2017)', 'RR (2018–2024)', 'GT (2025+)'],
    clues: ['England White-Ball Wicket-Keeper Opener', 'Scored 863 runs & 4 centuries in IPL 2022', 'Won the 2022 IPL Orange Cap'],
  },
  {
    playerId: 'p36',
    name: 'Marcus Stoinis',
    journey: ['PBKS (2016–2018, 2025+)', 'RCB (2019)', 'DC (2020–2021)', 'LSG (2022–2024)'],
    clues: ['Australian Pace-Bowling All-Rounder', 'Hit an unbeaten 124* vs CSK at Chepauk', 'Known as The Hulk in the middle order'],
  },
  {
    playerId: 'lg18',
    name: 'Robin Uthappa',
    journey: ['MI (2008)', 'RCB (2009–2010)', 'KKR (2014–2019)', 'RR (2020)', 'CSK (2021–2022)'],
    clues: ['Indian Top-Order Keeper-Batter', '2014 IPL Orange Cap Winner (660 runs)', 'Won titles with both KKR and CSK'],
  },
];

export interface OddOneOutQuestion {
  franchiseCode: string;
  franchiseName: string;
  options: Array<{ name: string; isOdd: boolean; note: string }>;
}

export const ODD_ONE_OUT_QUESTIONS: OddOneOutQuestion[] = [
  {
    franchiseCode: 'MI',
    franchiseName: 'Mumbai Indians',
    options: [
      { name: 'Yuzvendra Chahal', isOdd: false, note: 'Played for MI in 2011–2013' },
      { name: 'Jos Buttler', isOdd: false, note: 'Played for MI in 2016–2017' },
      { name: 'Glenn Maxwell', isOdd: false, note: 'Played for MI in 2013' },
      { name: 'AB de Villiers', isOdd: true, note: 'Only played for DC and RCB' },
    ],
  },
  {
    franchiseCode: 'RCB',
    franchiseName: 'Royal Challengers Bengaluru',
    options: [
      { name: 'KL Rahul', isOdd: false, note: 'Played for RCB in 2013 & 2016' },
      { name: 'Travis Head', isOdd: false, note: 'Played for RCB in 2016–2017' },
      { name: 'Shivam Dube', isOdd: false, note: 'Started IPL with RCB in 2019–2020' },
      { name: 'Jasprit Bumrah', isOdd: true, note: 'Only ever played for Mumbai Indians' },
    ],
  },
  {
    franchiseCode: 'KKR',
    franchiseName: 'Kolkata Knight Riders',
    options: [
      { name: 'Suryakumar Yadav', isOdd: false, note: 'Played for KKR in 2014–2017' },
      { name: 'Shubman Gill', isOdd: false, note: 'Played for KKR in 2018–2021' },
      { name: 'Trent Boult', isOdd: false, note: 'Played for KKR in 2017' },
      { name: 'Ravindra Jadeja', isOdd: true, note: 'Played for RR, CSK, and Gujarat Lions — never KKR' },
    ],
  },
  {
    franchiseCode: 'CSK',
    franchiseName: 'Chennai Super Kings',
    options: [
      { name: 'Faf du Plessis', isOdd: false, note: 'Won 2 IPL titles with CSK' },
      { name: 'Josh Hazlewood', isOdd: false, note: 'Won IPL 2021 with CSK' },
      { name: 'Imran Tahir', isOdd: false, note: 'Won 2019 Purple Cap with CSK' },
      { name: 'Rashid Khan', isOdd: true, note: 'Played only for SRH and GT' },
    ],
  },
  {
    franchiseCode: 'SRH',
    franchiseName: 'Sunrisers Hyderabad',
    options: [
      { name: 'Mohammed Siraj', isOdd: false, note: 'Debuted for SRH in 2017' },
      { name: 'Trent Boult', isOdd: false, note: 'Played for SRH in 2015–2016' },
      { name: 'KL Rahul', isOdd: false, note: 'Played for SRH in 2014–2015' },
      { name: 'Sunil Narine', isOdd: true, note: 'Only ever played for Kolkata Knight Riders' },
    ],
  },
  {
    franchiseCode: 'DC',
    franchiseName: 'Delhi Capitals',
    options: [
      { name: 'Andre Russell', isOdd: false, note: 'Started IPL with Delhi in 2012–2013' },
      { name: 'AB de Villiers', isOdd: false, note: 'Played for Delhi in 2008–2010' },
      { name: 'Pat Cummins', isOdd: false, note: 'Played for Delhi in 2017' },
      { name: 'MS Dhoni', isOdd: true, note: 'Never played for Delhi' },
    ],
  },
];
