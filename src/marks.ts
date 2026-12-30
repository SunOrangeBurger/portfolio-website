/** The simple pictures that can stand beside your name. site.json's "logo" picks the one visitors see. */
export interface Mark { id: string; note: string; svg: string }

const box = (label: string, inner: string) => `<svg viewBox="0 0 320 320" role="img" aria-label="${label}">${inner}</svg>`;
const ring = 'M-142 0A142 46 0 0 0 142 0';
const craft = '<g class="craft"><circle r="25" fill="var(--bg)"/><circle r="17" fill="var(--dir)"/></g>';

export const MARKS: Mark[] = [
  {
    id: 'orbit',
    note: 'an orange sun with one satellite going round it',
    svg: box('An orange sun with a satellite in orbit', `<g transform="translate(160 160) rotate(-24)">
<path d="M-142 0A142 46 0 0 1 142 0" fill="none" stroke="var(--dir)" stroke-width="5"/>${craft.replace('craft', 'craft far')}
<circle r="82" fill="var(--sun)"/>
<path d="${ring}" fill="none" stroke="var(--bg)" stroke-width="15"/><path d="${ring}" fill="none" stroke="var(--dir)" stroke-width="5"/>${craft.replace('craft', 'craft near')}</g>`),
  },
  {
    id: 'lock',
    note: 'scattered detections, and the one that gets matched',
    svg: box('A trail of dots ending in a sun inside target brackets', `<g fill="var(--dir)"><circle cx="38" cy="278" r="7"/><circle cx="66" cy="231" r="9"/><circle cx="93" cy="190" r="11"/></g>
<circle cx="203" cy="121" r="47" fill="var(--sun)"/>
<path d="M120 72V38H154M252 38H286V72M286 170V204H252M154 204H120V170" fill="none" stroke="var(--dir)" stroke-width="9"/>`),
  },
  {
    id: 'sunrise',
    note: 'a shell prompt, with the sun coming up on the cursor',
    svg: box('A shell prompt with a sun rising on the cursor line', `<path d="M34 92L104 160L34 228" fill="none" stroke="var(--dir)" stroke-width="24"/>
<path d="M140 214A73 73 0 0 1 286 214Z" fill="var(--sun)"/><path d="M128 235H298" stroke="var(--dir)" stroke-width="18"/>`),
  },
];
