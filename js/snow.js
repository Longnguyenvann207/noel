/**
 * Hiệu ứng tuyết rơi mềm mại (CSS Animation thuần) và dây đèn vàng Noel.
 */

export function initSnowfall(count = 28) {
  if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) {
    return;
  }
  const layer = document.querySelector('.snow-layer');
  if (!layer || layer.children.length > 0) return;

  const effectiveCount = window.innerWidth < 640 ? Math.min(count, 18) : count;
  const fragment = document.createDocumentFragment();

  for (let i = 0; i < effectiveCount; i++) {
    const flake = document.createElement('span');
    flake.className = 'snowflake';

    const size = 2.5 + Math.random() * 5.2;
    const left = Math.random() * 100;
    const duration = 9 + Math.random() * 11;
    const delay = -Math.random() * duration;
    const drift = (Math.random() - 0.5) * 90;
    const opacity = 0.35 + Math.random() * 0.55;

    flake.style.width = `${size.toFixed(1)}px`;
    flake.style.height = `${size.toFixed(1)}px`;
    flake.style.left = `${left.toFixed(2)}%`;
    flake.style.animationDuration = `${duration.toFixed(2)}s`;
    flake.style.animationDelay = `${delay.toFixed(2)}s`;
    flake.style.setProperty('--flake-drift', `${drift.toFixed(0)}px`);
    flake.style.setProperty('--flake-opacity', opacity.toFixed(2));

    fragment.appendChild(flake);
  }

  layer.appendChild(fragment);
}

export function initFairyLights() {
  const containers = document.querySelectorAll('.fairy-lights');
  containers.forEach((container) => {
    if (container.children.length > 0) return;
    const strand = document.createElement('div');
    strand.className = 'fairy-strand';
    const count = window.innerWidth < 640 ? 12 : 24;
    for (let i = 0; i < count; i++) {
      const bulb = document.createElement('span');
      bulb.className = 'fairy-bulb';
      strand.appendChild(bulb);
    }
    container.appendChild(strand);
  });
}
