/**
 * Hiệu ứng tuyết rơi mềm mại (CSS Animation thuần), dây đèn vàng Noel,
 * bụi sáng lấp lánh tinh tế và hiệu ứng tim/tuyết bay khi thả tim.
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

/**
 * Tạo lớp bụi sáng vàng lấp lánh nhẹ trên mặt thiệp hoặc phong bì.
 */
export function createSparkleLayer(count = 14) {
  const layer = document.createElement('div');
  layer.className = 'sparkle-layer';
  layer.setAttribute('aria-hidden', 'true');

  if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) {
    return layer;
  }

  const fragment = document.createDocumentFragment();
  for (let i = 0; i < count; i++) {
    const dot = document.createElement('span');
    dot.className = 'sparkle-dot';
    dot.style.left = `${(6 + Math.random() * 88).toFixed(1)}%`;
    dot.style.top = `${(6 + Math.random() * 88).toFixed(1)}%`;
    const size = 2.5 + Math.random() * 3.5;
    dot.style.width = `${size.toFixed(1)}px`;
    dot.style.height = `${size.toFixed(1)}px`;
    dot.style.setProperty('--sparkle-dur', `${(3.2 + Math.random() * 3.2).toFixed(2)}s`);
    dot.style.setProperty('--sparkle-delay', `${(-Math.random() * 5).toFixed(2)}s`);
    fragment.appendChild(dot);
  }
  layer.appendChild(fragment);
  return layer;
}

/**
 * Hiệu ứng thả tim kèm tim đỏ và bông tuyết vàng bay lên mượt mà từ nút bấm.
 */
export function triggerHeartSnowBurst(originEl) {
  if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) {
    return;
  }

  let layer = document.getElementById('burst-layer');
  if (!layer) {
    layer = document.createElement('div');
    layer.id = 'burst-layer';
    layer.className = 'burst-layer';
    layer.setAttribute('aria-hidden', 'true');
    document.body.appendChild(layer);
  }

  let originX = window.innerWidth / 2;
  let originY = window.innerHeight * 0.68;
  if (originEl && typeof originEl.getBoundingClientRect === 'function') {
    const rect = originEl.getBoundingClientRect();
    originX = rect.left + rect.width / 2;
    originY = rect.top + rect.height / 2;
  }

  const glyphs = [
    { char: '♥', color: '#e6495c' },
    { char: '♥', color: '#ff7b8a' },
    { char: '♥', color: '#efd092' },
    { char: '❄', color: '#fff8ec' },
    { char: '✦', color: '#efd092' },
  ];

  const total = 18;
  for (let i = 0; i < total; i++) {
    const particle = document.createElement('span');
    particle.className = 'burst-particle';
    const pick = glyphs[i % glyphs.length];
    particle.textContent = pick.char;
    particle.style.color = pick.color;
    particle.style.setProperty('--bx', `${(originX + (Math.random() - 0.5) * 44).toFixed(0)}px`);
    particle.style.setProperty('--by', `${(originY + (Math.random() - 0.5) * 18).toFixed(0)}px`);
    particle.style.setProperty('--bsize', `${(14 + Math.random() * 14).toFixed(0)}px`);
    particle.style.setProperty('--bdrift-x', `${((Math.random() - 0.5) * 220).toFixed(0)}px`);
    particle.style.setProperty('--bdrift-y', `${(130 + Math.random() * 190).toFixed(0)}px`);
    particle.style.setProperty('--brot', `${((Math.random() - 0.5) * 56).toFixed(0)}deg`);
    particle.style.setProperty('--bdur', `${(1100 + Math.random() * 750).toFixed(0)}ms`);

    layer.appendChild(particle);
    window.setTimeout(() => {
      particle.remove();
    }, 1950);
  }
}
