import { state } from "../../core/state.js";
import { assetUrl } from "../../config/paths.js";

const TOY_FALL_SPEED = 400;

const ITEMS = {
  bed: {
    className: "container-bed",
    image: assetUrl("/skins/containerBed/bed.png"),
    alt: "",
  },

  bowl: {
    className: "container-bowl",
    frames: [
      assetUrl("/skins/containerBowl/frame1.png"),
      assetUrl("/skins/containerBowl/frame2.png"),
      assetUrl("/skins/containerBowl/frame3.png"),
    ],
    frameDuration: 500,
  },

  toy: {
    className: "container-toy",
    frames: [
      assetUrl("/skins/containerToy/frame1.png"),
      assetUrl("/skins/containerToy/frame2.png"),
      assetUrl("/skins/containerToy/frame3.png"),
      assetUrl("/skins/containerToy/frame4.png"),
      assetUrl("/skins/containerToy/frame5.png"),
    ],
    frameDuration: 100,
    speed: 70,
  },
};

function getContainer() {
  const container = document.querySelector(".cat-container");

  if (!container) {
    console.warn("Container items: .cat-container not found.");
    return null;
  }

  return container;
}

function removeItem(container, className) {
  container.querySelector(`.${className}`)?.remove();
}

function createImage(container, config) {
  if (container.querySelector(`.${config.className}`)) {
    return null;
  }

  const image = document.createElement("img");

  image.className = config.className;
  image.alt = config.alt ?? "";
  image.draggable = false;
  image.setAttribute("aria-hidden", "true");

  container.appendChild(image);

  return image;
}

function preloadFrames(frames) {
  frames.slice(1).forEach((src) => {
    const image = new Image();
    image.src = src;
  });
}

function clamp(value, min, max) {
  return Math.min(Math.max(value, min), max);
}

// Lets the player drag an item around inside the scene.
// hooks: onStart(), onMove(x, y), onEnd()
function makeDraggable(item, container, hooks = {}) {
  let offsetX = 0;
  let offsetY = 0;

  item.addEventListener("pointerdown", (event) => {
    if (event.pointerType === "mouse" && event.button !== 0) return;

    event.preventDefault();

    const rect = item.getBoundingClientRect();
    const box = container.getBoundingClientRect();

    offsetX = event.clientX - rect.left;
    offsetY = event.clientY - rect.top;

    // from here on the item is positioned with left/top only
    item.style.left = `${rect.left - box.left}px`;
    item.style.top = `${rect.top - box.top}px`;
    item.style.right = "auto";
    item.style.bottom = "auto";

    item.setPointerCapture(event.pointerId);
    item.classList.add("is-dragging");

    hooks.onStart?.();
  });

  item.addEventListener("pointermove", (event) => {
    if (!item.hasPointerCapture(event.pointerId)) return;

    const box = container.getBoundingClientRect();

    const x = clamp(
      event.clientX - box.left - offsetX,
      0,
      Math.max(0, container.clientWidth - item.offsetWidth),
    );
    const y = clamp(
      event.clientY - box.top - offsetY,
      0,
      Math.max(0, container.clientHeight - item.offsetHeight),
    );

    item.style.left = `${x}px`;
    item.style.top = `${y}px`;

    hooks.onMove?.(x, y);
  });

  function stopDragging(event) {
    if (!item.hasPointerCapture(event.pointerId)) return;

    item.releasePointerCapture(event.pointerId);
    item.classList.remove("is-dragging");

    hooks.onEnd?.();
  }

  item.addEventListener("pointerup", stopDragging);
  item.addEventListener("pointercancel", stopDragging);
}

function initBed(container) {
  if ((Number(state.generators?.bed) || 0) < 1) {
    removeItem(container, ITEMS.bed.className);
    return;
  }

  const config = ITEMS.bed;
  const bed = createImage(container, config);

  if (!bed) {
    return;
  }

  bed.src = config.image;

  bed.addEventListener("error", () => {
    console.error("Container bed image failed to load:", bed.src);
    bed.remove();
  });

  makeDraggable(bed, container);
}

function animateFrames(image, frames, frameDuration, onUpdate) {
  let frameIndex = 0;
  let frameElapsed = 0;
  let previousTime = 0;
  let animationFrameId = null;

  function stopAnimation() {
    if (animationFrameId !== null) {
      cancelAnimationFrame(animationFrameId);
      animationFrameId = null;
    }
  }

  function animate(time) {
    if (!image.isConnected) {
      stopAnimation();
      return;
    }

    if (previousTime === 0) {
      previousTime = time;
    }

    const delta = Math.min((time - previousTime) / 1000, 0.05);
    previousTime = time;

    frameElapsed += delta * 1000;

    if (frameElapsed >= frameDuration) {
      frameElapsed %= frameDuration;
      frameIndex = (frameIndex + 1) % frames.length;
      image.src = frames[frameIndex];
    }

    if (typeof onUpdate === "function") {
      onUpdate(delta);
    }

    animationFrameId = requestAnimationFrame(animate);
  }

  image.addEventListener(
    "load",
    () => {
      if (animationFrameId === null && image.isConnected) {
        animationFrameId = requestAnimationFrame(animate);
      }
    },
    { once: true },
  );

  image.addEventListener("error", () => {
    console.error("Container item image failed to load:", image.src);
    stopAnimation();
    image.remove();
  });
}

function initBowl(container) {
  if ((Number(state.generators?.bowl) || 0) < 1) {
    removeItem(container, ITEMS.bowl.className);
    return;
  }

  const config = ITEMS.bowl;
  const bowl = createImage(container, config);

  if (!bowl) {
    return;
  }

  bowl.src = config.frames[0];

  preloadFrames(config.frames);

  animateFrames(bowl, config.frames, config.frameDuration);

  makeDraggable(bowl, container);
}

function initToy(container) {
  if ((Number(state.generators?.toy) || 0) < 1) {
    removeItem(container, ITEMS.toy.className);
    return;
  }

  const config = ITEMS.toy;
  const toy = createImage(container, config);

  if (!toy) {
    return;
  }

  toy.src = config.frames[0];

  let x = 0;
  let y = null;
  let velocity = config.speed;
  let dragging = false;

  preloadFrames(config.frames);

  makeDraggable(toy, container, {
    onStart: () => {
      dragging = true;
    },
    onMove: (nextX, nextY) => {
      x = nextX;
      y = nextY;
    },
    onEnd: () => {
      dragging = false;
    },
  });

  animateFrames(toy, config.frames, config.frameDuration, (delta) => {
    if (dragging) return;

    const maxX = Math.max(0, container.clientWidth - toy.offsetWidth);
    const floorY = Math.max(0, container.clientHeight - toy.offsetHeight);

    if (y === null) y = floorY;

    x = Math.min(x, maxX);
    x += velocity * delta;

    if (x >= maxX) {
      x = maxX;
      velocity = -config.speed;
    } else if (x <= 0) {
      x = 0;
      velocity = config.speed;
    }

    y = Math.min(y + TOY_FALL_SPEED * delta, floorY);

    toy.style.left = `${x}px`;
    toy.style.top = `${y}px`;
  });
}

export function initContainerItems() {
  const container = getContainer();

  if (!container) {
    return;
  }

  initBed(container);
  initBowl(container);
  initToy(container);
}