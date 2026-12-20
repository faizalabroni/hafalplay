/* =========================================================
   HafalPlay — Al-Qur'an Play 30 Juz
   Aplikasi susun kata ayat. Data: quran-data.js (6236 ayat).
========================================================= */
(function () {
  'use strict';

  /* ---------------- data ---------------- */
  const SURAHS = window.QURAN.surahs.map(s => ({
    no: s.no,
    ar: s.ar,
    latin: s.latin,
    arti: s.arti,
    juz: s.juz,
    ayat: s.ayat.map((v, i) => ({ i: i, ar: v[0], id: v[1] }))
  }));
  const BY_NO = {};
  (function () {
    let n = 1;
    SURAHS.forEach(s => { s.start = n; BY_NO[s.no] = s; n += s.ayat.length; });
  })();

  /* ---------------- audio murottal ---------------- */
  // CDN publik, satu file per ayat. Ganti `base` ke folder sendiri kalau mau hosting sendiri.
  const RECITERS = {
    alafasy: { name: 'Mishary Alafasy', note: 'jelas, 128 kbps', base: 'https://cdn.islamic.network/quran/audio/128/ar.alafasy/' },
    husary: { name: 'Mahmoud Al-Husary', note: 'tartil, cocok untuk anak', base: 'https://cdn.islamic.network/quran/audio/64/ar.husary/' },
    abdulbasit: { name: 'Abdul Basit', note: 'murattal, 192 kbps', base: 'https://cdn.islamic.network/quran/audio/192/ar.abdulbasitmurattal/' }
  };

  const CARD_TIERS = [
    { t: 10, em: '🌟', n: 'Bintang Pertama' },
    { t: 30, em: '🐣', n: 'Langkah Awal' },
    { t: 60, em: '🌱', n: 'Tunas Hijau' },
    { t: 100, em: '📖', n: 'Sahabat Mushaf' },
    { t: 160, em: '🕌', n: 'Rajin Murojaah' },
    { t: 250, em: '🏅', n: 'Medali Perunggu' },
    { t: 400, em: '🥈', n: 'Medali Perak' },
    { t: 600, em: '🥇', n: 'Medali Emas' },
    { t: 900, em: '🚀', n: 'Penjelajah Juz' },
    { t: 1400, em: '👑', n: 'Mahkota Hafizh' },
    { t: 2200, em: '💎', n: 'Permata Qur\'an' },
    { t: 3200, em: '🏆', n: 'Juara 30 Juz' }
  ];

  const AVATARS = ['🦊','🐼','🐯','🐨','🦁','🐸','🐧','🦉','🐢','🐝','🌟','🚀'];
  const MAX_UNITS = 12;   // kata per bagian (ayat panjang dipecah)

  /* ---------------- store ---------------- */
  const KEY = 'hafalplay.v2';
  const defaultStore = () => ({ active: null, profiles: [], prefs: { sound: true, reciter: 'alafasy', autoPlay: true } });

  let S;
  try {
    const raw = JSON.parse(localStorage.getItem(KEY));
    S = (raw && Array.isArray(raw.profiles)) ? raw : defaultStore();
  } catch (e) { S = defaultStore(); }
  S.prefs = Object.assign({ sound: true, reciter: 'alafasy', autoPlay: true }, S.prefs || {});

  const persist = () => { try { localStorage.setItem(KEY, JSON.stringify(S)); } catch (e) {} };
  const me = () => S.profiles.find(p => p.id === S.active) || null;

  const totalStars = p => {
    let n = 0;
    for (const k in p.progress) for (const a in p.progress[k]) n += p.progress[k][a] || 0;
    return n;
  };
  const doneCount = (s, p) => {
    const m = p.progress[s.no] || {};
    return Object.keys(m).filter(k => m[k] > 0).length;
  };
  const starSum = (s, p) => {
    const m = p.progress[s.no] || {};
    let n = 0; for (const k in m) n += m[k];
    return n;
  };
  const starRow = (s, p) => {
    const total = s.ayat.length;
    if (!total) return '☆☆☆';
    const ratio = starSum(s, p) / (total * 3);
    const n = ratio >= 0.95 ? 3 : ratio >= 0.55 ? 2 : ratio > 0 ? 1 : 0;
    return '★'.repeat(n) + '☆'.repeat(3 - n);
  };

  /* ---------------- ui state ---------------- */
  const ui = {
    screen: 'home',
    mode: 'surah',
    level: 1,
    juz: 'all',
    q: '',
    surahNo: null,
    round: null,
    draft: { name: '', avatar: AVATARS[0] },
    lastStars: 0
  };

  /* ---------------- utils ---------------- */
  const $ = s => document.querySelector(s);
  const esc = s => String(s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  const shuffle = a => { const x = a.slice(); for (let i = x.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [x[i], x[j]] = [x[j], x[i]]; } return x; };
  const uid = () => 'p' + Date.now().toString(36) + Math.random().toString(36).slice(2, 6);

  const toastEl = $('#toast');
  let toastTimer;
  function toast(msg) {
    toastEl.textContent = msg;
    toastEl.classList.add('on');
    clearTimeout(toastTimer);
    toastTimer = setTimeout(() => toastEl.classList.remove('on'), 1700);
  }

  /* ---------------- audio ---------------- */
  let AC = null;
  function beep(freq, dur, type, vol) {
    if (!S.prefs.sound) return;
    try {
      AC = AC || new (window.AudioContext || window.webkitAudioContext)();
      if (AC.state === 'suspended') AC.resume();
      const o = AC.createOscillator(), g = AC.createGain();
      o.type = type || 'sine'; o.frequency.value = freq;
      g.gain.setValueAtTime(0.0001, AC.currentTime);
      g.gain.exponentialRampToValueAtTime(vol || 0.14, AC.currentTime + 0.012);
      g.gain.exponentialRampToValueAtTime(0.0001, AC.currentTime + dur);
      o.connect(g); g.connect(AC.destination);
      o.start(); o.stop(AC.currentTime + dur + 0.03);
    } catch (e) {}
  }
  const sfxOk = () => beep(740, 0.10, 'triangle');
  const sfxBad = () => { beep(210, 0.10, 'sawtooth', 0.10); setTimeout(() => beep(160, 0.13, 'sawtooth', 0.10), 85); };
  const sfxWin = () => { [523, 659, 784, 1046].forEach((f, i) => setTimeout(() => beep(f, 0.17, 'triangle', 0.13), i * 105)); };

  function starSvg(cls) {
    return '<svg viewBox="0 0 24 24" fill="currentColor" class="' + cls + '"><path d="M12 2l2.9 6.3 6.9.8-5.1 4.7 1.4 6.8L12 17.3 5.9 20.6l1.4-6.8L2.2 9.1l6.9-.8z"/></svg>';
  }
  const starIcon = () => '<svg viewBox="0 0 24 24" fill="currentColor"><path d="M12 2l2.9 6.3 6.9.8-5.1 4.7 1.4 6.8L12 17.3 5.9 20.6l1.4-6.8L2.2 9.1l6.9-.8z"/></svg>';

  /* ---------------- pemutar audio ---------------- */
  const audio = new Audio();
  audio.preload = 'none';
  const A = { surahNo: null, i: 0, playing: false, queue: null, qi: 0 };

  function ayahUrl(surahNo, i) {
    const s = BY_NO[surahNo];
    const rec = RECITERS[S.prefs.reciter] || RECITERS.alafasy;
    return rec.base + (s.start + i) + '.mp3';
  }

  function playCurrent() {
    if (A.surahNo == null) return;
    A.playing = true;
    A.stopping = false;
    audio.src = ayahUrl(A.surahNo, A.i);
    const pr = audio.play();
    if (pr && pr.catch) pr.catch(function (err) {
      // AbortError = normal saat audio diganti/dihentikan, jangan dianggap gangguan
      if (err && (err.name === 'AbortError' || err.name === 'NotAllowedError')) return;
      if (!A.playing) return;
      toast('Murottal butuh koneksi internet');
    });
  }

  function stopAudio(silent) {
    A.playing = false; A.queue = null; A.qi = 0; A.stopping = true;
    try { audio.pause(); audio.removeAttribute('src'); audio.load(); } catch (e) {}
    setTimeout(function () { A.stopping = false; }, 80);
    if (!silent) syncAudioUI();
  }

  function syncAudioUI() {
    const btn = document.querySelector('[data-act="audio-current"]');
    if (btn) {
      const on = A.playing && ui.round && A.surahNo === ui.round.surahNo && A.i === ui.round.ayahIdx;
      btn.textContent = on ? '⏸' : '🔊';
      btn.classList.toggle('playing', !!on);
    }
    document.querySelectorAll('.agrid button[data-i]').forEach(function (b) {
      const on = A.playing && ui.surahNo != null && A.surahNo === ui.surahNo && +b.dataset.i === A.i;
      b.classList.toggle('playing', on);
    });
    const sb = document.getElementById('audioSurahBtn');
    if (sb) {
      const on = A.playing && A.surahNo === ui.surahNo;
      sb.innerHTML = on ? '⏹ Hentikan murottal' : '▶ Putar murottal';
    }
    renderPlayer();
  }

  function renderPlayer() {
    const bar = document.getElementById('playerbar');
    if (!bar) return;
    const visible = A.playing && A.surahNo != null && (ui.screen === 'surah' || ui.screen === 'home');
    if (!visible) {
      bar.classList.add('hidden'); bar.innerHTML = '';
      if (screenEl) screenEl.classList.remove('has-player');
      return;
    }
    bar.classList.remove('hidden');
    if (screenEl) screenEl.classList.add('has-player');
    const s = BY_NO[A.surahNo];
    bar.innerHTML =
      '<span class="eq"><i></i><i></i><i></i></span>' +
      '<span class="nm">' + esc(s.latin) + '<small>ayat ' + (A.i + 1) + ' dari ' + s.ayat.length + '</small></span>' +
      '<span class="sp"></span>' +
      '<button data-act="audio-prev" aria-label="Sebelumnya">⏮</button>' +
      '<button data-act="audio-toggle" aria-label="Jeda">' + (audio.paused ? '▶' : '⏸') + '</button>' +
      '<button data-act="audio-next" aria-label="Berikutnya">⏭</button>' +
      '<button data-act="audio-stop" aria-label="Tutup">✕</button>';
  }

  audio.addEventListener('ended', function () {
    if (A.queue && A.qi < A.queue.length - 1) {
      A.qi++; A.i = A.queue[A.qi];
      playCurrent(); syncAudioUI();
      const playingBtn = document.querySelector('.agrid button.playing');
      if (playingBtn && playingBtn.scrollIntoView) playingBtn.scrollIntoView({ block: 'center', behavior: 'smooth' });
    } else {
      stopAudio();
    }
  });
  audio.addEventListener('error', function () {
    if (A.stopping || !A.playing) return;
    toast('Gagal memutar murottal');
    stopAudio();
  });

  function playSurahAudio(surahNo, from) {
    const s = BY_NO[surahNo];
    A.surahNo = surahNo; A.queue = s.ayat.map(function (_, k) { return k; }); A.qi = from || 0; A.i = A.qi;
    playCurrent(); syncAudioUI();
  }

  function toggleCurrentAyahAudio() {
    const r = ui.round;
    if (!r) return;
    if (A.playing && A.surahNo === r.surahNo && A.i === r.ayahIdx) { stopAudio(); return; }
    A.surahNo = r.surahNo; A.i = r.ayahIdx; A.queue = null; A.qi = 0;
    playCurrent(); syncAudioUI();
  }

  /* ---------------- render root ---------------- */
  const screenEl = $('#screen');

  function render() {
    if (!me() && ui.screen !== 'profiles') ui.screen = 'profiles';
    const views = {
      profiles: viewProfiles,
      home: viewHome,
      surah: viewSurah,
      play: viewPlay,
      rewards: viewRewards,
      settings: viewSettings
    };
    screenEl.className = 'screen' + (ui.screen === 'play' ? ' fixed' : '');
    screenEl.innerHTML = (views[ui.screen] || viewHome)();
    screenEl.scrollTop = 0;
    if (ui.screen === 'play') paint();
    syncAudioUI();
  }

  /* ================= PROFILES ================= */
  function viewProfiles() {
    const list = S.profiles;
    if (!list.length || ui.creating) {
      return '<div class="profiles">' +
        '<div class="logo"><div class="w">Hafal<b>Play</b></div>' +
        '<div class="s">AL-QUR\'AN 30 JUZ</div></div>' +
        '<p class="lead" style="margin-top:16px">Buat profil dulu, biar progres tiap anak tersimpan sendiri.</p>' +
        '<div class="field"><label>Nama</label>' +
        '<input id="pname" maxlength="16" placeholder="Contoh: Adik" value="' + esc(ui.draft.name) + '"></div>' +
        '<div class="field"><label>Pilih avatar</label><div class="avatars">' +
        AVATARS.map(e => '<button data-act="pick-avatar" data-em="' + e + '" class="' + (ui.draft.avatar === e ? 'on' : '') + '">' + e + '</button>').join('') +
        '</div></div>' +
        '<button class="btn" data-act="create-profile" style="margin-top:22px">Mulai bermain</button>' +
        (list.length ? '<button class="link" data-act="cancel-create" style="display:block;width:100%;margin-top:10px;font-size:13px;font-weight:800;color:#8C879E;padding:6px">Batal</button>' : '') +
        '</div>';
    }
    return '<div class="profiles">' +
      '<div class="logo"><div class="w">Hafal<b>Play</b></div>' +
      '<div class="s">AL-QUR\'AN 30 JUZ</div></div>' +
      '<p class="lead" style="margin-top:16px">Siapa yang mau main?</p>' +
      '<div class="who-grid">' +
      list.map(p => '<button class="who-card" data-act="use-profile" data-id="' + p.id + '">' +
        '<span class="em">' + p.avatar + '</span>' +
        '<span><b>' + esc(p.name) + '</b><small>' + totalStars(p) + ' bintang · ' + Object.keys(p.progress).length + ' surah disentuh</small></span>' +
        '</button>').join('') +
      '<button class="who-card" data-act="goto-create"><span class="em">＋</span><span><b>Profil baru</b><small>untuk anak lain</small></span></button>' +
      '</div></div>';
  }

  /* ================= HOME ================= */
  function filteredSurahs() {
    const q = ui.q.trim().toLowerCase();
    return SURAHS.filter(s => {
      if (ui.juz !== 'all' && !s.juz.includes(+ui.juz)) return false;
      if (!q) return true;
      return s.latin.toLowerCase().includes(q) || s.arti.toLowerCase().includes(q) ||
        String(s.no) === q || s.ar.includes(q);
    });
  }

  function surahListItem(s, p) {
    const done = doneCount(s, p), total = s.ayat.length;
    return '<button class="sitem' + (done === total ? ' done' : '') + '" data-act="open-surah" data-no="' + s.no + '">' +
      '<span class="num">' + s.no + '</span>' +
      '<span class="mid"><span class="nm">' + esc(s.latin) + '</span>' +
      '<span class="sub">' + total + ' ayat · ' + esc(s.arti) + '</span></span>' +
      '<span class="ar">' + esc(s.ar) + '</span>' +
      '<span class="meta"><span class="st">' + starRow(s, p) + '</span><span class="cnt">' + done + '/' + total + '</span></span>' +
      '</button>';
  }

  function listHtml() {
    const p = me(), arr = filteredSurahs();
    if (!arr.length) return '<p class="lead" style="padding:30px 0">Surah tidak ditemukan.</p>';
    return arr.map(s => surahListItem(s, p)).join('');
  }

  function viewHome() {
    const p = me();
    const juzBtns = ['<button data-act="set-juz" data-juz="all" class="' + (ui.juz === 'all' ? 'on' : '') + '">Semua</button>']
      .concat(Array.from({ length: 30 }, (_, i) =>
        '<button data-act="set-juz" data-juz="' + (i + 1) + '" class="' + (+ui.juz === i + 1 ? 'on' : '') + '">Juz ' + (i + 1) + '</button>'))
      .join('');
    return '<div class="topbar">' +
      '<button class="who" data-act="switch-profile"><span class="ava">' + p.avatar + '</span>' + esc(p.name) + '</button>' +
      '<span class="sp"></span>' +
      '<div class="pill">' + starIcon() + '<span>' + totalStars(p) + '</span></div>' +
      '<button class="iconbtn" data-act="rewards" title="Hadiah">🎁</button>' +
      '<button class="iconbtn" data-act="settings" title="Pengaturan">⚙️</button>' +
      '</div>' +
      '<div class="pad">' +
      '<div class="logo" style="margin-bottom:16px"><div class="w" style="font-size:26px">Hafal<b>Play</b></div>' +
      '<div class="s">PILIH SURAH · 30 JUZ</div></div>' +
      (p.last && BY_NO[p.last.no] ? '<button class="resume" data-act="play-ayah" data-no="' + p.last.no + '" data-i="' + p.last.i + '">' +
        '<span class="ic">▶</span><span class="tx"><b>Lanjutkan main</b><small>' +
        esc(BY_NO[p.last.no].latin) + ' · ayat ' + (p.last.i + 1) + '</small></span></button>' : '') +
      '<div class="tabs">' +
      '<button data-act="set-mode" data-mode="surah" class="' + (ui.mode === 'surah' ? 'on' : '') + '">Tebak Surah</button>' +
      '<button data-act="set-mode" data-mode="arti" class="' + (ui.mode === 'arti' ? 'on' : '') + '">Tebak Arti</button>' +
      '</div>' +
      '<div class="sec"><span class="lbl">Tingkat bantuan</span>' +
      '<div class="levelswitch">' +
      '<button data-act="set-level" data-level="1" class="' + (ui.level === 1 ? 'on' : '') + '">1 · ada bayangan</button>' +
      '<button data-act="set-level" data-level="2" class="' + (ui.level === 2 ? 'on' : '') + '">2 · tanpa</button>' +
      '</div></div>' +
      '<div class="juzbar">' + juzBtns + '</div>' +
      '<div class="search">' +
      '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round"><circle cx="11" cy="11" r="7"/><path d="M20 20l-3.5-3.5"/></svg>' +
      '<input id="q" placeholder="Cari surah (contoh: Ikhlas)" value="' + esc(ui.q) + '"></div>' +
      '<div class="slist" id="slist">' + listHtml() + '</div>' +
      '</div>';
  }

  /* ================= SURAH ================= */
  function viewSurah() {
    const s = BY_NO[ui.surahNo], p = me();
    const done = doneCount(s, p), total = s.ayat.length;
    const pct = Math.round(done / total * 100);
    let next = s.ayat.findIndex(a => !(p.progress[s.no] && p.progress[s.no][a.i]));
    if (next === -1) next = 0;
    return '<div class="topbar">' +
      '<button class="back" data-act="home">‹</button>' +
      '<div class="title">' + esc(s.latin) + '<small>' + total + ' ayat · ' + esc(s.arti) + '</small></div>' +
      '<span class="sp"></span>' +
      '<div class="pill">' + starIcon() + '<span>' + totalStars(p) + '</span></div>' +
      '</div>' +
      '<div class="pad">' +
      '<div class="shead"><div class="ar">' + esc(s.ar) + '</div>' +
      '<div class="nm">' + esc(s.latin) + '</div>' +
      '<div class="sub">' + total + ' ayat · ' + esc(s.arti) + ' · Juz ' + s.juz.join(', ') + '</div>' +
      '<div class="prog"><i style="width:' + pct + '%"></i></div>' +
      '<div class="sub" style="margin-top:6px">' + done + ' dari ' + total + ' ayat selesai</div></div>' +
      '<button class="btn" data-act="play-ayah" data-no="' + s.no + '" data-i="' + next + '">' +
      (done === total ? 'Ulangi dari ayat 1' : 'Lanjutkan dari ayat ' + (next + 1)) + '</button>' +
      '<button class="btn ghost" id="audioSurahBtn" style="margin-top:9px" data-act="audio-surah" data-no="' + s.no + '">▶ Putar murottal</button>' +
      '<div class="agrid">' +
      s.ayat.map(a => {
        const st = (p.progress[s.no] || {})[a.i] || 0;
        const isPlaying = A.playing && A.surahNo === s.no && A.i === a.i;
        return '<button class="' + (st ? 'done' : '') + (isPlaying ? ' playing' : '') + '" data-act="play-ayah" data-no="' + s.no + '" data-i="' + a.i + '">' +
          '<b>' + (a.i + 1) + '</b><span class="s">' + (st ? '★'.repeat(st) : '☆☆☆') + '</span></button>';
      }).join('') +
      '</div></div>';
  }

  /* ================= PLAY ================= */
  function buildRound(surahNo, ayahIdx) {
    const s = BY_NO[surahNo], ay = s.ayat[ayahIdx];
    const src = ui.mode === 'surah' ? ay.ar : ay.id;
    const units = src.split(/\s+/).filter(Boolean);
    const parts = [];
    for (let i = 0; i < units.length; i += MAX_UNITS) parts.push(units.slice(i, i + MAX_UNITS).map((t, k) => ({ t: t, k: i + k })));
    if (!parts.length) parts.push([{ t: '', k: 0 }]);

    ui.round = {
      surahNo: surahNo,
      ayahIdx: ayahIdx,
      mode: ui.mode,
      level: ui.level,
      parts: parts,
      part: 0,
      placed: [],          // array of {t,k}
      bank: [],            // array of {t,k}
      mistakes: 0,
      mistakesAll: 0,
      solved: false,
      stars: 0,
      timer: null
    };
    resetPart();
  }

  function resetPart() {
    const r = ui.round;
    r.placed = [];
    r.mistakes = 0;
    r.bank = shuffle(r.parts[r.part]);
    r.solved = false;
    r.donePart = false;
  }

  function viewPlay() {
    const r = ui.round, s = BY_NO[r.surahNo], ay = s.ayat[r.ayahIdx];
    const isAr = r.mode === 'surah';
    const multi = r.parts.length > 1;
    const showSrc = !isAr; // mode arti: ayat Arab ditampilkan penuh

    return '<div class="playwrap">' +
      '<div class="pbar">' +
      '<button class="back" data-act="back-surah">‹</button>' +
      '<div class="title">' + esc(s.latin) + '<small>ayat ' + (r.ayahIdx + 1) + ' dari ' + s.ayat.length + '</small></div>' +
      '<span class="sp"></span>' +
      '<button class="iconbtn audio" data-act="audio-current" title="Dengarkan ayat ini">🔊</button>' +
      '<div class="pill">' + starIcon() + '<span>' + totalStars(me()) + '</span></div>' +
      '</div>' +
      '<div class="playscroll">' +
      '<div class="mushaf">' +
      '<div class="mhead"><b>' + esc(s.ar) + '</b><span>' + (multi ? 'bagian ' + (r.part + 1) + '/' + r.parts.length : 'ayat ' + (r.ayahIdx + 1)) + '</span></div>' +
      '<div class="mbody">' +
      (showSrc ? '<div class="ayahsrc' + (ay.ar.length > 60 ? ' small' : '') + '">' + esc(ay.ar) + '</div><div class="divider"></div>' : '') +
      '<div class="slots ' + (isAr ? 'rtl' : 'ltr') + '" id="slots"></div>' +
      '<div id="doneTrans"></div>' +
      '</div></div>' +

      '<div class="hintbar"><span class="bulb">💡</span><span id="hintText">' +
      (isAr ? 'Susun kata sampai ayatnya utuh' : 'Susun arti ayatnya di bawah') +
      '</span><span class="mist" id="mist">✦ 0 salah</span></div>' +
      '<div class="bankwrap"><div class="bank" id="bank"></div></div>' +
      '</div>' +
      '<div class="foot">' +
      '<button class="btn ghost" data-act="ulangi">Ulangi</button>' +
      '<button class="btn" data-act="next-ayah" id="nextBtn" disabled>Lanjut</button>' +
      '</div></div>';
  }

  function paint() {
    const r = ui.round;
    if (!r) return;
    const slots = document.getElementById('slots');
    const bank = document.getElementById('bank');
    if (!slots || !bank) return;

    const words = r.parts[r.part];
    const isAr = r.mode === 'surah';

    let html = '';
    for (let i = 0; i < words.length; i++) {
      const filled = i < r.placed.length;
      const next = i === r.placed.length && !r.solved;
      let inner = '';
      if (filled) inner = esc(r.placed[i].t);
      else if (r.level === 1) inner = '<span class="ghost">' + esc(words[i].t) + '</span>';
      html += '<div class="slot' + (filled ? ' filled' : '') + (next ? ' next' : '') + '"' +
        (filled ? ' data-act="undo"' : '') + ' data-i="' + i + '">' + inner + '</div>';
    }
    slots.innerHTML = html;

    bank.innerHTML = r.bank.map((c, i) =>
      '<button class="chip' + (isAr ? '' : ' ltr') + '" data-act="place" data-i="' + i + '">' + esc(c.t) + '</button>'
    ).join('');

    const mist = document.getElementById('mist');
    if (mist) mist.textContent = '✦ ' + r.mistakes + ' salah';

    const nextBtn = document.getElementById('nextBtn');
    if (nextBtn) nextBtn.disabled = !r.solved;
  }

  function place(bankIdx, el) {
    const r = ui.round;
    if (!r || r.solved) return;
    const words = r.parts[r.part];
    const chip = r.bank[bankIdx];
    if (!chip) return;
    const expected = words[r.placed.length];
    if (!expected) return;

    if (chip.t === expected.t) {
      r.bank.splice(bankIdx, 1);
      r.placed.push({ t: expected.t, k: expected.k });
      sfxOk();
      if (r.placed.length === words.length) {
        r.solved = true;
        paint();
        if (r.part < r.parts.length - 1) {
          setTimeout(() => {
            r.part++;
            resetPart();
            render();
            toast('Bagian ' + (r.part + 1) + ' dari ' + r.parts.length);
          }, 650);
        } else {
          setTimeout(finishAyah, 380);
        }
        return;
      }
      paint();
    } else {
      r.mistakes++;
      r.mistakesAll++;
      sfxBad();
      if (el) { el.classList.add('bad'); setTimeout(() => { el.classList.remove('bad'); }, 340); }
      const s = document.querySelector('.slot.next');
      if (s) { s.classList.add('shake'); setTimeout(() => s.classList.remove('shake'), 340); }
      const mist = document.getElementById('mist');
      if (mist) mist.textContent = '✦ ' + r.mistakes + ' salah';
    }
  }

  function undo() {
    const r = ui.round;
    if (!r || r.solved) return;
    if (!r.placed.length) return;
    r.bank.push(r.placed.pop());
    beep(420, 0.07, 'sine', 0.08);
    paint();
  }

  function finishAyah() {
    const r = ui.round, s = BY_NO[r.surahNo], ay = s.ayat[r.ayahIdx];
    const stars = r.mistakesAll === 0 ? 3 : r.mistakesAll <= 2 ? 2 : 1;
    const p = me();

    const cur = (p.progress[s.no] || {})[r.ayahIdx] || 0;
    if (stars > cur) {
      p.progress[s.no] = p.progress[s.no] || {};
      p.progress[s.no][r.ayahIdx] = stars;
      persist();
    }

    sfxWin();
    showResult(stars, r, s, ay);

    if (S.prefs.autoPlay) {
      A.surahNo = r.surahNo; A.i = r.ayahIdx; A.queue = null; A.qi = 0;
      playCurrent(); syncAudioUI();
    }
  }

  function showResult(stars, r, s, ay) {
    const last = r.ayahIdx === s.ayat.length - 1;
    const title = last ? 'Selesai satu surah! 🎉' : (stars === 3 ? 'Sempurna! 🌟' : 'Alhamdulillah!');
    const sub = last
      ? esc(s.latin) + ' sudah lengkap. Mau lanjut surah lain?'
      : 'Ayat ' + (r.ayahIdx + 1) + ' selesai.' + (r.mistakesAll === 0 ? ' Tanpa salah sama sekali!' : ' Salah ' + r.mistakesAll + '×, makin lancar nanti.');

    const ov = document.getElementById('overlay');
    ov.innerHTML =
      '<div class="sheet">' +
      '<h3>' + title + '</h3>' +
      '<p>' + sub + '</p>' +
      '<div class="starrow">' + [0, 1, 2].map(i => starSvg(i < stars ? 'on' : 'off')).join('') + '</div>' +
      '<button class="btn" data-act="' + (last ? 'back-surah' : 'next-ayah') + '">' +
      (last ? 'Kembali ke daftar ayat' : 'Ayat berikutnya') + '</button>' +
      '<button class="link" data-act="back-surah">Pilih ayat lain</button>' +
      '</div>';
    ov.classList.remove('hidden');

    // tampilkan arti setelah ayat selesai
    const dt = document.getElementById('doneTrans');
    if (dt && r.mode === 'surah') {
      dt.innerHTML = '<div class="divider"></div><div class="ayahrt">' + esc(ay.id) + '</div>';
    }
    const nb = document.getElementById('nextBtn');
    if (nb) nb.disabled = false;
  }

  function closeOverlay() {
    const ov = document.getElementById('overlay');
    ov.classList.add('hidden');
    ov.innerHTML = '';
  }

  /* ================= REWARDS ================= */
  function viewRewards() {
    const p = me(), st = totalStars(p);
    const unlocked = CARD_TIERS.filter(c => st >= c.t).length;
    return '<div class="topbar">' +
      '<button class="back" data-act="home">‹</button>' +
      '<div class="title">Kartu hadiah<small>' + unlocked + ' dari ' + CARD_TIERS.length + ' terbuka</small></div>' +
      '<span class="sp"></span>' +
      '<div class="pill">' + starIcon() + '<span>' + st + '</span></div>' +
      '</div>' +
      '<div class="pad">' +
      '<p class="lead">Kumpulkan bintang dari ayat yang selesai. Setiap kartu terbuka di jumlah bintang tertentu.</p>' +
      '<div class="cards">' +
      CARD_TIERS.map(c => {
        const on = st >= c.t;
        const left = Math.max(0, c.t - st);
        return '<div class="rcard' + (on ? ' on' : '') + '">' +
          '<div class="em">' + c.em + '</div>' +
          '<div class="nm">' + esc(c.n) + '</div>' +
          '<div class="th">' + (on ? 'terbuka ✓' : left + ' bintang lagi') + '</div>' +
          '</div>';
      }).join('') +
      '</div></div>';
  }

  /* ================= SETTINGS ================= */
  function viewSettings() {
    const p = me();
    return '<div class="topbar">' +
      '<button class="back" data-act="home">‹</button>' +
      '<div class="title">Pengaturan</div>' +
      '<span class="sp"></span>' +
      '</div>' +
      '<div class="pad">' +
      '<button class="setrow" data-act="toggle-sound">' +
      '<span class="ic">' + (S.prefs.sound ? '🔊' : '🔇') + '</span>' +
      '<span class="txt">Suara<small>Bunyi saat kata benar atau salah</small></span>' +
      '<span class="switch' + (S.prefs.sound ? ' on' : '') + '"></span></button>' +
      '<div class="setrow" style="display:block">' +
      '<div class="txt" style="margin-bottom:9px">Pilihan qari<small>Suara murottal saat mendengarkan</small></div>' +
      Object.keys(RECITERS).map(function (k) {
        const r = RECITERS[k];
        return '<button class="rec' + (S.prefs.reciter === k ? ' on' : '') + '" data-act="set-reciter" data-rec="' + k + '">' +
          '<span class="rd"></span><span><b>' + r.name + '</b><small>' + r.note + '</small></span></button>';
      }).join('') +
      '</div>' +
      '<button class="setrow" data-act="toggle-autoplay">' +
      '<span class="ic">🎧</span>' +
      '<span class="txt">Putar murottal otomatis<small>Diputar setelah satu ayat selesai</small></span>' +
      '<span class="switch' + (S.prefs.autoPlay ? ' on' : '') + '"></span></button>' +
      '<button class="setrow" data-act="switch-profile">' +
      '<span class="ic">' + p.avatar + '</span>' +
      '<span class="txt">' + esc(p.name) + '<small>Ganti profil pemain</small></span>' +
      '<span style="color:#B4AFC2">›</span></button>' +
      '<button class="setrow" data-act="reset-progress">' +
      '<span class="ic">♻️</span>' +
      '<span class="txt">Reset progres<small>Hapus semua bintang profil ini</small></span>' +
      '<span style="color:#B4AFC2">›</span></button>' +
      '<p class="disclaimer">HafalPlay membantu anak mengenal letak ayat dan artinya lewat permainan. ' +
      'Ini alat bantu, bukan pengganti guru. Periksa kembali bacaan dengan mushaf atau guru ngaji.<br><br>' +
      'Progres disimpan di perangkat ini (browser). Kalau data browser dihapus, progres ikut hilang.</p>' +
      '<p class="disclaimer" style="margin-top:10px;opacity:.7">HafalPlay v1.0 · 114 surah · 6.236 ayat</p>' +
      '</div>';
  }

  /* ---------------- actions ---------------- */
  function go(screen) {
    ui.screen = screen;
    closeOverlay();
    render();
  }

  function openSurah(no) {
    ui.surahNo = no;
    closeOverlay();
    ui.screen = 'surah';
    render();
  }

  function playAyah(no, i) {
    stopAudio(true);
    ui.surahNo = no;
    const pr = me();
    if (pr) { pr.last = { no: no, i: i }; persist(); }
    buildRound(no, i);
    ui.screen = 'play';
    closeOverlay();
    render();
  }

  function nextAyah() {
    const r = ui.round;
    if (!r) return;
    closeOverlay();
    const s = BY_NO[r.surahNo];
    if (r.ayahIdx < s.ayat.length - 1) playAyah(r.surahNo, r.ayahIdx + 1);
    else openSurah(r.surahNo);
  }

  const app = document.querySelector('.app');

  app.addEventListener('click', e => {
    const btn = e.target.closest('[data-act]');
    if (!btn) return;
    const act = btn.dataset.act;

    switch (act) {
      case 'pick-avatar':
        ui.draft.avatar = btn.dataset.em;
        render();
        break;

      case 'goto-create':
        ui.creating = true;
        ui.draft = { name: '', avatar: AVATARS[Math.floor(Math.random() * AVATARS.length)] };
        render();
        break;

      case 'cancel-create':
        ui.creating = false;
        render();
        break;

      case 'create-profile': {
        const name = (document.getElementById('pname') || {}).value || '';
        const nm = name.trim().slice(0, 16) || 'Anak ' + (S.profiles.length + 1);
        const p = { id: uid(), name: nm, avatar: ui.draft.avatar, progress: {} };
        S.profiles.push(p);
        S.active = p.id;
        persist();
        ui.creating = false;
        ui.screen = 'home';
        render();
        toast('Selamat main, ' + nm + '!');
        break;
      }

      case 'use-profile':
        S.active = btn.dataset.id;
        persist();
        ui.screen = 'home';
        render();
        break;

      case 'switch-profile':
        stopAudio(true);
        closeOverlay();
        ui.screen = 'profiles';
        render();
        break;

      case 'home':
        closeOverlay();
        ui.screen = 'home';
        render();
        break;

      case 'set-mode':
        ui.mode = btn.dataset.mode;
        render();
        break;

      case 'set-level':
        ui.level = +btn.dataset.level;
        render();
        break;

      case 'set-juz':
        ui.juz = btn.dataset.juz;
        render();
        break;

      case 'open-surah':
        openSurah(+btn.dataset.no);
        break;

      case 'play-ayah':
        playAyah(+btn.dataset.no, +btn.dataset.i);
        break;

      case 'place':
        place(+btn.dataset.i, btn);
        break;

      case 'undo':
        undo();
        break;

      case 'ulangi':
        resetPart();
        render();
        break;

      case 'next-ayah':
        nextAyah();
        break;

      case 'back-surah':
        closeOverlay();
        if (ui.round) openSurah(ui.round.surahNo);
        else ui.screen = 'home', render();
        break;

      case 'rewards':
        stopAudio(true);
        ui.screen = 'rewards';
        render();
        break;

      case 'settings':
        stopAudio(true);
        ui.screen = 'settings';
        render();
        break;

      case 'audio-current':
        toggleCurrentAyahAudio();
        break;

      case 'audio-surah': {
        const no = +btn.dataset.no;
        if (A.playing && A.surahNo === no) stopAudio();
        else playSurahAudio(no, 0);
        break;
      }

      case 'audio-toggle':
        if (audio.paused) { audio.play().catch(function () {}); A.playing = true; }
        else { audio.pause(); A.playing = false; }
        renderPlayer();
        break;

      case 'audio-prev':
        if (A.surahNo == null) break;
        if (A.i > 0) { A.i--; A.qi = A.i; playCurrent(); syncAudioUI(); }
        break;

      case 'audio-next': {
        if (A.surahNo == null) break;
        const tot = BY_NO[A.surahNo].ayat.length;
        if (A.i < tot - 1) { A.i++; A.qi = A.i; playCurrent(); syncAudioUI(); }
        break;
      }

      case 'audio-stop':
        stopAudio();
        break;

      case 'set-reciter':
        S.prefs.reciter = btn.dataset.rec;
        persist();
        if (A.playing) { playCurrent(); }
        render();
        break;

      case 'toggle-autoplay':
        S.prefs.autoPlay = !S.prefs.autoPlay;
        persist();
        render();
        break;

      case 'toggle-sound':
        S.prefs.sound = !S.prefs.sound;
        persist();
        render();
        if (S.prefs.sound) sfxOk();
        break;

      case 'reset-progress': {
        const p = me();
        if (confirm('Hapus semua bintang dan progres ' + p.name + '?')) {
          p.progress = {};
          persist();
          toast('Progres dihapus');
          render();
        }
        break;
      }
    }
  });

  // pencarian: hanya render ulang daftar, biar fokus input tidak hilang
  screenEl.addEventListener('input', e => {
    if (e.target.id !== 'q') return;
    ui.q = e.target.value;
    const list = document.getElementById('slist');
    if (list) list.innerHTML = listHtml();
  });

  /* ---------------- keyboard ---------------- */
  document.addEventListener('keydown', e => {
    if (e.key === 'Escape') { closeOverlay(); }
  });

  /* ---------------- boot ---------------- */
  if (document.fonts && document.fonts.load) {
    // paksa unduh font Arab supaya tanda baca Utsmani tampil benar
    document.fonts.load("400 21px 'Amiri Quran'").catch(function () {});
    document.fonts.load("800 16px Nunito").catch(function () {});
  }
  render();
  if (S.active) { /* langsung home */ }
})();
