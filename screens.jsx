/* ============================================================
   FEEST VAN LICHT — schermen
   ============================================================ */
const { useState: useStateS, useRef: useRefS, useEffect: useEffectS } = React;

const CONCERT = {
  name: "Feest van Licht",
  artist: "Marcel & Lydia Zimmer",
  kind: "Christelijk kinderconcert",
  tagline: "Een kinderconcert voor jong en oud — samen vieren we dat Jezus het Licht is dat schijnt in de duisternis.",
  dateLong: "zaterdag 31 oktober 2026",
  dateShort: "za 31 okt 2026",
  doors: "18:40",
  start: "19:00",
  end: "± 21:00",
  venue: "Elimkerk",
  address: "P.C. Hooftlaan 178, Papendrecht",
  price: "Gratis toegang",
  capacity: 400,
  maxAdults: 4, // max volwassenen per aanmelding — pas dit getal aan
  maxKids: 6,   // max kinderen per aanmelding — pas dit getal aan
  seatsLeft: 84 // alleen gebruikt in demo-modus (geen Sheet gekoppeld)
};

/* ================================================================
   AANTAL PLEKKEN UITLEZEN (live, vanuit de Google Sheet)
   Haalt het aantal bezette plekken op via JSONP en rekent het
   resterende aantal uit (capaciteit - bezet). Werkt cross-origin.
   ================================================================ */
function loadSeats() {
  return new Promise((resolve) => {
    if (!SHEET_ENDPOINT) { resolve(null); return; }
    const cb = "fvlSeats_" + Math.random().toString(36).slice(2);
    let done = false;
    const s = document.createElement("script");
    const finish = (val) => { if (done) return; done = true; try { delete window[cb]; } catch (e) {} s.remove(); resolve(val); };
    const timer = setTimeout(() => finish(null), 9000);
    window[cb] = (data) => { clearTimeout(timer); finish(data); };
    s.onerror = () => { clearTimeout(timer); finish(null); };
    s.src = SHEET_ENDPOINT + "?callback=" + cb + "&t=" + Date.now();
    document.head.appendChild(s);
  });
}

/* ---------------- HERO ---------------- */
function Hero({ onStart, onCancel, seats }) {
  const soldOut = seats && seats.soldOut;
  return (
    <header className="hero">
      <div className="wrap">
        <div className="topbar fade-up">
          <div className="brand"><span className="mark" /><span>Feest&nbsp;van&nbsp;Licht</span></div>
          <div style={{ display: "flex", alignItems: "center", gap: 18 }}>
            <button className="link-cancel" onClick={onCancel}>Afmelden</button>
            <span className="pill"><span className="dot" /> {CONCERT.price}</span>
          </div>
        </div>

        <div className="hero-grid">
          <div>
            <div className="eyebrow fade-up" style={{ animationDelay: ".05s" }}>
              <span className="pill"><Icon name="cal" size={15} /> {CONCERT.dateShort} · {CONCERT.venue}, Papendrecht</span>
            </div>
            <h1 className="fade-up" style={{ animationDelay: ".12s" }}>
              Feest van<br /><span className="glow">Licht</span>
            </h1>
            <p className="lede fade-up" style={{ animationDelay: ".2s" }}>{CONCERT.tagline}</p>
            <div className="hero-cta fade-up" style={{ animationDelay: ".28s" }}>
              <button className="btn" onClick={onStart} disabled={soldOut}>
                {soldOut ? "Uitverkocht" : <>Meld je gratis aan <Icon name="arrow" size={19} /></>}
              </button>
              <span className="seats">
                <Icon name="ticket" size={17} />
                {!seats || seats.loading ?
                <span> plekken laden…</span> :
                soldOut ?
                <b>Uitverkocht</b> :
                <span>nog <b>{seats.remaining}</b> van {seats.capacity} plekken</span>}
              </span>
            </div>
          </div>

          <div className="poster fade-up" style={{ animationDelay: ".22s" }} aria-label="Concertposter">
            <div className="ph-photo" />
            <div className="ph-silhouette" />
            <span className="ph-tag">{CONCERT.kind}</span>
            <div className="ph-body">
              <div className="ph-artist">Marcel &amp;<br />Lydia Zimmer</div>
              <div className="ph-sub">{CONCERT.dateLong} · {CONCERT.start} uur</div>
            </div>
            <image-slot id="concertposter" class="poster-slot" shape="rounded" radius="22" placeholder="Sleep hier de concertposter"></image-slot>
          </div>
        </div>
      </div>
    </header>);

}

