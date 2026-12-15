import { AuctionModeId, AuctionSet, LeagueId, Player, PlayerRole } from '../types';

type RawPlayerTuple = [
  id: string,
  name: string,
  country: string,
  countryCode: string,
  role: PlayerRole,
  set: AuctionSet,
  basePrice: number,
  rating: number,
  matches: number,
  runs: number,
  avg: number,
  sr: number,
  wickets: number,
  econ: number,
  sixes: number,
  note: string,
  previousTeam?: string,
  iplTeams?: string[]
];

function mapIPL(t: RawPlayerTuple, modes?: AuctionModeId[]): Player {
  const [
    id,
    name,
    country,
    countryCode,
    role,
    set,
    basePrice,
    rating,
    matches,
    runs,
    avg,
    sr,
    wickets,
    econ,
    sixes,
    note,
    previousTeam,
    iplTeams,
  ] = t;
  return {
    id,
    name,
    country,
    countryCode,
    isOverseas: country !== 'India',
    role,
    set,
    basePrice,
    rating,
    stats: { matches, runs, avg, sr, wickets, econ, sixes },
    note,
    leagues: ['IPL'],
    modes,
    previousTeam,
    iplTeams: iplTeams ?? (previousTeam ? [previousTeam] : []),
  };
}

function mapHundred(t: RawPlayerTuple): Player {
  const [
    id,
    name,
    country,
    countryCode,
    role,
    set,
    basePrice,
    rating,
    matches,
    runs,
    avg,
    sr,
    wickets,
    econ,
    sixes,
    note,
    previousTeam,
  ] = t;
  return {
    id,
    name,
    country,
    countryCode,
    isOverseas: country !== 'England',
    role,
    set,
    basePrice,
    rating,
    stats: { matches, runs, avg, sr, wickets, econ, sixes },
    note,
    leagues: ['HUNDRED'],
    modes: ['HUNDRED_2026'],
    previousTeam,
  };
}

