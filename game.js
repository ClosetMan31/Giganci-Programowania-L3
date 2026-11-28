(() => {
  const missions = [
    { name: 'Museum of Oddities', chapter: 'THE INVITATION', story: "A mysterious invitation lands at the crew's hideout. The city's strangest museum is hosting a midnight gala.", goal: 25, reward: 40 },
    { name: 'Moonlight Arcade', chapter: 'THE SILVER TOKEN', story: 'A silver game token turns up in the museum gift shop. Its tiny engraving points to an old arcade by the river.', goal: 45, reward: 65 },
    { name: 'Velvet Rooftop', chapter: 'A NAME IN VELVET', story: 'The arcade owner remembers a guest in a velvet coat. Tonight, that guest is hosting a rooftop party.', goal: 70, reward: 100 },
    { name: 'Clockwork Conservatory', chapter: 'THE CLOCKWORK FLOWER', story: 'A mechanical flower left at the party opens to reveal a hand-drawn map of the city gardens.', goal: 110, reward: 150 },
    { name: 'Harborlight Hotel', chapter: 'ROOM WITH A VIEW', story: 'The map leads to a forgotten postcard at Harborlight Hotel, addressed to someone who collects impossible things.', goal: 160, reward: 220 },
    { name: 'Blue Hour Cinema', chapter: 'THE LAST SHOWING', story: 'A note on the postcard names a silent movie that only screens once a year. The crew gets front-row seats.', goal: 230, reward: 320 },
    { name: 'Northstar Observatory', chapter: 'LOOKING UP', story: 'A star on the film poster matches a mark in the observatory logbook. Someone has been leaving clues for years.', goal: 320, reward: 450 },
    { name: 'Rainline Station', chapter: 'THE MIDNIGHT PLATFORM', story: 'The observatory log mentions a train that never appears on the daytime schedule. Its destination is a surprise.', goal: 440, reward: 620 },
    { name: 'Lantern Row Market', chapter: 'A THOUSAND LIGHTS', story: 'At the end of the line, a night market is glowing. A stall keeper recognizes the crew and hands over the next clue.', goal: 600, reward: 850 },
    { name: 'Old Town Clocktower', chapter: 'WHEN THE BELLS RING', story: 'The clue points to the clocktower, where the city bells are about to ring in a very unusual sequence.', goal: 820, reward: 1150 },
    { name: 'Glasshouse Ballroom', chapter: 'THE GUEST LIST', story: 'An elegant guest list connects every stop so far. The crew finally learns who has been arranging this midnight trail.', goal: 1100, reward: 1550 },
    { name: 'The Paper Moon Pier', chapter: 'THE HOST REVEALED', story: 'A retired stage magician named Marlowe has been testing the crew with a trail of playful city-wide puzzles.', goal: 1500, reward: 2100 },
    { name: 'Gilded Kite Theater', chapter: 'ONE LAST REHEARSAL', story: 'Marlowe invites the crew to help prepare a spectacular show for the whole neighborhood.', goal: 2000, reward: 2800 },
    { name: 'Starlight Fairground', chapter: 'OPENING NIGHT', story: 'The fairground lights come on. Old friends from every stop arrive to see the crew take the stage.', goal: 2700, reward: 3800 },
    { name: 'Afterhours Grand Gala', chapter: 'THE GRAND FINALE', story: 'The final puzzle is solved, the curtain rises, and the crew gets a standing ovation. The city will tell this story for years.', goal: 3600, reward: 5000 }
  ];
  const defaults = { cash: 0, mission: 0, missionProgress: 0, upgradeLevel: 0, challengeWins: 0, rebirths: 0, campaignComplete: false };
  let state;
  try { state = { ...defaults, ...JSON.parse(localStorage.getItem('ekipa-save') || '{}') }; }
  catch { state = { ...defaults }; }
  delete state.total;
  state.mission = Math.max(0, Math.min(missions.length - 1, Number(state.mission) || 0));
  state.rebirths = Math.max(0, Math.floor(Number(state.rebirths) || 0));
  let challengeTimer = null;
  let challengeStepTimer = null;
  let toastTimer = null;
  let targetIndex = -1;
  let challengeActive = false;
  let selectedGame = 'scan';
  let miniSequence = [];
  let miniInput = [];
  let timingPosition = 0;
  let timingDirection = 1;
  const gameInfo = {
    scan: { title: 'Signal scan', copy: 'Find the unique signal in the grid.' },
    memory: { title: 'Echo memory', copy: 'Watch the sequence, then repeat it.' },
    timing: { title: 'Perfect timing', copy: 'Stop the moving marker inside the blue zone.' },
    pattern: { title: 'Pattern relay', copy: 'Remember the order of the lights, then repeat it.' }
  };
  const $ = id => document.getElementById(id);
  const format = n => Math.floor(n).toLocaleString('en-US');
  const formatMoney = n => new Intl.NumberFormat('en-US', { maximumFractionDigits: 2 }).format(n);
  const formatUsd = n => new Intl.NumberFormat('en-US', { style: 'currency', currency: 'USD', maximumFractionDigits: 2 }).format(n);
  const power = () => 1 + state.upgradeLevel;
  const autoRate = () => state.challengeWins * 2;
  const incomeMultiplier = () => 1 + state.rebirths * 0.25;
  const upgradeCost = () => Math.floor(15 * Math.pow(1.75, state.upgradeLevel));

  function save() { localStorage.setItem('ekipa-save', JSON.stringify(state)); }
  function toast(message) {
    const el = $('toast'); el.textContent = message; el.classList.add('show');
    clearTimeout(toastTimer); toastTimer = setTimeout(() => el.classList.remove('show'), 1900);
  }
  function render() {
    const mission = missions[state.mission];
    const multiplier = incomeMultiplier();
    $('stash-cash').textContent = formatUsd(state.cash);
    $('stash-power').textContent = formatMoney(power() * multiplier);
    $('tap-power').textContent = formatMoney(power() * multiplier);
    $('stash-auto').textContent = formatMoney(autoRate() * multiplier);
    $('progress-count').textContent = formatMoney(Math.min(state.missionProgress, mission.goal));
    $('goal-count').textContent = format(mission.goal);
    $('progress-fill').style.width = `${Math.min(100, state.missionProgress / mission.goal * 100)}%`;
    $('mission-title').textContent = mission.name;
    $('story-chapter').textContent = state.campaignComplete ? 'CAMPAIGN COMPLETE - A NEW BEGINNING' : `CHAPTER ${String(state.mission + 1).padStart(2, '0')} - ${mission.chapter}`;
    $('story-text').textContent = state.campaignComplete ? 'The crew takes a bow to a cheering city. Ready for a new run with a bigger edge?' : mission.story;
    $('upgrade-level').textContent = `LV. ${String(state.upgradeLevel + 1).padStart(2, '0')}`;
    $('upgrade-cost').textContent = formatUsd(upgradeCost());
    $('buy-upgrade').disabled = state.cash < upgradeCost();
    $('rebirth-count').textContent = format(state.rebirths);
    $('rebirth-boost').textContent = `+${state.rebirths * 25}%`;
    $('rebirth-button').disabled = !state.campaignComplete;
    $('rebirth-button').textContent = state.campaignComplete ? 'REBIRTH - +25% USD' : 'COMPLETE THE STORY';
    $('rebirth-hint').textContent = state.campaignComplete ? 'Reset this run for a permanent +25% income boost.' : `Complete ${missions.length - state.mission} more ${missions.length - state.mission === 1 ? 'mission' : 'missions'} to unlock.`;

    $('map-current-name').textContent = mission.name;
    $('map-current-status').textContent = state.campaignComplete ? 'STORY COMPLETE' : 'YOU ARE HERE';
    $('current-stop').querySelector('.stop-dot').textContent = String(state.mission + 1).padStart(2, '0');
    const nextMission = missions[state.mission + 1];
    const thirdMission = missions[state.mission + 2];
    $('map-next-name').textContent = nextMission?.name || 'Story complete';
    $('second-stop').querySelector('small').textContent = nextMission ? 'UP NEXT' : 'CAMPAIGN COMPLETE';
    $('second-stop').classList.toggle('active', state.campaignComplete && !nextMission);
    $('second-stop').querySelector('.stop-dot').textContent = nextMission ? String(state.mission + 2).padStart(2, '0') : 'END';
    $('map-third-name').textContent = thirdMission?.name || (state.campaignComplete ? 'Rebirth awaits' : 'More to come');
    $('third-stop').querySelector('small').textContent = thirdMission ? 'COMING SOON' : state.campaignComplete ? 'READY' : 'FINAL STRETCH';
    $('third-stop').classList.toggle('active', state.campaignComplete);
    save();
  }
  function collect(amount = power()) {
    const earned = Math.round(amount * incomeMultiplier() * 100) / 100;
    state.cash += earned;
    if (!state.campaignComplete) state.missionProgress += earned;
    const mission = missions[state.mission];
    if (!state.campaignComplete && state.missionProgress >= mission.goal) {
      const reward = Math.round(mission.reward * incomeMultiplier() * 100) / 100;
      state.cash += reward;
      if (state.mission === missions.length - 1) {
        state.campaignComplete = true;
        state.missionProgress = mission.goal;
        toast(`${mission.name} complete! ${formatUsd(reward)} reward. Rebirth is ready.`);
      } else {
        toast(`${mission.name} complete! ${formatUsd(reward)} reward.`);
        state.mission++;
        state.missionProgress = 0;
      }
    }
    render();
  }
  $('tap-button').addEventListener('click', () => {
    collect(); const button = $('tap-button'); button.classList.remove('bump'); void button.offsetWidth; button.classList.add('bump');
  });
  $('buy-upgrade').addEventListener('click', () => {
    const cost = upgradeCost();
    if (state.cash < cost) return;
    state.cash -= cost; state.upgradeLevel++; render(); toast('New sneakers! Every tap is worth more.');
  });
  $('rebirth-button').addEventListener('click', () => {
    if (!state.campaignComplete) return;
    const confirmed = window.confirm('Rebirth resets your USD, missions, upgrades, and crew income. Your permanent income boost increases by 25%. Start over?');
    if (!confirmed) return;
    clearInterval(challengeTimer); clearInterval(challengeStepTimer); clearTimeout(challengeStepTimer);
    challengeActive = false;
    document.querySelectorAll('.game-tab').forEach(tab => { tab.disabled = false; });
    $('challenge-start').disabled = false; $('challenge-start').textContent = 'START';
    $('spark-grid').replaceChildren(); $('challenge-time').textContent = '12';
    state = { ...defaults, rebirths: state.rebirths + 1 };
    render(); toast(`Rebirth complete. Permanent income boost: +${state.rebirths * 25}%.`);
  });

  function makeChallengeClock(seconds = 12) {
    clearInterval(challengeTimer);
    $('challenge-time').textContent = seconds;
    challengeTimer = setInterval(() => {
      seconds--; $('challenge-time').textContent = seconds;
      if (seconds <= 0) endChallenge(false);
    }, 1000);
  }
  function makeScanBoard() {
    const decoys = ['●', '◆', '☾', '✧', '▲', '■'];
    targetIndex = Math.floor(Math.random() * 18);
    const grid = $('spark-grid'); grid.className = 'spark-grid'; grid.replaceChildren();
    for (let i = 0; i < 18; i++) {
      const cell = document.createElement('button'); cell.className = 'spark-cell'; cell.type = 'button';
      cell.textContent = i === targetIndex ? '✦' : decoys[Math.floor(Math.random() * decoys.length)];
      cell.setAttribute('aria-label', i === targetIndex ? 'Unique signal' : 'Signal');
      cell.addEventListener('click', () => {
        if (i === targetIndex) { cell.classList.add('target'); endChallenge(true); }
        else { cell.classList.add('miss'); cell.disabled = true; }
      });
      grid.append(cell);
    }
  }
  function makeMemoryBoard() {
    const symbols = ['●', '◆', '▲', '✦'];
    miniSequence = Array.from({ length: 4 }, () => Math.floor(Math.random() * symbols.length)); miniInput = [];
    const grid = $('spark-grid'); grid.className = 'spark-grid code-grid'; grid.replaceChildren();
    symbols.forEach((symbol, index) => {
      const cell = document.createElement('button'); cell.className = 'spark-cell code-cell'; cell.type = 'button'; cell.textContent = symbol;
      cell.setAttribute('aria-label', `Symbol ${index + 1}`); cell.disabled = true;
      cell.addEventListener('click', () => {
        if (!challengeActive) return;
        miniInput.push(index); cell.classList.add('pressed'); setTimeout(() => cell.classList.remove('pressed'), 180);
        const current = miniInput.length - 1;
        if (miniInput[current] !== miniSequence[current]) endChallenge(false);
        else if (miniInput.length === miniSequence.length) endChallenge(true);
      });
      grid.append(cell);
    });
    $('challenge-copy').textContent = `Memorize: ${miniSequence.map(index => symbols[index]).join('  ')}`;
    challengeStepTimer = setTimeout(() => {
      if (!challengeActive) return;
      $('challenge-copy').textContent = 'Now repeat the four-symbol sequence.';
      grid.querySelectorAll('button').forEach(cell => { cell.disabled = false; });
    }, 2400);
  }
  function makeTimingBoard() {
    const grid = $('spark-grid'); grid.className = 'timing-board'; grid.replaceChildren();
    const track = document.createElement('div'); track.className = 'timing-track';
    const zone = document.createElement('span'); zone.className = 'timing-zone';
    const marker = document.createElement('span'); marker.className = 'timing-marker'; marker.id = 'timing-marker';
    track.append(zone, marker);
    const lock = document.createElement('button'); lock.type = 'button'; lock.className = 'timing-lock'; lock.textContent = 'LOCK IN';
    lock.addEventListener('click', () => endChallenge(timingPosition >= 43 && timingPosition <= 61));
    grid.append(track, lock);
    timingPosition = 0; timingDirection = 1;
    challengeStepTimer = setInterval(() => {
      timingPosition += timingDirection * 2.5;
      if (timingPosition >= 100 || timingPosition <= 0) timingDirection *= -1;
      const pin = $('timing-marker'); if (pin) pin.style.left = `${timingPosition}%`;
    }, 35);
  }
  function makePatternBoard() {
    miniSequence = Array.from({ length: 5 }, () => Math.floor(Math.random() * 9)); miniInput = [];
    const grid = $('spark-grid'); grid.className = 'spark-grid pattern-grid'; grid.replaceChildren();
    const cells = [];
    for (let index = 0; index < 9; index++) {
      const cell = document.createElement('button'); cell.className = 'spark-cell pattern-cell'; cell.type = 'button'; cell.textContent = '·';
      cell.setAttribute('aria-label', `Light ${index + 1}`); cell.disabled = true;
      cell.addEventListener('click', () => {
        if (!challengeActive) return;
        const step = miniInput.length;
        if (miniSequence[step] !== index) { cell.classList.add('miss'); endChallenge(false); return; }
        miniInput.push(index); cell.classList.add('target'); setTimeout(() => cell.classList.remove('target'), 180);
        if (miniInput.length === miniSequence.length) endChallenge(true);
      });
      cells.push(cell); grid.append(cell);
    }
    $('challenge-copy').textContent = 'Watch the five lights in order...';
    let step = 0;
    const showNext = () => {
      if (!challengeActive) return;
      if (step >= miniSequence.length) {
        cells.forEach(cell => { cell.textContent = '✧'; cell.disabled = false; });
        $('challenge-copy').textContent = 'Repeat the light pattern in the same order.';
        return;
      }
      const cell = cells[miniSequence[step++]]; cell.classList.add('target');
      setTimeout(() => { cell.classList.remove('target'); challengeStepTimer = setTimeout(showNext, 280); }, 400);
    };
    challengeStepTimer = setTimeout(showNext, 500);
  }
  function startChallenge() {
    if (challengeActive) return;
    challengeActive = true; $('challenge-start').disabled = true;
    $('challenge-start').textContent = 'IN PROGRESS';
    $('challenge-status').textContent = 'Complete the challenge for a bonus!';
    document.querySelectorAll('.game-tab').forEach(tab => { tab.disabled = true; });
    $('challenge-copy').textContent = gameInfo[selectedGame].copy;
    $('challenge-title').textContent = gameInfo[selectedGame].title;
    makeChallengeClock(selectedGame === 'memory' || selectedGame === 'pattern' ? 15 : 12);
    if (selectedGame === 'scan') makeScanBoard();
    if (selectedGame === 'memory') makeMemoryBoard();
    if (selectedGame === 'timing') makeTimingBoard();
    if (selectedGame === 'pattern') makePatternBoard();
  }
  function endChallenge(won) {
    if (!challengeActive) return;
    clearInterval(challengeTimer); challengeActive = false;
    clearInterval(challengeStepTimer); clearTimeout(challengeStepTimer);
    $('spark-grid').querySelectorAll('button').forEach(cell => { cell.disabled = true; });
    if (selectedGame === 'scan') $('spark-grid').querySelectorAll('button')[targetIndex]?.classList.add('target');
    $('challenge-time').textContent = '0'; $('challenge-start').disabled = false; $('challenge-start').innerHTML = 'PLAY AGAIN <span>↗</span>';
    document.querySelectorAll('.game-tab').forEach(tab => { tab.disabled = false; });
    if (won) {
      state.challengeWins++; collect(20); $('challenge-status').textContent = `Nice work! +${formatUsd(20 * incomeMultiplier())} and +${formatUsd(2 * incomeMultiplier())} / sec crew income.`;
      $('challenge-copy').textContent = 'The crew is impressed. Very sneaky.';
    } else { $('challenge-status').textContent = 'Almost! Give it another go.'; $('challenge-copy').textContent = 'That one got away this time.'; }
    render();
  }
  document.querySelectorAll('.game-tab').forEach(tab => tab.addEventListener('click', () => {
    if (challengeActive) return;
    selectedGame = tab.dataset.game;
    document.querySelectorAll('.game-tab').forEach(item => item.classList.toggle('selected', item === tab));
    $('challenge-title').textContent = gameInfo[selectedGame].title;
    $('challenge-copy').textContent = gameInfo[selectedGame].copy;
    $('challenge-status').textContent = 'Win a bonus and crew income.';
    $('spark-grid').replaceChildren(); $('challenge-time').textContent = '12';
    $('challenge-start').innerHTML = 'START <span>↗</span>';
  }));
  $('challenge-start').addEventListener('click', startChallenge);
  setInterval(() => { const rate = autoRate(); if (rate > 0) collect(rate); }, 1000);
  render();
})();