/* ---------------- FACTS ---------------- */
function Facts({ seats }) {
  const entree = !seats || seats.loading ? "Aanmelden verplicht — beperkt aantal plekken" :
  seats.soldOut ? "Helaas uitverkocht — de zaal is vol" :
  `Nog ${seats.remaining} van de ${seats.capacity} plekken vrij`;
  const items = [
  { ic: "cal", lbl: "Wanneer", val: "Za 31 okt", sub: `Deuren ${CONCERT.doors} · aanvang ${CONCERT.start}` },
  { ic: "pin", lbl: "Waar", val: CONCERT.venue, sub: CONCERT.address },
  { ic: "ticket", lbl: "Entree", val: "Gratis", sub: entree }];

  return (
    <section className="wrap">
      <div className="facts">
        {items.map((it, i) =>
        <div className="fact card" key={i}>
            <div className="ic"><Icon name={it.ic} /></div>
            <div className="lbl">{it.lbl}</div>
            <div className="val">{it.val}<small>{it.sub}</small></div>
          </div>
        )}
      </div>
    </section>);

}

/* ---------------- SIGNUP (one-page + wizard) ---------------- */
/* ================================================================
   GOOGLE SHEET KOPPELING
   Plak hieronder de Web-app URL die je krijgt na het publiceren van
   het Apps Script (zie "Koppelen aan Google Sheet.md").
   Laat leeg ("") om in demo-modus te blijven (slaat niets op).
   ================================================================ */
const SHEET_ENDPOINT = "https://script.google.com/macros/s/AKfycbz9rAWtUYwba9BwBXBX9Zw3sAvkzvl_LpuqPGIFQbCg59QPn6EQrgWEtq2cojm_Ftm0Yw/exec";

function submitToSheet(payload) {
  if (!SHEET_ENDPOINT) return Promise.resolve({ demo: true });
  return fetch(SHEET_ENDPOINT, {
    method: "POST",
    mode: "no-cors",
    headers: { "Content-Type": "text/plain;charset=utf-8" },
    body: JSON.stringify(payload)
  }).catch(() => {});
}

function genCode() {
  const a = "ABCDEFGHJKLMNPQRSTUVWXYZ23456789";
  let s = "";for (let i = 0; i < 4; i++) s += a[Math.floor(Math.random() * a.length)];
  return "FVL-" + s;
}