const IPL_CORE_TUPLES: RawPlayerTuple[] = [
  // SET 1: MARQUEE
  ['p1', 'Virat Kohli', 'India', 'IN', 'Batsman', 'MARQUEE', 200, 97, 252, 8004, 38.7, 132.0, 4, 8.8, 272, 'IPL all-time leading run-scorer & chase master', 'RCB', ['RCB']],
  ['p2', 'Jasprit Bumrah', 'India', 'IN', 'Bowler', 'MARQUEE', 200, 98, 133, 69, 9.8, 104.2, 165, 7.3, 4, 'Premier death & powerplay fast bowler', 'MI', ['MI']],
  ['p3', 'Rohit Sharma', 'India', 'IN', 'Batsman', 'MARQUEE', 200, 94, 257, 6628, 29.7, 131.1, 15, 8.0, 280, '5-time IPL winning captain & explosive opener', 'MI', ['MI', 'DC']],
  ['p4', 'Rishabh Pant', 'India', 'IN', 'Wicket-Keeper', 'MARQUEE', 200, 94, 111, 3284, 35.3, 148.9, 0, 0, 154, 'Fearless middle-order keeper-batter & captain', 'LSG', ['DC', 'LSG']],
  ['p5', 'Shreyas Iyer', 'India', 'IN', 'Batsman', 'MARQUEE', 200, 93, 115, 3127, 32.2, 127.5, 0, 0, 113, 'Title-winning captain & spin-hitting anchor', 'PBKS', ['DC', 'KKR', 'PBKS']],
  ['p6', 'Jos Buttler', 'England', 'GB', 'Wicket-Keeper', 'MARQUEE', 200, 95, 107, 3582, 38.1, 147.5, 0, 0, 161, 'Destructive white-ball opener & keeper', 'GT', ['MI', 'RR', 'GT']],
  ['p7', 'Rashid Khan', 'Afghanistan', 'AF', 'Bowler', 'MARQUEE', 200, 95, 121, 545, 14.3, 152.2, 149, 6.82, 39, 'World-class mystery leg-spinner & lower-order hitter', 'GT', ['SRH', 'GT']],
  ['p8', 'Hardik Pandya', 'India', 'IN', 'All-Rounder', 'MARQUEE', 200, 94, 137, 2525, 28.7, 145.6, 64, 9.0, 136, 'Pace-bowling finisher & championship leader', 'MI', ['MI', 'GT']],
  ['p9', 'Mitchell Starc', 'Australia', 'AU', 'Bowler', 'MARQUEE', 200, 92, 41, 105, 13.1, 109.4, 51, 8.21, 3, 'Left-arm express strike bowler with new-ball swing', 'DC', ['RCB', 'KKR', 'DC']],
  ['p10', 'KL Rahul', 'India', 'IN', 'Wicket-Keeper', 'MARQUEE', 200, 93, 132, 4683, 45.5, 134.6, 0, 0, 187, 'Consistent 600-run season accumulator & keeper', 'DC', ['RCB', 'SRH', 'PBKS', 'LSG', 'DC']],
  ['p11', 'Suryakumar Yadav', 'India', 'IN', 'Batsman', 'MARQUEE', 200, 96, 150, 3594, 32.4, 145.3, 0, 0, 130, '360-degree T20 superstar through the middle overs', 'MI', ['MI', 'KKR']],
  ['p12', 'Pat Cummins', 'Australia', 'AU', 'Bowler', 'MARQUEE', 200, 93, 58, 515, 18.4, 149.7, 63, 8.75, 29, 'Clutch captain & hit-the-deck fast bowler', 'SRH', ['KKR', 'DC', 'SRH']],

  // BA1: CAPPED BATTERS
  ['p13', 'Shubman Gill', 'India', 'IN', 'Batsman', 'BA1', 200, 94, 103, 3216, 37.8, 135.7, 0, 0, 95, 'Elegant top-order captain & Orange Cap winner', 'GT', ['KKR', 'GT']],
  ['p14', 'Yashasvi Jaiswal', 'India', 'IN', 'Batsman', 'BA1', 200, 93, 53, 1607, 32.1, 150.6, 0, 0, 64, 'Fearless left-handed powerplay aggressor', 'RR', ['RR']],
  ['p15', 'Ruturaj Gaikwad', 'India', 'IN', 'Batsman', 'BA1', 200, 92, 66, 2380, 41.8, 136.9, 0, 0, 91, 'Classical timing opener & CSK skipper', 'CSK', ['CSK']],
  ['p16', 'Travis Head', 'Australia', 'AU', 'Batsman', 'BA1', 200, 94, 25, 772, 36.8, 174.3, 2, 9.4, 40, 'Ultra-aggressive powerplay destroyer', 'SRH', ['RCB', 'SRH']],
  ['p17', 'Abhishek Sharma', 'India', 'IN', 'Batsman', 'BA1', 150, 91, 63, 1377, 25.5, 155.2, 11, 8.3, 73, 'Explosive left-hand opener with handy left-arm spin', 'SRH', ['DC', 'SRH']],
  ['p18', 'Rinku Singh', 'India', 'IN', 'Batsman', 'BA1', 150, 90, 46, 893, 30.8, 143.3, 0, 0, 46, 'Ice-cold death-overs finisher', 'KKR', ['PBKS', 'KKR']],
  ['p19', 'Tilak Varma', 'India', 'IN', 'Batsman', 'BA1', 150, 90, 38, 1156, 39.9, 146.3, 0, 0, 49, 'Composed left-handed middle-order anchor', 'MI', ['MI']],
  ['p20', 'Shivam Dube', 'India', 'IN', 'Batsman', 'BA1', 150, 89, 65, 1502, 30.0, 146.7, 5, 9.6, 101, 'Long-levered six-hitter against spin', 'CSK', ['RCB', 'RR', 'CSK']],
  ['p21', 'Faf du Plessis', 'South Africa', 'ZA', 'Batsman', 'BA1', 150, 88, 145, 4571, 36.0, 136.4, 0, 0, 166, 'Athletic captain & reliable top-order run bank', 'DC', ['CSK', 'RCB', 'DC']],
  ['p22', 'Sai Sudharsan', 'India', 'IN', 'Batsman', 'BA1', 100, 89, 25, 1034, 47.0, 139.2, 0, 0, 29, 'High-average left-hander with silky strokeplay', 'GT', ['GT']],
  ['p23', 'Rajat Patidar', 'India', 'IN', 'Batsman', 'BA1', 150, 89, 27, 799, 34.7, 158.8, 0, 0, 54, 'Middle-overs spin destroyer & RCB leader', 'RCB', ['RCB']],
  ['p24', 'David Miller', 'South Africa', 'ZA', 'Batsman', 'BA1', 150, 88, 130, 2924, 36.6, 139.2, 0, 0, 134, 'Proven left-handed chase finisher', 'LSG', ['PBKS', 'RR', 'GT', 'LSG']],
  ['p25', 'Jake Fraser-McGurk', 'Australia', 'AU', 'Batsman', 'BA1', 150, 86, 9, 330, 36.7, 234.0, 0, 0, 28, '230+ SR powerplay blitz opener', 'DC', ['DC']],
  ['p26', 'Devon Conway', 'New Zealand', 'NZ', 'Batsman', 'BA1', 150, 87, 23, 924, 48.6, 141.3, 0, 0, 30, 'Subcontinent-savvy left-hand opener', 'CSK', ['CSK']],
  ['p27', 'Shimron Hetmyer', 'West Indies', 'WI', 'Batsman', 'BA1', 150, 87, 72, 1243, 31.1, 153.1, 0, 0, 82, 'Explosive lower-middle finisher', 'RR', ['RCB', 'DC', 'RR']],
  ['p28', 'Tristan Stubbs', 'South Africa', 'ZA', 'Batsman', 'BA1', 150, 89, 18, 405, 45.0, 175.3, 3, 7.5, 29, '360-degree finisher & part-time offie', 'DC', ['MI', 'DC']],

  // AL1: CAPPED ALL-ROUNDERS
  ['p29', 'Sunil Narine', 'West Indies', 'WI', 'All-Rounder', 'AL1', 200, 95, 177, 1534, 17.4, 165.8, 180, 6.73, 102, '3-time IPL MVP — mystery spin + powerplay blitz', 'KKR', ['KKR']],
  ['p30', 'Andre Russell', 'West Indies', 'WI', 'All-Rounder', 'AL1', 200, 93, 126, 2484, 29.2, 174.9, 115, 9.3, 209, 'Unstoppable death-overs powerhouse & wicket-taker', 'KKR', ['DC', 'KKR']],
  ['p31', 'Ravindra Jadeja', 'India', 'IN', 'All-Rounder', 'AL1', 200, 93, 240, 2959, 27.4, 129.7, 160, 7.6, 107, 'Gun fielder, economical left-arm spin & finisher', 'CSK', ['RR', 'CSK', 'GT']],
  ['p32', 'Axar Patel', 'India', 'IN', 'All-Rounder', 'AL1', 200, 92, 150, 1653, 21.5, 130.9, 123, 7.28, 72, 'Controlling left-arm spinner & clutch middle-order bat', 'DC', ['PBKS', 'DC']],
  ['p33', 'Liam Livingstone', 'England', 'GB', 'All-Rounder', 'AL1', 200, 89, 39, 939, 28.5, 162.5, 11, 8.9, 64, 'Monster six-hitter who bowls both off & leg spin', 'RCB', ['RR', 'PBKS', 'RCB']],
  ['p34', 'Glenn Maxwell', 'Australia', 'AU', 'All-Rounder', 'AL1', 150, 88, 134, 2771, 24.7, 156.7, 37, 8.28, 160, 'Game-breaking middle-overs accelerator & off-spin', 'PBKS', ['MI', 'PBKS', 'DC', 'RCB']],
  ['p35', 'Sam Curran', 'England', 'GB', 'All-Rounder', 'AL1', 150, 88, 59, 883, 25.2, 136.5, 58, 9.5, 38, 'Left-arm swing bowler & flexible middle-order bat', 'CSK', ['PBKS', 'CSK']],
  ['p36', 'Marcus Stoinis', 'Australia', 'AU', 'All-Rounder', 'AL1', 150, 89, 96, 1866, 28.3, 142.0, 43, 9.4, 91, 'Heavy-ball pace all-rounder & power hitter', 'PBKS', ['PBKS', 'RCB', 'DC', 'LSG']],
  ['p37', 'Nitish Kumar Reddy', 'India', 'IN', 'All-Rounder', 'AL1', 150, 88, 15, 303, 33.7, 142.9, 3, 11.6, 21, 'Emerging Indian pace-bowling all-rounder', 'SRH', ['SRH']],
  ['p38', 'Venkatesh Iyer', 'India', 'IN', 'All-Rounder', 'AL1', 150, 89, 51, 1326, 31.6, 137.1, 3, 9.6, 61, 'Playoff match-winner & versatile left-hander', 'KKR', ['KKR']],
  ['p39', 'Cameron Green', 'Australia', 'AU', 'All-Rounder', 'AL1', 200, 90, 29, 707, 41.6, 153.7, 16, 9.0, 32, 'High-ceiling top-order pace all-rounder', 'RCB', ['MI', 'RCB']],
  ['p40', 'Marco Jansen', 'South Africa', 'ZA', 'All-Rounder', 'AL1', 125, 87, 21, 66, 13.2, 115.8, 20, 9.5, 3, '6ft 8in left-arm bounce bowler & lower-order bat', 'PBKS', ['MI', 'SRH', 'PBKS']],
  ['p41', 'Washington Sundar', 'India', 'IN', 'All-Rounder', 'AL1', 100, 85, 60, 378, 14.0, 116.3, 37, 7.55, 12, 'Powerplay off-spinner & composed left-hand batter', 'GT', ['RCB', 'SRH', 'GT']],
  ['p42', 'Mitchell Marsh', 'Australia', 'AU', 'All-Rounder', 'AL1', 150, 88, 42, 665, 19.6, 127.6, 37, 8.5, 36, 'Explosive top-order hitter & medium pace', 'LSG', ['SRH', 'DC', 'LSG']],
  ['p43', 'Rachin Ravindra', 'New Zealand', 'NZ', 'All-Rounder', 'AL1', 125, 86, 10, 222, 22.2, 160.9, 0, 0, 12, 'Left-handed powerplay dasher & left-arm spin', 'CSK', ['CSK']],
  ['p44', 'Krunal Pandya', 'India', 'IN', 'All-Rounder', 'AL1', 125, 86, 127, 1647, 22.6, 132.8, 76, 7.36, 56, 'Darting left-arm spin & street-smart batting', 'RCB', ['MI', 'LSG', 'RCB']],

  // WK1: CAPPED WICKET-KEEPERS
  ['p45', 'MS Dhoni', 'India', 'IN', 'Wicket-Keeper', 'WK1', 200, 92, 264, 5243, 39.1, 137.5, 0, 0, 252, 'Iconic finisher, lightning glovework & captaincy brain', 'CSK', ['CSK']],
  ['p46', 'Heinrich Klaasen', 'South Africa', 'ZA', 'Wicket-Keeper', 'WK1', 200, 95, 35, 993, 38.2, 168.3, 0, 0, 62, 'Premier spin-hitter & death-overs destroyer', 'SRH', ['RR', 'RCB', 'SRH']],
  ['p47', 'Nicholas Pooran', 'West Indies', 'WI', 'Wicket-Keeper', 'WK1', 200, 94, 76, 1769, 32.2, 162.3, 0, 0, 127, 'Left-handed power-hitter who clears every boundary', 'LSG', ['PBKS', 'SRH', 'LSG']],
  ['p48', 'Sanju Samson', 'India', 'IN', 'Wicket-Keeper', 'WK1', 200, 92, 168, 4419, 30.7, 138.9, 0, 0, 206, 'Graceful top-order captain & six-hitting keeper', 'RR', ['RR', 'DC']],
  ['p49', 'Phil Salt', 'England', 'GB', 'Wicket-Keeper', 'WK1', 150, 91, 21, 653, 34.4, 175.5, 0, 0, 39, '175+ SR powerplay keeper-opener', 'RCB', ['DC', 'KKR', 'RCB']],
  ['p50', 'Ishan Kishan', 'India', 'IN', 'Wicket-Keeper', 'WK1', 150, 89, 105, 2644, 28.4, 135.9, 0, 0, 119, 'Aggressive left-handed opener & athletic keeper', 'SRH', ['MI', 'GT', 'SRH']],
  ['p51', 'Quinton de Kock', 'South Africa', 'ZA', 'Wicket-Keeper', 'WK1', 150, 89, 107, 3157, 31.3, 134.2, 0, 0, 123, 'Experienced left-hand opener & safe gloves', 'KKR', ['SRH', 'DC', 'RCB', 'MI', 'LSG', 'KKR']],
  ['p52', 'Jitesh Sharma', 'India', 'IN', 'Wicket-Keeper', 'WK1', 100, 85, 40, 730, 22.8, 151.1, 0, 0, 44, 'Lower-order keeper-finisher with 150+ SR', 'RCB', ['PBKS', 'RCB']],
  ['p53', 'Dhruv Jurel', 'India', 'IN', 'Wicket-Keeper', 'WK1', 125, 86, 27, 347, 24.8, 151.5, 0, 0, 18, 'Composed middle-order finisher & sharp keeper', 'RR', ['RR']],
  ['p54', 'Josh Inglis', 'Australia', 'AU', 'Wicket-Keeper', 'WK1', 125, 86, 12, 310, 31.0, 158.0, 0, 0, 19, '360-degree keeper-batter vs pace & spin', 'PBKS', ['PBKS']],
  ['p55', 'Ryan Rickelton', 'South Africa', 'ZA', 'Wicket-Keeper', 'WK1', 100, 85, 14, 340, 28.3, 149.1, 0, 0, 17, 'Dynamic left-hand SA20 standout opener', 'MI', ['MI']],
  ['p56', 'Rahmanullah Gurbaz', 'Afghanistan', 'AF', 'Wicket-Keeper', 'WK1', 100, 84, 14, 289, 20.6, 133.8, 0, 0, 18, 'Fearless powerplay keeper-batter', 'KKR', ['GT', 'KKR']],

  // FA1: CAPPED FAST BOWLERS
  ['p57', 'Arshdeep Singh', 'India', 'IN', 'Bowler', 'FA1', 200, 93, 65, 29, 4.8, 72.5, 76, 9.03, 1, 'India #1 T20I left-arm death & swing bowler', 'PBKS', ['PBKS']],
  ['p58', 'Mohammed Shami', 'India', 'IN', 'Bowler', 'FA1', 200, 92, 110, 74, 6.2, 85.1, 127, 8.44, 2, 'Purple Cap winner with lethal upright seam', 'SRH', ['KKR', 'DC', 'PBKS', 'GT', 'SRH']],
  ['p59', 'Mohammed Siraj', 'India', 'IN', 'Bowler', 'FA1', 150, 90, 93, 109, 10.9, 90.8, 93, 8.65, 4, 'Fiery powerplay swing & wobble-seam specialist', 'GT', ['SRH', 'RCB', 'GT']],
  ['p60', 'Trent Boult', 'New Zealand', 'NZ', 'Bowler', 'FA1', 200, 92, 104, 84, 10.5, 96.6, 121, 8.29, 3, 'First-over wicket magnet with late inswing', 'MI', ['SRH', 'KKR', 'DC', 'MI', 'RR']],
  ['p61', 'Kagiso Rabada', 'South Africa', 'ZA', 'Bowler', 'FA1', 200, 91, 80, 206, 11.4, 104.0, 117, 8.48, 8, 'Express strike bowler with 117 IPL scalps', 'GT', ['DC', 'PBKS', 'GT']],
  ['p62', 'Josh Hazlewood', 'Australia', 'AU', 'Bowler', 'FA1', 200, 91, 27, 19, 9.5, 76.0, 35, 8.06, 0, 'Metronomic bounce & hard-length specialist', 'RCB', ['CSK', 'RCB']],
  ['p63', 'Matheesha Pathirana', 'Sri Lanka', 'LK', 'Bowler', 'FA1', 150, 90, 20, 0, 0, 0, 34, 7.88, 0, 'Slingy 150kph death-overs yorker weapon', 'CSK', ['CSK']],
  ['p64', 'Harshit Rana', 'India', 'IN', 'Bowler', 'FA1', 150, 88, 21, 2, 2.0, 40.0, 25, 9.0, 0, 'Hit-the-deck pace & slower-ball death specialist', 'KKR', ['KKR']],
  ['p65', 'Jofra Archer', 'England', 'GB', 'Bowler', 'FA1', 200, 90, 40, 199, 14.2, 154.3, 48, 7.44, 12, '150kph express pace & bouncy bouncers', 'RR', ['RR', 'MI']],
  ['p66', 'Bhuvneshwar Kumar', 'India', 'IN', 'Bowler', 'FA1', 150, 89, 176, 306, 8.5, 95.3, 181, 7.56, 4, 'Two-time Purple Cap swing & knuckle-ball master', 'RCB', ['SRH', 'RCB']],
  ['p67', 'T Natarajan', 'India', 'IN', 'Bowler', 'FA1', 150, 87, 61, 3, 3.0, 60.0, 67, 8.83, 0, 'Pinpoint left-arm death yorker specialist', 'DC', ['PBKS', 'SRH', 'DC']],
  ['p68', 'Avesh Khan', 'India', 'IN', 'Bowler', 'FA1', 125, 86, 63, 40, 10.0, 133.3, 74, 8.91, 2, 'High-arm pace bowler for middle & death overs', 'LSG', ['RCB', 'DC', 'LSG', 'RR']],
  ['p69', 'Mukesh Kumar', 'India', 'IN', 'Bowler', 'FA1', 100, 84, 20, 10, 5.0, 76.9, 24, 9.75, 0, 'Skiddy seam & accurate death yorkers', 'DC', ['DC']],
  ['p70', 'Prasidh Krishna', 'India', 'IN', 'Bowler', 'FA1', 125, 86, 51, 9, 4.5, 52.9, 49, 8.92, 0, 'Tall hit-the-deck fast bowler', 'GT', ['KKR', 'RR', 'GT']],
  ['p71', 'Mayank Yadav', 'India', 'IN', 'Bowler', 'FA1', 150, 87, 4, 0, 0, 0, 7, 6.99, 0, '156kph raw express pace sensation', 'LSG', ['LSG']],
  ['p72', 'Khaleel Ahmed', 'India', 'IN', 'Bowler', 'FA1', 100, 85, 57, 1, 0.5, 25.0, 74, 8.83, 0, 'Left-arm new-ball swing wicket-taker', 'CSK', ['SRH', 'DC', 'CSK']],

  // SP1: CAPPED SPINNERS
  ['p73', 'Kuldeep Yadav', 'India', 'IN', 'Bowler', 'SP1', 200, 93, 84, 183, 14.1, 88.8, 87, 8.17, 3, 'India premier left-arm wrist-spinner', 'DC', ['KKR', 'DC']],
  ['p74', 'Yuzvendra Chahal', 'India', 'IN', 'Bowler', 'SP1', 200, 93, 160, 37, 4.6, 43.5, 205, 7.84, 0, 'IPL all-time leading wicket-taker (205 wickets)', 'PBKS', ['MI', 'RCB', 'RR', 'PBKS']],
  ['p75', 'Varun Chakaravarthy', 'India', 'IN', 'Bowler', 'SP1', 200, 92, 71, 26, 6.5, 63.4, 83, 7.56, 0, 'Mystery spinner dominating powerplay & death overs', 'KKR', ['PBKS', 'KKR']],
  ['p76', 'Ravi Bishnoi', 'India', 'IN', 'Bowler', 'SP1', 150, 88, 66, 33, 4.7, 73.3, 63, 7.82, 1, 'Zippy wrong-un specialist & agile fielder', 'LSG', ['PBKS', 'LSG']],
  ['p77', 'Noor Ahmad', 'Afghanistan', 'AF', 'Bowler', 'SP1', 150, 89, 23, 15, 7.5, 88.2, 24, 8.04, 0, 'Rapid left-arm wrist spinner built for Chepauk', 'CSK', ['GT', 'CSK']],
  ['p78', 'Wanindu Hasaranga', 'Sri Lanka', 'LK', 'Bowler', 'SP1', 150, 87, 26, 72, 9.0, 102.9, 35, 8.13, 3, 'Wicket-taking leg-spinner & pinch-hitter', 'RR', ['RCB', 'RR']],
  ['p79', 'Adam Zampa', 'Australia', 'AU', 'Bowler', 'SP1', 125, 86, 20, 15, 5.0, 62.5, 29, 8.21, 0, 'Tactical T20 World Cup leg-spinner', 'SRH', ['RCB', 'RR', 'SRH']],
  ['p80', 'Ravichandran Ashwin', 'India', 'IN', 'Bowler', 'SP1', 150, 88, 212, 800, 13.6, 118.2, 180, 7.12, 26, 'Tactical spin legend with carrom ball mastery', 'CSK', ['CSK', 'PBKS', 'DC', 'RR']],
  ['p81', 'Maheesh Theekshana', 'Sri Lanka', 'LK', 'Bowler', 'SP1', 100, 84, 27, 7, 7.0, 70.0, 25, 7.66, 0, 'Powerplay carrom-ball specialist', 'RR', ['CSK', 'RR']],
  ['p82', 'Sai Kishore', 'India', 'IN', 'Bowler', 'SP1', 75, 84, 10, 13, 13.0, 162.5, 13, 8.32, 1, 'Tall accurate left-arm orthodox spinner', 'GT', ['CSK', 'GT']],

  // UBA1 / UAL1 / UBW1: UNCAPPED STARS
  ['p83', 'Shashank Singh', 'India', 'IN', 'Batsman', 'UBA1', 50, 86, 24, 423, 38.5, 159.6, 1, 10.0, 24, 'Breakout middle-order finisher', 'PBKS', ['SRH', 'PBKS']],
  ['p84', 'Ashutosh Sharma', 'India', 'IN', 'Batsman', 'UBA1', 50, 84, 11, 189, 27.0, 167.3, 0, 0, 15, 'Fearless impact finisher vs yorkers', 'DC', ['PBKS', 'DC']],
  ['p85', 'Prabhsimran Singh', 'India', 'IN', 'Wicket-Keeper', 'UBA1', 75, 85, 34, 756, 22.9, 146.2, 0, 0, 39, 'Explosive uncapped powerplay opener', 'PBKS', ['PBKS']],
  ['p86', 'Angkrish Raghuvanshi', 'India', 'IN', 'Batsman', 'UBA1', 50, 82, 10, 163, 23.3, 155.2, 0, 0, 8, 'Classy young top-order stroke-maker', 'KKR', ['KKR']],
  ['p87', 'Nehal Wadhera', 'India', 'IN', 'Batsman', 'UBA1', 50, 83, 20, 350, 23.3, 140.0, 0, 0, 18, 'Clean left-handed middle-order striker', 'PBKS', ['MI', 'PBKS']],
  ['p88', 'Ayush Badoni', 'India', 'IN', 'Batsman', 'UBA1', 50, 83, 42, 634, 24.4, 134.0, 2, 7.6, 26, 'Resourceful 360-degree finisher', 'LSG', ['LSG']],
  ['p89', 'Naman Dhir', 'India', 'IN', 'All-Rounder', 'UAL1', 50, 83, 7, 140, 23.3, 177.2, 0, 0, 10, '177 SR middle-order hitter & off-spin', 'MI', ['MI']],
  ['p90', 'Riyan Parag', 'India', 'IN', 'All-Rounder', 'UAL1', 100, 88, 70, 1173, 24.4, 135.1, 4, 9.8, 60, '573-run breakout #4 batter & leg-spin', 'RR', ['RR']],
  ['p91', 'Shahrukh Khan', 'India', 'IN', 'All-Rounder', 'UAL1', 50, 82, 40, 553, 20.5, 142.5, 0, 0, 36, 'Powerful lower-order finisher', 'GT', ['PBKS', 'GT']],
  ['p92', 'Ramandeep Singh', 'India', 'IN', 'All-Rounder', 'UAL1', 50, 84, 20, 170, 24.3, 175.3, 6, 9.2, 14, 'Electric fielder & 175+ SR death hitter', 'KKR', ['MI', 'KKR']],
  ['p93', 'Harpreet Brar', 'India', 'IN', 'All-Rounder', 'UAL1', 50, 82, 41, 211, 21.1, 121.3, 25, 7.82, 11, 'Economical left-arm finger spinner', 'PBKS', ['PBKS']],
  ['p94', 'Abdul Samad', 'India', 'IN', 'Batsman', 'UBA1', 50, 82, 50, 577, 19.2, 146.1, 2, 11.2, 37, 'High-bat-speed six-hitter', 'LSG', ['SRH', 'LSG']],
  ['p95', 'Harshal Patel', 'India', 'IN', 'Bowler', 'UBW1', 150, 88, 106, 248, 9.9, 121.6, 135, 8.74, 12, '2-time Purple Cap slower-ball ace', 'SRH', ['RCB', 'DC', 'PBKS', 'SRH']],
  ['p96', 'Sandeep Sharma', 'India', 'IN', 'Bowler', 'UBW1', 75, 86, 127, 54, 6.8, 80.6, 137, 7.88, 0, 'Swing & wide-yorker death specialist', 'RR', ['PBKS', 'SRH', 'RR']],
  ['p97', 'Vaibhav Arora', 'India', 'IN', 'Bowler', 'UBW1', 50, 83, 21, 9, 4.5, 69.2, 22, 9.15, 0, 'New-ball swing bowler for powerplay breakthroughs', 'KKR', ['PBKS', 'KKR']],
  ['p98', 'Yash Dayal', 'India', 'IN', 'Bowler', 'UBW1', 75, 85, 28, 0, 0, 0, 28, 9.46, 0, 'Left-arm swing & clutch final-over defender', 'RCB', ['GT', 'RCB']],
  ['p99', 'Tushar Deshpande', 'India', 'IN', 'Bowler', 'UBW1', 50, 83, 36, 21, 7.0, 123.5, 42, 9.65, 1, 'Wicket-taking middle & death pacer', 'RR', ['DC', 'CSK', 'RR']],
  ['p100', 'Mohsin Khan', 'India', 'IN', 'Bowler', 'UBW1', 50, 83, 24, 25, 6.3, 83.3, 27, 8.51, 1, 'Left-arm bounce & tight death overs', 'LSG', ['LSG']],
  ['p101', 'Suyash Sharma', 'India', 'IN', 'Bowler', 'UBW1', 50, 82, 13, 0, 0, 0, 10, 8.5, 0, 'Quick skiddy mystery leg-spinner', 'RCB', ['KKR', 'RCB']],
  ['p102', 'Anshul Kamboj', 'India', 'IN', 'All-Rounder', 'UAL1', 40, 81, 6, 12, 12.0, 120.0, 6, 8.9, 1, 'Skiddy seam & handy lower-order bat', 'CSK', ['MI', 'CSK']],
  ['p103', 'Digvesh Rathi', 'India', 'IN', 'Bowler', 'UBW1', 30, 81, 10, 8, 8.0, 100.0, 13, 7.9, 0, 'Tricky mystery spinner with sharp variations', 'LSG', ['LSG']],
  ['p104', 'Priyansh Arya', 'India', 'IN', 'Batsman', 'UBA1', 30, 82, 10, 280, 28.0, 178.0, 0, 0, 19, 'Left-handed powerplay six-hitting dynamo', 'PBKS', ['PBKS']],
  ['p105', 'Vipraj Nigam', 'India', 'IN', 'All-Rounder', 'UAL1', 30, 81, 10, 110, 22.0, 155.0, 11, 8.3, 7, 'Attacking leg-spinner & clean lower-order hitter', 'DC', ['DC']],
  ['p106', 'Shubham Dubey', 'India', 'IN', 'Batsman', 'UBA1', 30, 80, 12, 185, 26.4, 159.0, 0, 0, 13, 'Left-handed impact finisher', 'RR', ['RR']],
];

