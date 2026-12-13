// Hand-drawn letterforms for the two-line menu mark. The C and r repeat
// at slightly different angles, as if the words were riding a small swell.
const C='M69 18 C70 30 57 34 50 25 C45 17 43 13 36 14 C17 15 18 64 43 63 C54 63 56 52 64 53 C78 55 65 80 39 80 C14 80 1 64 1 41 C1 16 18 0 41 0 C57 0 68 6 69 18Z'
const r='M4 37 Q4 34 2 31 Q-2 25 7 22 L16 20 Q23 18 23 26 L23 30 C26 22 31 18 37 19 C49 20 46 42 36 40 C29 39 25 40 25 50 L25 63 C25 68 32 69 30 75 Q29 79 17 79 L10 79 C-4 79 0 72 3 67 Q5 64 5 57Z'
export const titleMark=`
  <svg class="title-mark" viewBox="-4 -5 452 216" aria-hidden="true" fill="currentColor" fill-rule="evenodd">
    <g transform="translate(43 8) rotate(-3 118 42) scale(1.31)">
      <path d="${C}"/>
      <path transform="translate(72 1) rotate(-5 29 50)" d="M0 50 C0 32 13 20 31 20 C48 20 59 32 59 49 C59 67 47 80 29 80 C11 80 0 69 0 50Z M21 49 C21 60 24 69 31 69 C38 69 39 61 39 52 C39 41 36 31 29 31 C22 31 21 39 21 49Z"/>
      <path transform="translate(134 -2) rotate(3 26 50)" d="M4 29 C7 19 12 21 20 22 L45 21 Q54 21 52 31 C51 37 32 55 24 66 Q33 67 39 62 C47 55 55 57 53 68 Q51 80 44 79 Q26 77 11 79 C3 80 -2 74 2 66 C5 60 19 45 30 34 Q21 32 14 38 C7 46 -1 42 4 29Z"/>
      <path transform="translate(190 -2)" d="M1 32 C-3 24 4 20 15 20 C24 20 27 22 26 29 C25 34 28 46 33 57 C38 44 41 34 39 28 C37 22 42 20 49 20 C57 20 62 23 58 32 L39 77 C33 92 26 102 11 102 C-6 102 -6 84 4 83 C11 82 13 90 18 88 Q23 86 21 80Z"/>
    </g>
    <g transform="translate(1 122)">
      <path transform="rotate(-8 34 38)" d="${C}"/>
      <path transform="translate(75 -1) rotate(-3 27 48)" d="M4 35 Q-4 25 6 22 L17 20 Q25 19 25 28 L25 55 Q25 66 31 66 Q39 66 39 53 L39 40 C39 34 30 26 39 23 L51 20 Q59 19 59 27 L59 61 C59 67 66 69 62 75 Q59 79 47 79 Q40 79 40 72 C31 86 4 83 4 61Z"/>
      <path transform="translate(141 -5) rotate(-3 22 50)" d="${r}"/>
      <path transform="translate(187 -6) rotate(2 22 50)" d="${r}"/>
      <path transform="translate(234 -4) rotate(-4 26 50)" d="M0 51 C0 34 13 20 31 20 C55 20 62 47 46 51 L22 56 Q25 66 36 64 Q41 64 47 59 C53 55 58 62 51 70 C37 87 0 83 0 51Z M20 46 L33 42 C38 40 34 30 29 31 Q20 31 20 46Z"/>
      <path transform="translate(291 -1) rotate(2 29 50)" d="M5 39 C5 33 -4 27 5 23 L16 20 Q24 18 24 28 C33 14 59 16 59 37 L59 61 C59 67 64 70 63 74 Q62 79 48 79 Q35 79 37 71 Q40 56 38 41 Q37 34 31 35 Q25 36 25 45 L25 62 C25 68 35 79 15 79 C-4 79 -1 73 3 66 Q5 63 5 55Z"/>
      <path transform="translate(357 0) rotate(5 20 51)" d="M7 36 L4 36 Q-1 36 0 29 Q0 25 6 22 Q15 17 19 10 C22 5 29 6 29 11 L29 22 L38 22 C45 22 44 35 37 35 L28 35 L28 57 Q28 70 38 64 C45 60 47 71 38 76 C24 85 6 78 7 61Z"/>
      <path transform="translate(402 -2) scale(.88 1) rotate(6 23 53)" d="M4 72 C-1 65 -1 58 5 57 C11 56 17 71 26 69 C31 68 30 62 23 59 C10 54 0 52 1 38 C2 21 25 16 40 22 C51 26 54 40 45 40 C39 40 33 28 25 30 C20 32 20 37 31 41 C41 45 51 48 51 60 C51 81 16 86 4 72Z"/>
    </g>
    <g transform="translate(401 69) rotate(-24)" fill="#ffcf68">
      <path d="M-14 2 C-2 -11 12 -12 24 -1 Q31 -7 36 -6 Q35 1 31 4 Q35 8 35 15 Q29 15 23 9 C10 16 -7 13 -14 2Z M-3 -1 A2.5 2.5 0 1 0 -3 4 A2.5 2.5 0 1 0 -3 -1Z"/>
      <circle cx="-14" cy="-10" r="3.8"/>
      <circle cx="-6" cy="-21" r="2.65"/>
    </g>
  </svg>`