const SignupSection = React.forwardRef(function SignupSection({ mode, onComplete, seats }, ref) {
  const [name, setName] = useStateS("");
  const [email, setEmail] = useStateS("");
  const [city, setCity] = useStateS("");
  const [adults, setAdults] = useStateS(2);
  const [kids, setKids] = useStateS(1);
  const total = adults + kids;
  const [errors, setErrors] = useStateS({});
  const [step, setStep] = useStateS(0); // wizard
  const [busy, setBusy] = useStateS(false);

  const soldOut = seats && seats.soldOut;
  const tooMany = seats && !seats.loading && !soldOut && seats.remaining != null && total > seats.remaining;

  const validateAll = () => {
    const e = { name: validators.name(name), email: validators.email(email), city: validators.city(city) };
    Object.keys(e).forEach((k) => !e[k] && delete e[k]);
    setErrors(e);
    return Object.keys(e).length === 0;
  };

  const submit = () => {
    if (!validateAll()) return;
    setBusy(true);
    const payload = { action: "signup", name: name.trim(), email: email.trim(), city: city.trim(), adults, kids, total, code: genCode(), event: "Feest van Licht" };
    const minDelay = new Promise((r) => setTimeout(r, 700));
    Promise.all([submitToSheet(payload), minDelay]).then(() => onComplete(payload));
  };

  /* ---- ONE PAGE ---- */
  if (mode === "onepage") {
    return (
      <section className="signup wrap" id="aanmelden" ref={ref}>
        <div className="signup-grid">
          <div className="signup-intro">
            <h2>Wees erbij.<br />Meld je aan.</h2>
            <p>Vul je gegevens in en je ontvangt direct je digitale toegangsbewijs. Gratis, maar vol = vol.</p>
            <ul className="why">
              {["Direct een digitale bevestiging per e-mail", "We laten weten als er iets wijzigt", "Genoeg plek voor het hele gezin"].map((w, i) =>
              <li key={i}><span className="tick"><Icon name="check" size={14} /></span>{w}</li>
              )}
            </ul>
          </div>

          {soldOut ?
          <div className="form-card card sold-out">
              <div className="single-ic"><Icon name="ticket" size={26} /></div>
              <h3>Helaas, uitverkocht</h3>
              <p>Alle {seats.capacity} plekken zijn vergeven. Komt er een plek vrij doordat iemand zich afmeldt, dan kun je je hier alsnog aanmelden — probeer het later nog eens.</p>
            </div> :

          <form className="form-card card" onSubmit={(e) => {e.preventDefault();submit();}} noValidate>
            <Field label="Naam" name="name" value={name} onChange={(v) => {setName(v);errors.name && setErrors({ ...errors, name: validators.name(v) || undefined });}} error={errors.name} placeholder="Voor- en achternaam" />
            <Field label="E-mailadres" name="email" type="email" value={email} onChange={(v) => {setEmail(v);errors.email && setErrors({ ...errors, email: validators.email(v) || undefined });}} error={errors.email} placeholder="jij@voorbeeld.nl" />
            <Field label="Woonplaats" name="city" value={city} onChange={(v) => {setCity(v);errors.city && setErrors({ ...errors, city: validators.city(v) || undefined });}} error={errors.city} placeholder="Bijv. Papendrecht" />
            <div className="field">
              <label>Met hoeveel personen kom je? <span className="req">*</span></label>
              <div className="counts-row">
                <div className="count-item"><span className="count-lbl">Volwassenen</span><Stepper value={adults} min={1} max={CONCERT.maxAdults} onChange={setAdults} unitOne="volw." unitMany="volw." /></div>
                <div className="count-item"><span className="count-lbl">Kinderen</span><Stepper value={kids} min={0} max={CONCERT.maxKids} onChange={setKids} unitOne="kind" unitMany="kind." /></div>
              </div>
            </div>
            {tooMany &&
            <div className="err-msg" style={{ marginBottom: 12 }}><Icon name="spark" size={14} />Er {seats.remaining === 1 ? "is" : "zijn"} nog maar {seats.remaining} {seats.remaining === 1 ? "plek" : "plekken"} vrij.</div>}
            <button className="btn" type="submit" disabled={busy || tooMany} style={{ width: "100%", justifyContent: "center", marginTop: 8 }}>
              {busy ? "Bezig…" : <>Aanmelden <Icon name="arrow" size={19} /></>}
            </button>
            <div className="form-foot">Door aan te melden ga je akkoord dat we je e-mailen over dit concert.</div>
          </form>
          }
        </div>
      </section>);

  }

  /* ---- WIZARD ---- */
  const steps = [
  {
    q: "Hoe heet je?", hint: "Zodat we weten wie we mogen verwelkomen.",
    body: <Field label="Naam" name="name" value={name} autoFocus onChange={(v) => {setName(v);errors.name && setErrors({ ...errors, name: validators.name(v) || undefined });}} error={errors.name} placeholder="Voor- en achternaam" />,
    check: () => {const er = validators.name(name);setErrors({ ...errors, name: er || undefined });return !er;}
  },
  {
    q: "Waar kom je vandaan?", hint: "Je woonplaats — zo weten we waar onze gasten vandaan komen.",
    body: <Field label="Woonplaats" name="city" value={city} autoFocus onChange={(v) => {setCity(v);errors.city && setErrors({ ...errors, city: validators.city(v) || undefined });}} error={errors.city} placeholder="Bijv. Papendrecht" />,
    check: () => {const er = validators.city(city);setErrors({ ...errors, city: er || undefined });return !er;}
  },
  {
    q: "Met hoeveel kom je?", hint: "Tel jezelf mee — volwassenen en kinderen apart.",
    body:
    <div className="counts-row" style={{ paddingTop: 6 }}>
          <div className="count-item"><span className="count-lbl">Volwassenen</span><Stepper value={adults} min={1} max={CONCERT.maxAdults} onChange={setAdults} unitOne="volw." unitMany="volw." /></div>
          <div className="count-item"><span className="count-lbl">Kinderen</span><Stepper value={kids} min={0} max={CONCERT.maxKids} onChange={setKids} unitOne="kind" unitMany="kind." /></div>
        </div>,

    check: () => true
  },
  {
    q: "Waar sturen we je bevestiging heen?", hint: "Je bevestiging en reserveringsnummer komen hier binnen.",
    body: <Field label="E-mailadres" name="email" type="email" value={email} autoFocus onChange={(v) => {setEmail(v);errors.email && setErrors({ ...errors, email: validators.email(v) || undefined });}} error={errors.email} placeholder="jij@voorbeeld.nl" />,
    check: () => {const er = validators.email(email);setErrors({ ...errors, email: er || undefined });return !er;}
  },
  {
    q: "Klopt alles?", hint: "Controleer je gegevens en bevestig je aanmelding.",
    body:
    <div className="wiz-review">
          <div className="r"><span className="k">Naam</span><span className="v">{name || "—"}</span></div>
          <div className="r"><span className="k">Woonplaats</span><span className="v">{city || "—"}</span></div>
          <div className="r"><span className="k">Volwassenen</span><span className="v">{adults}</span></div>
          <div className="r"><span className="k">Kinderen</span><span className="v">{kids}</span></div>
          <div className="r"><span className="k">E-mail</span><span className="v">{email || "—"}</span></div>
          <div className="r"><span className="k">Concert</span><span className="v">{CONCERT.dateShort}</span></div>
        </div>,

    check: () => true
  }];

  const cur = steps[step];
  const next = () => {if (!cur.check()) return;step < steps.length - 1 ? setStep(step + 1) : submit();};

  if (soldOut) {
    return (
      <section className="signup wrap" id="aanmelden" ref={ref}>
        <div className="signup-grid">
          <div className="signup-intro">
            <h2>Stap voor stap<br />aangemeld.</h2>
            <p>Een paar korte vragen en je toegangsbewijs is onderweg. Het duurt minder dan een minuut.</p>
          </div>
          <div className="form-card card sold-out">
            <div className="single-ic"><Icon name="ticket" size={26} /></div>
            <h3>Helaas, uitverkocht</h3>
            <p>Alle {seats.capacity} plekken zijn vergeven. Komt er een plek vrij doordat iemand zich afmeldt, dan kun je je hier alsnog aanmelden — probeer het later nog eens.</p>
          </div>
        </div>
      </section>);

  }

  return (
    <section className="signup wrap" id="aanmelden" ref={ref}>
      <div className="signup-grid">
        <div className="signup-intro">
          <h2>Stap voor stap<br />aangemeld.</h2>
          <p>Een paar korte vragen en je toegangsbewijs is onderweg. Het duurt minder dan een minuut.</p>
          <ul className="why">
            {["Eén vraag per keer — rustig en duidelijk", "Direct een bevestiging per e-mail", "Gratis toegang voor het hele gezin"].map((w, i) =>
            <li key={i}><span className="tick"><Icon name="check" size={14} /></span>{w}</li>
            )}
          </ul>
        </div>

        <div className="form-card card">
          <div className="wiz-head">
            <div className="wiz-steps">
              {steps.map((_, i) => <span key={i} className={"s" + (i === step ? " on" : i < step ? " done" : "")} />)}
            </div>
            <span className="wiz-count">Stap {step + 1} / {steps.length}</span>
          </div>

          <div className="wiz-body" key={step}>
            <div className="wiz-q">{cur.q}</div>
            <div className="wiz-hint">{cur.hint}</div>
            {cur.body}
          </div>

          <div className="wiz-nav">
            {step > 0 && <button className="btn btn-ghost" onClick={() => setStep(step - 1)}><Icon name="back" size={18} /> Terug</button>}
            <button className="btn" onClick={next} disabled={busy}>
              {busy ? "Bezig…" : step < steps.length - 1 ? <>Volgende <Icon name="arrow" size={19} /></> : <>Bevestig aanmelding <Icon name="check" size={19} /></>}
            </button>
          </div>
        </div>
      </div>
    </section>);

});

