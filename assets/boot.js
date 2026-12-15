// The boot screen: a fake terminal jacking into the board while the app loads behind it.
// Runs before the app's own code arrives, so the screen is up at once. The app reports what
// it's really doing through window.__deadlineBoot (client/src/lib/boot.ts): who signed in,
// how many channels have synced, and when it's ready. The first load of a browser session
// gets the whole act (at least MIN ms); later ones in the same session (a reload, a link
// opened in a new tab) run it at speed and are gone within QUICK ms of the app starting.
// The app's own reloads (for an update) set deadline-quick-boot and skip it. A tap or key
// skips the rest once the app is ready.
(function () {
    'use strict';
    var root = document.getElementById('boot');
    if (!root) return;
    // The Roll20 panel, in a browser extension's frame: straight in
    if (/^\/panel(\/|$)/.test(location.pathname)) {
        root.remove();
        return;
    }
    var html = document.documentElement;
    var quick = false;
    /** Seen it already this session: the short version */
    var seen = false;
    try {
        quick = sessionStorage.getItem('deadline-quick-boot') === '1';
        sessionStorage.removeItem('deadline-quick-boot');
        seen = sessionStorage.getItem('deadline-booted') === '1';
        sessionStorage.setItem('deadline-booted', '1');
    } catch (e) {}
    if (quick) {
        root.remove();
        return;
    }

    /** Counted from when the page was asked for, so a slow download eats into it. */
    var MIN = seen ? 0 : 2000;
    /** The short version: gone this long after the app starts, ready or not (its pages say when they're loading). */
    var QUICK = 400;
    /** How fast the act plays: at speed the second time */
    var PACE = seen ? 0.15 : 1;
    /** If the app never says it's ready (offline with nothing saved), in anyway. */
    var GIVE_UP = 12000;
    html.classList.add('booting');

    // Key clicks as lines print, if sound is on for this device (client/src/lib/sound.ts).
    // Browsers often hold sound back until the page is tapped, so this may stay quiet.
    var audio = null;
    try {
        if (localStorage.getItem('deadline-sound') === 'on') audio = new (window.AudioContext || window.webkitAudioContext)();
    } catch (e) {}
    function tone(freq, dur, gain, type, at) {
        if (!audio || audio.state !== 'running') return;
        var start = audio.currentTime + (at || 0);
        var osc = audio.createOscillator();
        var amp = audio.createGain();
        osc.type = type || 'square';
        osc.frequency.value = freq;
        amp.gain.setValueAtTime(gain, start);
        amp.gain.exponentialRampToValueAtTime(0.0001, start + dur);
        osc.connect(amp).connect(audio.destination);
        osc.start(start);
        osc.stop(start + dur + 0.02);
    }
    function click() {
        tone(1800 + Math.random() * 1400, 0.012, 0.025);
        tone(1800 + Math.random() * 1400, 0.012, 0.02, 'square', 0.035);
    }

    var log = root.querySelector('.boot-log');
    var bar = root.querySelector('.boot-bar > i');
    var hint = root.querySelector('.boot-skip');

    function line(text, tone) {
        var li = document.createElement('li');
        var label = document.createElement('span');
        label.className = 'boot-text';
        label.textContent = text;
        var dots = document.createElement('span');
        dots.className = 'boot-dots';
        var status = document.createElement('span');
        status.className = 'boot-status';
        li.appendChild(label);
        li.appendChild(dots);
        li.appendChild(status);
        if (tone) li.className = 'boot-' + tone;
        log.appendChild(li);
        click();
        return {
            wait: function () {
                li.classList.add('boot-wait');
            },
            set: function (text, tone) {
                li.classList.remove('boot-wait');
                status.textContent = text;
                status.className = 'boot-status' + (tone ? ' boot-' + tone : '');
            },
        };
    }

    var progress = 0;
    function fill(to) {
        progress = Math.max(progress, to);
        bar.style.transform = 'scaleX(' + progress.toFixed(3) + ')';
    }

    var pick = function (list) {
        return list[Math.floor(Math.random() * list.length)];
    };
    var node = 'NC-' + pick(['WATSON', 'WESTBROOK', 'HEYWOOD', 'PACIFICA', 'SANTO-DOMINGO', 'CITY-CENTER', 'BADLANDS']) + '-' + String(Math.floor(Math.random() * 90) + 10);
    var ping = Math.floor(Math.random() * 30) + 6;

    // What the app has said so far, shown once the script below gets that far
    var app = { auth: undefined, done: 0, total: 0, ready: false };
    var stage = 'script';
    var authLine, syncLine, skip = false, finished = false;

    var steps = [
        [0, function () { steps.post = line('POST // DEADLINE BIOS 2.0.77'); }],
        [90, function () { steps.post.set('OK', 'ok'); fill(0.08); }],
        [60, function () { steps.node = line('SEARCHING FOR CLOSEST NODE'); steps.node.wait(); }],
        [380, function () { steps.node.set('FOUND', 'ok'); line('  ' + node + ' // ' + ping + 'MS', 'dim'); fill(0.2); }],
        [120, function () { steps.conn = line('ESTABLISHING CONNECTION'); steps.conn.wait(); }],
        [330, function () { steps.conn.set('OK', 'ok'); fill(0.32); }],
        [60, function () { steps.ice = line('BLACK ICE HANDSHAKE'); steps.ice.wait(); }],
        [240, function () { steps.ice.set('CLEAN', 'ok'); fill(0.42); }],
        [60, function () { authLine = line('AUTHENTICATING'); authLine.wait(); stage = 'auth'; pump(); }],
    ];
    var i = 0;
    (function next() {
        if (finished || i >= steps.length) return;
        var step = steps[i++];
        setTimeout(function () {
            if (finished) return;
            step[1]();
            next();
        }, step[0] * PACE);
    })();

    /** Moves on as far as what the app has said allows. */
    function pump() {
        if (finished) return;
        // Skipped, and the app has what it needs: the rest of the act can go
        if (skip && app.ready) return finish();
        // Ready without knowing who: offline, with nothing saved to say
        if (stage === 'auth' && app.auth === undefined && app.ready) {
            authLine.set('NO CARRIER', 'warn');
            stage = 'ready';
        }
        if (stage === 'auth' && app.auth !== undefined) {
            if (app.auth) authLine.set(String(app.auth).toUpperCase().slice(0, 24), 'ok');
            else {
                authLine.set('NO CREDENTIALS', 'warn');
                line('  ROUTING TO LOGIN', 'dim');
            }
            fill(0.55);
            stage = 'sync';
            if (app.auth) {
                syncLine = line('SYNCING CHANNELS');
                syncLine.wait();
            }
        }
        if (stage === 'sync' && syncLine && app.total) {
            var width = 8;
            var n = Math.round((app.done / app.total) * width);
            syncLine.set('[' + '#'.repeat(n) + '-'.repeat(width - n) + '] ' + app.done + '/' + app.total, app.done === app.total ? 'ok' : '');
            fill(0.55 + 0.4 * (app.done / app.total));
        }
        if (stage === 'sync' && app.ready) {
            // Ready doesn't wait for every list: any still coming carry on behind the board
            if (syncLine && (!app.total || app.done < app.total)) syncLine.set(app.total ? 'LIVE' : 'OK', 'ok');
            stage = 'ready';
        }
        if (stage === 'ready') {
            var wait = skip ? 0 : Math.max(0, MIN - performance.now());
            setTimeout(finish, wait);
        }
    }

    function finish(how) {
        if (finished) return;
        finished = true;
        if (how === 'warn') line('LINK TIMEOUT // ENTERING ANYWAY', 'warn');
        else line('CONNECTED', 'done');
        fill(1);
        tone(660, 0.07, 0.05, 'sine');
        tone(990, 0.07, 0.05, 'sine', 0.07);
        tone(1320, 0.12, 0.05, 'sine', 0.14);
        window.removeEventListener('pointerdown', onSkip, true);
        window.removeEventListener('keydown', onSkip, true);
        setTimeout(
            function () {
                // The page's own entrance plays as the screen collapses
                html.classList.remove('booting');
                root.classList.add('boot-out');
                setTimeout(function () {
                    root.remove();
                    window.dispatchEvent(new Event('deadline:booted'));
                }, 260);
            },
            skip || seen ? 60 : 240,
        );
    }

    function onSkip() {
        if (audio && audio.state === 'suspended') audio.resume();
        if (skip) return;
        skip = true;
        if (hint) hint.textContent = stage === 'ready' ? 'SKIPPING' : 'SKIPPING WHEN READY';
        pump();
    }
    window.addEventListener('pointerdown', onSkip, true);
    window.addEventListener('keydown', onSkip, true);
    setTimeout(function () {
        if (hint && !finished) hint.classList.add('boot-shown');
    }, 500);
    setTimeout(function () {
        finish('warn');
    }, GIVE_UP);

    window.__deadlineBoot = {
        /** The app's code is running: the short version's clock starts. */
        started: function () {
            if (seen) setTimeout(finish, QUICK);
        },
        /** The signed in name, or null for nobody (off to the login page). */
        auth: function (name) {
            app.auth = name || null;
            pump();
        },
        progress: function (done, total) {
            app.done = done;
            app.total = total;
            pump();
        },
        /** A line of its own: 'warn' (the link being down, in red) or 'info' (what's waiting, in cyan). */
        note: function (text, tone) {
            if (!finished) line(text, tone === 'info' ? 'info' : 'warn');
        },
        ready: function () {
            app.ready = true;
            pump();
        },
    };
})();
