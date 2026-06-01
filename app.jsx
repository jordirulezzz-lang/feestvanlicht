/* ============================================================
   FEEST VAN LICHT — app + tweaks
   ============================================================ */
const { useState: uS, useEffect: uE, useRef: uR, useMemo: uM } = React;

const TWEAK_DEFAULTS = /*EDITMODE-BEGIN*/{
  "look": "nacht",
  "flow": "onepage",
  "headingFont": "Bricolage Grotesque",
  "orbs": true
}/*EDITMODE-END*/;

const LOOK_LABELS = { nacht: "Nacht & Licht", gloed: "Warme Gloed", neon: "Neon Feest" };

function Sky({ orbs }) {
  const items = uM(() => Array.from({ length: 16 }, () => ({
    left: Math.random() * 100,
    size: 5 + Math.random() * 16,
    dur: 14 + Math.random() * 18,
    delay: -Math.random() * 30,
  })), []);
  return (
    <div className="sky" aria-hidden="true">
      {orbs && (
        <div className="orbs">
          {items.map((o, i) => (
            <span className="orb" key={i} style={{
              left: o.left + "%", bottom: "-30px",
              width: o.size, height: o.size,
              animationDuration: o.dur + "s", animationDelay: o.delay + "s",
            }} />
          ))}
        </div>
      )}
    </div>
  );
}

function App() {
  const [t, setTweak] = useTweaks(TWEAK_DEFAULTS);
  const [screen, setScreen] = uS("home");
  const [data, setData] = uS(null);
  const [cancelData, setCancelData] = uS(null);
  const [seats, setSeats] = uS({ loading: true, capacity: CONCERT.capacity, remaining: null, soldOut: false });
  const formRef = uR(null);

  // live aantal plekken ophalen uit de Sheet (of demo-getal zonder koppeling)
  const refreshSeats = React.useCallback(() => {
    loadSeats().then((d) => {
      if (d && typeof d.remaining === "number") {
        setSeats({ loading: false, capacity: d.capacity || CONCERT.capacity, remaining: d.remaining, soldOut: d.remaining <= 0 });
      } else {
        // demo-modus / geen antwoord: val terug op een vast getal
        setSeats({ loading: false, capacity: CONCERT.capacity, remaining: CONCERT.seatsLeft, soldOut: false, demo: true });
      }
    });
  }, []);
  uE(() => { refreshSeats(); }, [refreshSeats]);

  // apply theme + font to <html>
  uE(() => { document.documentElement.setAttribute("data-theme", t.look); }, [t.look]);
  uE(() => { document.documentElement.style.setProperty("--font-display", `"${t.headingFont}", system-ui, sans-serif`); }, [t.headingFont]);

  const scrollToForm = () => {
    const el = formRef.current; if (!el) return;
    const y = el.getBoundingClientRect().top + window.scrollY - 24;
    window.scrollTo({ top: y, behavior: "smooth" });
  };

  const onComplete = (d) => {
    setData(d); setScreen("confirm"); window.scrollTo({ top: 0 });
    // direct het beeld bijwerken, daarna opnieuw uitlezen als de Sheet bijgewerkt is
    setSeats((s) => s.remaining == null ? s : { ...s, remaining: Math.max(0, s.remaining - d.total), soldOut: s.remaining - d.total <= 0 });
    setTimeout(refreshSeats, 3500);
  };
  const reset = () => { setScreen("home"); setData(null); window.scrollTo({ top: 0 }); refreshSeats(); };
  const goCancel = () => { setScreen("cancel"); window.scrollTo({ top: 0 }); };
  const onCancelled = (d) => { setCancelData(d); setScreen("cancelled"); window.scrollTo({ top: 0 }); setTimeout(refreshSeats, 3500); };

  let view;
  if (screen === "confirm") view = <Confirmation data={data} onReset={reset} />;
  else if (screen === "cancel") view = <CancelSection onDone={onCancelled} onBack={reset} />;
  else if (screen === "cancelled") view = <Cancelled data={cancelData} onBack={reset} />;
  else view = (
    <main>
      <Hero onStart={scrollToForm} onCancel={goCancel} seats={seats} />
      <Facts seats={seats} />
      <SignupSection key={t.flow} ref={formRef} mode={t.flow} onComplete={onComplete} seats={seats} />
    </main>
  );

  return (
    <>
      <Sky orbs={t.orbs} />
      <div className="grain" aria-hidden="true" />

      {view}

      <TweaksPanel>
        <TweakSection label="Look" />
        <TweakRadio
          label="Sfeer" value={t.look}
          options={[
            { value: "nacht", label: "Nacht" },
            { value: "gloed", label: "Gloed" },
            { value: "neon", label: "Neon" },
          ]}
          onChange={(v) => setTweak("look", v)}
        />
        <TweakSelect
          label="Koppen-font" value={t.headingFont}
          options={["Bricolage Grotesque", "Space Grotesk", "Unbounded"]}
          onChange={(v) => setTweak("headingFont", v)}
        />
        <TweakToggle label="Lichtdeeltjes" value={t.orbs} onChange={(v) => setTweak("orbs", v)} />

        <TweakSection label="Aanmeldflow" />
        <TweakRadio
          label="Type" value={t.flow}
          options={[
            { value: "onepage", label: "Eén pagina" },
            { value: "wizard", label: "Wizard" },
          ]}
          onChange={(v) => setTweak("flow", v)}
        />
      </TweaksPanel>
    </>
  );
}

ReactDOM.createRoot(document.getElementById("root")).render(<App />);
