const brain = document.querySelector('.brain');
const hemisphereButtons = [...brain.querySelectorAll('button[data-side]')];
const previews = [...document.querySelectorAll('[data-preview]')];

function selectSide(side) {
  brain.dataset.active = side;
  for (const button of hemisphereButtons) {
    button.setAttribute('aria-pressed', String(button.dataset.side === side));
  }
  for (const preview of previews) {
    preview.hidden = preview.dataset.preview !== side;
  }
}

for (const button of hemisphereButtons) {
  button.addEventListener('click', () => selectSide(button.dataset.side));
}

const outline = new Path2D('M146 40 C137 8 102 5 86 26 C66 16 44 31 43 48 C22 49 12 68 18 86 C2 97 3 121 15 137 C6 158 23 177 40 180 C39 202 56 216 76 212 C89 234 117 233 128 215 C142 213 146 197 146 177 Z');
const folds = [
  'M86 26 C100 43 84 59 70 57 C60 56 54 48 55 42',
  'M44 51 C49 71 34 74 32 87 C29 102 45 112 55 103',
  'M19 137 C31 122 44 128 49 141 C57 161 81 158 86 143',
  'M41 180 C56 176 60 164 64 159 M76 212 C68 196 80 184 93 182 C112 180 116 164 110 153',
  'M132 43 C111 39 104 59 111 72 C119 89 105 99 93 96 C73 93 68 109 75 121',
  'M138 112 C124 98 114 114 116 126 C119 140 132 144 127 159',
  'M142 180 C134 194 116 194 108 208'
];

for (const canvas of brain.querySelectorAll('canvas')) {
  const ctx = canvas.getContext('2d');
  ctx.scale(2, 2);
  const right = canvas.dataset.art === 'right';
  if (right) {
    ctx.translate(150, 0);
    ctx.scale(-1, 1);
  }
  const color = ctx.createLinearGradient(10, 30, 145, 225);
  color.addColorStop(0, right ? '#f6c18d' : '#bdd9cc');
  color.addColorStop(1, right ? '#ae4e3c' : '#366c65');
  ctx.fillStyle = color;
  ctx.fill(outline);
  ctx.strokeStyle = right ? '#6f312b' : '#1c4842';
  ctx.lineWidth = 2.3;
  ctx.stroke(outline);
  ctx.save();
  ctx.clip(outline);
  ctx.lineCap = 'round';
  folds.forEach((fold, index) => {
    const path = new Path2D(fold);
    ctx.strokeStyle = right ? '#733c3a99' : '#244e4b99';
    ctx.lineWidth = 3.8;
    ctx.stroke(path);
    ctx.translate(1, 2);
    ctx.strokeStyle = index % 2 ? '#ffffff78' : '#ffffff45';
    ctx.lineWidth = 2.2;
    ctx.stroke(path);
    ctx.translate(-1, -2);
  });
  ctx.restore();
}
