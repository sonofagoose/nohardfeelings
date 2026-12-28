// Everything drawn: our adorably rabid raccoon, the nicked Knife, the dented trash can, Receipt icon, magnets, and favors.
const INK = '#1b1426', FUR = '#8c8399', DARK = '#352447', PALE = '#fffdf7', BLOOD = '#cf2238', SLIME = '#b7e34b', PINK = '#ff3ea5'
const line = { stroke: INK, 'stroke-width': 6, 'stroke-linejoin': 'round', 'stroke-linecap': 'round' }

export function Raccoon({ mood = 'idle', paws = true, vest, afterparty, class: c = '' }) {
  const lid = mood === 'boss' ? 7 : 0
  const feral = mood === 'grin' || mood === 'boss' || mood === 'flip'
  const flip = mood === 'flip'
  return (
    <svg viewBox="0 0 220 205" class={'raccoon ' + c} aria-hidden="true">
      {/* Left ear with comic bite notch + scruffy right ear */}
      <path d="M40 66C20 28 32 8 46 8l6 11 10-8c12 8 22 22 26 37z" fill={FUR} {...line} />
      <path d="M180 66c20-42 0-62-20-54-16 6-26 22-28 36z" fill={FUR} {...line} />
      <path d="M49 47c-5-14 2-21 10-16 7 4 10 11 12 19z" fill="#e598aa" />
      <path d="M170 46c6-16-4-24-12-18-8 5-11 12-13 20z" fill="#e598aa" />

      {/* Crooked neon Afterparty mini party hat on right ear */}
      {afterparty && (
        <g transform="translate(150 2) rotate(22)">
          <path d="M16 4L2 44h28z" fill={PINK} {...line} stroke-width="5" />
          <path d="M8 27h16M5 36h22" stroke={SLIME} stroke-width="4" stroke-linecap="round" />
          <circle cx="16" cy="4" r="6" fill="#ffd84d" stroke={INK} stroke-width="4" />
        </g>
      )}

      {/* Scruffy head silhouette with spiky crown & cheek tufts */}
      <path d="M110 28l-11-11 3 13c-44 4-76 32-83 74l-9 7 9 6c3 28 43 49 91 49s88-21 91-49l9-6-9-7c-7-42-39-70-83-74l6-12-14 10z" fill={FUR} {...line} />
      <path d="M110 34c10 18 12 36 0 56-12-20-10-38 0-56z" fill={DARK} opacity=".58" />

      {/* Pale brow ridges + bandit mask */}
      <path d="M99 78C82 58 50 60 32 88c20-10 46-10 64 6z" fill={PALE} />
      <path d="M121 78c17-20 49-18 67 10-20-10-46-10-64 6z" fill={PALE} />
      <path d="M97 94c-14-18-50-16-70 14 12 26 50 30 68 8 5-6 6-14 2-22z" fill={DARK} />
      <path d="M123 94c14-18 50-16 70 14-12 26-50 30-68 8-5-6-6-14-2-22z" fill={DARK} />
      <ellipse cx="110" cy="134" rx="37" ry="26" fill={PALE} />

      {/* Unhinged asymmetric rabid eyes + tiny red veins */}
      <g class="eyes twitch">
        <circle cx="70" cy="104" r="15" fill={PALE} stroke={INK} stroke-width="3.5" />
        <circle cx="150" cy="104" r={flip ? 16 : 14} fill={PALE} stroke={INK} stroke-width="3.5" />
        {/* Tiny comic bloodshot squiggles */}
        <path d="M57 100l6 2-2 3M83 108l-5-2" stroke={BLOOD} stroke-width="2" stroke-linecap="round" fill="none" />
        <path d="M137 107l6-2M163 100l-6 2 2 3" stroke={BLOOD} stroke-width="2" stroke-linecap="round" fill="none" />
        {/* Asymmetric pupils: one big wild pupil, one twitchy pinpoint */}
        {mood === 'oops' ? (
          <>
            <circle cx="70" cy="101" r="4.5" fill={INK} />
            <circle cx="150" cy="101" r="7.5" fill={INK} />
            <circle cx="152" cy="99" r="2" fill={PALE} />
          </>
        ) : flip ? (
          <>
            <circle cx="72" cy="104" r="9" fill={PINK} />
            <circle cx="72" cy="104" r="4.5" fill={INK} />
            <circle cx="148" cy="104" r="3.5" fill={INK} />
            <circle cx="148" cy="104" r="9.5" fill="none" stroke={BLOOD} stroke-width="2.5" stroke-dasharray="4 3" />
          </>
        ) : (
          <>
            <circle cx="73" cy="105" r="8.5" fill={INK} />
            <circle cx="75.5" cy="102" r="2.3" fill={PALE} />
            <circle cx="147" cy="104" r="4.2" fill={INK} />
            <circle cx="148.2" cy="102.5" r="1.3" fill={PALE} />
          </>
        )}
        {/* Angry brow slant on boss/flip */}
        {lid > 0 && (
          <>
            <path d="M53 96l34 10V90H53z" fill={DARK} />
            <path d="M167 96l-34 10V90h34z" fill={DARK} />
          </>
        )}
      </g>

      {/* Nose */}
      <path d="M95 117c0-9 30-9 30 0 0 10-10 14-15 14s-15-4-15-14z" fill={INK} />

      {/* Mouth: crooked fangs + cute comic foam bubbles on feral moods */}
      {feral ? (
        <>
          <path d="M80 137c16 7 44 7 60 0-2 19-16 25-30 25s-28-6-30-25z" fill={INK} />
          {/* Jagged little teeth/fangs */}
          <path d="M87 139l6 10 6-9 7 8 7-8 7 8 6-9 5 10 3-10z" fill={PALE} />
          <path d="M96 157c6-4 22-4 28 0-6 4-22 4-28 0z" fill="#ff5a79" />
          {/* Comic rabid foam bubbles at corner of mouth */}
          <circle cx="141" cy="144" r="6" fill={PALE} stroke={INK} stroke-width="3.5" />
          <circle cx="149" cy="149" r="4.2" fill={PALE} stroke={INK} stroke-width="3" />
          <circle cx="144" cy="155" r="3" fill={PALE} stroke={INK} stroke-width="2.6" />
          {flip && <circle cx="78" cy="146" r="4.8" fill={PALE} stroke={INK} stroke-width="3" />}
        </>
      ) : mood === 'oops' ? (
        <>
          <ellipse cx="110" cy="147" rx="8" ry="9" fill={INK} />
          <circle cx="119" cy="154" r="3.4" fill={PALE} stroke={INK} stroke-width="2.5" />
        </>
      ) : (
        <>
          <path d="M92 140c9 8 27 8 36 0" fill="none" {...line} stroke-width="5" />
          {/* One crooked little fang poking out even when idle */}
          <path d="M118 142l4 9 5-7z" fill={PALE} stroke={INK} stroke-width="3.2" stroke-linejoin="round" />
          <circle cx="129" cy="145" r="3.2" fill={PALE} stroke={INK} stroke-width="2.4" />
        </>
      )}

      {vest && <path d="M70 160l40 30 40-30 24 44H46z" fill="#ff9f1c" {...line} />}
      {paws && (
        <g>
          <path d="M30 204c-6-24 4-38 20-38s24 14 20 38z" fill={DARK} {...line} />
          <path d="M190 204c6-24-4-38-20-38s-24 14-20 38z" fill={DARK} {...line} />
        </g>
      )}
    </svg>
  )
}

