// Which Deadline the sidebar shows. There's no default: the player gives their group's address the
// first time, and it's kept (in the extension's own storage, nowhere else) once a Deadline there
// answers. The site's /panel page says it's ready, and asks for the address again when its Change
// address button is pressed, by messages to this page.
const ext = globalThis.browser ?? globalThis.chrome;

const KEY = 'site';
/** How long a Deadline has to answer before the address counts as wrong */
const WAIT_MS = 15000;

const setup = document.getElementById('setup');
const address = document.getElementById('address');
const problem = document.getElementById('problem');
const cancel = document.getElementById('cancel');
const open = document.getElementById('open');
const waiting = document.getElementById('waiting');
const frame = document.getElementById('site');

/** The site the frame shows now, once it's answered */
let current = null;
/** The site being tried, and what to do when it answers or doesn't */
let trying = null;

/** "deadline.example.org", "https://deadline.example.org/gigs" → "https://deadline.example.org". Plain http becomes https, except on this computer. */
function originOf(typed) {
    const text = typed.trim();
    if (!text) throw new Error('Type the address of your group’s Deadline.');
    const isLocal = (host) => ['localhost', '127.0.0.1', '[::1]'].includes(host);
    let url;
    try {
        if (/^[a-z][a-z0-9+.-]*:\/\//i.test(text)) url = new URL(text);
        else {
            // No scheme: https, but plain http for one running on this computer
            url = new URL(`https://${text}`);
            if (isLocal(url.hostname)) url = new URL(`http://${text}`);
        }
    } catch {
        throw new Error('That isn’t a web address. It looks like deadline.example.org.');
    }
    const local = isLocal(url.hostname);
    if (url.protocol === 'http:' && !local) url.protocol = 'https:';
    if (url.protocol !== 'https:' && !(url.protocol === 'http:' && local)) throw new Error('That isn’t a web address. It looks like deadline.example.org.');
    return url.origin;
}

const hostOf = (origin) => new URL(origin).host;

function showForm(message = '', typed = current ? hostOf(current) : '') {
    trying = null;
    frame.hidden = !current;
    // Over the frame while it's open, so the site stays put behind it
    setup.classList.toggle('over', !!current);
    setup.hidden = false;
    waiting.hidden = true;
    cancel.hidden = !current;
    open.disabled = false;
    address.value = typed;
    problem.textContent = message;
    address.focus();
}

/** Show a Deadline. It's kept only once it answers; if it doesn't, the one before stays. */
function tryOrigin(origin, { saved = false } = {}) {
    setup.hidden = true;
    waiting.hidden = false;
    frame.hidden = true;
    const before = current;
    const timer = setTimeout(() => {
        if (trying?.origin !== origin) return;
        if (before) frame.src = `${before}/panel`;
        else frame.removeAttribute('src');
        showForm(saved ? `Deadline at ${hostOf(origin)} didn’t answer. Try again, or change the address.` : `No Deadline answered at ${hostOf(origin)}. Check the address.`, hostOf(origin));
    }, WAIT_MS);
    trying = { origin, timer };
    frame.src = `${origin}/panel`;
}

window.addEventListener('message', (event) => {
    // Only the frame, and only from the site it's showing
    if (event.source !== frame.contentWindow || event.data?.type !== 'deadline-extension') return;
    if (trying && event.origin === trying.origin && event.data.ready) {
        clearTimeout(trying.timer);
        current = trying.origin;
        trying = null;
        ext.storage.local.set({ [KEY]: current });
        problem.textContent = '';
        waiting.hidden = true;
        setup.hidden = true;
        frame.hidden = false;
    } else if (event.origin === current && event.data.change) {
        showForm();
    }
});

setup.addEventListener('submit', (event) => {
    event.preventDefault();
    let origin;
    try {
        origin = originOf(address.value);
    } catch (err) {
        problem.textContent = err.message;
        address.focus();
        return;
    }
    // The same one again: just put the form away
    if (origin === current) {
        setup.hidden = true;
        return;
    }
    open.disabled = true;
    tryOrigin(origin);
});

cancel.addEventListener('click', () => {
    setup.hidden = true;
    problem.textContent = '';
});

ext.storage.local.get(KEY).then((stored) => {
    if (stored[KEY]) tryOrigin(stored[KEY], { saved: true });
    else showForm();
});
