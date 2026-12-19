type PropId = "lantern" | "letter";

function PropArt({id}:{id:PropId}){
  return <svg viewBox="0 0 76 76" width="76" height="76" aria-hidden="true">
    {id==="lantern" ? <>
      <path d="M26 29 38 13 50 29 49 57 38 63 27 57Z" fill="#a87b48"/>
      <path d="M28 29 38 24 38 55 28 50Z" fill="#f6d58c"/>
      <path d="M38 24 48 29 48 50 38 55Z" fill="#e5a95b"/>
      <path d="m26 29 12-7 12 7-12 5Z" fill="#826244"/>
      <path d="m26 52 12 6 12-6-1 5-11 6-11-6Z" fill="#826244"/>
      <path d="M34 17V11L42 9V16" fill="none" stroke="#826244" strokeWidth="3" strokeLinejoin="round"/>
    </> : <>
      <path d="m12 29 27-11 27 23-28 16Z" fill="#b78b72"/>
      <path d="m12 25 27-11 27 23-28 16Z" fill="#f3e2ba"/>
      <path d="m12 25 26 15 1-26" fill="#fff2d8"/>
      <path d="m12 25 26 28 0-13 28-3" fill="#e0bd91"/>
      <path d="m33 37 7-3 5 5-7 4Z" fill="#b66551"/>
    </>}
  </svg>;
}

/** Decorative objects only; never intercept planet input or keyboard focus. */
export function FloatingProps({ reducedMotion }: { reducedMotion: boolean }) {
  return <div className="planet-floating-cast galaxy-cast" data-reduced-motion={reducedMotion} aria-hidden="true">
    {(["lantern", "letter"] as const).map(id => <span key={id} className={`galaxy-prop galaxy-prop-${id}`} style={{ pointerEvents: "none", cursor: "default" }}>
      <span className="galaxy-prop-art"><PropArt id={id} /></span>
    </span>)}
  </div>;
}
