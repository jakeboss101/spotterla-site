// Home page alert demo. Like the app, the map follows the car: the location dot (with
// its heading cone) stays low on the screen while the map rolls under it, up Reseda Blvd
// toward the Kinzie St camera (12-5). 1,000 ft before the camera the notification drops
// in, with chime and voice if sound is on. The map is app screenshots stitched along Reseda.
(() => {
    const phone = document.getElementById("demo-phone");
    if (!phone) return;
    const clip = phone.querySelector(".demo-mapclip");
    const dot = clip.querySelector(".demo-dot");
    const strip = clip.querySelector(".demo-strip");
    const banner = phone.querySelector(".demo-banner");
    const button = document.getElementById("demo-sound");
    const chime = new Audio("/images/demo/chime.m4a");
    const voice = new Audio("/images/demo/voice.m4a");
    for (const a of [chime, voice]) { a.preload = "auto"; a.load(); }   // ready before the alert
    chime.addEventListener("ended", () => { if (soundOn) voice.play().catch(() => {}); });
    // Play the sound once, then switch it back off so it doesn't repeat every loop.
    voice.addEventListener("ended", () => {
        soundOn = false;
        button.setAttribute("aria-pressed", "false");
        button.innerHTML = "&#128264; Play with sound";
    });

    // Strip pixels: the strip is 1065 wide, the same as the map area's width.
    // The strip is shown zoomed in 1.5x (see .demo-strip in style.css), so less of it fits.
    const ZOOM = 1.5;
    const STRIP_H = 2690, VIEW_H = 1674 / ZOOM;   // strip height; visible map height
    const CAR_AT = 0.62;                   // where the car sits on screen while the map follows it
    const CAMERA_Y = 1222, ALERT_Y = CAMERA_Y + 221;   // 221 px is about 1,000 ft
    // The car stays locked at CAR_AT and drives at a steady 100 mph (146.7 ft/s):
    // 1,000 ft before the camera the alert fires, about 6.8 s before reaching it.
    const PX_PER_FT = 221 / 1000;
    const MPH = 100, FT_PER_MS = MPH * 5280 / 3600 / 1000;
    const START_Y = ALERT_Y + 600 * PX_PER_FT;   // starts 1,600 ft before the camera
    const END_Y = CAMERA_Y - 400 * PX_PER_FT;    // ends 400 ft past it
    const DRIVE = (START_Y - END_Y) / PX_PER_FT / FT_PER_MS, HOLD = 1200;

    function carAt(e) {
        return Math.max(START_Y - e * FT_PER_MS * PX_PER_FT, END_Y);
    }

    let soundOn = false, start = null, alerted = false, running = false, alertAt = 0;

    function place(carY) {
        const offset = Math.min(Math.max(carY - CAR_AT * VIEW_H, 0), STRIP_H - VIEW_H);
        strip.style.transform = "translateY(" + (-offset / STRIP_H * 100) + "%)";
        dot.style.top = ((carY - offset) / VIEW_H * 100) + "%";
    }

    function alert() {
        alerted = true;
        alertAt = performance.now();
        banner.classList.add("show");
        if (soundOn) { chime.currentTime = 0; chime.play().catch(() => {}); }
    }

    function frame(t) {
        if (!running) return;
        if (start === null) start = t;
        const e = t - start;
        const carY = carAt(e);
        place(carY);
        if (!alerted && carY <= ALERT_Y) alert();
        if (alerted && t - alertAt > 6000) banner.classList.remove("show");
        clip.style.opacity = e > DRIVE + HOLD - 350 ? "0" : "1";
        if (e > DRIVE + HOLD) restart(t);
        requestAnimationFrame(frame);
    }
    function restart(t) {
        start = t ?? null; alerted = false; banner.classList.remove("show");
    }

    const reduced = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    if (reduced) {
        place(ALERT_Y); banner.classList.add("show");
    } else {
        new IntersectionObserver(([entry]) => {
            const was = running;
            running = entry.isIntersecting;
            if (running && !was) { restart(); requestAnimationFrame(frame); }
        }, { threshold: 0.4 }).observe(phone);
    }

    button.addEventListener("click", () => {
        soundOn = !soundOn;
        button.setAttribute("aria-pressed", String(soundOn));
        button.innerHTML = soundOn ? "&#128266; Sound on" : "&#128264; Play with sound";
        if (soundOn) {
            // Unlock audio inside the tap (needed on iPhone); the drive keeps going.
            for (const a of [chime, voice]) { a.muted = true; a.play().then(() => { a.pause(); a.currentTime = 0; a.muted = false; }).catch(() => { a.muted = false; }); }
            if (reduced) { chime.play().catch(() => {}); }
        } else { chime.pause(); voice.pause(); }
    });
})();