/* download a real .ics calendar file (works fully offline) */
function addToCalendar(data) {
  const ics = [
  "BEGIN:VCALENDAR", "VERSION:2.0", "PRODID:-//Feest van Licht//NL", "CALSCALE:GREGORIAN",
  "BEGIN:VEVENT",
  "UID:" + data.code + "@feestvanlicht",
  "DTSTART:20261031T190000", "DTEND:20261031T210000",
  "SUMMARY:Feest van Licht — Marcel & Lydia Zimmer",
  "LOCATION:Elimkerk\\, P.C. Hooftlaan 178\\, 3351 ER Papendrecht",
  "DESCRIPTION:Deuren open 18:40\\, aanvang 19:00. Reserveringsnummer " + data.code + " (" + data.tickets + " personen).",
  "END:VEVENT", "END:VCALENDAR"].
  join("\r\n");
  const url = URL.createObjectURL(new Blob([ics], { type: "text/calendar" }));
  const a = document.createElement("a");
  a.href = url;a.download = "feest-van-licht.ics";
  document.body.appendChild(a);a.click();a.remove();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}

/* ---------------- CONFIRMATION ---------------- */
function Confirmation({ data, onReset }) {
  const burst = useRefS(null);
  useEffectS(() => {
    const el = burst.current;if (!el) return;
    const n = 26;
    for (let i = 0; i < n; i++) {
      const s = document.createElement("i");
      const ang = Math.PI * 2 * i / n + Math.random() * 0.3;
      const dist = 90 + Math.random() * 120;
      s.style.setProperty("--dx", Math.cos(ang) * dist + "px");
      s.style.setProperty("--dy", Math.sin(ang) * dist + "px");
      s.style.background = ["var(--accent)", "var(--accent-2)", "var(--accent-3)"][i % 3];
      s.style.animationDelay = Math.random() * 0.15 + "s";
      el.appendChild(s);
    }
  }, []);

  return (
    <section className="confirm-screen">
      <div className="burst" ref={burst} />
      <div className="confirm-mark"><Icon name="check" size={40} /></div>
      <h2>Je bent erbij!</h2>
      <p className="sub">Top, {data.name.split(" ")[0]}. We hebben je aanmelding ontvangen en een bevestiging naar <b>{data.email}</b> gestuurd.</p>

      <div className="ticket">
        <div className="ticket-top">
          <div className="ticket-evt">{CONCERT.name}</div>
          <div className="ticket-art">met {CONCERT.artist}</div>
          <div className="ticket-rows">
            <div className="tr"><div className="k">Datum</div><div className="v">{CONCERT.dateShort}</div></div>
            <div className="tr"><div className="k">Aanvang</div><div className="v">{CONCERT.start} uur</div></div>
            <div className="tr"><div className="k">Locatie</div><div className="v">{CONCERT.venue}</div></div>
            <div className="tr"><div className="k">Op naam van</div><div className="v">{data.name}</div></div>
            <div className="tr"><div className="k">Aantal</div><div className="v">{data.total} {data.total === 1 ? "persoon" : "personen"}<small style={{ display: "block", fontFamily: "var(--font-body)", fontWeight: 500, fontSize: 13, color: "var(--text-dim)", marginTop: 2 }}>{data.adults} volw. · {data.kids} {data.kids === 1 ? "kind" : "kinderen"}</small></div></div>
            <div className="tr"><div className="k">Entree</div><div className="v">Gratis</div></div>
          </div>
        </div>
        <div className="ticket-rip" />
        <div className="ticket-bot">
          <div className="seal" aria-hidden="true"><Icon name="check" size={30} /></div>
          <div className="ticket-code">
            <div className="k">Reserveringsnummer</div>
            <div className="code">{data.code}</div>
            <div className="scan">Je naam staat op de gastenlijst. Meld je bij de ingang — geen ticket printen nodig.</div>
          </div>
        </div>
      </div>

      <div className="confirm-actions">
        <button className="btn" onClick={() => addToCalendar(data)}><Icon name="cal" size={18} /> Zet in mijn agenda</button>
        <button className="btn btn-ghost" onClick={() => window.print()}><Icon name="download" size={18} /> Bewaar als bewijs</button>
        <button className="btn btn-ghost" onClick={onReset}>Nog iemand aanmelden</button>
      </div>
      <p className="confirm-note"><Icon name="heart" size={14} /> &nbsp;Tot ziens op <b>{CONCERT.dateLong}</b>.</p>
    </section>);

}

