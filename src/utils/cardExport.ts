import { LeagueId, Player, TeamState } from '../types';
import { getFranchiseByCode } from '../data/franchises';
import { formatCurrency } from './currency';

function triggerDownload(canvas: HTMLCanvasElement, filename: string) {
  const url = canvas.toDataURL('image/png');
  const a = document.createElement('a');
  a.href = url;
  a.download = filename;
  document.body.appendChild(a);
  a.click();
  document.body.removeChild(a);
}

export function exportSoldCardPNG(
  player: Player,
  teamCode: string,
  amount: number,
  managerName: string,
  league: LeagueId
) {
  const franchise = getFranchiseByCode(teamCode);
  const canvas = document.createElement('canvas');
  canvas.width = 960;
  canvas.height = 540;
  const ctx = canvas.getContext('2d');
  if (!ctx) return;

  // Dark broadcast backdrop
  ctx.fillStyle = '#080A0C';
  ctx.fillRect(0, 0, canvas.width, canvas.height);

  // Team accent glow
  const grad = ctx.createRadialGradient(780, 140, 20, 780, 140, 420);
  grad.addColorStop(0, `${franchise?.primary || '#10B981'}55`);
  grad.addColorStop(1, 'rgba(8,10,12,0)');
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, canvas.width, canvas.height);

  // Outer card frame
  ctx.strokeStyle = '#1E293B';
  ctx.lineWidth = 3;
  ctx.strokeRect(24, 24, canvas.width - 48, canvas.height - 48);

  // Top bar
  ctx.fillStyle = '#10B981';
  ctx.fillRect(52, 56, 10, 36);
  ctx.fillStyle = '#F8FAFC';
  ctx.font = 'bold 26px Inter, sans-serif';
  ctx.fillText('CRICKAUCTION OFFICIAL SIGNING', 76, 83);

  // SOLD badge
  ctx.fillStyle = '#10B98122';
  ctx.fillRect(720, 52, 180, 44);
  ctx.strokeStyle = '#10B981';
  ctx.lineWidth = 2;
  ctx.strokeRect(720, 52, 180, 44);
  ctx.fillStyle = '#34D399';
  ctx.font = 'bold 22px Inter, sans-serif';
  ctx.fillText('SOLD', 782, 82);

  // Franchise pill
  ctx.fillStyle = franchise?.primary || '#10B981';
  ctx.fillRect(52, 130, 110, 46);
  ctx.fillStyle = '#080A0C';
  ctx.font = 'bold 26px Inter, sans-serif';
  ctx.fillText(teamCode, 76, 162);

  ctx.fillStyle = '#94A3B8';
  ctx.font = '600 22px Inter, sans-serif';
  ctx.fillText(`${franchise?.name || teamCode} • GM: ${managerName}`, 180, 160);

  // Player Name
  ctx.fillStyle = '#FFFFFF';
  ctx.font = 'bold 58px Inter, sans-serif';
  ctx.fillText(player.name.toUpperCase(), 52, 248);

  // Role & Country
  ctx.fillStyle = '#CBD5E1';
  ctx.font = '600 24px Inter, sans-serif';
  ctx.fillText(
    `${player.role} • ${player.country}${player.isOverseas ? ' (Overseas)' : ''} • Rating ${player.rating}`,
    52,
    292
  );

  // Price box
  ctx.fillStyle = '#101418';
  ctx.fillRect(52, 336, 420, 128);
  ctx.strokeStyle = '#334155';
  ctx.lineWidth = 2;
  ctx.strokeRect(52, 336, 420, 128);

  ctx.fillStyle = '#94A3B8';
  ctx.font = 'bold 18px Inter, sans-serif';
  ctx.fillText('FINAL HAMMER PRICE', 76, 374);

  ctx.fillStyle = '#34D399';
  ctx.font = 'bold 50px Inter, sans-serif';
  ctx.fillText(formatCurrency(amount, league), 76, 434);

  // Stats box
  ctx.fillStyle = '#101418';
  ctx.fillRect(496, 336, 404, 128);
  ctx.strokeRect(496, 336, 404, 128);

  ctx.fillStyle = '#94A3B8';
  ctx.font = 'bold 18px Inter, sans-serif';
  ctx.fillText('CAREER SNAPSHOT', 520, 374);

  ctx.fillStyle = '#F8FAFC';
  ctx.font = 'bold 26px Inter, sans-serif';
  ctx.fillText(
    `MAT ${player.stats.matches}  |  RUNS ${player.stats.runs}  |  WKTS ${player.stats.wickets}`,
    520,
    420
  );
  ctx.fillStyle = '#94A3B8';
  ctx.font = '600 18px Inter, sans-serif';
  ctx.fillText(`SR ${player.stats.sr}  •  AVG ${player.stats.avg}`, 520, 448);

  triggerDownload(canvas, `${teamCode}_${player.name.replace(/\s+/g, '_')}.png`);
}