export const Knife = ({ class: c = '', ...p }) => (
  <svg viewBox="0 0 90 300" class={'knife ' + c} aria-hidden="true" {...p}>
    {/* Blade with a little battle nick on the cutting edge */}
    <path d="M26 190V116l7-6-7-7V52C26 26 42 8 66 4c4 60 4 130 0 186z" fill="#eef3f6" {...line} />
    <path d="M29 187V60c6 44 14 92 18 127z" fill="#b7c3cc" />
    {/* Comic crimson sheen & droplet near tip */}
    <path d="M48 22c6-9 12-13 17-15 1 16 1 30 0 42-6-3-10-12-17-27z" fill={BLOOD} />
    <path d="M68 58c4 7 6 12 0 16-6-4-4-9 0-16z" fill={BLOOD} stroke={INK} stroke-width="3.5" stroke-linejoin="round" />
    <rect x="20" y="186" width="52" height="18" rx="5" fill="#75828c" {...line} />
    <path d="M26 204h40l2 74c0 12-8 18-22 18s-22-6-22-18z" fill="#e63946" {...line} />
    <circle cx="46" cy="226" r="5" fill={PALE} />
    <circle cx="46" cy="252" r="5" fill={PALE} />
  </svg>
)

export const Can = ({ eyes, class: c = '' }) => (
  <svg viewBox="0 0 240 272" class={'can ' + c} aria-hidden="true">
    {/* Comic stink squiggles */}
    <path d="M74 28c-6-8 6-14 0-22M120 20c-6-7 6-12 0-18M166 28c6-8-6-14 0-22" fill="none" stroke={SLIME} stroke-width="5" stroke-linecap="round" />
    <path d="M36 96l16 158c1 8 8 14 16 14h104c8 0 15-6 16-14l16-158z" fill="#6f7f8c" {...line} />
    {[70, 100, 130, 160].map((x, i) => <path d={`M${x + 2} 112l${6 - i * 3} 136`} stroke="#4f5c67" stroke-width="7" stroke-linecap="round" />)}
    <rect x="30" y="78" width="180" height="24" rx="6" fill={INK} />
    {eyes && (
      <g class="eyes twitch">
        <circle cx="96" cy="91" r="9" fill={SLIME} />
        <circle cx="144" cy="91" r="7.5" fill="#ffe45c" />
        <circle cx="98" cy="91" r="4.5" fill={INK} />
        <circle cx="143" cy="91" r="2.6" fill={INK} />
      </g>
    )}
    <g class="lid" transform="rotate(-3 120 78)">
      <path d="M20 78c0-26 40-40 100-40s100 14 100 40z" fill="#8b9ba8" {...line} />
      <path d="M98 38c0-20 44-20 44 0" fill="none" {...line} stroke-width="9" />
    </g>
  </svg>
)