// "Set it and forget it" story, one phone in three steps that loop:
// 1. Main screen (AUTO OFF): tap the gear, tap Auto, close; main screen shows AUTO.
// 2. The app shrinks into the app switcher and is flicked away to the home screen.
// 3. Screen off, then the lock screen lights up with the camera alert.
(() => {
    const story = document.getElementById("story");
    if (!story) return;
    const L = (c) => story.querySelector(".l-" + c);
    const autoImgs = [...L("auto").querySelectorAll(":scope > img")];
    const tap = L("auto").querySelector(".tap");
    const swipe = L("swipe"), lock = L("lock");
    const side = document.getElementById("story-side");
    const sideHand = document.getElementById("story-side-hand");
    const steps = [...document.querySelectorAll("#story-steps li")];

    function only(name) { for (const n of ["auto", "swipe", "lock", "off"]) L(n).classList.toggle("on", n === name); }
    function step(n) { steps.forEach((s, k) => s.classList.toggle("on", k === n)); }
    function frame(k) { autoImgs.forEach((f, i) => f.classList.toggle("on", i === k)); }
    const hand = L("auto").querySelector(".hand");
    const toggle = L("auto").querySelector(".auto-toggle");
    // The hand glides in and presses; the ripple pops at the fingertip as it presses.
    function tapAt(x, y) {
        for (const el of [tap, hand]) {
            el.style.left = x + "%"; el.style.top = y + "%";
            el.classList.remove("go"); void el.offsetWidth; el.classList.add("go");
        }
    }
    function sw(state) { swipe.className = "layer l-swipe swipe-screen on " + state; }

    // Sound for the lock-screen alert: plays once after "Play with sound", then turns itself off.
    const sbtn = document.getElementById("story-sound");
    const schime = new Audio("/images/demo/chime.m4a"), svoice = new Audio("/images/demo/voice.m4a");
    for (const a of [schime, svoice]) a.preload = "auto";
    let sOn = false;
    function setS(on) { sOn = on; if (!sbtn) return; sbtn.setAttribute("aria-pressed", String(on)); sbtn.innerHTML = on ? "&#128266; Sound on" : "&#128264; Play with sound"; }
    function playOnce() { if (!sOn) return; schime.currentTime = 0; schime.play().catch(() => {}); }
    schime.addEventListener("ended", () => { if (sOn) svoice.play().catch(() => {}); });
    svoice.addEventListener("ended", () => setS(false));
    if (sbtn) sbtn.addEventListener("click", () => {
        if (sOn) { setS(false); schime.pause(); svoice.pause(); return; }
        setS(true);
        // Unlock audio inside the tap (needed on iPhone); the demo keeps going.
        for (const a of [schime, svoice]) { a.muted = true; a.play().then(() => { a.pause(); a.currentTime = 0; a.muted = false; }).catch(() => { a.muted = false; }); }
    });

    // [time ms, action]
    const T = [];
    let t = 0;
    const SLOW = 1.6;   // stretch every pause so each step is easy to follow
    const at = (dt, fn) => { t += dt * SLOW; T.push([t, fn]); };
    at(0,    () => { sw("app reset"); step(0); only("auto"); frame(0); toggle.className = "auto-toggle"; lock.classList.remove("alert"); });
    at(1100, () => tapAt(90.5, 11.6));     // gear (main screen shows AUTO OFF)
    at(700,  () => { frame(1); toggle.className = "auto-toggle show"; });   // Settings, Auto off
    at(1000, () => tapAt(84.6, 44.4));     // Auto switch
    at(350,  () => toggle.classList.add("on"));   // slides on as the hand presses
    at(1100, () => tapAt(90.3, 11.4));     // close (X)
    at(700,  () => { frame(2); toggle.className = "auto-toggle"; });   // main screen now shows AUTO
    at(1600, () => { step(1); sw("app reset"); only("swipe"); requestAnimationFrame(() => requestAnimationFrame(() => sw("app"))); });
    const MARK = [0, t];
    at(1200, () => sw("switcher"));
    at(1200, () => sw("gone"));
    at(450,  () => sw("home"));
    MARK.push(t + 1100 * SLOW);   // step 3 starts with the lock press
    at(1100, () => { sideHand.classList.remove("go"); void sideHand.offsetWidth; sideHand.classList.add("go"); });
    at(400,  () => side.classList.add("pressed"));          // lock button, as the hand presses
    at(312.5, () => { side.classList.remove("pressed"); only("lock"); });  // lock screen 500 ms after the press (312.5 x SLOW 1.6)
    at(900,  () => step(2));
    at(1900, () => { lock.classList.add("alert"); playOnce(); });
    at(4200, () => {});                    // loop
    const LOOP = t;

    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) { step(2); only("lock"); lock.classList.add("alert"); return; }

    let start = null, next = 0, running = false;
    function tick(now) {
        if (!running) return;
        if (start === null) { start = now; next = 0; }
        const e = now - start;
        while (next < T.length && e >= T[next][0]) { T[next][1](); next++; }
        if (e >= LOOP) { start = now; next = 0; }
        requestAnimationFrame(tick);
    }
    new IntersectionObserver(([entry]) => {
        const was = running;
        running = entry.isIntersecting;
        if (running && !was) {
            if (pending !== null) { applyJump(pending); pending = null; } else start = null;
            requestAnimationFrame(tick);
        }
    }, { threshold: 0.4 }).observe(story);
    let pending = null;

    // Click (or tap, or Enter/Space on) a step to jump the phone to it.
    // On a phone the steps sit below the demo, so the demo may be off screen (paused):
    // light up the step, scroll the demo into view, and start it there.
    function jump(n) {
        step(n);
        if (running) { applyJump(n); return; }
        pending = n;
        story.scrollIntoView({ behavior: "smooth", block: "center" });
    }
    function applyJump(n) {
        toggle.className = "auto-toggle"; lock.classList.remove("alert"); side.classList.remove("pressed");
        if (n === 2) { step(1); sw("home"); only("swipe"); }        // lock press happens on the home screen
        const now = performance.now();
        start = now - MARK[n];
        next = T.findIndex(([time]) => time >= MARK[n]);
        if (next < 0) next = T.length;
        if (n === 2) step(2);
    }
    steps.forEach((li, n) => {
        li.setAttribute("role", "button");
        li.tabIndex = 0;
        li.addEventListener("click", () => jump(n));
        li.addEventListener("keydown", (e) => { if (e.key === "Enter" || e.key === " ") { e.preventDefault(); jump(n); } });
    });
})();
