import type { ReactNode } from 'react';

// Local illustrations keep the category strip independent of image requests.
const smile = (
  <g fill="#2b2844" stroke="none">
    <ellipse cx="19" cy="28" rx="1.45" ry="2" />
    <ellipse cx="29" cy="28" rx="1.45" ry="2" />
    <path d="M22 30q2 3 4 0" stroke="#2b2844" strokeWidth="1.5" fill="none" />
    <ellipse cx="15" cy="31" rx="2.4" ry="1.3" fill="#fa8d9e" />
    <ellipse cx="33" cy="31" rx="2.4" ry="1.3" fill="#fa8d9e" />
  </g>
);

const art: Record<string, ReactNode> = {
  all: <>
    <rect x="6" y="6" width="15" height="15" rx="5" fill="#ffb6ce" />
    <circle cx="34" cy="13.5" r="7.5" fill="#ffdb7d" />
    <path d="M12 26q2-3 4 0l6 11q1 4-3 4H8q-4 0-2-4Z" fill="#b6a1ff" />
    <rect x="27" y="26" width="15" height="15" rx="5" fill="#7ce6ef" />
  </>,
  'بلشيز': <>
    <path d="M14 21C1 1 17-4 22 18h4C31-4 47 1 34 21c13 12 1 20-10 20S1 33 14 21Z" fill="#fff4ec" />
    <path d="m16 16-3-7m19 7 3-7" stroke="#ff9ab5" strokeWidth="3.5" />
    {smile}
  </>,
  'ملابس': <>
    <path d="M17 10C17 1 31 1 31 10l8 5 5 19-7 3-4-13 1 17H14l1-17-4 13-7-3 5-19Z" fill="#bda4ff" />
    <path d="M17 10q7-6 14 0l-7 5Z" fill="#845bbd" />
    <path d="M21 16v6m6-6v5M16 36l3-6h10l3 6" fill="none" />
    <path d="m37 36 6-3M5 33l6 3" />
  </>,
  'فيكرات': <>
    <path d="M14 35h20l1 8H13Z" fill="#ffb374" />
    <path d="M10 24q-3 13 14 13t14-13V14H10Z" fill="#ffead1" />
    <path d="M7 27C1 2 21 6 19 3l5 3 9-3-1 5q12 0 9 19l-7-6-8 2 2-6q-7 8-14 5Z" fill="#ffbf60" />
    {smile}
  </>,
  'ميداليات': <>
    <circle cx="17" cy="12" r="8" fill="none" stroke="#2b2844" strokeWidth="5" />
    <circle cx="17" cy="12" r="8" fill="none" stroke="#fff3ce" strokeWidth="2" />
    <path d="m20 17 4 7" strokeWidth="3" />
    <path d="M27 17q2-4 4 0l3 7 7 1q5 1 1 5l-5 4 1 7q0 4-4 2l-6-4-6 3q-4 2-3-2l2-7-5-6q-2-3 2-3l7-1Z" fill="#ffd96a" />
    <g transform="translate(5 4) scale(.97 .94)">{smile}</g>
  </>,
  'حقائب': <>
    <path d="M18 10C17 1 31 1 30 10" fill="none" strokeWidth="3" />
    <path d="M10 27H5v9q0 4 7 4h24q7 0 7-4v-9H38" fill="#ff91ab" />
    <path d="M9 22Q9 9 24 9t15 13v15q0 6-6 6H15q-6 0-6-6Z" fill="#ffadc3" />
    <rect x="14" y="25" width="20" height="13" rx="4" fill="#ffdfed" />
    <path d="M14 30h20m-5 0v3" />
    <path d="M24 16c-4-4-8 0 0 5 8-5 4-9 0-5" fill="#ffecb9" />
  </>,
  'ماوس باد': <>
    <rect x="4" y="11" width="40" height="28" rx="6" fill="#85d6fc" />
    <path d="M6 32q7-9 13-2t12-4q7-6 12-2v10q0 5-5 5H10q-5 0-5-5Z" fill="#a9a3fa" />
    <path d="M28 17C23 10 36 11 32 4" fill="none" />
    <rect x="22" y="15" width="14" height="20" rx="7" fill="#fff" transform="rotate(-15 29 25)" />
    <path d="m28 20 1 3" strokeWidth="3" />
  </>,
  'اوربيز': <>
    <circle cx="24" cy="15" r="11" fill="#ffa8ca" />
    <circle cx="32" cy="30" r="11" fill="#a997ff" />
    <circle cx="15" cy="30" r="11" fill="#78e4ea" />
    <path d="M18 13q1-3 4-4M9 29q1-4 4-5m14 4q1-3 4-4" stroke="#fff" fill="none" strokeWidth="3" />
  </>,
  'ماينكرافت': <>
    <path d="m24 3 18 10v21L24 45 6 34V13Z" fill="#f1ac75" />
    <path d="m24 24 18-11v21L24 45Z" fill="#ba7863" />
    <path d="m24 3 18 10v8l-6 4v-3l-6 4v4l-6 3-7-4v-4l-5-3v3l-6-4v-8Z" fill="#8ee49d" />
    <path d="m6 13 18 10 18-10M24 23v10" fill="none" />
  </>,
  'ألعاب': <>
    <path d="M11 12q5-5 10-1h6q7-4 10 1c6 8 12 37-4 23l-5-6h-8l-5 6C-1 49 5 20 11 12Z" fill="#c8affc" />
    <path d="M11 21h8m-4-4v8" strokeWidth="3" />
    <circle cx="30" cy="23" r="2" fill="#ffa4bf" /><circle cx="35" cy="18" r="2" fill="#67e6ec" />
  </>,
  other: <>
    <path d="M12 38C0 38-1 22 10 21c0-14 21-18 24-3 13-2 14 20 2 20Z" fill="#b7efff" />
    {smile}
  </>,
};

export default function CategoryArt({ name }: { name: string | null }) {
  return (
    <svg viewBox="0 0 48 48" width="40" height="40" aria-hidden="true"
      stroke="#2b2844" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
      {name === null ? art.all : art[name.trim()] ?? art.other}
    </svg>
  );
}