function cancelToSheet(payload) {
  if (!SHEET_ENDPOINT) return Promise.resolve({ demo: true });
  return fetch(SHEET_ENDPOINT, {
    method: "POST", mode: "no-cors",
    headers: { "Content-Type": "text/plain;charset=utf-8" },
    body: JSON.stringify(payload)
  }).catch(() => {});
}

/* ---------------- AFMELDEN ---------------- */
function CancelSection({ onDone, onBack }) {
  const [code, setCode] = useStateS("");
  const [email, setEmail] = useStateS("");
  const [errors, setErrors] = useStateS({});
  const [busy, setBusy] = useStateS(false);

  const vCode = (v) => !v.trim() ? "Vul je reserveringsnummer in." : !/^FVL-[A-Z0-9]{4}$/i.test(v.trim()) ? "Bijv. FVL-7K2Q (staat in je bevestiging)." : "";

  const submit = () => {
    const e = {};
    const ec = vCode(code);if (ec) e.code = ec;
    const ee = validators.email(email);if (ee) e.email = ee;
    setErrors(e);
    if (Object.keys(e).length) return;
    setBusy(true);
    const payload = { action: "cancel", code: code.trim().toUpperCase(), email: email.trim(), event: "Feest van Licht" };
    const minDelay = new Promise((r) => setTimeout(r, 700));
    Promise.all([cancelToSheet(payload), minDelay]).then(() => onDone(payload));
  };

  return (
    <section className="single-screen">
      <div className="single-card card fade-up">
        <button className="link-back" onClick={onBack}><Icon name="back" size={17} /> Terug naar aanmelden</button>
        <div className="single-ic"><Icon name="ticket" size={26} /></div>
        <h2>Aanmelding annuleren</h2>
        <p className="single-sub">Jammer dat je niet kunt komen. Vul je gegevens in en je plek komt weer vrij voor iemand anders.</p>

        <form onSubmit={(e) => {e.preventDefault();submit();}} noValidate style={{ marginTop: 22 }}>
          <Field label="Reserveringsnummer" name="code" value={code} placeholder="FVL-XXXX" autoFocus
          onChange={(v) => {setCode(v);errors.code && setErrors({ ...errors, code: vCode(v) || undefined });}} error={errors.code} />
          <Field label="E-mailadres" name="email" type="email" value={email} placeholder="het e-mailadres waarmee je je aanmeldde"
          onChange={(v) => {setEmail(v);errors.email && setErrors({ ...errors, email: validators.email(v) || undefined });}} error={errors.email} />
          <button className="btn" type="submit" disabled={busy} style={{ width: "100%", justifyContent: "center", marginTop: 8 }}>
            {busy ? "Bezig…" : <>Annuleer mijn aanmelding <Icon name="arrow" size={19} /></>}
          </button>
          <div className="form-foot">Je ontvangt een bevestiging van de annulering per e-mail.</div>
        </form>
      </div>
    </section>);

}

function Cancelled({ data, onBack }) {
  return (
    <section className="single-screen">
      <div className="single-card card fade-up" style={{ textAlign: "center" }}>
        <div className="single-ic" style={{ margin: "0 auto 18px" }}><Icon name="check" size={26} /></div>
        <h2>Afgemeld</h2>
        <p className="single-sub">Je aanmelding <b>{data.code}</b> is geannuleerd en je plek is weer vrijgegeven. Bedankt voor het laten weten!</p>
        <p className="single-sub" style={{ marginTop: 14 }}>Toch weer van de partij? Je kunt je altijd opnieuw aanmelden.</p>
        <button className="btn" onClick={onBack} style={{ marginTop: 24 }}><Icon name="back" size={18} /> Terug naar aanmelden</button>
      </div>
    </section>);

}

Object.assign(window, { CONCERT, Hero, Facts, SignupSection, Confirmation, CancelSection, Cancelled });