const LEGENDS_TUPLES: RawPlayerTuple[] = [
  ['lg1', 'AB de Villiers', 'South Africa', 'ZA', 'Wicket-Keeper', 'LEGENDS', 200, 99, 184, 5162, 39.7, 151.7, 0, 0, 251, 'Mr. 360 — greatest finisher & match-winner in IPL history', 'RCB', ['DC', 'RCB']],
  ['lg2', 'Chris Gayle', 'West Indies', 'WI', 'Batsman', 'LEGENDS', 200, 98, 142, 4965, 39.7, 149.0, 18, 7.9, 357, 'Universe Boss — record 357 IPL sixes & 175* knock', 'RCB', ['KKR', 'RCB', 'PBKS']],
  ['lg3', 'Suresh Raina', 'India', 'IN', 'Batsman', 'LEGENDS', 200, 96, 205, 5528, 32.5, 136.7, 25, 7.4, 203, 'Mr. IPL — 4-time champion & unmatched #3 consistency', 'CSK', ['CSK', 'GT']],
  ['lg4', 'Lasith Malinga', 'Sri Lanka', 'LK', 'Bowler', 'LEGENDS', 200, 98, 122, 88, 5.5, 88.9, 170, 7.14, 4, 'Slinga Malinga — 170 wickets & 4 IPL titles', 'MI', ['MI']],
  ['lg5', 'Shane Watson', 'Australia', 'AU', 'All-Rounder', 'LEGENDS', 200, 96, 145, 3874, 30.9, 137.9, 92, 7.93, 190, '2-time IPL MVP & final-winning centurion', 'CSK', ['RR', 'RCB', 'CSK']],
  ['lg6', 'Kieron Pollard', 'West Indies', 'WI', 'All-Rounder', 'LEGENDS', 200, 95, 189, 3412, 28.7, 147.3, 69, 8.78, 223, '5-time champion & clutch death-overs icon', 'MI', ['MI']],
  ['lg7', 'Dwayne Bravo', 'West Indies', 'WI', 'All-Rounder', 'LEGENDS', 200, 95, 161, 1560, 22.6, 129.6, 183, 8.38, 66, '2-time Purple Cap death-bowling DJ Champion', 'CSK', ['MI', 'CSK', 'GT']],
  ['lg8', 'David Warner', 'Australia', 'AU', 'Batsman', 'LEGENDS', 200, 97, 184, 6565, 40.5, 139.8, 0, 0, 236, '3-time Orange Cap winner & 2016 champion skipper', 'SRH', ['DC', 'SRH']],
  ['lg9', 'Shikhar Dhawan', 'India', 'IN', 'Batsman', 'LEGENDS', 150, 93, 222, 6769, 35.3, 127.1, 4, 8.2, 152, 'Gabbar — 6,769 IPL runs & back-to-back tons', 'PBKS', ['DC', 'MI', 'SRH', 'PBKS']],
  ['lg10', 'Yuvraj Singh', 'India', 'IN', 'All-Rounder', 'LEGENDS', 150, 92, 132, 2750, 24.8, 129.7, 36, 7.44, 149, 'White-ball icon with effortless six-hitting', 'PBKS', ['PBKS', 'RCB', 'DC', 'SRH', 'MI']],
  ['lg11', 'Gautam Gambhir', 'India', 'IN', 'Batsman', 'LEGENDS', 150, 93, 154, 4217, 31.0, 123.9, 0, 0, 59, '2-time KKR championship captain & gritty opener', 'KKR', ['DC', 'KKR']],
  ['lg12', 'Dale Steyn', 'South Africa', 'ZA', 'Bowler', 'LEGENDS', 150, 93, 95, 167, 7.3, 102.5, 97, 6.91, 5, 'Steyn Gun — terrifying outswing & 6.91 economy', 'SRH', ['RCB', 'SRH', 'GT']],
  ['lg13', 'Harbhajan Singh', 'India', 'IN', 'Bowler', 'LEGENDS', 150, 91, 163, 833, 15.7, 138.1, 150, 7.08, 42, '150 IPL wickets & clutch lower-order blows', 'MI', ['MI', 'CSK', 'KKR']],
  ['lg14', 'Virender Sehwag', 'India', 'IN', 'Batsman', 'LEGENDS', 150, 92, 104, 2728, 27.6, 155.4, 6, 10.4, 106, 'Original 155+ SR powerplay annihilator', 'DC', ['DC', 'PBKS']],
  ['lg15', 'Jacques Kallis', 'South Africa', 'ZA', 'All-Rounder', 'LEGENDS', 150, 93, 98, 2427, 28.6, 109.2, 65, 7.89, 44, 'Complete top-order anchor & seam bowler', 'KKR', ['RCB', 'KKR']],
  ['lg16', 'Adam Gilchrist', 'Australia', 'AU', 'Wicket-Keeper', 'LEGENDS', 150, 92, 80, 2069, 27.2, 138.4, 0, 0, 92, '2009 title-winning keeper-captain', 'PBKS', ['PBKS']],
  ['lg17', 'Zaheer Khan', 'India', 'IN', 'Bowler', 'LEGENDS', 150, 91, 100, 117, 7.3, 83.0, 102, 7.59, 2, 'Left-arm swing craftsman & knuckle-ball pioneer', 'DC', ['RCB', 'MI', 'DC']],
  ['lg18', 'Robin Uthappa', 'India', 'IN', 'Wicket-Keeper', 'LEGENDS', 125, 90, 205, 4952, 27.5, 130.4, 0, 0, 182, '2014 Orange Cap winner & walking assassin', 'KKR', ['MI', 'RCB', 'KKR', 'RR', 'CSK']],
  ['lg19', 'Imran Tahir', 'South Africa', 'ZA', 'Bowler', 'LEGENDS', 125, 91, 59, 33, 4.7, 78.6, 82, 7.76, 1, '2019 Purple Cap leg-spinner', 'CSK', ['DC', 'CSK']],
  ['lg20', 'Mitchell Johnson', 'Australia', 'AU', 'Bowler', 'LEGENDS', 125, 90, 54, 163, 12.5, 111.6, 61, 8.27, 5, '2013 & 2017 title-clinching left-arm thunderbolt', 'MI', ['MI', 'PBKS', 'KKR']],
];

