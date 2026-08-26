import type { CategoryId } from '../content';

export function AjeebhaWordmark({ compact = false }: { compact?: boolean }) {
  return <span className={`ajeebha-wordmark ${compact ? 'compact' : ''}`} aria-label="أجيبها">
    <span className="wordmark-type">أجيبها</span>
    <span className="wordmark-fan" aria-hidden="true"><i /><i /><i /><i /><i /></span>
  </span>;
}

export function ClueFan({ active = 3 }: { active?: number }) {
  return <span className="clue-fan" aria-hidden="true">
    {[5, 4, 3, 2, 1].map((count, index) => <i key={count} className={index === 5 - active ? 'active' : ''}><b>{count}</b></i>)}
  </span>;
}

export function CategoryArt({ id }: { id: CategoryId }) {
  return <svg className="category-art" viewBox="0 0 160 120" aria-hidden="true">
    <rect className="art-back" x="8" y="8" width="144" height="104" rx="18" />
    {id === 'football' && <>
      <path className="art-line" d="M28 91V38h72v53M28 55h72M64 38v53" />
      <circle className="art-solid" cx="112" cy="71" r="25" />
      <path className="art-cut" d="m112 55 10 7-4 12h-12l-4-12zM90 67l12-5m16 12 15 7m-21 15v-10" />
    </>}
    {id === 'saudi' && <>
      <path className="art-line" d="M35 96h90M80 96V48M80 48c-18-2-25-12-25-24 15 3 23 11 25 24Zm0 0c18-2 25-12 25-24-15 3-23 11-25 24ZM80 63c-14-1-23-8-28-19m28 19c14-1 23-8 28-19" />
      <path className="art-solid" d="M25 96c14-18 31-27 55-27s41 9 55 27Z" />
    </>}
    {id === 'screen' && <>
      <rect className="art-solid" x="30" y="39" width="100" height="62" rx="8" />
      <path className="art-cut" d="M30 53h100M47 39l12 14m15-14 12 14m15-14 12 14M73 66l25 12-25 12Z" />
      <path className="art-line" d="m34 33 93-15 3 21H30Z" />
    </>}
    {id === 'games' && <>
      <path className="art-solid" d="M43 47h74c18 0 27 37 15 48-8 8-19-2-27-14H55c-8 12-19 22-27 14-12-11-3-48 15-48Z" />
      <path className="art-cut" d="M52 60v21M42 70h21M104 64h1m12 13h1" />
      <path className="art-line" d="M67 47c2-11 8-17 18-18" />
    </>}
    {id === 'childhood' && <>
      <path className="art-solid" d="M80 19c20 13 31 34 27 55L80 104 53 74c-4-21 7-42 27-55Z" />
      <circle className="art-cut" cx="80" cy="52" r="10" />
      <path className="art-line" d="m54 72-18 9 15 7m55-16 18 9-15 7M70 100l10 13 10-13M27 35l5 5m91-12 7-7" />
    </>}
    {id === 'brands' && <>
      <path className="art-solid" d="M28 38h62l42 42-32 32-72-72Z" />
      <circle className="art-cut" cx="51" cy="52" r="9" />
      <path className="art-line" d="m99 30 4-14m13 23 13-8m-5 25 15 2" />
    </>}
    {id === 'food' && <>
      <path className="art-solid" d="M26 87h108c-6-29-23-44-54-44S32 58 26 87Z" />
      <path className="art-line" d="M20 87h120M72 43c-1-8 2-13 8-17m14 17c-1-8 2-13 8-17" />
      <circle className="art-cut" cx="80" cy="38" r="5" />
    </>}
    {id === 'general' && <>
      <circle className="art-solid" cx="80" cy="62" r="30" />
      <path className="art-cut" d="M53 56h54M52 68h56M80 32c-11 12-15 23-15 31s4 18 15 29m0-60c11 12 15 23 15 31s-4 18-15 29" />
      <path className="art-line" d="M26 29c22-13 54-15 81-4m26 68c-22 13-54 15-81 4" />
    </>}
    {id === 'islamic' && <>
      <path className="art-solid" d="M38 101V56c0-19 17-35 42-42 25 7 42 23 42 42v45Z" />
      <path className="art-cut" d="M54 101V65c0-14 11-25 26-31 15 6 26 17 26 31v36M80 34v67" />
      <path className="art-line" d="M122 24a17 17 0 1 0 13 25 15 15 0 1 1-13-25Z" />
    </>}
  </svg>;
}
