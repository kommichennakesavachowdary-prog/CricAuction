<!DOCTYPE html>
<html lang="en" class="dark">
<head>
    <meta charset="UTF-8">
    <meta name="viewport" content="width=device-width, initial-scale=1.0">
    <title>CrickAuction Pro — IPL & Global T20 Auction Arena</title>
    <!-- Tailwind CSS CDN -->
    <script src="https://cdn.tailwindcss.com"></script>
    <script>
        tailwind.config = {
            darkMode: 'class',
            theme: {
                extend: {
                    colors: {
                        slate: { 950: '#030712' }
                    }
                }
            }
        }
    </script>
    <link rel="preconnect" href="https://fonts.googleapis.com">
    <link rel="preconnect" href="https://fonts.gstatic.com" crossorigin>
    <link href="https://fonts.googleapis.com/css2?family=Inter:wght@400;500;600;700;800;900&display=swap" rel="stylesheet">
    <!-- Lucide Icons -->
    <script src="https://cdnjs.cloudflare.com/ajax/libs/lucide/1.0.0/lucide.min.js"></script>
    <style>
        body {
            font-family: 'Inter', sans-serif;
            background-color: #030712;
            color: #ffffff;
        }
        ::-webkit-scrollbar { width: 6px; height: 6px; }
        ::-webkit-scrollbar-track { background: #0f172a; }
        ::-webkit-scrollbar-thumb { background: #334155; border-radius: 3px; }
        ::-webkit-scrollbar-thumb:hover { background: #475569; }
    </style>
</head>
<body class="bg-slate-950 text-white font-['Inter'] antialiased selection:bg-amber-500 selection:text-slate-950 min-h-screen">
    
    <!-- Top Navigation Bar -->
    <header class="sticky top-0 z-40 bg-slate-950/90 backdrop-blur-md border-b border-slate-800/80 px-4 py-3.5 flex items-center justify-between">
        <div class="flex items-center gap-3 cursor-pointer" onclick="app.navigate('HOME')">
            <div class="w-10 h-10 rounded-2xl bg-gradient-to-tr from-amber-500 to-orange-500 flex items-center justify-center shadow-lg shadow-amber-500/20">
                <i data-lucide="gavel" class="w-5 h-5 text-slate-950"></i>
            </div>
            <div>
                <h1 class="font-black text-base text-white tracking-wider flex items-center gap-1.5">
                    CRICKAUCTION <span class="text-amber-400 text-xs px-2 py-0.5 rounded-md bg-amber-500/10">PRO</span>
                </h1>
                <p class="text-[10px] text-slate-400">IPL & Global T20 Broadcast Arena</p>
            </div>
        </div>

        <div id="nav-actions" class="flex items-center gap-2">
            <button onclick="app.navigate('PLAYER_DB')" class="px-3 py-2 rounded-xl text-xs font-bold border bg-slate-900 hover:bg-slate-800 border-slate-800 text-slate-300 flex items-center gap-1.5 transition-all">
                <i data-lucide="users" class="w-3.5 h-3.5"></i>
                <span class="hidden md:inline">Show Players</span>
            </button>
            <button onclick="app.toggleSound()" id="sound-btn" class="p-2 rounded-xl bg-slate-900 hover:bg-slate-800 border border-slate-800 text-slate-300" title="Toggle Sound">
                <i data-lucide="volume-2" class="w-4 h-4 text-amber-400"></i>
            </button>
            <button onclick="app.navigate('SETTINGS')" class="p-2 rounded-xl bg-slate-900 hover:bg-slate-800 border border-slate-800 text-slate-300" title="Settings">
                <i data-lucide="settings" class="w-4 h-4"></i>
            </button>
        </div>
    </header>

    <!-- Toast Notification Banner -->
    <div id="toast-container" class="fixed bottom-5 right-5 z-50 transition-all duration-300 opacity-0 pointer-events-none">
        <div class="px-5 py-3 rounded-2xl bg-slate-900 border border-amber-400/60 shadow-2xl text-xs font-bold text-white flex items-center gap-2.5">
            <i data-lucide="sparkles" class="w-4 h-4 text-amber-400 shrink-0"></i>
            <span id="toast-msg">Notification message</span>
        </div>
    </div>

    <!-- Main Dynamic Application Container -->
    <main id="app-root">
        <!-- Rendered dynamically by script -->
    </main>

    <!-- Game Engine & Player Database Script -->
    <script>
        const IPL_FRANCHISES = [
            { code: 'CSK', short: 'CSK', name: 'Chennai Super Kings', primary: '#FACC15', secondary: '#1D4ED8', rtm: 2, hashtags: '#CSK #WhistlePodu' },
            { code: 'MI', short: 'MI', name: 'Mumbai Indians', primary: '#2563EB', secondary: '#F59E0B', rtm: 1, hashtags: '#MI #OneFamily' },
            { code: 'RCB', short: 'RCB', name: 'Royal Challengers Bengaluru', primary: '#EF4444', secondary: '#111827', rtm: 3, hashtags: '#RCB #PlayBold' },
            { code: 'KKR', short: 'KKR', name: 'Kolkata Knight Riders', primary: '#8B5CF6', secondary: '#FACC15', rtm: 0, hashtags: '#KKR #AmiKKR' },
            { code: 'SRH', short: 'SRH', name: 'Sunrisers Hyderabad', primary: '#F97316', secondary: '#0F172A', rtm: 1, hashtags: '#SRH #OrangeArmy' },
            { code: 'RR', short: 'RR', name: 'Rajasthan Royals', primary: '#EC4899', secondary: '#1E3A8A', rtm: 0, hashtags: '#RR #HallaBol' },
            { code: 'DC', short: 'DC', name: 'Delhi Capitals', primary: '#3B82F6', secondary: '#EF4444', rtm: 2, hashtags: '#DC #RoarMacha' },
            { code: 'PBKS', short: 'PBKS', name: 'Punjab Kings', primary: '#DC2626', secondary: '#FBBF24', rtm: 4, hashtags: '#PBKS #SaddaPunjab' },
            { code: 'GT', short: 'GT', name: 'Gujarat Titans', primary: '#38BDF8', secondary: '#0F172A', rtm: 1, hashtags: '#GT #AavaDe' },
            { code: 'LSG', short: 'LSG', name: 'Lucknow Super Giants', primary: '#06B6D4', secondary: '#F97316', rtm: 1, hashtags: '#LSG #AbApniBaariHai' }
        ];

        class CrickAuctionApp {
            constructor() {
                this.view = 'HOME';
                this.gameMode = 'SINGLE';
                this.playerName = 'Player 1';
                this.roomCode = 'IPL-2026';
                this.startingPurse = 1200000000;
                this.timerDuration = 10;
                this.userTeamCode = 'CSK';
                this.soundEnabled = true;
                this.voiceEnabled = true;
                this.players = [
                    { id: 'p1', name: 'Virat Kohli', country: 'India', isOverseas: false, role: 'BATSMAN', set: 'SET 1: MARQUEE', tier: 'BLITZ', basePrice: 20000000, rating: 97, stats: { matches: 252, runs: 8004, avg: 38.7, sr: 132.0, wickets: 4, econ: 8.8 }, note: 'IPL Legend & Run Machine', fantasyPts: 9850 },
                    { id: 'p2', name: 'Jasprit Bumrah', country: 'India', isOverseas: false, role: 'BOWLER', set: 'SET 1: MARQUEE', tier: 'BLITZ', basePrice: 20000000, rating: 97, stats: { matches: 133, runs: 69, avg: 9.8, sr: 104.2, wickets: 165, econ: 7.3 }, note: 'Elite T20 Fast Bowler', fantasyPts: 9920 },
                    { id: 'p3', name: 'MS Dhoni', country: 'India', isOverseas: false, role: 'WICKET_KEEPER', set: 'SET 1: MARQUEE', tier: 'BLITZ', basePrice: 20000000, rating: 92, stats: { matches: 264, runs: 5243, avg: 39.1, sr: 137.5, wickets: 0, econ: 0 }, note: '5-Time IPL Winning Captain', fantasyPts: 9390 },
                    { id: 'p4', name: 'Heinrich Klaasen', country: 'South Africa', isOverseas: true, role: 'WICKET_KEEPER', set: 'SET 1: MARQUEE', tier: 'BLITZ', basePrice: 20000000, rating: 96, stats: { matches: 35, runs: 993, avg: 38.2, sr: 168.3, wickets: 0, econ: 0 }, note: 'Destructive Overseas Finisher', fantasyPts: 9680 },
                    { id: 'p5', name: 'Rashid Khan', country: 'Afghanistan', isOverseas: true, role: 'BOWLER', set: 'SET 1: MARQUEE', tier: 'BLITZ', basePrice: 20000000, rating: 94, stats: { matches: 121, runs: 545, avg: 14.3, sr: 152.2, wickets: 149, econ: 6.82 }, note: 'World-Class T20 Leg-Spinner', fantasyPts: 9760 }
                ];
                this.lobbySeats = {};
                this.auctionState = {
                    status: 'IDLE',
                    queue: [],
                    currentIndex: 0,
                    currentBid: 0,
                    highestBidder: null,
                    timer: 10,
                    bidHistory: [],
                    soldPlayers: [],
                    unsoldPlayers: [],
                    skippedPlayers: [],
                    franchises: {}
                };
                this.timerInterval = null;

                IPL_FRANCHISES.forEach(f => {
                    this.lobbySeats[f.code] = { type: 'OPEN', label: 'Open Seat' };
                });

                this.render();
            }

            showToast(msg) {
                const container = document.getElementById('toast-container');
                document.getElementById('toast-msg').innerText = msg;
                container.classList.remove('opacity-0', 'pointer-events-none');
                setTimeout(() => container.classList.add('opacity-0', 'pointer-events-none'), 3000);
            }

            formatCurrency(amount) {
                if (!amount || amount <= 0) return '₹0';
                if (amount >= 10000000) return `₹${(amount / 10000000).toFixed(2).replace(/\.00$/, '')} Cr`;
                return `₹${(amount / 100000).toFixed(2).replace(/\.00$/, '')} L`;
            }

            navigate(newView) {
                this.view = newView;
                this.render();
            }

            toggleSound() {
                this.soundEnabled = !this.soundEnabled;
                const btn = document.getElementById('sound-btn');
                btn.innerHTML = this.soundEnabled ? '<i data-lucide="volume-2" class="w-4 h-4 text-amber-400"></i>' : '<i data-lucide="volume-x" class="w-4 h-4 text-slate-500"></i>';
                if (window.lucide) lucide.createIcons();
                this.showToast(this.soundEnabled ? 'Sound enabled' : 'Sound muted');
            }

            playTeamAnthem(teamCode) {
                if (!this.soundEnabled || typeof window === 'undefined') return;
                try {
                    const AudioCtx = window.AudioContext || window.webkitAudioContext;
                    const ctx = new AudioCtx();
                    const now = ctx.currentTime;
                    const playNote = (freq, start, dur) => {
                        const osc = ctx.createOscillator();
                        const gain = ctx.createGain();
                        osc.type = 'triangle';
                        osc.frequency.setValueAtTime(freq, now + start);
                        gain.gain.setValueAtTime(0.2, now + start);
                        gain.gain.exponentialRampToValueAtTime(0.001, now + start + dur);
                        osc.connect(gain);
                        gain.connect(ctx.destination);
                        osc.start(now + start);
                        osc.stop(now + start + dur + 0.05);
                    };
                    [523.25, 659.25, 783.99, 1046.5].forEach((f, i) => playNote(f, i * 0.25, 0.3));
                } catch {}
            }

            render() {
                const root = document.getElementById('app-root');
                if (this.view === 'HOME') root.innerHTML = this.getHomeHTML();
                else if (this.view === 'FRANCHISE_SELECT') root.innerHTML = this.getFranchiseSelectHTML();
                else if (this.view === 'LOBBY') root.innerHTML = this.getLobbyHTML();
                else if (this.view === 'AUCTION') root.innerHTML = this.getAuctionHTML();
                else if (this.view === 'PLAYER_DB') root.innerHTML = this.getPlayerDBHTML();
                else if (this.view === 'DASHBOARD') root.innerHTML = this.getDashboardHTML();
                else if (this.view === 'RESULTS') root.innerHTML = this.getResultsHTML();
                else if (this.view === 'SETTINGS') root.innerHTML = this.getSettingsHTML();

                if (window.lucide) lucide.createIcons();
            }

            getHomeHTML() {
                return `
                <div class="min-h-[calc(100vh-70px)] flex flex-col justify-between px-4 py-12">
                    <div class="max-w-6xl mx-auto w-full text-center space-y-8 my-auto">
                        <div class="inline-flex items-center gap-2 px-4 py-1.5 rounded-full bg-amber-500/10 border border-amber-500/30 text-amber-400 text-xs font-bold tracking-widest uppercase">
                            <i data-lucide="sparkles" class="w-3.5 h-3.5"></i> Official IPL & Global T20 Auction Engine
                        </div>
                        <h1 class="text-4xl sm:text-6xl md:text-7xl font-black tracking-tight leading-none">
                            BUILD YOUR <span class="text-transparent bg-clip-text bg-gradient-to-r from-amber-400 via-orange-400 to-yellow-300">CHAMPIONSHIP</span> SQUAD
                        </h1>
                        <p class="max-w-2xl mx-auto text-slate-400 text-base sm:text-lg">
                            Step onto the high-stakes IPL auction floor. Outbid friends or intelligent AI managers, deploy RTM cards, and assemble the ultimate Playing XI.
                        </p>
                        <div class="flex flex-wrap items-center justify-center gap-4 pt-2">
                            <button onclick="app.startMode('MULTI')" class="px-8 py-4 rounded-2xl bg-gradient-to-r from-amber-500 to-orange-500 hover:scale-105 text-slate-950 font-black text-base shadow-xl flex items-center gap-2 transition-transform">
                                <i data-lucide="users" class="w-5 h-5"></i> Play with Friends
                            </button>
                            <button onclick="app.startMode('SINGLE')" class="px-8 py-4 rounded-2xl bg-slate-900 hover:bg-slate-800 border border-slate-700 text-white font-bold text-base flex items-center gap-2">
                                <i data-lucide="bot" class="w-5 h-5 text-sky-400"></i> Single Player Arena
                            </button>
                            <button onclick="app.navigate('PLAYER_DB')" class="px-7 py-4 rounded-2xl bg-slate-900 hover:bg-slate-800 border border-slate-700 text-white font-bold text-base flex items-center gap-2">
                                <i data-lucide="users" class="w-5 h-5 text-amber-400"></i> Show Players
                            </button>
                        </div>
                    </div>
                </div>`;
            }

            startMode(mode) {
                this.gameMode = mode;
                this.navigate('FRANCHISE_SELECT');
            }

            getFranchiseSelectHTML() {
                return `
                <div class="max-w-6xl mx-auto px-4 py-10 space-y-8">
                    <div class="flex justify-between items-center border-b border-slate-800 pb-6">
                        <div>
                            <span class="text-xs font-bold text-amber-400 uppercase tracking-widest">Select Franchise</span>
                            <h2 class="text-3xl font-black text-white mt-1">Choose Your IPL Team</h2>
                        </div>
                    </div>
                    <div class="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-4">
                        ${IPL_FRANCHISES.map(f => `
                            <button onclick="app.selectFranchise('${f.code}')" class="p-5 rounded-2xl bg-slate-900 hover:border-amber-400 border border-slate-800 text-left transition-all flex flex-col justify-between gap-4 shadow-lg">
                                <div class="flex items-center justify-between">
                                    <div class="w-12 h-12 rounded-2xl flex items-center justify-center font-black text-base text-slate-950" style="background-color: ${f.primary}">${f.short}</div>
                                    <span class="px-2.5 py-1 rounded-xl bg-slate-950 text-amber-400 text-[11px] font-bold">${f.rtm} RTM</span>
                                </div>
                                <div>
                                    <h3 class="font-black text-base text-white">${f.name}</h3>
                                    <p class="text-[11px] font-bold text-amber-400 mt-0.5">${f.hashtags}</p>
                                </div>
                            </button>
                        `).join('')}
                    </div>
                </div>`;
            }

            selectFranchise(code) {
                this.userTeamCode = code;
                IPL_FRANCHISES.forEach(f => {
                    if (f.code === code) {
                        this.lobbySeats[f.code] = { type: 'HUMAN', label: `${this.playerName} (Host)` };
                    } else if (this.gameMode === 'SINGLE') {
                        this.lobbySeats[f.code] = { type: 'BOT', label: 'AI Manager' };
                    } else {
                        this.lobbySeats[f.code] = { type: 'OPEN', label: 'Open Seat' };
                    }
                });
                this.navigate('LOBBY');
            }

            getLobbyHTML() {
                return `
                <div class="max-w-6xl mx-auto px-4 py-8 space-y-6">
                    <div class="bg-slate-900 border border-slate-800 rounded-3xl p-6 flex justify-between items-center">
                        <div>
                            <span class="px-3 py-1 rounded-full bg-emerald-500/10 text-emerald-400 text-xs font-bold">ROOM: ${this.roomCode}</span>
                            <h2 class="text-2xl font-black text-white mt-2">Auction Lobby</h2>
                        </div>
                        <button onclick="app.startAuction()" class="px-6 py-3 rounded-xl bg-gradient-to-r from-amber-500 to-orange-500 text-slate-950 font-black text-sm">
                            Start Live Auction
                        </button>
                    </div>
                    <div class="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-4">
                        ${IPL_FRANCHISES.map(f => {
                            const seat = this.lobbySeats[f.code];
                            return `
                            <div class="p-4 rounded-2xl bg-slate-900 border border-slate-800 flex flex-col justify-between gap-3">
                                <div class="flex justify-between items-center">
                                    <span class="px-2.5 py-1 rounded-lg font-black text-xs text-slate-950" style="background-color: ${f.primary}">${f.short}</span>
                                    <span class="text-[11px] text-slate-400">${seat.type}</span>
                                </div>
                                <div>
                                    <div class="font-bold text-sm text-white">${f.name}</div>
                                    <div class="text-[10px] text-amber-400">${f.hashtags}</div>
                                    <div class="text-xs text-slate-400 mt-1">${seat.label}</div>
                                </div>
                            </div>`;
                        }).join('')}
                    </div>
                </div>`;
            }

            startAuction() {
                const activeTeams = {};
                IPL_FRANCHISES.forEach(f => {
                    const seat = this.lobbySeats[f.code];
                    if (seat && seat.type !== 'OPEN') {
                        activeTeams[f.code] = {
                            ...f,
                            controlType: seat.type,
                            managerName: seat.label,
                            purse: this.startingPurse,
                            spent: 0,
                            rtmRemaining: f.rtm,
                            squad: []
                        };
                    }
                });

                this.auctionState = {
                    status: 'BIDDING',
                    queue: this.players,
                    currentIndex: 0,
                    currentBid: 0,
                    highestBidder: null,
                    timer: this.timerDuration,
                    bidHistory: [],
                    soldPlayers: [],
                    unsoldPlayers: [],
                    skippedPlayers: [],
                    franchises: activeTeams
                };

                this.navigate('AUCTION');
                this.startTimer();
            }

            startTimer() {
                if (this.timerInterval) clearInterval(this.timerInterval);
                this.timerInterval = setInterval(() => {
                    if (this.auctionState.status !== 'BIDDING') return;
                    if (this.auctionState.timer <= 1) {
                        this.settleHammer();
                    } else {
                        this.auctionState.timer--;
                        this.updateAuctionUIOnly();
                    }
                }, 1000);
            }

            settleHammer() {
                if (this.timerInterval) clearInterval(this.timerInterval);
                const player = this.auctionState.queue[this.auctionState.currentIndex];
                if (!player) return;

                if (this.auctionState.highestBidder && this.auctionState.currentBid > 0) {
                    const winnerCode = this.auctionState.highestBidder;
                    const winner = this.auctionState.franchises[winnerCode];
                    winner.purse -= this.auctionState.currentBid;
                    winner.spent += this.auctionState.currentBid;
                    winner.squad.push({ ...player, soldPrice: this.auctionState.currentBid });
                    this.auctionState.status = 'HAMMER_SETTLED_SOLD';
                    this.playTeamAnthem(winnerCode);
                    this.showToast(`SOLD to ${winnerCode} for ${this.formatCurrency(this.auctionState.currentBid)}!`);
                } else {
                    this.auctionState.status = 'HAMMER_SETTLED_UNSOLD';
                    this.auctionState.unsoldPlayers.push(player);
                    this.showToast(`${player.name} went UNSOLD.`);
                }
                this.render();
            }

            nextPlayer() {
                this.auctionState.currentIndex++;
                if (this.auctionState.currentIndex >= this.auctionState.queue.length) {
                    this.auctionState.status = 'COMPLETED';
                    this.navigate('RESULTS');
                    return;
                }
                this.auctionState.status = 'BIDDING';
                this.auctionState.currentBid = 0;
                this.auctionState.highestBidder = null;
                this.auctionState.timer = this.timerDuration;
                this.auctionState.bidHistory = [];
                this.startTimer();
                this.render();
            }

            placeBid(teamCode) {
                if (this.auctionState.status !== 'BIDDING') return;
                const player = this.auctionState.queue[this.auctionState.currentIndex];
                const team = this.auctionState.franchises[teamCode];
                if (!team) return;

                const nextAmount = this.auctionState.currentBid === 0 ? player.basePrice : this.auctionState.currentBid + 2000000;
                if (team.purse < nextAmount) {
                    this.showToast('Insufficient purse!');
                    return;
                }

                this.auctionState.currentBid = nextAmount;
                this.auctionState.highestBidder = teamCode;
                this.auctionState.timer = this.timerDuration;
                this.auctionState.bidHistory.unshift({ team: teamCode, amount: nextAmount, time: new Date().toLocaleTimeString() });
                this.showToast(`${teamCode} bid ${this.formatCurrency(nextAmount)}`);
                this.render();
            }

            getAuctionHTML() {
                const player = this.auctionState.queue[this.auctionState.currentIndex];
                if (!player) return `<div class="p-10 text-center">Auction completed.</div>`;
                const isSettled = this.auctionState.status.includes('HAMMER_SETTLED');

                return `
                <div class="max-w-7xl mx-auto px-4 py-6 grid grid-cols-1 lg:grid-cols-12 gap-6">
                    <div class="lg:col-span-3 bg-slate-900 border border-slate-800 rounded-3xl p-4 space-y-3">
                        <h3 class="text-xs font-black text-slate-400 uppercase">Franchise Purses</h3>
                        <div class="space-y-2">
                            ${Object.values(this.auctionState.franchises).map(t => `
                                <div class="p-3 rounded-2xl bg-slate-950 border border-slate-800 flex justify-between items-center">
                                    <div>
                                        <span class="font-black text-sm">${t.short}</span>
                                        <div class="text-[10px] text-slate-400">Squad: ${t.squad.length}/25</div>
                                    </div>
                                    <span class="font-mono text-xs text-emerald-400">${this.formatCurrency(t.purse)}</span>
                                </div>
                            `).join('')}
                        </div>
                    </div>

                    <div class="lg:col-span-6 space-y-4">
                        <div class="bg-slate-900 border border-slate-800 rounded-3xl p-6 sm:p-8 shadow-2xl space-y-6">
                            <div class="flex justify-between items-center">
                                <span class="px-3 py-1 rounded-full bg-indigo-500/20 text-indigo-300 text-xs font-black uppercase">${player.set}</span>
                                <span class="text-xs text-slate-300">${player.country}</span>
                            </div>
                            <div class="flex items-center gap-6">
                                <div class="w-28 h-28 rounded-full bg-gradient-to-tr from-amber-400 to-orange-500 p-1">
                                    <div class="w-full h-full rounded-full bg-slate-950 flex items-center justify-center font-black text-xl">${player.name.slice(0,2).toUpperCase()}</div>
                                </div>
                                <div>
                                    <h2 class="text-2xl font-black text-white">${player.name}</h2>
                                    <p class="text-xs text-slate-400 mt-1">${player.note || ''}</p>
                                    <div class="text-lg font-mono text-amber-400 mt-2">Base: ${this.formatCurrency(player.basePrice)}</div>
                                </div>
                            </div>
                            <div class="bg-slate-950 border border-slate-800 rounded-2xl p-4 flex justify-between items-center">
                                <div>
                                    <div class="text-xs text-slate-400">CURRENT BID</div>
                                    <div class="text-2xl font-mono text-emerald-400">${this.formatCurrency(this.auctionState.currentBid || player.basePrice)}</div>
                                </div>
                                <div class="text-center">
                                    <div class="text-xs text-slate-400">TIMER</div>
                                    <div class="text-2xl font-mono text-amber-400">${this.auctionState.timer}s</div>
                                </div>
                                <div class="text-right">
                                    <div class="text-xs text-slate-400">HOLDING</div>
                                    <div class="text-lg font-black text-amber-400">${this.auctionState.highestBidder || 'None'}</div>
                                </div>
                            </div>
                            ${isSettled ? `
                                <div class="p-4 rounded-2xl bg-amber-500/20 text-center font-black text-amber-300">
                                    ${this.auctionState.status === 'HAMMER_SETTLED_SOLD' ? 'SOLD!' : 'UNSOLD!'}
                                </div>
                                <button onclick="app.nextPlayer()" class="w-full py-3 rounded-xl bg-emerald-500 text-slate-950 font-black">Next Player ➔</button>
                            ` : `
                                <button onclick="app.placeBid('${this.userTeamCode}')" class="w-full py-4 rounded-2xl bg-gradient-to-r from-amber-500 to-orange-500 text-slate-950 font-black text-lg shadow-xl">
                                    Raise Bid (+${this.formatCurrency(2000000)})
                                </button>
                            `}
                        </div>
                    </div>

                    <div class="lg:col-span-3 bg-slate-900 border border-slate-800 rounded-3xl p-4">
                        <h3 class="text-xs font-black text-slate-400 uppercase mb-3">Live Bid History</h3>
                        <div class="space-y-2 max-h-96 overflow-y-auto">
                            ${this.auctionState.bidHistory.map(b => `
                                <div class="p-2.5 rounded-xl bg-slate-950 border border-slate-800 flex justify-between text-xs">
                                    <span class="font-bold">${b.team}</span>
                                    <span class="font-mono text-amber-400">${this.formatCurrency(b.amount)}</span>
                                </div>
                            `).join('')}
                        </div>
                    </div>
                </div>`;
            }

            updateAuctionUIOnly() {
                const timerEl = document.querySelector('.text-2xl.font-mono.text-amber-400');
                if (timerEl) timerEl.innerText = `${this.auctionState.timer}s`;
            }

            getPlayerDBHTML() {
                return `
                <div class="max-w-7xl mx-auto px-4 py-8 space-y-6">
                    <h2 class="text-2xl font-black text-white">Show Players Directory</h2>
                    <div class="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
                        ${this.players.map(p => `
                            <div class="p-4 rounded-2xl bg-slate-900 border border-slate-800 space-y-2">
                                <div class="font-bold text-sm">${p.name}</div>
                                <div class="text-xs text-slate-400">${p.country} • ${p.role}</div>
                                <div class="text-xs text-amber-400">Rating: ${p.rating}</div>
                            </div>
                        `).join('')}
                    </div>
                </div>`;
            }

            getDashboardHTML() {
                const team = this.auctionState.franchises[this.userTeamCode];
                if (!team) return `<div class="p-10 text-center">No active team.</div>`;
                return `
                <div class="max-w-6xl mx-auto px-4 py-8 space-y-6">
                    <h2 class="text-2xl font-black text-white">${team.name} Squad</h2>
                    <div class="grid grid-cols-1 sm:grid-cols-3 gap-4">
                        ${team.squad.map(p => `
                            <div class="p-4 rounded-2xl bg-slate-900 border border-slate-800 flex justify-between items-center">
                                <div>
                                    <div class="font-bold text-sm">${p.name}</div>
                                    <div class="text-xs text-slate-400">${p.role}</div>
                                </div>
                                <span class="font-mono text-xs text-emerald-400">${this.formatCurrency(p.soldPrice)}</span>
                            </div>
                        `).join('')}
                    </div>
                </div>`;
            }

            getResultsHTML() {
                return `
                <div class="max-w-6xl mx-auto px-4 py-8 space-y-6 text-center">
                    <h2 class="text-3xl font-black text-amber-400">Auction Concluded!</h2>
                    <p class="text-slate-400 text-sm">Check your squad hub or restart for another auction round.</p>
                    <button onclick="app.navigate('HOME')" class="px-6 py-3 rounded-xl bg-amber-500 text-slate-950 font-black">Return Home</button>
                </div>`;
            }

            getSettingsHTML() {
                return `
                <div class="max-w-3xl mx-auto px-4 py-10 space-y-6">
                    <h2 class="text-2xl font-black text-white">Settings</h2>
                    <div class="bg-slate-900 border border-slate-800 rounded-3xl p-6 space-y-4">
                        <div class="flex justify-between items-center">
                            <span>Voice Auctioneer</span>
                            <button onclick="app.voiceEnabled = !app.voiceEnabled; app.showToast('Toggled voice')" class="px-4 py-2 rounded-xl bg-slate-800 text-xs font-bold">Toggle</button>
                        </div>
                    </div>
                </div>`;
            }
        }

        const app = new CrickAuctionApp();
    </script>
</body>
</html>