const HUNDRED_TUPLES: RawPlayerTuple[] = [
  ['h1', 'Jos Buttler', 'England', 'GB', 'Wicket-Keeper', 'HUNDRED', 125, 96, 26, 840, 38.2, 152.4, 0, 0, 44, 'Explosive England white-ball captain & opener', 'MOR'],
  ['h2', 'Phil Salt', 'England', 'GB', 'Wicket-Keeper', 'HUNDRED', 125, 94, 34, 912, 31.4, 166.1, 0, 0, 51, 'Powerplay boundary machine for Manchester', 'MOR'],
  ['h3', 'Ben Stokes', 'England', 'GB', 'All-Rounder', 'HUNDRED', 125, 93, 10, 215, 26.9, 139.6, 7, 7.9, 11, 'Clutch marquee all-rounder & leader', 'NSC'],
  ['h4', 'Jofra Archer', 'England', 'GB', 'Bowler', 'HUNDRED', 125, 94, 18, 64, 10.7, 135.0, 24, 6.8, 4, '95mph express pace & death yorkers', 'SBR'],
  ['h5', 'Sam Curran', 'England', 'GB', 'All-Rounder', 'HUNDRED', 125, 92, 27, 598, 29.9, 148.5, 29, 8.1, 31, 'Tournament MVP — left-arm swing & middle-order sixes', 'OIN'],
  ['h6', 'Liam Livingstone', 'England', 'GB', 'All-Rounder', 'HUNDRED', 125, 92, 31, 792, 30.5, 158.0, 14, 8.2, 54, 'Biggest six-hitter in Hundred history', 'BPH'],
  ['h7', 'Will Jacks', 'England', 'GB', 'All-Rounder', 'HUNDRED', 100, 91, 32, 811, 28.0, 155.3, 18, 7.6, 46, 'Centurion opener & handy off-spin', 'OIN'],
  ['h8', 'Harry Brook', 'England', 'GB', 'Batsman', 'HUNDRED', 125, 92, 24, 650, 34.2, 156.2, 0, 0, 33, 'Clean-striking middle-order superstar', 'NSC'],
  ['h9', 'Rashid Khan', 'Afghanistan', 'AF', 'Bowler', 'HUNDRED', 125, 96, 29, 182, 15.2, 154.0, 38, 6.1, 13, 'Unplayable mystery leg-spin at The Oval/Trent', 'TRT'],
  ['h10', 'Sunil Narine', 'West Indies', 'WI', 'All-Rounder', 'HUNDRED', 125, 94, 24, 310, 19.4, 161.2, 29, 6.2, 22, 'Economical mystery spin & pinch-hitting', 'OIN'],
  ['h11', 'Adil Rashid', 'England', 'GB', 'Bowler', 'HUNDRED', 100, 91, 34, 58, 8.3, 110.0, 42, 6.9, 1, 'Premier white-ball wrist-spinner', 'NSC'],
  ['h12', 'Mark Wood', 'England', 'GB', 'Bowler', 'HUNDRED', 100, 90, 14, 24, 8.0, 120.0, 19, 7.4, 1, '95mph raw pace enforcer', 'LSP'],
  ['h13', 'Jonny Bairstow', 'England', 'GB', 'Wicket-Keeper', 'HUNDRED', 100, 89, 25, 678, 30.8, 151.0, 0, 0, 34, 'Destructive top-order striker', 'WFR'],
  ['h14', 'Moeen Ali', 'England', 'GB', 'All-Rounder', 'HUNDRED', 100, 88, 32, 624, 24.0, 145.6, 21, 7.8, 38, 'Experienced spin-all-rounder & captain', 'BPH'],
  ['h15', 'Nicholas Pooran', 'West Indies', 'WI', 'Wicket-Keeper', 'HUNDRED', 125, 94, 16, 495, 35.4, 165.0, 0, 0, 36, 'Overseas left-hand power-hitter', 'NSC'],
  ['h16', 'Kieron Pollard', 'West Indies', 'WI', 'All-Rounder', 'HUNDRED', 100, 88, 22, 480, 30.0, 157.0, 12, 8.4, 35, 'Death-overs finisher & tactical leader', 'SBR'],
  ['h17', 'Shaheen Shah Afridi', 'Pakistan', 'PK', 'Bowler', 'HUNDRED', 125, 92, 16, 48, 9.6, 125.0, 22, 7.2, 3, 'Lethal left-arm first-five-ball swing', 'WFR'],
  ['h18', 'Trent Boult', 'New Zealand', 'NZ', 'Bowler', 'HUNDRED', 125, 92, 18, 19, 6.3, 95.0, 24, 6.9, 1, 'Powerplay swing specialist', 'BPH'],
  ['h19', 'Ben Duckett', 'England', 'GB', 'Batsman', 'HUNDRED', 100, 90, 34, 890, 31.8, 147.8, 0, 0, 28, 'Busy reverse-sweeping opener', 'BPH'],
  ['h20', 'Jacob Bethell', 'England', 'GB', 'All-Rounder', 'HUNDRED', 75, 87, 18, 412, 29.4, 151.2, 8, 7.7, 21, 'Dynamic left-hand young England star', 'BPH'],
  ['h21', 'Jamie Smith', 'England', 'GB', 'Wicket-Keeper', 'HUNDRED', 75, 87, 18, 420, 28.0, 149.0, 0, 0, 22, 'Clean-hitting keeper-batter', 'BPH'],
  ['h22', 'Gus Atkinson', 'England', 'GB', 'Bowler', 'HUNDRED', 75, 88, 18, 65, 13.0, 138.0, 23, 7.6, 4, '90mph hit-the-deck seamer', 'OIN'],
  ['h23', 'Reece Topley', 'England', 'GB', 'Bowler', 'HUNDRED', 75, 86, 26, 21, 5.2, 84.0, 30, 7.8, 1, 'Tall left-arm swing & death bowler', 'NSC'],
  ['h24', 'Chris Jordan', 'England', 'GB', 'Bowler', 'HUNDRED', 75, 86, 34, 210, 15.0, 142.0, 38, 8.1, 12, 'Yorker specialist & boundary fielder', 'SBR'],
  ['h25', 'Alex Hales', 'England', 'GB', 'Batsman', 'HUNDRED', 100, 88, 32, 795, 26.5, 153.4, 0, 0, 44, 'Veteran T20 powerplay blaster', 'TRT'],
  ['h26', 'Joe Root', 'England', 'GB', 'Batsman', 'HUNDRED', 100, 89, 18, 470, 33.6, 135.2, 9, 7.1, 10, 'Classy anchor & golden-arm off-spin', 'TRT'],
  ['h27', 'Dawid Malan', 'England', 'GB', 'Batsman', 'HUNDRED', 75, 86, 31, 780, 30.0, 136.4, 0, 0, 29, 'Reliable left-handed #3', 'OIN'],
  ['h28', 'Jordan Cox', 'England', 'GB', 'Wicket-Keeper', 'HUNDRED', 60, 85, 24, 540, 28.4, 144.8, 0, 0, 24, 'Innovative middle-order finisher', 'OIN'],
  ['h29', 'Zak Crawley', 'England', 'GB', 'Batsman', 'HUNDRED', 75, 85, 24, 590, 25.7, 143.0, 0, 0, 23, 'Tall aggressive opening bat', 'LSP'],
  ['h30', 'Shimron Hetmyer', 'West Indies', 'WI', 'Batsman', 'HUNDRED', 75, 87, 16, 390, 30.0, 159.0, 0, 0, 27, 'Left-handed finishing power', 'LSP'],
  ['h31', 'Liam Dawson', 'England', 'GB', 'All-Rounder', 'HUNDRED', 75, 86, 32, 340, 20.0, 134.0, 31, 6.8, 15, 'Economical left-arm spin & middle-order bat', 'LSP'],
  ['h32', 'James Vince', 'England', 'GB', 'Batsman', 'HUNDRED', 100, 88, 36, 985, 31.8, 141.0, 0, 0, 32, 'Southern Brave title-winning skipper', 'SBR'],
  ['h33', 'Tom Banton', 'England', 'GB', 'Wicket-Keeper', 'HUNDRED', 75, 85, 28, 620, 24.8, 149.2, 0, 0, 30, 'Inventive scoop-playing opener', 'WFR'],
  ['h34', 'Sam Billings', 'England', 'GB', 'Wicket-Keeper', 'HUNDRED', 75, 85, 33, 610, 25.4, 141.0, 0, 0, 24, 'Agile keeper & captain', 'OIN'],
  ['h35', 'Adam Milne', 'New Zealand', 'NZ', 'Bowler', 'HUNDRED', 75, 86, 22, 38, 9.5, 118.0, 28, 7.1, 2, '150kph powerplay pace', 'BPH'],
  ['h36', 'Tim Southee', 'New Zealand', 'NZ', 'Bowler', 'HUNDRED', 75, 85, 18, 52, 10.4, 121.0, 22, 7.4, 3, 'Crafty swing & slower deliveries', 'BPH'],
  ['h37', 'Tymal Mills', 'England', 'GB', 'Bowler', 'HUNDRED', 75, 86, 32, 15, 5.0, 85.0, 39, 7.7, 0, 'Left-arm slower-ball death ace', 'SBR'],
  ['h38', 'Luke Wood', 'England', 'GB', 'Bowler', 'HUNDRED', 60, 84, 24, 36, 9.0, 115.0, 25, 7.9, 2, 'Left-arm new-ball swing', 'TRT'],
  ['h39', 'Rovman Powell', 'West Indies', 'WI', 'Batsman', 'HUNDRED', 75, 86, 16, 370, 26.4, 157.5, 2, 9.0, 28, 'Big-hitting middle-order finisher', 'TRT'],
  ['h40', 'Adam Zampa', 'Australia', 'AU', 'Bowler', 'HUNDRED', 100, 89, 20, 14, 7.0, 75.0, 27, 6.7, 0, 'Attacking overseas leg-spinner', 'OIN'],
  ['h41', 'Nathan Ellis', 'Australia', 'AU', 'Bowler', 'HUNDRED', 75, 87, 16, 32, 8.0, 112.0, 21, 7.4, 1, 'Varied death-overs specialist', 'LSP'],
  ['h42', 'David Payne', 'England', 'GB', 'Bowler', 'HUNDRED', 50, 83, 28, 12, 4.0, 80.0, 31, 7.6, 0, 'Left-arm powerplay swing', 'WFR'],
  ['h43', 'Dan Mousley', 'England', 'GB', 'All-Rounder', 'HUNDRED', 40, 82, 20, 315, 22.5, 138.0, 11, 7.4, 13, 'Young spin-bowling finisher', 'BPH'],
  ['h44', 'Olly Stone', 'England', 'GB', 'Bowler', 'HUNDRED', 50, 83, 16, 18, 6.0, 98.0, 18, 7.8, 1, 'Express right-arm pace', 'LSP'],
  ['h45', 'Tom Kohler-Cadmore', 'England', 'GB', 'Batsman', 'HUNDRED', 60, 84, 26, 580, 25.2, 145.5, 0, 0, 31, 'Clean top-order boundary hitter', 'TRT'],
  ['h46', 'Imad Wasim', 'Pakistan', 'PK', 'All-Rounder', 'HUNDRED', 60, 84, 18, 220, 24.4, 138.0, 19, 6.9, 10, 'Stump-to-stump powerplay spinner', 'TRT'],
  ['h47', 'Matthew Potts', 'England', 'GB', 'Bowler', 'HUNDRED', 50, 83, 20, 28, 7.0, 105.0, 22, 7.8, 1, 'Relentless seam & bounce', 'NSC'],
  ['h48', 'Saqib Mahmood', 'England', 'GB', 'Bowler', 'HUNDRED', 60, 85, 18, 22, 7.3, 100.0, 23, 7.3, 1, 'Reverse-swing death bowler', 'OIN'],
];

