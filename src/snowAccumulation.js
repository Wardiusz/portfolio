// A small height field attached to the footer, in CSS pixels. It keeps the
// growing snowbank smooth and bounded without creating DOM nodes per flake.
export const MAX_SNOW_DEPTH = 18;
const SAMPLE_SPACING = 5;

function sample(values, width, x) {
  const index = Math.max(0, Math.min(values.length - 1, x / width * (values.length - 1)));
  const left = Math.floor(index);
  const right = Math.min(left + 1, values.length - 1);
  return values[left] + (values[right] - values[left]) * (index - left);
}

export function snowDepthAt(pack, x) {
  return sample(pack.heights, pack.width, x);
}

export function fitSnowpack(pack, width, random = Math.random) {
  if (pack && Math.abs(pack.width - width) < .5) return pack;
  const heights = new Float32Array(Math.max(3, Math.ceil(width / SAMPLE_SPACING) + 1));
  const limits = new Float32Array(heights.length);
  // Different local saturation heights keep an organic outline even after
  // the footer has caught snow for a long time.
  const anchors = pack ? null : Array.from({ length: Math.max(2, Math.ceil(width / 78) + 1) },
    () => 3 + (MAX_SNOW_DEPTH - 3) * Math.pow(random(), 1.4));
  let dust = 0.9;
  for (let i = 1; i < heights.length - 1; i++) {
    const fraction = i / (heights.length - 1);
    if (pack) {
      heights[i] = snowDepthAt(pack, fraction * pack.width);
      limits[i] = sample(pack.limits, pack.width, fraction * pack.width);
    }
    else {
      const position = fraction * (anchors.length - 1);
      const start = Math.floor(position);
      const t = position - start;
      limits[i] = anchors[start] + (anchors[start + 1] - anchors[start]) * t * t * (3 - 2 * t);
      // Start with a subtle, slightly uneven dusting, then let flakes settle.
      dust = dust * .8 + (.35 + random() * 1.6) * .2;
      heights[i] = dust;
    }
  }
  return { width, heights, limits };
}

export function depositSnow(pack, x, radius) {
  if (x < 0 || x > pack.width) return;
  const spacing = pack.width / (pack.heights.length - 1);
  const spread = 8 + radius * 6;
  const amount = .55 + radius * .85;
  const start = Math.max(1, Math.ceil((x - spread) / spacing));
  const end = Math.min(pack.heights.length - 2, Math.floor((x + spread) / spacing));
  for (let i = start; i <= end; i++) {
    const distance = Math.abs(i * spacing - x) / spread;
    const weight = (1 - distance * distance) ** 2;
    pack.heights[i] = Math.min(pack.limits[i], pack.heights[i] + amount * weight);
  }
}

// Collide only when a falling flake crosses the top of a visible, stationary
// footer. Flakes already underneath it (or beyond either end) keep falling.
export function snowLands(pack, surface, flake, previousY) {
  if (flake.x < surface.left || flake.x > surface.right) return false;
  const x = flake.x - surface.left;
  const landingY = surface.top - snowDepthAt(pack, x);
  return previousY + flake.size <= landingY && flake.y + flake.size >= landingY;
}

export function visibleSnowSurface(rect, parent, viewportWidth, viewportHeight) {
  const clipTop = Math.max(0, parent.top);
  const clipBottom = Math.min(viewportHeight, parent.bottom);
  if (rect.width <= 0 || rect.right <= 0 || rect.left >= viewportWidth ||
      rect.top < clipTop || rect.top >= clipBottom) return null;
  return { left: rect.left, right: rect.right, width: rect.width, top: rect.top, clipTop, clipBottom };
}

export function drawSnowpack(ctx, pack, surface, light) {
  const { left, top, clipTop, clipBottom } = surface;
  const step = surface.width / (pack.heights.length - 1);
  ctx.save();
  ctx.beginPath();
  ctx.rect(left, clipTop, surface.width, clipBottom - clipTop);
  ctx.clip();
  ctx.beginPath();
  ctx.moveTo(left, top);
  // Quadratic interpolation rounds the little drifts rather than making a
  // jagged ribbon. Both ends taper back to the original footer border.
  for (let i = 1; i < pack.heights.length - 1; i++) {
    const x = left + i * step;
    const y = top - pack.heights[i];
    ctx.quadraticCurveTo(x, y, x + step / 2, top - (pack.heights[i] + pack.heights[i + 1]) / 2);
  }
  ctx.lineTo(surface.right, top);
  ctx.lineTo(surface.right, top + .5);
  ctx.lineTo(left, top + .5);
  ctx.closePath();
  ctx.fillStyle = light ? 'rgba(217, 229, 244, .97)' : 'rgba(250, 250, 255, .93)';
  ctx.fill();
  if (light) {
    ctx.strokeStyle = 'rgba(116, 139, 173, .65)';
    ctx.lineWidth = .65;
    ctx.stroke();
  }
  ctx.restore();
}