export function exportSquadCardPNG(team: TeamState, overallScore: number) {
  const canvas = document.createElement('canvas');
  canvas.width = 1080;
  canvas.height = Math.max(660, 250 + team.roster.length * 36);
  const ctx = canvas.getContext('2d');
  if (!ctx) return;

  ctx.fillStyle = '#080A0C';
  ctx.fillRect(0, 0, canvas.width, canvas.height);

  ctx.strokeStyle = team.primary;
  ctx.lineWidth = 4;
  ctx.strokeRect(20, 20, canvas.width - 40, canvas.height - 40);

  // Header
  ctx.fillStyle = team.primary;
  ctx.fillRect(48, 48, 12, 64);
  ctx.fillStyle = '#FFFFFF';
  ctx.font = 'bold 40px Inter, sans-serif';
  ctx.fillText(`${team.name.toUpperCase()} (${team.code})`, 76, 86);

  ctx.fillStyle = '#94A3B8';
  ctx.font = '600 20px Inter, sans-serif';
  ctx.fillText(
    `GM: ${team.managerName}  •  Purse Left: ${formatCurrency(team.purse, team.league)}  •  Squad: ${team.roster.length}`,
    76,
    118
  );

  // Scout rating badge
  ctx.fillStyle = '#10B98122';
  ctx.fillRect(830, 48, 195, 70);
  ctx.strokeStyle = '#10B981';
  ctx.lineWidth = 2;
  ctx.strokeRect(830, 48, 195, 70);
  ctx.fillStyle = '#34D399';
  ctx.font = 'bold 16px Inter, sans-serif';
  ctx.fillText('SCOUT SCORE', 862, 74);
  ctx.font = 'bold 34px Inter, sans-serif';
  ctx.fillText(`${overallScore}/100`, 864, 108);

  // Divider
  ctx.strokeStyle = '#1E293B';
  ctx.beginPath();
  ctx.moveTo(48, 146);
  ctx.lineTo(canvas.width - 48, 146);
  ctx.stroke();

  // Players list
  let y = 190;
  team.roster.forEach((p, idx) => {
    if (idx % 2 === 0) {
      ctx.fillStyle = '#101418';
      ctx.fillRect(48, y - 24, canvas.width - 96, 32);
    }
    ctx.fillStyle = '#94A3B8';
    ctx.font = 'bold 16px Inter, sans-serif';
    ctx.fillText(`${String(idx + 1).padStart(2, '0')}`, 62, y);

    ctx.fillStyle = '#F8FAFC';
    ctx.font = '600 18px Inter, sans-serif';
    ctx.fillText(`${p.name}${p.isOverseas ? ' (OS)' : ''}`, 110, y);

    ctx.fillStyle = '#94A3B8';
    ctx.font = '500 16px Inter, sans-serif';
    ctx.fillText(p.role, 500, y);

    ctx.fillStyle = '#CBD5E1';
    ctx.fillText(p.acquiredVia, 690, y);

    ctx.fillStyle = '#34D399';
    ctx.font = 'bold 18px Inter, sans-serif';
    ctx.fillText(formatCurrency(p.soldPrice, team.league), 880, y);

    y += 36;
  });

  triggerDownload(canvas, `${team.code}_Squad_CrickAuction.png`);
}

export function exportChampionTrophyPNG(
  champion: TeamState,
  runnerUpCode: string,
  modeName: string,
  finalSummary: string,
  mvpName: string
) {
  const canvas = document.createElement('canvas');
  canvas.width = 1024;
  canvas.height = 576;
  const ctx = canvas.getContext('2d');
  if (!ctx) return;

  ctx.fillStyle = '#060913';
  ctx.fillRect(0, 0, canvas.width, canvas.height);

  const grad = ctx.createRadialGradient(512, 160, 20, 512, 180, 480);
  grad.addColorStop(0, 'rgba(245, 158, 11, 0.35)');
  grad.addColorStop(1, 'rgba(6, 9, 19, 0)');
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, canvas.width, canvas.height);

  ctx.strokeStyle = '#F59E0B';
  ctx.lineWidth = 4;
  ctx.strokeRect(24, 24, canvas.width - 48, canvas.height - 48);

  ctx.fillStyle = '#FBBF24';
  ctx.font = 'bold 24px Inter, sans-serif';
  ctx.textAlign = 'center';
  ctx.fillText(`CRICKAUCTION ${modeName.toUpperCase()} CHAMPIONS`, 512, 92);

  // Trophy Icon Draw
  ctx.fillStyle = '#F59E0B';
  ctx.beginPath();
  ctx.moveTo(462, 130);
  ctx.lineTo(562, 130);
  ctx.lineTo(546, 210);
  ctx.lineTo(478, 210);
  ctx.closePath();
  ctx.fill();
  ctx.fillRect(502, 210, 20, 36);
  ctx.fillRect(474, 246, 76, 14);

  ctx.fillStyle = '#FFFFFF';
  ctx.font = 'bold 58px Inter, sans-serif';
  ctx.fillText(champion.name.toUpperCase(), 512, 330);

  ctx.fillStyle = '#FCD34D';
  ctx.font = 'bold 26px Inter, sans-serif';
  ctx.fillText(`FINAL WIN vs ${runnerUpCode} • ${finalSummary}`, 512, 380);

  ctx.fillStyle = '#0D1424';
  ctx.fillRect(190, 420, 644, 88);
  ctx.strokeStyle = '#334155';
  ctx.lineWidth = 2;
  ctx.strokeRect(190, 420, 644, 88);

  ctx.fillStyle = '#94A3B8';
  ctx.font = 'bold 16px Inter, sans-serif';
  ctx.fillText('PLAYER OF THE TOURNAMENT • MANAGER', 512, 452);

  ctx.fillStyle = '#38BDF8';
  ctx.font = 'bold 26px Inter, sans-serif';
  ctx.fillText(`${mvpName}  |  GM: ${champion.managerName}`, 512, 488);

  triggerDownload(canvas, `${champion.code}_Champions_Trophy.png`);
}