export const ALL_IPL_PLAYERS: Player[] = [
  ...IPL_CORE_TUPLES.map((t) =>
    mapIPL(t, ['MINI_2027', 'IPL_2025', 'VINTAGE_2018', 'MEGA', 'CLASSIC', 'SPRINT'])
  ),
  ...LEGENDS_TUPLES.map((t) => mapIPL(t, ['LEGENDS', 'VINTAGE_2018'])),
];

export const ALL_HUNDRED_PLAYERS: Player[] = HUNDRED_TUPLES.map(mapHundred);

export const ALL_PLAYERS: Player[] = [...ALL_IPL_PLAYERS, ...ALL_HUNDRED_PLAYERS];

export function buildAuctionQueue(modeId: AuctionModeId, retainedIds: Set<string>): Player[] {
  if (modeId === 'HUNDRED_2026') {
    return [...ALL_HUNDRED_PLAYERS].sort((a, b) => b.rating - a.rating);
  }
  if (modeId === 'LEGENDS') {
    const legends = ALL_IPL_PLAYERS.filter((p) => p.set === 'LEGENDS');
    const marquee = ALL_IPL_PLAYERS.filter(
      (p) => p.set === 'MARQUEE' && ['p1', 'p2', 'p3', 'p7', 'p45', 'p29', 'p30', 'p31'].includes(p.id)
    );
    return [...legends, ...marquee];
  }
  if (modeId === 'SPRINT') {
    return ALL_IPL_PLAYERS.filter(
      (p) => p.set === 'MARQUEE' || (p.rating >= 90 && p.set !== 'LEGENDS')
    ).slice(0, 65);
  }
  if (modeId === 'CLASSIC') {
    return ALL_IPL_PLAYERS.filter((p) => p.set !== 'LEGENDS' && p.rating >= 85);
  }
  if (modeId === 'VINTAGE_2018') {
    const basePool = ALL_IPL_PLAYERS.filter(
      (p) => p.set !== 'LEGENDS' || ['lg1', 'lg2', 'lg3', 'lg4', 'lg5', 'lg6', 'lg7', 'lg8', 'lg9', 'lg10', 'lg12', 'lg13', 'lg18', 'lg19'].includes(p.id)
    );
    return basePool;
  }
  // MINI_2027, IPL_2025, MEGA
  const setOrder: Record<AuctionSet, number> = {
    MARQUEE: 1,
    BA1: 2,
    AL1: 3,
    WK1: 4,
    FA1: 5,
    SP1: 6,
    UBA1: 7,
    UAL1: 8,
    UBW1: 9,
    VINTAGE: 10,
    LEGENDS: 11,
    HUNDRED: 12,
  };
  return ALL_IPL_PLAYERS.filter((p) => p.set !== 'LEGENDS' && !retainedIds.has(p.id)).sort(
    (a, b) => setOrder[a.set] - setOrder[b.set] || b.rating - a.rating
  );
}