export const ReceiptIcon = ({ class: c = '' }) => (
  <svg viewBox="0 0 64 64" class={'receipt-ic ' + c} aria-hidden="true">
    <path d="M12 6h40v52l-6-5-7 5-7-5-7 5-7-5-6 5z" fill={PALE} stroke={INK} stroke-width="4.5" stroke-linejoin="round" />
    <path d="M20 18h24M20 27h18M20 36h22" stroke={INK} stroke-width="4" stroke-linecap="round" />
    <rect x="26" y="34" width="22" height="12" rx="2.5" transform="rotate(-14 37 40)" fill="none" stroke={BLOOD} stroke-width="3.5" />
  </svg>
)

// Twenty-four magnets. Each is a few fat shapes, because they're drawn small.
const o = { stroke: INK, 'stroke-width': 3.6, 'stroke-linejoin': 'round', 'stroke-linecap': 'round' }
const e = (cx, cy, r = 2.6) => <circle cx={cx} cy={cy} r={r} fill={INK} />
export const MAGNET = [
  ['lobster', <><path d="M18 26C6 22 6 8 16 8c2 6 6 8 8 12zM46 26c12-4 12-18 2-18-2 6-6 8-8 12z" fill="#e63946" {...o} /><path d="M32 14c12 0 14 12 12 24-2 10-6 18-12 20-6-2-10-10-12-20-2-12 0-24 12-24z" fill="#ff5a5f" {...o} /><path d="M23 38h18M25 46h14" {...o} />{e(27, 24)}{e(37, 24)}</>],
  ['banana', <><path d="M14 10c2 26 14 38 38 38 4 0 4 8-2 9C24 62 6 42 8 14z" fill="#ffd23f" {...o} /><path d="M8 14l2-7 6 1-2 5" fill="#7a5230" {...o} /></>],
  ['pizza', <><path d="M8 14c14-8 34-8 48 0L32 58z" fill="#ffc857" {...o} /><path d="M8 14c14-8 34-8 48 0l-4 7c-12-6-28-6-40 0z" fill="#c9702c" {...o} /><circle cx="26" cy="30" r="5" fill="#d62839" /><circle cx="38" cy="33" r="5" fill="#d62839" /><circle cx="32" cy="45" r="4" fill="#d62839" /></>],
  ['tooth', <><path d="M14 12c8-6 12 0 18 0s10-6 18 0c8 8 0 20-2 28-2 10-4 18-8 18s-4-14-8-14-4 14-8 14-6-8-8-18c-2-8-10-20-2-28z" fill="#fff" {...o} />{e(26, 26)}{e(38, 26)}<path d="M27 34c3 3 7 3 10 0" fill="none" {...o} /></>],
  ['boot', <><path d="M16 6h22l-2 26c8 4 20 4 20 14v8H16z" fill="#8a5a34" {...o} /><path d="M14 52h44v7H14z" fill="#3b2a4d" {...o} /><path d="M26 16h12M26 24h11" {...o} /></>],
  ['pineapple', <><path d="M32 22L20 6l10 4 2-8 3 8 9-4z" fill="#38b000" {...o} /><path d="M32 20c12 0 16 10 16 20s-6 20-16 20-16-10-16-20 4-20 16-20z" fill="#ffb703" {...o} /><path d="M20 32l22 18M44 32L22 50" {...o} stroke-width="2.4" /></>],
  ['fish', <><path d="M44 32L60 18v28z" fill="#2ec4b6" {...o} /><path d="M4 32c8-18 34-20 44 0-10 20-36 18-44 0z" fill="#4cc9f0" {...o} />{e(16, 29, 3.4)}<path d="M28 24c4 5 4 11 0 16" fill="none" {...o} /></>],
  ['duck', <><path d="M10 40c-4-8 6-8 14-6-6-16 4-26 14-26s16 12 8 22c12 2 14 24-6 28-18 2-28-6-30-18z" fill="#ffe14d" {...o} /><path d="M50 18l12 3-12 6z" fill="#ff8c1a" {...o} />{e(42, 18, 3)}</>],
  ['cactus', <><path d="M25 58V14c0-10 14-10 14 0v18h6V24c0-7 10-7 10 0v10c0 7-5 8-16 8v16zM25 40H17c-9 0-10-3-10-8v-6c0-7 9-7 9 0v4h9" fill="#52b788" {...o} /><path d="M14 56h36" {...o} /></>],
  ['hot dog', <><rect x="4" y="22" width="56" height="26" rx="13" fill="#e9a35b" {...o} /><rect x="2" y="26" width="60" height="14" rx="7" fill="#c8452c" {...o} /><path d="M10 34c4-6 7 4 11-1s7 4 11-1 7 4 11-1 6 3 10 0" fill="none" stroke="#ffd23f" stroke-width="4" stroke-linecap="round" /></>],
  ['donut', <><circle cx="32" cy="32" r="26" fill="#e0a565" {...o} /><path d="M32 8c16 0 24 12 23 25-3 6-7 0-11 5s-8 2-12 6-9-2-13-1S9 38 9 32C9 18 18 8 32 8z" fill="#ff70a6" /><circle cx="32" cy="32" r="8" fill={INK} /><path d="M20 20l4 3M42 18l-2 5M48 30l-5-1M18 32l5 1" stroke="#fff" stroke-width="3" stroke-linecap="round" /></>],
  ['eyeball', <><circle cx="32" cy="32" r="26" fill="#fff" {...o} /><circle cx="34" cy="32" r="13" fill="#3a86ff" /><circle cx="35" cy="32" r="6" fill={INK} /><path d="M8 26l8 3M9 40l8-3M22 54l3-7" stroke="#e63946" stroke-width="2.6" stroke-linecap="round" /></>],
  ['mushroom', <><path d="M22 34h20l3 22c-6 4-20 4-26 0z" fill="#fff3dc" {...o} /><path d="M4 34C4 16 18 6 32 6s28 10 28 28c-14 6-42 6-56 0z" fill="#e63946" {...o} /><circle cx="22" cy="20" r="5" fill="#fff" /><circle cx="40" cy="16" r="4" fill="#fff" /><circle cx="46" cy="28" r="4" fill="#fff" /></>],
  ['toast', <><path d="M10 22C2 8 18 6 32 6s30 2 22 16v34H10z" fill="#b5651d" {...o} /><path d="M16 22c-6-10 6-11 16-11s22 1 16 11v28H16z" fill="#f6c177" />{e(26, 28)}{e(38, 28)}<path d="M27 37c3 3 7 3 10 0" fill="none" {...o} /></>],
  ['cheese', <><path d="M4 34L46 10c8 4 14 12 14 24v20H4z" fill="#ffbe0b" {...o} /><path d="M4 34h56" {...o} /><circle cx="18" cy="44" r="4" fill="#e09f00" /><circle cx="40" cy="46" r="5" fill="#e09f00" /><circle cx="44" cy="24" r="3.4" fill="#e09f00" /></>],
  ['snail', <><path d="M6 54c-2-8 4-10 8-10V28M14 28l-5-8M14 28l5-8" fill="none" {...o} /><path d="M6 54c4-10 10-12 18-10l34 6c4 0 4 6 0 6H8z" fill="#ffd6a5" {...o} /><circle cx="38" cy="34" r="17" fill="#9b5de5" {...o} /><path d="M38 34c0-6 9-5 9 2s-9 10-15 5-5-17 5-18" fill="none" {...o} /></>],
  ['avocado', <><path d="M32 4c10 0 12 12 16 22 5 14-2 34-16 34S11 40 16 26C20 16 22 4 32 4z" fill="#386641" {...o} /><path d="M32 10c7 0 9 10 12 18 4 12-2 26-12 26S16 40 20 28c3-8 5-18 12-18z" fill="#d9ed92" /><circle cx="32" cy="40" r="9" fill="#7a4a2b" {...o} /></>],
  ['teapot', <><path d="M46 28c14-6 16 14 0 18" fill="none" {...o} stroke-width="5" /><path d="M14 34L4 24" {...o} stroke-width="6" /><path d="M12 32c0-10 10-14 19-14s19 4 19 14-4 22-19 22-19-12-19-22z" fill="#00b4d8" {...o} /><path d="M22 18c2-8 16-8 18 0z" fill="#0077b6" {...o} /><circle cx="31" cy="9" r="3" fill={INK} /></>],
  ['sock', <><path d="M22 4h20v28c0 4 2 6 6 10 8 8-4 20-14 16L16 50c-8-4-4-14 2-16 3-2 4-4 4-8z" fill="#f15bb5" {...o} /><path d="M22 4h20v8H22z" fill="#fff" {...o} /><path d="M22 20h20M22 27h20" stroke="#fff" stroke-width="3" /></>],
  ['bowling pin', <><path d="M32 4c8 0 8 8 7 14-2 8 7 14 7 26 0 10-6 16-14 16s-14-6-14-16c0-12 9-18 7-26-1-6-1-14 7-14z" fill="#fff" {...o} /><path d="M25 19h14M24 24h16" stroke="#e63946" stroke-width="3.4" /></>],
  ['lemon', <><path d="M8 32c2-14 14-22 26-20 6 0 10 2 13 6 5 0 9 4 9 14-2 14-14 22-26 20-6 0-10-2-13-6-5 0-9-4-9-14z" fill="#fff04d" {...o} />{e(27, 28)}{e(39, 28)}<path d="M28 37c4-3 6-3 10 0" fill="none" {...o} /></>],
  ['shrimp', <><path d="M50 14C30 2 8 14 10 34c2 16 18 24 30 18 6-3 4-10-2-10-10 0-14-8-10-14 4-7 16-6 22-2z" fill="#ff9b85" {...o} /><path d="M50 14l10-6M50 20l11 2M16 24l10 5M12 38l11-3" {...o} />{e(42, 17)}</>],
  ['fried egg', <><path d="M30 6c14-4 20 6 26 14s0 14-2 22-14 18-24 14-22-2-24-14 2-14 6-22S20 8 30 6z" fill="#fff" {...o} /><circle cx="31" cy="31" r="12" fill="#ffb703" {...o} /><path d="M26 28c1-3 4-4 6-4" fill="none" stroke="#fff" stroke-width="3" stroke-linecap="round" /></>],
  ['bone', <><path d="M18 26L40 12c-4-10 10-12 12-4 8 0 10 12 0 14L28 42c2 10-10 14-13 6-9 0-11-12-1-14z" transform="translate(-1 5)" fill="#fff" {...o} /></>],
]
export const Magnet = ({ m, plain, class: c = '', label }) => (
  <svg viewBox="0 0 64 64" class={'magnet ' + c} role={label ? 'img' : undefined} aria-label={label} aria-hidden={label ? undefined : 'true'}>
    {plain ? <><circle cx="32" cy="32" r="25" fill="#2b1b3d" {...o} /><path d="M16 26c3-7 9-11 16-11" fill="none" stroke="#fff" stroke-opacity=".5" stroke-width="5" stroke-linecap="round" /></> : MAGNET[m]?.[1]}
  </svg>
)

