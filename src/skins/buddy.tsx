import { useStore } from '../app'

const BODY = 'M4 98C0 66 18 52 48 52C80 52 100 68 96 98C96 108 90 111 78 111H22C10 111 4 108 4 98Z'

/** Глянцевый человечек MSN Messenger (MSNBuddy в Assistant.swift). animated — дышит, подпрыгивает, кивает */
export function MSNBuddy({ width, height, animated, lean = 0 }: { width: number; height: number; animated?: boolean; lean?: number }) {
  const talking = useStore().assistantTalking
  return (
    <svg class={`buddy ${animated ? 'animated' : ''}`} viewBox="0 0 100 118" width={width} height={height} aria-hidden="true">
      <defs>
        <linearGradient id="b-body">{([['#1989BE', 0], ['#06C8DD', .2], ['#07D3E7', .3], ['#0898C9', .46], ['#02539E', .66], ['#0665B2', .78], ['#03275F', 1]] as const)
          .map(([c, o]) => <stop key={o} offset={o} stop-color={c} />)}</linearGradient>
        <linearGradient id="b-low" x2="0" y2="1"><stop offset=".3" stop-color="#0B4278" stop-opacity="0" /><stop offset="1" stop-color="#0B4278" stop-opacity=".55" /></linearGradient>
        <radialGradient id="b-head" gradientUnits="userSpaceOnUse" cx="30" cy="16" r="48">{([['#E6F8FA', 0], ['#8FDDEC', .16], ['#0D9EBF', .42], ['#0A6EA8', .66], ['#003B67', 1]] as const)
          .map(([c, o]) => <stop key={o} offset={o} stop-color={c} />)}</radialGradient>
        <filter id="b-blur" x="-50%" y="-50%" width="200%" height="200%"><feGaussianBlur stdDeviation="2.500" /></filter>
        <filter id="b-shine" x="-50%" y="-50%" width="200%" height="200%"><feGaussianBlur stdDeviation="1.200" /></filter>
        <clipPath id="b-cbody"><path d={BODY} /></clipPath><clipPath id="b-chead"><circle cx="43" cy="31" r="28" /></clipPath>
      </defs>
      <ellipse class="buddy-shadow" cx="50" cy="113" rx="35" ry="4" opacity=".28" />
      <g class="buddy-hop"><g class="buddy-lean" style={{ transform: `rotate(${lean}deg)` }}>
        <g fill="#E9EDF2" stroke="#E9EDF2" stroke-width="9" stroke-linejoin="round"><path d={BODY} /><circle cx="43" cy="31" r="28" /></g>
        <path d={BODY} fill="none" stroke="#BEC9D7" stroke-width="1.200" />
        <path d={BODY} fill="url(#b-body)" />
        <g clip-path="url(#b-cbody)">
          <path d={BODY} fill="url(#b-low)" />
          <g filter="url(#b-blur)">
            <ellipse cx="49" cy="108" rx="35" ry="7" fill="#A8E1F0" opacity=".75" /><ellipse cx="24" cy="79" rx="8" ry="21" fill="#fff" opacity=".4" />
            <ellipse cx="44" cy="53" rx="26" ry="7" fill="#002A55" opacity=".55" />
          </g>
        </g>
        <g key={talking} class={talking ? 'buddy-nod' : ''}>
          <circle cx="43" cy="31" r="28" fill="url(#b-head)" />
          <g clip-path="url(#b-chead)">
            <ellipse cx="42" cy="55.500" rx="22" ry="7.500" fill="#9DE4F3" opacity=".85" filter="url(#b-blur)" />
            {animated && <path class="buddy-glint" d="M14 4H22L8 56H0Z" fill="#fff" opacity=".4" filter="url(#b-blur)" />}
          </g>
          <ellipse cx="37" cy="16" rx="15" ry="8" fill="#fff" opacity=".9" filter="url(#b-shine)" />
          <circle cx="43" cy="31" r="28" fill="none" stroke="#002A55" stroke-opacity=".5" stroke-width=".8" />
        </g>
      </g></g>
    </svg>
  )
}