// The favors. Seven things out of the junk drawer, drawn the same way as the magnets.
export const FAVOR = {
  mitt: <><path d="M22 50V37C10 35 6 25 12 21c5-3 9 2 10 7V17C22 3 52 3 52 18v32z" fill="#ff5a5f" {...o} /><path d="M18 46h38v13H18z" fill="#fff" {...o} /><path d="M27 46v13M37 46v13M47 46v13" stroke="#e63946" stroke-width="3" /></>,
  light: <><path d="M44 18L62 8v48L44 46z" fill="#ffe45c" stroke="#ffe45c" stroke-width="2" stroke-linejoin="round" /><path d="M4 25h24v14H4z" fill="#3a86ff" {...o} /><path d="M28 21l16-7v36l-16-7z" fill="#b7c3cc" {...o} /><circle cx="15" cy="32" r="3.4" fill={INK} /></>,
  magnet: <><path d="M9 8h15v26c0 5 3 8 8 8s8-3 8-8V8h15v26c0 14-9 24-23 24S9 48 9 34z" fill="#e63946" {...o} /><path d="M9 8h15v11H9zM40 8h15v11H40z" fill="#eef3f6" {...o} /></>,
  glue: <><path d="M27 3h10l2 11H25z" fill="#ff9f1c" {...o} /><path d="M23 14h18l5 9H18z" fill="#fff" {...o} /><path d="M18 23h28l4 36H14z" fill="#4cc9f0" {...o} /><path d="M19 35h26M18 44h28" stroke="#fff" stroke-width="3.4" stroke-linecap="round" /></>,
  pantry: <><path d="M12 5h40v55H12z" fill="#c9702c" {...o} /><path d="M19 12h26v17H19zM19 36h26v17H19z" fill="#e9a35b" {...o} stroke-width="2.6" /><circle cx="46" cy="33" r="3.6" fill="#ffd23f" {...o} stroke-width="2.6" /></>,
  butter: <><path d="M3 46h58l-7 11H10z" fill="#dfe7ec" {...o} /><path d="M10 26h38v20H10z" fill="#ffe066" {...o} /><path d="M10 26l8-9h38l-8 9z" fill="#fff3a3" {...o} /><path d="M48 26l8-9v20l-8 9z" fill="#f5c800" {...o} /><path d="M23 26v20" {...o} stroke-width="2.6" /></>,
  tape: <><path d="M26 12h34l-5 7 5 7H40" fill="#c5ced6" {...o} /><circle cx="27" cy="35" r="23" fill="#8b9ba8" {...o} /><circle cx="27" cy="35" r="9" fill={PALE} {...o} /></>,
}
export const Favor = ({ k, class: c = '', label }) => <svg viewBox="0 0 64 64" class={'favor ' + c} role={label ? 'img' : undefined} aria-label={label} aria-hidden={label ? undefined : 'true'}>{FAVOR[k]}</svg>
